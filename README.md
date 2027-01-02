<div align="center">

<img src="branding/banner.gif" alt="Pingot. Ingot? Pig? Yes. Ingot? Pig? Cooked? Yes!" width="100%">

[![CurseForge downloads](https://img.shields.io/curseforge/dt/448885?style=for-the-badge&logo=curseforge&logoColor=white&label=CurseForge&labelColor=3a1834&color=f16436)](https://www.curseforge.com/minecraft/mc-mods/pingot)
[![Minecraft LTS: 1.20.1, 1.21.1 and 26.x](https://img.shields.io/badge/Minecraft%20LTS-1.20.1%20%7C%201.21.1%20%7C%2026.x-f59aa4?style=for-the-badge&labelColor=3a1834)](#supported-versions)
[![License: MIT](https://img.shields.io/badge/License-MIT-f3c860?style=for-the-badge&labelColor=3a1834)](LICENSE)

<a href="https://www.curseforge.com/minecraft/mc-mods/pingot"><img src="branding/badges/curseforge.png" alt="Download on CurseForge" height="40"></a>
<br>
<a href="https://fabricmc.net/use/"><img src="branding/badges/fabric.png" alt="Runs on Fabric" height="40"></a>
<a href="https://files.minecraftforge.net/"><img src="branding/badges/forge.png" alt="Runs on Forge" height="40"></a>
<a href="https://neoforged.net/"><img src="branding/badges/neoforge.png" alt="Runs on NeoForge" height="40"></a>
<a href="https://www.curseforge.com/minecraft/mc-mods/fabric-api"><img src="branding/badges/requires-fabric-api.png" alt="Requires Fabric API on Fabric" height="40"></a>
<a href="#supported-versions"><img src="branding/badges/minecraft.png" alt="Minecraft LTS: 1.20.1, 1.21.1 and 26.x" height="40"></a>
<a href="LICENSE"><img src="branding/badges/license.png" alt="MIT license" height="40"></a>

[Features](#features) · [Recipes](#recipes) · [How filling is it?](#food-value) · [Installation](#installation) · [Supported versions](#supported-versions) · [FAQ](#faq) · [Building](#building-from-source) · [Support](#support)

</div>

<a name="about"></a>
<img src="branding/headers/about.gif" alt="About" width="100%">

**Pig + ingot = Pingot.** Put a porkchop in a blast furnace and it comes out as an ingot. An edible one. Cook that ingot and you get the **Cooked Pingot**, a top tier food with twice the saturation of a golden carrot.

That's the whole mod: two foods, five recipes, two armor trims, three advancements and nothing to configure. It was inspired by [this Reddit comment](https://www.reddit.com/r/blursedimages/comments/k438gq/blursed_pork_ingot/ge7ocbz).

<a name="features"></a>
<img src="branding/headers/features.gif" alt="Features" width="100%">

- **🐷 Pingot:** a porkchop, smelted into an ingot in a blast furnace. Already more filling than the porkchop it came from.
- **🥇 Cooked Pingot:** restores 4½ drumsticks and has more saturation than any food in vanilla Minecraft.
- **🔥 Cook it your way:** a furnace, smoker or campfire all turn a Pingot into a Cooked Pingot.
- **⏩ A shortcut:** already cooked your porkchops? Blast a cooked one and you get a Cooked Pingot right away.
- **📖 In the recipe book:** the recipes unlock as soon as you pick up what goes in.
- **🏆 Three advancements:** "Pig Iron", "Worth Its Weight in Pork" and "Pig in Shining Armor", in the Husbandry tab.
- **💎 Beacons take it:** it's an ingot, so you can pay for a beacon's power with one, raw or cooked.
- **🛡️ Wear your pork:** use one in a smithing table to trim your armor, in Pingot pink or Cooked Pingot brown.
- **🔔 It clinks:** eating an ingot sounds like eating an ingot, subtitle included.
- **🐺 Wolves approve:** both count as meat, so you can feed them to your dogs.
- **🐽 So do piglins:** drop one near a piglin and it gobbles it up, just like a porkchop.
- **🥩 Works with other mods:** on 1.21.1 and newer, recipes that take any raw or cooked meat through the `c:foods/raw_meat` and `c:foods/cooked_meat` tags also take Pingots. Recipes that ask for pork, like the noodle soup in Farmer's Delight, take them on 1.20.1 too.
- **🗣️ In your language:** English, Dutch, French, German, Italian, Japanese, Korean, Polish, Brazilian Portuguese, Russian, Simplified Chinese and Spanish (Spain and Mexico).
- **📦 Easy on modpacks:** ordinary data pack recipes, no config and no changes to the world. Fabric needs Fabric API, Forge and NeoForge need nothing else.
- **🌐 Multi-loader:** Fabric, Forge and NeoForge on every [supported version](#supported-versions), all from one codebase.

<a name="recipes"></a>
<img src="branding/headers/recipes.gif" alt="Recipes" width="100%">

<img src="branding/recipes.gif" alt="Blast a porkchop into a Pingot, then cook it in a furnace, smoker or campfire for a Cooked Pingot" width="100%">

Or skip the raw one:

<img src="branding/shortcut.gif" alt="Blast a cooked porkchop straight into a Cooked Pingot" width="100%">

| Put in | Cook it in | Get | Time |
| --- | --- | --- | :-: |
| Porkchop | Blast Furnace | <img src="branding/items/pingot.png" alt="" width="32" height="32"> **Pingot** | 5 s |
| Cooked Porkchop | Blast Furnace | <img src="branding/items/cooked_pingot.png" alt="" width="32" height="32"> **Cooked Pingot** | 5 s |
| <img src="branding/items/pingot.png" alt="" width="32" height="32"> **Pingot** | Smoker | <img src="branding/items/cooked_pingot.png" alt="" width="32" height="32"> **Cooked Pingot** | 5 s |
| <img src="branding/items/pingot.png" alt="" width="32" height="32"> **Pingot** | Furnace | <img src="branding/items/cooked_pingot.png" alt="" width="32" height="32"> **Cooked Pingot** | 10 s |
| <img src="branding/items/pingot.png" alt="" width="32" height="32"> **Pingot** | Campfire | <img src="branding/items/cooked_pingot.png" alt="" width="32" height="32"> **Cooked Pingot** | 30 s |

<a name="food-value"></a>
<img src="branding/headers/food-value.gif" alt="How filling is it?" width="100%">

<img src="branding/food-value.gif" alt="Porkchop: 3 hunger, 1.8 saturation. Pingot: 5 hunger, 6 saturation. Cooked Porkchop: 8 hunger, 12.8 saturation. Cooked Pingot: 9 hunger, 28.8 saturation" width="100%">

| Food | Hunger | Saturation |
| --- | :-: | :-: |
| Porkchop | 3 | 1.8 |
| <img src="branding/items/pingot.png" alt="" width="32" height="32"> **Pingot** | **5** | **6** |
| Cooked Porkchop | 8 | 12.8 |
| Golden Carrot (vanilla's best) | 6 | 14.4 |
| <img src="branding/items/cooked_pingot.png" alt="" width="32" height="32"> **Cooked Pingot** | **9** | **28.8** |

One drumstick is 2 hunger. Saturation is the hidden part of your food bar that runs out first, and Minecraft caps it at your hunger level. A Cooked Pingot always fills it up to that cap.

<a name="installation"></a>
<img src="branding/headers/installation.gif" alt="Installation" width="100%">

Download the file for your Minecraft version and mod loader from [CurseForge](https://www.curseforge.com/minecraft/mc-mods/pingot) and put it in your `mods` folder:

| Loader | Also needs |
| --- | --- |
| [Fabric](https://fabricmc.net/use/) | [Fabric API](https://www.curseforge.com/minecraft/mc-mods/fabric-api) |
| [Forge](https://files.minecraftforge.net/) | Nothing |
| [NeoForge](https://neoforged.net/) | Nothing |

For multiplayer, install it on the server and on every client.

> [!NOTE]
> On **NeoForge for 1.20.1**, use the Forge file. That NeoForge version still runs Forge mods.

<a name="supported-versions"></a>
<img src="branding/headers/supported-versions.gif" alt="Supported versions" width="100%">

These are Pingot's long-term support (**LTS**) versions. They all get the same features and bug fixes.

| Minecraft | Fabric | Forge | NeoForge | Support |
| --- | :-: | :-: | :-: | :-: |
| 26.4, 26.4.1 | ✅ | ✅ | ✅ | **LTS** |
| 26.3 | ✅ | ✅ | ✅ | **LTS** |
| 26.2 | ✅ | ✅ | ✅ | **LTS** |
| 26.1, 26.1.1, 26.1.2 | ✅ | ✅ | ✅ | **LTS** |
| 1.21.1 | ✅ | ✅ | ✅ | **LTS** |
| 1.20.1 | ✅ | ✅ | ✅ (the Forge file) | **LTS** |

The old Forge files for 1.16.5 and 1.17.1 stay available on CurseForge, but they don't get updates anymore.

<a name="faq"></a>
<img src="branding/headers/faq.gif" alt="FAQ" width="100%">

**Can I add it to a world I already have?**<br>
Yes. It adds two items and doesn't touch world generation.

**Can I use it in my modpack?**<br>
Yes, no need to ask. It's [MIT licensed](LICENSE).

**Can I change the recipes?**<br>
Yes, with a data pack. They're in the `pingot_mod` namespace, like `pingot_mod:pingot`.

**Why does a porkchop go into a blast furnace?**<br>
Because it's an ingot. We don't make the rules.

**Can I really put pork in a beacon?**<br>
Yes. The beacon doesn't ask questions.

**What do pigs think of this?**<br>
We haven't asked.

<a name="building-from-source"></a>
<img src="branding/headers/building.gif" alt="Building from source" width="100%">

You need Java 25 to run Gradle. It downloads the older Java versions that 1.20.1 and 1.21.1 need by itself.

```bash
git clone https://github.com/ISenseHostility/Pingot.git
cd Pingot
./gradlew build
```

That builds the jars for the newest Minecraft version, which end up in `fabric/build/libs`, `forge/build/libs` and `neoforge/build/libs`. Pick another version with `-Pmc`:

```bash
./gradlew build -Pmc=1.21.1
```

The options are `1.20.1`, `1.21.1`, `26.1` (also for 26.1.1 and 26.1.2), `26.2`, `26.3` and `26.4` (also for 26.4.1). To build all of them and collect the jars in `build/release`:

```bash
./build-all.sh
```

The first Forge build of each version takes several minutes, because ForgeGradle has to set up Minecraft first.

To try a change in the game, run `./gradlew :fabric:runClient`, or swap `fabric` for `forge` or `neoforge`.

**Testing**

Once `build-all.sh` is done, test the jars on real servers, one for every Minecraft version and loader:

```bash
python3 tools/server_test.py
```

It installs the servers in `build/server-test`, cooks every recipe on them, and checks the results, the cooking times, the food values, the item tags, what piglins eat, the armor trims, the eating sound, the advancements, the translations and the log. Add Minecraft versions to test only those, like `python3 tools/server_test.py 1.21.1`. It needs Java 17, 21 and 25, and running it means you agree to the [Minecraft EULA](https://aka.ms/MinecraftEULA).

**Project layout**

| Path | What's in it |
| --- | --- |
| [`common/`](common) | Shared code: the two foods, recipes, armor trims, advancements, eating sound, textures and translations |
| [`fabric/`](fabric), [`forge/`](forge), [`neoforge/`](neoforge) | Registers the items and adds them to the Food & Drinks tab on each loader |
| [`versions/`](versions) | One file per Minecraft target, with its loader versions and pack formats |
| `*/src/main/` | Code and resources for every Minecraft version |
| `*/src/<version>/` | Code and resources for some versions only. `overlays` in `versions/<target>.properties` lists the folders a target uses |
| [`tools/server_test.py`](tools/server_test.py) | Tests the finished jars on real servers |
| [`branding/`](branding) | Logo, banner, diagrams, headers and badges, rendered from code |
| [`curseforge.html`](curseforge.html) | The description of the CurseForge page |
| [`releases.json`](releases.json) | Which versions are on CurseForge, with the file IDs |

**Publishing**

The [`publish-curseforge`](.github/workflows/publish-curseforge.yml) workflow builds every jar and uploads them to CurseForge with the changes from [`CHANGELOG.md`](CHANGELOG.md).

1. Create an [API token](https://legacy.curseforge.com/account/api-tokens) on CurseForge and save it as a repository secret called `CURSEFORGE_TOKEN` (**Settings → Secrets and variables → Actions**).
2. Set the new `version` in [`gradle.properties`](gradle.properties) and describe it in [`CHANGELOG.md`](CHANGELOG.md).
3. Push a tag like `v2.0.0`, or start the workflow by hand on the **Actions** tab. There you can also pick a single Minecraft version, or do a dry run that uploads nothing.

<a name="support"></a>
<img src="branding/headers/support.gif" alt="Support" width="100%">

Found a bug or have an idea? Open an issue on the [issue tracker](https://github.com/ISenseHostility/Pingot/issues). Please include your Minecraft version, your mod loader, and a log if something crashed.

Pingot is © 2021 ISenseHostility, under the [MIT License](LICENSE).

<img src="branding/footer.gif" alt="Bacon appetit. Worth its weight in pork." width="100%">
