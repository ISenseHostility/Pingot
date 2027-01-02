#!/usr/bin/env python3
"""Tests the release jars on real dedicated servers.

Run ./build-all.sh first. Then:

    python3 tools/server_test.py                  every Minecraft version with every loader
    python3 tools/server_test.py 1.21.1 26.4.1    only these Minecraft versions
    python3 tools/server_test.py --loader forge   only this loader (can be repeated)
    python3 tools/server_test.py --list           show what would run

For each version in versions/ this installs a server with the newest loader in build/server-test/, adds the jar from
build/release/, cooks every recipe on a flat world and checks the result, the time it took, the food values, the
item tags, what piglins eat, the armor trims, the eating sound, the advancements, the translations and the log. The
server logs end up in build/server-test/logs/. It exits with 1 if anything fails.

It needs Java 17, 21 and 25 for all versions (found in the usual places, or through JAVA_HOME_17 and so on), and only
Python's standard library. Running it means you agree to the Minecraft EULA (https://aka.ms/MinecraftEULA).
"""
import argparse
import concurrent.futures
import functools
import glob
import json
import os
import re
import shutil
import signal
import socket
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = os.path.join(ROOT, 'build', 'server-test')
LOADERS = ('fabric', 'forge', 'neoforge')

GAME_VERSIONS = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json'
FABRIC_META = 'https://meta.fabricmc.net/v2/versions'
FABRIC_API = 'https://maven.fabricmc.net/net/fabricmc/fabric-api/fabric-api'
FORGE = 'https://maven.minecraftforge.net/net/minecraftforge/forge'
NEOFORGE = 'https://maven.neoforged.net/releases/net/neoforged/neoforge'
NEOFORGE_1_20_1 = 'https://maven.neoforged.net/releases/net/neoforged/forge'

# Block, what goes in, what comes out, seconds it takes
RECIPES = [
    ('blast_furnace', 'minecraft:porkchop', 'pingot_mod:pingot', 5),
    ('blast_furnace', 'minecraft:cooked_porkchop', 'pingot_mod:cooked_pingot', 5),
    ('smoker', 'pingot_mod:pingot', 'pingot_mod:cooked_pingot', 5),
    ('furnace', 'pingot_mod:pingot', 'pingot_mod:cooked_pingot', 10),
]
# Item, hunger, saturation (as the game stores it), index of a recipe above that makes it, tags other mods find it by
FOODS = [
    ('pingot_mod:pingot', 5, '6.0f', 0, ('c:foods/raw_meat', 'c:foods/raw_pork')),
    ('pingot_mod:cooked_pingot', 9, '28.800001f', 1, ('c:foods/cooked_meat', 'c:foods/cooked_pork')),
]
# The pork tags on 1.20.1, where Forge and Fabric mods use different ones
OLD_PORK_TAGS = [
    ('pingot_mod:pingot', ('forge:raw_pork', 'c:foods/raw_meats/raw_pork')),
    ('pingot_mod:cooked_pingot', ('forge:cooked_pork', 'c:foods/cooked_meats/cooked_pork')),
]
LANG = 'assets/pingot_mod/lang/'
ADVANCEMENTS = ('pig_iron', 'eat_cooked_pingot', 'trim_with_pingot')
EAT_SOUND = 'item.pingot.eat'
# The armor trim patterns in the game. Flow and bolt came after 1.20.1
TRIM_PATTERNS = ('coast', 'dune', 'eye', 'host', 'raiser', 'rib', 'sentry', 'shaper', 'silence', 'snout', 'spire', 'tide',
                 'vex', 'ward', 'wayfinder', 'wild', 'flow', 'bolt')


class TestError(Exception):
    """The test could not run: a download, an installation or the server start failed."""


def number(text):
    """A version as a list of numbers, so that 1.21.10 sorts after 1.21.9."""
    return [int(n) for n in re.findall(r'\d+', text)]


def read_properties(path):
    with open(path, encoding='utf-8') as f:
        return dict(line.strip().split('=', 1) for line in f if '=' in line and not line.startswith('#'))


# ---------------------------------------------------------------- downloads

def download(url, tries=5):
    # Forge's Maven refuses Python's default user agent
    request = urllib.request.Request(url, headers={'User-Agent': 'server-test/1.0'})
    for attempt in range(1, tries + 1):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return response.read()
        except (urllib.error.URLError, OSError) as e:
            gone = isinstance(e, urllib.error.HTTPError) and e.code < 500 and e.code != 429
            if gone or attempt == tries:
                raise TestError(f'could not download {url}: {e}')
            time.sleep(5 * attempt)


def save(url, path):
    data = download(url)
    with open(path, 'wb') as f:
        f.write(data)


def newest(maven, pattern):
    """The newest version in a Maven repository that matches the whole pattern."""
    versions = re.findall(r'<version>([^<]+)</version>', download(maven + '/maven-metadata.xml').decode())
    matching = [v for v in versions if re.fullmatch(pattern, v)]
    if not matching:
        raise TestError(f'no version like {pattern} in {maven}')
    return max(matching, key=number)


@functools.lru_cache(None)
def game_sounds(mc):
    """The names of all files in the game's asset index, where the sounds are. The server doesn't have them."""
    versions = json.loads(download(GAME_VERSIONS))['versions']
    version = json.loads(download(next(v['url'] for v in versions if v['id'] == mc)))
    return frozenset(json.loads(download(version['assetIndex']['url']))['objects'])


def loader_version(mc, loader):
    escaped = re.escape(mc)
    if loader == 'fabric':
        return newest(FABRIC_API, r'[\d.]+\+' + escaped)
    if loader == 'forge':
        return newest(FORGE, escaped + r'-[\d.]+')
    if mc == '1.20.1':
        return newest(NEOFORGE_1_20_1, escaped + r'-[\d.]+')
    # 1.21.1 -> 21.1.x, 26.1 -> 26.1.0.x, 26.1.1 -> 26.1.1.x
    prefix = mc[2:] if mc.startswith('1.') else mc if mc.count('.') == 2 else mc + '.0'
    return newest(NEOFORGE, re.escape(prefix) + r'\.\d+(-beta)?')


# ---------------------------------------------------------------- Java

def find_java(version):
    """The home folder of a JDK or JRE with this major version."""
    homes = [os.environ.get(f'JAVA_HOME_{version}'), os.environ.get(f'JAVA_HOME_{version}_X64'), os.environ.get('JAVA_HOME')]
    for pattern in ('/usr/lib/jvm/*', '/opt/jdks/*', '/Library/Java/JavaVirtualMachines/*/Contents/Home',
                    '~/.gradle/jdks/*', '~/.gradle/jdks/*/*', '~/.sdkman/candidates/java/*'):
        homes += sorted(glob.glob(os.path.expanduser(pattern)))
    for home in filter(None, homes):
        try:
            with open(os.path.join(home, 'release'), encoding='utf-8') as f:
                found = re.search(r'JAVA_VERSION="(\d+)', f.read())
        except OSError:
            continue
        if found and found.group(1) == str(version) and os.path.exists(os.path.join(home, 'bin', 'java')):
            return home
    raise TestError(f'Java {version} not found. Install it, or set JAVA_HOME_{version}.')


# ---------------------------------------------------------------- one server

class ServerTest:

    def __init__(self, mc, loader, java, jar, pack_format):
        self.mc, self.loader, self.java, self.jar, self.pack_format = mc, loader, java, jar, pack_format
        self.name = f'{mc:7} {loader:8}'
        self.folder = os.path.join(WORK, f'{mc}-{loader}')
        self.lines, self.results, self.process, self.cancelled = [], {}, None, False

    def path(self, *parts):
        return os.path.join(self.folder, *parts)

    # ---- setting up

    def install(self):
        """Installs the newest version of the loader, unless an earlier run already did. Returns that version."""
        version = loader_version(self.mc, self.loader)
        marker = self.path('installed.txt')
        if os.path.exists(marker):
            with open(marker, encoding='utf-8') as f:
                if f.read() == version:
                    return version
        shutil.rmtree(self.folder, ignore_errors=True)
        os.makedirs(self.path('mods'))
        if self.loader == 'fabric':
            loader, installer = (next(v['version'] for v in json.loads(download(f'{FABRIC_META}/{kind}')) if v['stable'])
                                 for kind in ('loader', 'installer'))
            save(f'{FABRIC_META}/loader/{self.mc}/{loader}/{installer}/server/jar', self.path('server.jar'))
            save(f'{FABRIC_API}/{version}/fabric-api-{version}.jar', self.path('mods', 'fabric-api.jar'))
        else:
            old = self.loader == 'neoforge' and self.mc == '1.20.1'
            maven = FORGE if self.loader == 'forge' else NEOFORGE_1_20_1 if old else NEOFORGE
            file = f'{"forge" if self.loader == "forge" or old else "neoforge"}-{version}-installer.jar'
            save(f'{maven}/{version}/{file}', self.path('installer.jar'))
            for attempt in range(1, 5):
                done = subprocess.run([os.path.join(self.java, 'bin', 'java'), '-jar', 'installer.jar', '--installServer'],
                                      cwd=self.folder, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors='replace')
                if done.returncode == 0:
                    break
                time.sleep(10 * attempt)
            else:
                raise TestError('the installer failed: ' + ' | '.join(done.stdout.strip().splitlines()[-3:]))
        with open(marker, 'w', encoding='utf-8') as f:
            f.write(version)
        return version

    def start(self):
        for old in glob.glob(self.path('mods', 'pingot*.jar')):
            os.remove(old)
        shutil.copy(self.jar, self.path('mods'))
        shutil.rmtree(self.path('world'), ignore_errors=True)
        self.write_data_pack()
        with socket.socket() as s:
            s.bind(('127.0.0.1', 0))
            port = s.getsockname()[1]
        with open(self.path('eula.txt'), 'w', encoding='utf-8') as f:
            f.write('eula=true\n')
        with open(self.path('server.properties'), 'w', encoding='utf-8') as f:
            f.write('\n'.join(['server-ip=127.0.0.1', f'server-port={port}', 'online-mode=false', 'level-type=minecraft\\:flat',
                               'generate-structures=false', 'spawn-monsters=false', 'spawn-animals=false', 'view-distance=2',
                               'simulation-distance=2', 'max-tick-time=-1', 'pause-when-empty-seconds=-1']) + '\n')
        if self.loader == 'fabric':
            command = [os.path.join(self.java, 'bin', 'java'), '-Xmx1500M', '-jar', 'server.jar', 'nogui']
        else:
            with open(self.path('user_jvm_args.txt'), 'w', encoding='utf-8') as f:
                f.write('-Xmx1500M\n')
            command = ['bash', 'run.sh', 'nogui']
        env = dict(os.environ, JAVA_HOME=self.java, PATH=os.path.join(self.java, 'bin') + os.pathsep + os.environ['PATH'])
        self.process = subprocess.Popen(command, cwd=self.folder, env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                        stderr=subprocess.STDOUT, text=True, errors='replace', start_new_session=True)
        threading.Thread(target=self.read_log, daemon=True).start()
        if not self.wait_for(r'Done \(', 300):
            errors = [line for line in self.lines if re.search('ERROR|FATAL|Exception', line)]
            raise TestError('the server did not start: ' + ' | '.join((errors or self.lines[-3:])[:3])[:600])

    @staticmethod
    def predicate(tag):
        return 'holds_' + re.sub(r'\W', '_', tag)

    def write_data_pack(self):
        """A data pack for what the console can't look up by itself."""
        old = self.mc == '1.20.1'
        pack = {'description': 'Server test'}
        pack.update({'min_format': self.pack_format, 'max_format': self.pack_format} if number(self.mc)[0] >= 26
                    else {'pack_format': self.pack_format})
        files = {'pack.mcmeta': {'pack': pack}}
        if old:  # it can't check an item against a tag without a predicate
            files['data/server_test/predicates/holds_beacon_payment.json'] = {
                'condition': 'minecraft:entity_properties', 'entity': 'this',
                'predicate': {'equipment': {'mainhand': {'tag': 'minecraft:beacon_payment_items'}}}}
            for _, tags in OLD_PORK_TAGS:
                for tag in tags:
                    files[f'data/server_test/predicates/{self.predicate(tag)}.json'] = {
                        'condition': 'minecraft:entity_properties', 'entity': 'this',
                        'predicate': {'equipment': {'mainhand': {'tag': tag}}}}
            files['data/server_test/predicates/holds_trim_material.json'] = {
                'condition': 'minecraft:entity_properties', 'entity': 'this',
                'predicate': {'equipment': {'mainhand': {'tag': 'minecraft:trim_materials'}}}}
        # The game only loads an advancement if its parent exists, and complains in the log if it doesn't
        for name in ADVANCEMENTS:
            files[f'data/server_test/{"advancements" if old else "advancement"}/after_{name}.json'] = {
                'parent': f'pingot_mod:husbandry/{name}', 'criteria': {'never': {'trigger': 'minecraft:impossible'}}}
        # The conditions of the trim advancement, as predicates for whatever something wears on its head
        with zipfile.ZipFile(self.jar) as jar:
            criteria = json.loads(jar.read(f'data/pingot_mod/{"advancements" if old else "advancement"}/husbandry/trim_with_pingot.json'))['criteria']
        for item, *_ in FOODS:
            food = item.split(':')[1]
            # 26.3 renamed these keys
            condition, equipment = ('type', 'minecraft:equipment') if number(self.mc) >= [26, 3] else ('condition', 'equipment')
            files[f'data/server_test/{"predicates" if old else "predicate"}/wears_{food}_trim.json'] = {
                condition: 'minecraft:entity_properties', 'entity': 'this',
                'predicate': {equipment: {'head': criteria[f'has_{food}_trim']['conditions']['items'][0]}}}
        for name, content in files.items():
            file = self.path('world', 'datapacks', 'server_test', *name.split('/'))
            os.makedirs(os.path.dirname(file), exist_ok=True)
            with open(file, 'w', encoding='utf-8') as f:
                json.dump(content, f)

    def stop(self):
        if not self.process or self.process.poll() is not None:
            return
        try:
            self.send('stop')
            self.process.wait(45)
        except (OSError, subprocess.TimeoutExpired):
            self.kill()

    def kill(self):
        if self.process and self.process.poll() is None:
            os.killpg(self.process.pid, signal.SIGKILL)

    # ---- talking to the console

    def read_log(self):
        for line in self.process.stdout:
            self.lines.append(line.rstrip())

    def wait_for(self, pattern, seconds):
        end = time.time() + seconds
        while time.time() < end:
            if any(re.search(pattern, line) for line in list(self.lines)):
                return True
            if self.process.poll() is not None:
                return False
            time.sleep(.2)
        return False

    def send(self, *commands):
        for command in commands:
            self.process.stdin.write(command + '\n')
        self.process.stdin.flush()

    def ask(self, condition):
        """Whether a condition of /execute holds, like 'if block 0 0 0 minecraft:stone'."""
        self.asked = getattr(self, 'asked', 0) + 1
        self.send(f'execute {condition} run say YES-{self.asked}-', f'say END-{self.asked}-')
        # Only what the server says counts: when a command is wrong, the error repeats it, with the YES in it
        if not self.wait_for(rf'\[Server\] END-{self.asked}-$', 15):
            raise TestError('the server stopped answering')
        return any(line.endswith(f'[Server] YES-{self.asked}-') for line in self.lines)

    # ---- the checks

    def check_languages(self):
        """Every language file in the jar has to translate exactly the texts that the English one has."""
        with zipfile.ZipFile(self.jar) as jar:
            texts = {name[len(LANG):]: json.loads(jar.read(name)) for name in jar.namelist()
                     if name.startswith(LANG) and name.endswith('.json')}
        english = texts.get('en_us.json', {})
        self.results['the jar has translations'] = bool(english) and len(texts) > 1
        for name, translated in sorted(texts.items()):
            self.results[f'{name} has every text'] = translated.keys() == english.keys() and all(
                isinstance(text, str) and text.strip() for text in translated.values())

    def check_advancements(self):
        """Every recipe in the jar needs an advancement that unlocks it, or the recipe book never shows it."""
        data = 'data/pingot_mod/'
        with zipfile.ZipFile(self.jar) as jar:
            names = [name for name in jar.namelist() if name.startswith(data) and name.endswith('.json')]
            advancements = [json.loads(jar.read(name)) for name in names if re.match(data + 'advancements?/', name)]
            english = json.loads(jar.read(LANG + 'en_us.json'))
        recipes = {'pingot_mod:' + re.sub(r'^recipes?/|\.json$', '', name[len(data):]) for name in names
                   if re.match(data + 'recipes?/', name)}
        unlocked = {recipe for a in advancements for recipe in a.get('rewards', {}).get('recipes', [])}
        self.results['the recipe book learns every recipe'] = len(recipes) == 5 and unlocked == recipes
        shown = [a['display'] for a in advancements if 'display' in a]
        self.results['every advancement has its texts'] = len(shown) == len(ADVANCEMENTS) and all(
            d[text]['translate'] in english for d in shown for text in ('title', 'description'))
        for name in ADVANCEMENTS:
            self.results[f'advancement {name} is loaded'] = not any(
                f'after_{name}' in line for line in self.lines)

    def check_beacon(self):
        """Beacons take both foods, still take iron and don't take porkchops."""
        holds_payment = ('if entity @e[tag=holder,predicate=server_test:holds_beacon_payment]' if self.mc == '1.20.1'
                         else 'if items entity @e[tag=holder] weapon.mainhand #minecraft:beacon_payment_items')
        for item, expected in (('pingot_mod:pingot', True), ('pingot_mod:cooked_pingot', True),
                               ('minecraft:iron_ingot', True), ('minecraft:porkchop', False)):
            self.send('summon minecraft:armor_stand 8 -60 8 {Tags:["holder"],NoGravity:1b}',
                      f'item replace entity @e[tag=holder] weapon.mainhand with {item}')
            self.results[f'a beacon {"takes" if expected else "refuses"} {item}'] = expected == self.ask(holds_payment)
            self.send('kill @e[tag=holder]')

    def check_trim_files(self):
        """Both foods are trim materials, with a name and with colors for every pattern."""
        version = number(self.mc)
        with zipfile.ZipFile(self.jar) as jar:
            names = jar.namelist()
            english = json.loads(jar.read(LANG + 'en_us.json'))
            # From 26.3 the game colors every pattern by itself. Before that, an atlas lists them
            atlas = None if version >= [26, 3] else json.loads(jar.read('assets/minecraft/atlases/armor_trims.json'))['sources'][0]
            for item, *_ in FOODS:
                food = item.split(':')[1]
                material = json.loads(jar.read(f'data/pingot_mod/trim_material/{food}.json'))
                palette = material['palette_id'] if atlas is None else 'pingot_mod:' + atlas['permutations'][
                    material['asset_name']].removeprefix('pingot_mod:palettes/')
                self.results[f'the trim of {item} has a name and colors'] = (
                    material['description']['translate'] in english and palette == f'pingot_mod:trim/{food}'
                    and f'assets/pingot_mod/textures/palettes/trim/{food}.png' in names)
        if atlas is not None:
            patterns = TRIM_PATTERNS[:16] if self.mc == '1.20.1' else TRIM_PATTERNS
            folders = (('trims/models/armor/{}', 'trims/models/armor/{}_leggings') if version[0] == 1 else
                       ('trims/entity/humanoid/{}', 'trims/entity/humanoid_leggings/{}'))
            self.results['the trims have colors for every pattern'] = sorted(
                t.removeprefix('minecraft:') for t in atlas['textures']) == sorted(f.format(p) for p in patterns for f in folders)

    def check_trims(self):
        """Smithing tables take both foods as a trim material, still take gold and don't take porkchops."""
        old, modern = self.mc == '1.20.1', number(self.mc)[0] >= 26
        holds_material = ('if entity @e[tag=holder,predicate=server_test:holds_trim_material]' if old
                          else 'if items entity @e[tag=holder] weapon.mainhand #minecraft:trim_materials')
        for item, expected in (('pingot_mod:pingot', True), ('pingot_mod:cooked_pingot', True),
                               ('minecraft:gold_ingot', True), ('minecraft:porkchop', False)):
            self.send('summon minecraft:armor_stand 8 -60 8 {Tags:["holder"],NoGravity:1b}',
                      f'item replace entity @e[tag=holder] weapon.mainhand with {item}')
            self.results[f'a smithing table {"takes" if expected else "refuses"} {item}'] = expected == self.ask(holds_material)
            if item.startswith('pingot_mod:'):
                if modern:  # the item itself says which trim it gives
                    self.results[f'{item} gives its own trim'] = self.ask(
                        f'if items entity @e[tag=holder] weapon.mainhand {item}[minecraft:provides_trim_material="{item}"]')
                if not old:  # 1.20.1 doesn't look at what's in the NBT, so the console can't tell there
                    helmet = f'minecraft:iron_helmet[minecraft:trim={{material:"{item}",pattern:"minecraft:coast"}}]'
                    self.send(f'item replace entity @e[tag=holder] armor.head with {helmet}')
                    self.results[f'armor can have a {item} trim'] = self.ask(f'if items entity @e[tag=holder] armor.head {helmet}')
            self.send('kill @e[tag=holder]')

    def check_trim_advancement(self):
        """The advancement for trimming armor only counts armor with the trim of that food."""
        foods = [item.split(':')[1] for item, *_ in FOODS]
        for material in ('pingot_mod:pingot', 'pingot_mod:cooked_pingot', 'minecraft:gold', None):
            trim = f'{{material:"{material}",pattern:"minecraft:coast"}}'
            helmet = 'minecraft:iron_helmet' + ('' if not material else
                                                f'{{Trim:{trim}}}' if self.mc == '1.20.1' else f'[minecraft:trim={trim}]')
            self.send('summon minecraft:armor_stand 8 -60 8 {Tags:["holder"],NoGravity:1b}',
                      f'item replace entity @e[tag=holder] armor.head with {helmet}')
            for food in foods:
                expected = material == f'pingot_mod:{food}'
                self.results[f'the {food} trim advancement {"counts" if expected else "ignores"} a {material} trim'] = (
                    expected == self.ask(f'if entity @e[tag=holder,predicate=server_test:wears_{food}_trim]')
                    # Ignoring it only counts if the helmet is really there
                    and self.ask('if data entity @e[tag=holder,limit=1] ' + (
                        'ArmorItems[3].id' if number(self.mc)[0] == 1 else 'equipment.head.id')))
            self.send('kill @e[tag=holder]')

    def check_eating_sound(self):
        """The jar has the eating sound, with a subtitle and with sounds that are in the game."""
        with zipfile.ZipFile(self.jar) as jar:
            sound = json.loads(jar.read('assets/pingot_mod/sounds.json'))[EAT_SOUND]
            english = json.loads(jar.read(LANG + 'en_us.json'))
            self.results['the eating sound has a name in the code'] = EAT_SOUND.encode() in jar.read('tech/jarno/pingot/PingotFood.class')
        self.results['the eating sound has a subtitle'] = sound['subtitle'] in english
        files = [s if isinstance(s, str) else s['name'] for s in sound['sounds']]
        known = game_sounds(self.mc)
        self.results['the eating sound uses sounds from the game'] = bool(files) and all(
            f.startswith('minecraft:') and f'minecraft/sounds/{f.removeprefix("minecraft:")}.ogg' in known for f in files)

    def check_old_pork_tags(self):
        """On 1.20.1, mods find each food by the pork tags of their loader. The other food isn't in them."""
        for item, tags in OLD_PORK_TAGS:
            for tag in tags:
                for food, _ in OLD_PORK_TAGS:
                    expected = food == item
                    self.send('summon minecraft:armor_stand 8 -60 8 {Tags:["holder"],NoGravity:1b}',
                              f'item replace entity @e[tag=holder] weapon.mainhand with {food}')
                    self.results[f'{food} is {"" if expected else "not "}in #{tag}'] = expected == self.ask(
                        f'if entity @e[tag=holder,predicate=server_test:{self.predicate(tag)}]')
                    self.send('kill @e[tag=holder]')

    def check_piglins(self):
        """Piglins pick up and eat both foods, like porkchops, and still leave other meat alone."""
        count = 'Count:1b' if self.mc == '1.20.1' else 'count:1'
        y = -60
        meals = [('minecraft:porkchop', True), ('pingot_mod:pingot', True), ('pingot_mod:cooked_pingot', True), ('minecraft:beef', False)]
        for i, (item, _) in enumerate(meals):
            # Each one in its own glass cell, so nobody eats another one's dinner
            x = 1 + 4 * i
            self.send(f'fill {x - 1} {y} 10 {x + 1} {y + 3} 12 minecraft:glass',
                      f'fill {x} {y} 11 {x} {y + 2} 11 minecraft:air',
                      f'summon minecraft:piglin {x}.5 {y} 11.5 {{Tags:["guest{i}"],IsImmuneToZombification:1b,PersistenceRequired:1b,CanPickUpLoot:1b}}',
                      # With empty hands they pick up anything, just to hold it
                      f'item replace entity @e[tag=guest{i}] weapon.mainhand with minecraft:golden_sword',
                      f'summon minecraft:item {x}.5 {y} 11.5 {{Tags:["meal{i}"],Item:{{id:"{item}",{count}}}}}')
            self.results[f'a piglin and its {item} are there'] = self.ask(f'if entity @e[tag=guest{i}]')
        time.sleep(8)
        for i, (item, expected) in enumerate(meals):
            left = self.ask(f'if entity @e[tag=meal{i}]')
            there = self.ask(f'if entity @e[tag=guest{i}]')
            # Food is eaten on the spot. Anything else a piglin picks up ends up in its inventory or hand
            kept = self.ask(f'if data entity @e[tag=guest{i},limit=1] Inventory[0]') or not self.ask(
                f'if items entity @e[tag=guest{i}] weapon.mainhand minecraft:golden_sword' if self.mc != '1.20.1' else
                f'if data entity @e[tag=guest{i},limit=1] HandItems[{{id:"minecraft:golden_sword"}}]')
            self.results[f'piglins {"eat" if expected else "leave"} {item}'] = there and left != expected and not kept
        self.send(*(f'kill @e[tag=guest{i}]' for i in range(len(meals))))

    def check(self):
        self.check_languages()
        self.check_advancements()
        self.check_trim_files()
        self.check_eating_sound()
        modern = self.mc != '1.20.1'  # item components instead of NBT
        y = -60  # right on top of the flat world
        time.sleep(2)
        self.send('forceload add 0 0')
        time.sleep(1)
        for x, (block, ingredient, _, _) in enumerate(RECIPES):
            self.send(f'setblock {x} {y} 0 minecraft:{block}',
                      f'item replace block {x} {y} 0 container.1 with minecraft:coal 4',
                      f'item replace block {x} {y} 0 container.0 with {ingredient} 2')
        begin = time.time()
        # A campfire takes 30 seconds, so start this one at 29.5
        count = 'count:1' if modern else 'Count:1b'
        self.send(f'setblock 5 {y} 5 minecraft:campfire{{Items:[{{Slot:0b,id:"pingot_mod:pingot",{count}}}],'
                  'CookingTimes:[I;590,0,0,0],CookingTotalTimes:[I;600,600,600,600]}')

        def ready(x):
            return self.ask(f'if data block {x} {y} 0 Items[{{Slot:2b,id:"{RECIPES[x][2]}"}}]')

        # Every recipe has to be unfinished 1.5 seconds before its time and finished 1.5 seconds after it
        moments = sorted([(r[3] - 1.5, x, False) for x, r in enumerate(RECIPES)] + [(r[3] + 1.5, x, True) for x, r in enumerate(RECIPES)])
        on_time = [True] * len(RECIPES)
        for moment, x, expected in moments:
            time.sleep(max(0, begin + moment - time.time()))
            on_time[x] = ready(x) == expected and on_time[x]
        for x, (block, ingredient, result, seconds) in enumerate(RECIPES):
            self.results[f'{block}: {ingredient} to {result} in {seconds} s'] = on_time[x]
        self.results['campfire: pingot_mod:pingot to pingot_mod:cooked_pingot'] = self.ask(
            'if entity @e[type=item,nbt={Item:{id:"pingot_mod:cooked_pingot"}}]')

        self.check_beacon()
        self.check_piglins()
        self.check_trims()
        self.check_trim_advancement()
        if not modern:
            self.check_old_pork_tags()

        # 1.20.1 has no commands to look these up
        if modern:
            for item, nutrition, saturation, x, tags in FOODS:
                slot = f'if items block {x} {y} 0 container.2'
                self.results[f'{item} is {nutrition} hunger and {saturation} saturation'] = self.ask(
                    f'{slot} {item}[minecraft:food={{nutrition:{nutrition},saturation:{saturation}}}]')
                if number(self.mc)[0] >= 26:  # older versions have the sound in the code, where the console can't see it
                    self.results[f'{item} has its own eating sound'] = self.ask(
                        f'{slot} {item}[minecraft:consumable={{sound:{{sound_id:"pingot_mod:{EAT_SOUND}"}}}}]')
                self.results[f'wolves eat {item}'] = self.ask(f'{slot} #minecraft:wolf_food')
                for t in (*tags, 'c:foods'):
                    self.results[f'{item} is in #{t}'] = self.ask(f'{slot} #{t}')

        # The repository's own folder is usually called Pingot too, so a path to it doesn't count
        problems = [line for line in self.lines
                    if re.search('pingot', line.replace(ROOT, ''), re.I) and re.search(r"ERROR|WARN|Exception|Couldn.t|Failed", line)]
        self.results['no warnings or errors about pingot in the log' + (f' ({problems[0][:300]})' if problems else '')] = not problems

    def run(self):
        """Runs the whole test. Returns whether it passed."""
        begin, version, error = time.time(), '', None
        try:
            version = self.install()
            self.start()
            self.check()
        except TestError as e:
            error = str(e)
        except Exception as e:  # keep testing the other servers
            error = f'{type(e).__name__}: {e}'
        finally:
            self.stop()
            if self.lines:
                with open(os.path.join(WORK, 'logs', f'{self.mc}-{self.loader}.log'), 'w', encoding='utf-8') as f:
                    f.write('\n'.join(self.lines) + '\n')
        if self.cancelled:
            print(f'STOP  {self.name}', flush=True)
            return False
        failed = [name for name, ok in self.results.items() if not ok]
        passed = not error and not failed and bool(self.results)
        summary = f'{len(self.results) - len(failed)}/{len(self.results)} checks, {time.time() - begin:.0f} s'
        print(f'{"PASS" if passed else "FAIL"}  {self.name} {version:18} {summary}', flush=True)
        for problem in ([error] if error else []) + failed:
            print(f'        {problem}', flush=True)
        return passed


# ---------------------------------------------------------------- all servers

def find_tests(jars):
    """Every Minecraft version and loader the mod supports, with the jar and Java version it needs."""
    version = read_properties(os.path.join(ROOT, 'gradle.properties'))['version']
    tests = []
    for file in glob.glob(os.path.join(ROOT, 'versions', '*.properties')):
        target = read_properties(file)
        for mc in target['curseforge_minecraft_versions'].split(','):
            for loader in LOADERS:
                # NeoForge for 1.20.1 runs the Forge jar, so that target has no neoforge_version
                project = 'forge' if loader == 'neoforge' and 'neoforge_version' not in target else loader
                jar = os.path.join(jars, f'pingot-{project}-{target["minecraft_label"]}-{version}.jar')
                pack_format = int(target.get('pack_max_format', target['pack_format']))
                tests.append((mc, loader, target['java_version'], jar, pack_format))
    return sorted(tests, key=lambda t: (number(t[0]), t[1]))


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('minecraft', nargs='*', help='Minecraft versions to test (default: all)')
    parser.add_argument('--loader', action='append', choices=LOADERS, help='loader to test (default: all)')
    parser.add_argument('--jars', default=os.path.join(ROOT, 'build', 'release'), help='folder with the jars (default: build/release)')
    parser.add_argument('-j', '--jobs', type=int, default=2, help='servers to run at the same time (default: 2, about 2 GB each)')
    parser.add_argument('--list', action='store_true', help='only show what would run')
    args = parser.parse_args()

    tests = find_tests(args.jars)
    unknown = set(args.minecraft) - {t[0] for t in tests}
    if unknown:
        parser.error(f'not in versions/: {", ".join(sorted(unknown))}')
    tests = [t for t in tests if (not args.minecraft or t[0] in args.minecraft) and (not args.loader or t[1] in args.loader)]
    if args.list:
        for mc, loader, java, jar, _ in tests:
            print(f'{mc:7} {loader:8} Java {java}  {os.path.basename(jar)}')
        return 0
    missing = sorted({t[3] for t in tests if not os.path.exists(t[3])})
    if missing:
        sys.exit('Run ./build-all.sh first. Missing:\n  ' + '\n  '.join(missing))
    try:
        homes = {java: find_java(java) for java in {t[2] for t in tests}}
    except TestError as e:
        sys.exit(str(e))

    os.makedirs(os.path.join(WORK, 'logs'), exist_ok=True)
    servers = [ServerTest(mc, loader, homes[java], jar, pack_format) for mc, loader, java, jar, pack_format in tests]
    # Don't leave servers running when someone stops the test
    signal.signal(signal.SIGTERM, signal.default_int_handler)
    with concurrent.futures.ThreadPoolExecutor(args.jobs) as pool:
        try:
            results = list(pool.map(ServerTest.run, servers))
        except KeyboardInterrupt:
            pool.shutdown(wait=False, cancel_futures=True)
            for server in servers:
                server.cancelled = True
                server.kill()
            sys.exit('Stopped.')
    print(f'{sum(results)} of {len(results)} servers passed')
    return 0 if all(results) else 1


if __name__ == '__main__':
    sys.exit(main())
