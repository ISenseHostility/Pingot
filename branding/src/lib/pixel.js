/*
 * Pingot: a tiny pixel-art engine shared by every branding page (the same one Primitive Start and Sleep in Darkness
 * use, with its own palette and sprites).
 *
 * Art is drawn on small canvases (1 canvas pixel = 1 art pixel) and scaled up
 * with nearest-neighbour sampling, so every output image stays crisp.
 * Everything is deterministic: random scenery uses a seeded generator.
 */
(function (global) {
  'use strict';

  // ---------------------------------------------------------------- palette
  const C = {
    ink: '#1d0b18',        // outlines

    // The smithy: plum bricks, from the dark rafters to the lit wall.
    p0: '#200d1d',
    p1: '#2c1228',
    p2: '#3a1834',
    p3: '#491f40',
    p4: '#5b284d',
    p5: '#71345d',
    p6: '#8c426f',
    p7: '#ad5a86',
    p8: '#cf7fa3',

    // The stone floor.
    f1: '#2a1a2a',
    f2: '#3a2638',
    f3: '#4b3347',
    f4: '#614459',
    f5: '#7c5a70',

    white: '#ffffff',
    cream: '#fff0e2',
    creamDim: '#efcdbf',
    creamDark: '#b98a86',

    // Pig pink, the raw pingot.
    pink: '#f59aa4',
    pinkLight: '#ffc9cb',
    pinkPale: '#ffe6e2',
    pinkMid: '#e47b8b',
    pinkDark: '#bb5470',
    pinkDeep: '#863a57',

    // Golden brown, the cooked pingot.
    gold: '#f3c860',
    goldLight: '#ffe9a6',
    goldPale: '#fff8d8',
    goldMid: '#dba243',
    goldDark: '#a86d2c',
    goldDeep: '#6d431f',

    // Iron and smooth stone, for the furnaces.
    s1: '#2c2430',
    s2: '#443a48',
    s3: '#5e5262',
    s4: '#7d7081',
    s5: '#a0939f',
    s6: '#c8bcc4',

    flame: '#ff8a2b',
    flameHot: '#ffcb4d',
    flameCore: '#fff4c8',
    ember: '#e24a2e',

    leaf: '#6f9a4a',
    leafLight: '#a5c65f',
    leafDark: '#4a7340',
    leafDeep: '#2f5236',

    wood: '#9a6040',
    woodLight: '#c4885c',
    woodDark: '#653a2e',
    woodDeep: '#3f2222',

    // Sunset over the pig pasture.
    sky0: '#8a5aa8',
    sky1: '#c56fae',
    sky2: '#f08fa2',
    sky3: '#ffb990',
    sky4: '#ffe3a3',
    hill: '#a07a8c',
  };

  // ----------------------------------------------------------------- random
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------------------------------------------------------------- canvas
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return c;
  }

  function px(ctx, x, y, color) {
    if (!color) return;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  }

  function rect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  /** Nearest-neighbour upscale of an art canvas into a new canvas. */
  function scaled(src, s) {
    const c = canvas(src.width * s, src.height * s);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }

  /** Shades a hex colour by factor `f` (below 1 darkens, above 1 lightens). */
  function shade(hex, f) {
    return '#' + [0, 2, 4].map((i) => Math.max(0, Math.min(255,
      Math.round(parseInt(hex.slice(1 + i, 3 + i), 16) * f))).toString(16).padStart(2, '0')).join('');
  }

  /** Mixes two hex colours: 0 gives `a`, 1 gives `b`. */
  function mix(a, b, t) {
    return '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)
      .toString(16).padStart(2, '0')).join('');
  }

  // ------------------------------------------------------------- dithering
  const BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  /** Picks between two colours using an ordered dither (t in 0..1). */
  function dither(x, y, t, a, b) {
    return (BAYER4[y & 3][x & 3] + 0.5) / 16 < t ? b : a;
  }

  /** Vertical gradient through `stops` (array of colours) with ordered dithering. */
  function vGradient(ctx, x0, y0, w, h, stops) {
    const n = stops.length - 1;
    for (let y = 0; y < h; y++) {
      const f = (y / Math.max(1, h - 1)) * n;
      const i = Math.min(n - 1, Math.floor(f));
      const t = f - i;
      for (let x = 0; x < w; x++) {
        px(ctx, x0 + x, y0 + y, dither(x0 + x, y0 + y, t, stops[i], stops[i + 1]));
      }
    }
  }

  /** Soft circular glow made of dithered rings, drawn only where `mask` allows. */
  function glow(ctx, cx, cy, radius, colors, mask, squash = 1) {
    const n = colors.length;
    for (let y = Math.floor(cy - radius); y <= cy + radius; y++) {
      for (let x = Math.floor(cx - radius); x <= cx + radius; x++) {
        if (mask && !mask(x, y)) continue;
        const d = Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) / squash) / radius;
        if (d >= 1) continue;
        const f = (1 - d) * n; // 0 at the rim, n at the centre
        const i = Math.floor(f);
        const t = f - i;
        if (i === 0) {
          if ((BAYER4[y & 3][x & 3] + 0.5) / 16 < t) px(ctx, x, y, colors[0]);
        } else {
          px(ctx, x, y, dither(x, y, t, colors[i - 1], colors[Math.min(i, n - 1)]));
        }
      }
    }
  }

  // ---------------------------------------------------------------- sprites
  /**
   * A sprite from an ASCII map. `.` and space are transparent; every other
   * character is looked up in `pal`.
   */
  function sprite(rows, pal) {
    const w = rows[0].length;
    rows.forEach((r, i) => {
      if (r.length !== w) throw new Error(`sprite row ${i} is ${r.length} wide, expected ${w}`);
      [...r].forEach((ch) => {
        if (ch !== '.' && ch !== ' ' && !(ch in pal)) throw new Error(`no colour for '${ch}'`);
      });
    });
    const data = rows.map((r) => [...r].map((ch) => (ch === '.' || ch === ' ' ? null : pal[ch])));
    return { w, h: rows.length, data };
  }

  /**
   * A shaded sprite from an inside-test: pixels touching the outside on the top
   * or left get the light shade, on the bottom or right the dark shade, and a
   * one-pixel outline is added around the shape (so the sprite grows by 2).
   */
  function bevel(w, h, inside, col) {
    const ins = (x, y) => x >= 0 && y >= 0 && x < w && y < h && inside(x, y);
    const data = [];
    for (let y = -1; y <= h; y++) {
      const row = [];
      for (let x = -1; x <= w; x++) {
        let c = null;
        if (ins(x, y)) {
          if (!ins(x, y - 1) || !ins(x - 1, y)) c = col.light || col.fill;
          else if (!ins(x, y + 1) || !ins(x + 1, y)) c = col.dark || col.fill;
          else c = col.fill;
          if (col.paint) c = col.paint(x, y, c) || c;
        } else if (col.outline && (ins(x - 1, y) || ins(x + 1, y) || ins(x, y - 1) || ins(x, y + 1))) {
          c = col.outline;
        }
        row.push(c);
      }
      data.push(row);
    }
    return { w: w + 2, h: h + 2, data };
  }

  /** Shaded sprite from a mask drawn with `#` (inside) and `.` (outside). */
  function mask(rows, col) {
    const w = rows[0].length;
    return bevel(w, rows.length, (x, y) => rows[y][x] === '#', col);
  }

  function draw(ctx, spr, x, y, opts = {}) {
    for (let j = 0; j < spr.h; j++) {
      for (let i = 0; i < spr.w; i++) {
        const c = spr.data[j][opts.flip ? spr.w - 1 - i : i];
        if (c) px(ctx, x + i, y + j, opts.tint || c);
      }
    }
  }

  /** Stacks sprites into one: each part is [sprite, x, y]; later parts sit on top. */
  function compose(w, h, parts) {
    const data = Array.from({ length: h }, () => Array(w).fill(null));
    parts.forEach(([spr, ox, oy]) => spr.data.forEach((row, j) => row.forEach((c, i) => {
      const X = ox + i, Y = oy + j;
      if (c && X >= 0 && Y >= 0 && X < w && Y < h) data[Y][X] = c;
    })));
    return { w, h, data };
  }

  /** Adds a one-pixel outline around every opaque pixel (the sprite grows by 2). */
  function outline(spr, color = C.ink) {
    const at = (x, y) => (x >= 0 && y >= 0 && x < spr.w && y < spr.h ? spr.data[y][x] : null);
    const data = [];
    for (let y = -1; y <= spr.h; y++) {
      const row = [];
      for (let x = -1; x <= spr.w; x++) {
        const c = at(x, y);
        row.push(c || (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? color : null));
      }
      data.push(row);
    }
    return { w: spr.w + 2, h: spr.h + 2, data };
  }

  /** Draws a sprite onto its own canvas, scaled by `s`. */
  function spriteCanvas(spr, s) {
    const c = canvas(spr.w, spr.h);
    draw(c.getContext('2d'), spr, 0, 0);
    return scaled(c, s);
  }

  // ------------------------------------------------------------- textures
  /** The mod's own textures, relative to the pages in branding/src. */
  const TEX = '../../common/src/main/resources/assets/pingot_mod/textures/';

  /**
   * Loads one of the mod's textures (e.g. 'item/pingot') as a sprite.
   * Needs Chromium started with --allow-file-access-from-files (render.js does).
   */
  function texture(name) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const c = canvas(img.width, img.height);
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const d = ctx.getImageData(0, 0, img.width, img.height).data;
        const data = [];
        for (let y = 0; y < img.height; y++) {
          const row = [];
          for (let x = 0; x < img.width; x++) {
            const i = (y * img.width + x) * 4;
            row.push(d[i + 3] < 128 ? null : '#' + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join(''));
          }
          data.push(row);
        }
        resolve({ w: img.width, h: img.height, data });
      };
      img.onerror = () => reject(new Error('missing texture ' + name));
      img.src = TEX + name + '.png';
    });
  }

  /** Loads several textures at once: resolves to { name: sprite }. */
  function textures(names) {
    return Promise.all(names.map(texture)).then((list) => Object.fromEntries(names.map((n, i) => [n, list[i]])));
  }

  // -------------------------------------------------------- sprite library
  const S = {};

  /**
   * A sprite from an ASCII map of materials: each character names a material
   * ({ fill, light, dark }). Pixels on the top or left edge of the shape get the
   * light shade, on the bottom or right edge the dark shade, and the shape gets
   * a one-pixel outline (so the sprite grows by 2). `flat` lists characters that
   * keep their fill colour wherever they are (for hand-placed details).
   */
  function shaded(rows, mats, opts = {}) {
    const h = rows.length, w = rows[0].length;
    rows.forEach((r, i) => { if (r.length !== w) throw new Error(`row ${i} is ${r.length} wide, expected ${w}`); });
    const at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h && rows[y][x] !== '.' ? rows[y][x] : null);
    const flat = opts.flat || '';
    const data = [];
    for (let y = -1; y <= h; y++) {
      const row = [];
      for (let x = -1; x <= w; x++) {
        const ch = at(x, y);
        let c = null;
        if (ch) {
          const m = mats[ch];
          if (!m) throw new Error(`no material for '${ch}'`);
          if (flat.includes(ch)) c = m.fill;
          else if (!at(x, y - 1) || !at(x - 1, y)) c = m.light || m.fill;
          else if (!at(x, y + 1) || !at(x + 1, y)) c = m.dark || m.fill;
          else c = m.fill;
        } else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) {
          c = opts.outline === undefined ? C.ink : opts.outline;
        }
        row.push(c);
      }
      data.push(row);
    }
    return { w: w + 2, h: h + 2, data };
  }

  // Raw and cooked colours for everything ingot shaped.
  const METAL = {
    raw: { pale: C.pinkPale, light: C.pinkLight, fill: C.pink, mid: C.pinkMid, dark: C.pinkDark, deep: C.pinkDeep },
    cooked: { pale: C.goldPale, light: C.goldLight, fill: C.gold, mid: C.goldMid, dark: C.goldDark, deep: C.goldDeep },
  };

  /**
   * The mascot: an ingot seen from the front, with a pig's ears, eyes and snout.
   * 26×19 before its outline.
   */
  S.pigIngot = (kind = 'raw', { shine = 0, sniff = 0, blink = false } = {}) => {
    const m = METAL[kind], W = 26, H = 19;
    const span = (y) => {
      if (y < 3) return null;
      if (y < 8) { const o = 7 - y; return [1 + o, W - 2 - o]; } // the top, narrower at the back
      return y < 13 ? [1, W - 2] : [0, W - 1];                                         // the front, flaring a little
    };
    const inside = (x, y) => { const s = span(y); return !!s && x >= s[0] && x <= s[1]; };
    const data = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => {
      if (!inside(x, y)) return null;
      const [a, b] = span(y);
      if (y < 8) {
        // The top catches the light, with a polished streak across it.
        // `shine` moves the streak to the right; it comes back in from the left.
        const k = (x + (y - 3) * 1.6 - shine + 36) % 36;
        if (k >= 9 && k < 12) return C.white;
        if (k >= 13.5 && k < 15) return C.white;
        return y === 3 || x === a ? m.pale : m.light;
      }
      if (y === 8) return m.pale;
      if (y >= H - 2) return y === H - 1 ? m.dark : m.mid;
      if (x >= b - 1) return m.dark;
      if (x >= b - 3) return m.mid;
      if (x === a) return m.light;
      return m.fill;
    }));
    const set = (x, y, c) => { data[y][x] = c; };
    // Floppy ears over the back corners.
    const ear = ['.##..', '####.', '#####', '.####', '..##.'];
    ear.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch !== '#') return;
      const lit = j === 0 || i === 0, low = j >= 3;
      set(2 + i, j, lit ? m.light : low ? m.dark : m.mid);
      set(W - 3 - i, j, lit ? m.fill : low ? m.dark : m.mid);
    }));
    // Eyes with a glint.
    [[5, 10], [18, 10]].forEach(([x, y]) => {
      for (let j = blink ? 2 : 0; j < 3; j++) for (let i = 0; i < 2; i++) set(x + i, y + j, C.ink);
      if (!blink) set(x, y, C.white);
    });
    // Rosy cheeks.
    [[3, 13], [4, 13], [20, 13], [21, 13]].forEach(([x, y]) => set(x, y, kind === 'raw' ? C.pinkMid : '#f0a45a'));
    // The snout.
    const snout = ['.########.', '##########', '##########', '##########', '.########.'];
    snout.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch === '#') set(8 + i, 11 + j - sniff, j === 0 ? m.pale : j === 4 ? m.dark : i > 8 ? m.mid : m.light);
    }));
    [[10, 12 - sniff], [14, 12 - sniff]].forEach(([x, y]) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) set(x + i, y + j, m.deep); });
    return outline({ w: W, h: H, data });
  };

  /** A small ingot in three-quarter view, raw or cooked. */
  S.ingot = (kind = 'raw') => {
    const m = METAL[kind];
    return shaded([
      '...TTWWTTTTT',
      '..LLWWLLLLLR',
      '.LLWWLLLLLRR',
      'EEEEEEEEERRR',
      'FFFFFFFFFRRR',
      'FFFFFFFFFRR.',
      'DDDDDDDDDR..',
    ], {
      T: { fill: m.pale }, L: { fill: m.light }, W: { fill: C.white }, E: { fill: m.pale }, F: { fill: m.fill },
      R: { fill: m.mid }, D: { fill: m.dark },
    }, { flat: 'TLWEFRD' });
  };

  /** A pig's face, looking at you. `happy` closes its eyes, `aside` turns them away and `sniff` lifts its snout. */
  S.pigFace = (opts = {}) => {
    const col = { fill: '#f2a3a6', light: '#ffc6c6', dark: '#d37b86', outline: C.ink };
    const head = bevel(11, 10, (x, y) => !((x === 0 || x === 10) && (y === 0 || y === 9)), col);
    const snout = bevel(6, 4, (x, y) => !((x === 0 || x === 5) && (y === 0 || y === 3)), {
      fill: '#ffb7ba', light: '#ffd9d6', dark: '#d37b86', outline: '#b05c6e',
      paint: (x, y) => ((x === 1 || x === 4) && (y === 1 || y === 2) ? '#863a57' : null),
    });
    const eye = sprite(['wk', 'kk'], { w: C.white, k: C.ink });
    const earL = sprite(['oooo.', 'olddo', 'olddo', '.oddo', '..oo.'], { o: C.ink, l: '#ffc6c6', d: '#d37b86' });
    const earR = { w: 5, h: 5, data: earL.data.map((r) => [...r].reverse()) };
    const away = sprite(['kw', 'kk'], { w: C.white, k: C.ink });
    const e = opts.happy ? sprite(['kk'], { k: C.ink }) : opts.aside ? away : eye, ey = opts.happy ? 7 : 6;
    return compose(15, 14, [[head, 1, 2], [earL, 0, 0], [earR, 10, 0], [e, 3, ey], [e, 10, ey], [snout, 3, opts.sniff ? 6 : 7]]);
  };

  /** A pig: a side-on body with its head turned to look at you. `nod` lowers its head and `wag` lifts its tail. */
  S.pig = (opts = {}) => {
    const col = { fill: '#f2a3a6', light: '#ffc6c6', dark: '#d37b86', outline: C.ink };
    const far = { fill: '#c96f7d', light: '#c96f7d', dark: '#b05c6e', outline: C.ink };
    const hoof = (x, y, c) => (y === 4 ? '#9a4a5d' : c);
    const legF = bevel(3, 5, () => true, { ...far, paint: hoof });
    const legN = bevel(3, 5, () => true, { ...col, paint: hoof });
    const body = bevel(18, 9, (x, y) => !((x === 0 || x === 17) && (y === 0 || y === 8)), {
      ...col, paint: (x, y, c) => (y >= 6 && c === col.fill ? '#e08e96' : null),
    });
    const tail = sprite(['.oo.', 'oppo', 'opoo', 'oppo', '.ooo'], { o: C.ink, p: '#f2a3a6' });
    return compose(32, 21, [
      [tail, 0, opts.wag ? 3 : 4], [legF, 7, 13], [legF, 20, 13], [body, 3, 5], [legN, 4, 14], [legN, 16, 14], [S.pigFace(opts), 17, opts.nod ? 1 : 0],
    ]);
  };

  /** A blast furnace: smooth stone in an iron frame, with a grille on top and a fire below. */
  S.blastFurnace = (lit = true) => {
    const n = 18, high = flicker();
    const fire = [[
      '..............',
      '......a.......',
      '..a..aba...a..',
      '.aba.abba.aba.',
      '.abbabccbabba.',
      'aabccbcdcbccba',
      'abccdccddccdcb',
    ], [
      '..............',
      '.......a......',
      '...a..aba.a...',
      '.a.ba.abbaaba.',
      '.abbabccbabba.',
      'abbccbcdcbccba',
      'abcdccddccdccb',
    ], [
      '.....a........',
      '..a..ba....a..',
      '.ab..bba..aba.',
      '.abaabcbaabba.',
      'aabbbccbbabbaa',
      'aabccbcdccccba',
      'abccdccddccdcb',
    ], [
      '..............',
      '.a..........a.',
      '.ba..aa....ab.',
      '.abaabbaa.aba.',
      'aabbabccbabbba',
      'abbccbcdcbccba',
      'abcdccddccdccb',
    ]][Math.floor(clock.at / 3) % 4];
    const F = { a: C.flame, b: C.flameHot, c: C.flameCore, d: C.white };
    return bevel(n, n + 1, () => true, {
      fill: C.s4, light: C.s6, dark: C.s2, outline: C.ink,
      paint: (x, y) => {
        const X = x - 2;
        if (y === 0) return C.s6;
        if (y <= 2) return (x + y) % 6 === 0 ? C.s5 : y === 1 ? C.s5 : C.s4;            // the lid
        if (y === 3) return C.s2;
        // the grille
        if (y >= 5 && y <= 7 && x >= 4 && x <= 13) {
          if (x === 4 || x === 13 || y === 5) return C.s1;
          return x % 2 === 0 ? C.s2 : lit ? ((y === 7 && high >= 0) || high > 0 ? C.flameHot : C.flame) : C.s1;
        }
        // the mouth
        if (y >= 10 && y <= 17 && x >= 2 && x <= 15) {
          if (y === 10) return x === 2 || x === 15 ? C.s3 : C.s1;
          const ch = fire[y - 11][X];
          if (lit && ch !== '.') return F[ch];
          return lit ? '#4a1a22' : C.s1;
        }
        // iron bands down the sides, with rivets
        if (x === 1 || x === 16) return y === 5 || y === 9 || y === 14 ? C.s6 : C.s3;
        return (x * 5 + y * 3) % 13 === 0 ? C.s3 : null;
      },
    });
  };

  /** A blast furnace small enough for a header. */
  S.blastFurnaceSmall = () => sprite([
    'oooooooooooooo',
    'owwwwwwwwwwwwo',
    'ossssssssssmmo',
    'oddddddddddddo',
    'osmkkkkkkkkmdo',
    'osmkfkfkfkkmdo',
    'osmmmmmmmmmmdo',
    'osmkkkkkkkkmdo',
    ...[
      ['kkakkakk', 'kabaabab', 'abcbbcba', 'bccbccbb'],
      ['kkkakkka', 'kaabakab', 'abbcabcb', 'bcbccbcb'],
      ['kakkkakk', 'abakabba', 'bcbabbcb', 'bccbcccb'],
      ['kkakkkkk', 'kabbkaba', 'abcbabcb', 'bbccbccb'],
    ][Math.floor(clock.at / 3) % 4].map((fire) => `osm${fire}mdo`),
    'oddddddddddddo',
    'oooooooooooooo',
  ], { o: C.ink, w: C.s6, s: C.s5, m: C.s4, d: C.s2, k: '#3a1420', f: C.flame, a: C.flame, b: C.flameHot, c: C.flameCore });

  /** A plain furnace: cobbles around an arched mouth. */
  S.furnace = () => bevel(16, 16, () => true, {
    fill: C.s4, light: C.s5, dark: C.s2, outline: C.ink,
    paint: (x, y, c) => {
      if (y >= 9 && x >= 3 && x <= 12 && !(y === 9 && (x === 3 || x === 12))) {
        if (y === 9 || x === 3 || x === 12) return C.s1;
        const k = y - 10 - ((x * 7 + Math.floor(clock.at / 4)) % 3);
        return k >= 3 ? C.flameCore : k >= 2 ? C.flameHot : k >= 1 ? C.flame : '#4a1a22';
      }
      if (y >= 3 && y <= 5 && x >= 4 && x <= 11) return y === 3 ? C.s1 : C.s2;
      const row = Math.floor(y / 3), off = (row % 2) * 2;
      if (c !== C.s4) return null;
      return y % 3 === 2 || (x + off) % 5 === 4 ? C.s3 : null;
    },
  });

  /** A raw or cooked porkchop: a round of meat with a strip of fat and a bone. */
  S.porkchop = (cooked = false) => {
    const m = cooked
      ? { M: { fill: '#c07a48', light: '#dc9d62', dark: '#8d5230' }, F: { fill: '#efcf9a', light: '#fff0c8', dark: '#cfa468' }, s: { fill: '#8d5230' } }
      : { M: { fill: '#f08b92', light: '#ffb3b3', dark: '#cf6377' }, F: { fill: '#ffe1da', light: C.white, dark: '#eebcbc' }, s: { fill: '#f7a9ab' } };
    return shaded([
      '.....FFFFF....',
      '...FFMMMMFF...',
      '..FMMMMMMMMF..',
      '.FMMMsMMMMMMF.',
      '.FMMsMMMMsMMF.',
      'FMMMMMMMsMMMMF',
      'FMMMMsMMMMMMMF',
      'FMMMsMMMMMMMF.',
      '.FMMMMMMsMMF..',
      '.FFMMMMsMMF...',
      '..BBFMMMFF....',
      '.BBBBFFF......',
      'BBBB..........',
      '.BB...........',
    ], { ...m, B: { fill: C.cream, light: C.white, dark: C.creamDark } }, { flat: 's' });
  };

  /** A drumstick for the hunger bar: full, half or empty. */
  S.drumstick = (level = 2) => {
    const full = ['...mm..', '..mllm.', '.mlmmmm', '.mmmmdm', '.bmmdm.', 'wb.....', 'ww.....'];
    const pal = { m: '#c9793f', l: '#f0b277', d: '#8f4d2a', b: C.creamDim, w: C.cream };
    const data = full.map((row) => [...row].map((ch, i) => {
      if (ch === '.') return null;
      return level === 2 || (level === 1 && i >= 3) ? pal[ch] : C.p1;
    }));
    return outline({ w: 7, h: 7, data });
  };

  const BITES = [[10, 3, 3.4], [7, 1, 3.6], [6, 5, 4.6]];

  /** A bigger drumstick, for the section headers, with 0 to 3 `bites` taken out of it. */
  S.drumstickBig = (bites = 0) => shaded([
    '......mmmm..',
    '....mmmmmmm.',
    '...mmmmmmmmm',
    '..mmmhmmmmmm',
    '..mmhmmmmmmm',
    '..mmmmmmmmmm',
    '..mmmmmmmmm.',
    '...mmmmmmm..',
    '..bbmmmm....',
    '.bbb........',
    'bbb.........',
    '.bb.........',
  ].map((row, y) => [...row].map((ch, x) => (
    'mh'.includes(ch) && BITES.slice(0, bites).some(([a, b, r]) => Math.hypot(x - a, y - b) < r) ? '.' : ch)).join('')),
  { m: { fill: '#c9793f', light: '#f0b277', dark: '#8f4d2a' }, h: { fill: '#ffd9a8' }, b: { fill: C.cream, light: C.white, dark: C.creamDark } }, { flat: 'h' });

  /** The flames of the campfire, licking up in four steps. */
  const FLAMES = [[
    '.......a.........',
    '......aba........',
    '.....abba..a.....',
    '.....abcba.ab....',
    '....abccba.aba...',
    '...abcdccbaabba..',
    '...abcddcccbcba..',
    '..abccdddcccba...',
    '..abcdddddccba...',
    '...abcddddcba....',
  ], [
    '.................',
    '.......aa........',
    '......aba..a.....',
    '.....abbba.a.....',
    '....abcccbaba....',
    '...abccdcbabba...',
    '...abcddccbbcba..',
    '..abccdddcccba...',
    '..abcdddddccba...',
    '...abcddddcba....',
  ], [
    '........a........',
    '.......ba........',
    '......abba.......',
    '..a..abccb.......',
    '..ba.abccba.a....',
    '..abbbcdccbaba...',
    '...abcddcccbba...',
    '..abccddddccba...',
    '..abccddddccba...',
    '...abcddddcba....',
  ], [
    '......a..........',
    '.....ab..........',
    '.....abba........',
    '....abcbaa.a.....',
    '....abccba.ba....',
    '...abccccbabba...',
    '...abcddccbcbba..',
    '..abccdddcccba...',
    '..abcdddddcba....',
    '...abcddddcba....',
  ]];

  /** A campfire: crossed logs with a crackling fire. */
  S.campfire = () => sprite([
    ...FLAMES[Math.floor(clock.at / 3) % 4],
    '..LlabcccbaLLl...',
    '.oLLlLabbaLLl.o..',
    'oSoWWwLlLLlwWWoSo',
    'oSsoWWWwwWWWWosSo',
    '.ooooooooooooooo.',
  ], {
    a: C.flame, b: C.flameHot, c: C.flameCore, d: C.white,
    L: C.wood, l: C.woodLight, W: C.woodDark, w: C.woodDeep, S: C.s4, s: C.s3, o: C.ink,
  });

  S.star = () => mask([
    '....#....',
    '....#....',
    '...###...',
    '..#####..',
    '#########',
    '..#####..',
    '...###...',
    '....#....',
    '....#....',
  ], { fill: C.gold, light: C.goldLight, dark: C.goldMid, outline: C.ink });

  S.sparkle = (color = C.pinkLight, core = C.white) => sprite([
    '..b..',
    '..b..',
    'bbcbb',
    '..b..',
    '..b..',
  ], { b: color, c: core });

  S.arrow = () => mask([
    '..#####..',
    '..#####..',
    '..#####..',
    '..#####..',
    '#########',
    '.#######.',
    '..#####..',
    '...###...',
    '....#....',
  ], { fill: C.pink, light: C.pinkLight, dark: C.pinkDark, outline: C.ink });

  S.tray = () => mask([
    '#.........#',
    '#.........#',
    '###########',
  ], { fill: C.cream, light: C.white, dark: C.creamDark, outline: C.ink });

  /** A small right-pointing arrow for diagrams. */
  S.next = () => mask([
    '....#...',
    '....##..',
    '#######.',
    '########',
    '#######.',
    '....##..',
    '....#...',
  ], { fill: C.cream, light: C.white, dark: C.creamDark, outline: C.ink });

  /** A calendar page with a tick: supported for the long term. `ticked` is how many columns of the tick are drawn. */
  S.calendar = (ticked = 8) => sprite([
    '..oo....oo...',
    '.oooooooooooo',
    'oprrrrrrrrrdo',
    'orrrrrrrrrrdo',
    'oooooooooooo.',
    'owwwwwwwwwco.',
    'owwwwwwwgwco.',
    'owwwwwwggwco.',
    'owgwwwggwwco.',
    'owggwggwwwco.',
    'owwgggwwwwco.',
    'owwwgwwwwwco.',
    'occcccccccco.',
    '.oooooooooo..',
  ].map((r) => [...r.slice(0, 13)].map((ch, x) => (ch === 'g' && x - 2 >= ticked ? 'w' : ch)).join('')), { o: C.ink, p: C.pinkLight, r: C.pinkMid, d: C.pinkDark, w: C.cream, c: C.creamDim, g: C.leaf });

  S.question = () => mask([
    '.#####.',
    '###.###',
    '##...##',
    '....###',
    '...###.',
    '..###..',
    '..##...',
    '.......',
    '..##...',
    '..##...',
  ], { fill: C.cream, light: C.white, dark: C.creamDark, outline: C.ink });

  S.gear = (d = 13) => {
    const c = d / 2;
    const inside = (x, y) => {
      const dx = x + 0.5 - c, dy = y + 0.5 - c;
      const r = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx) + Math.PI / 8;
      const tooth = ((a / (Math.PI / 4)) % 1 + 1) % 1 < 0.5;
      if (r < d * 0.16) return false;
      return r <= d * 0.36 || (r <= d * 0.5 && tooth);
    };
    return bevel(d, d, inside, { fill: C.pink, light: C.pinkLight, dark: C.pinkDark, outline: C.ink });
  };

  S.bubble = (typed = 3) => {
    const inside = (x, y) => {
      const X = x + 0.5, Y = y + 0.5;
      const inRect = (X >= 1 && X <= 14 && Y >= 0 && Y <= 9) && !(
        (X < 2 && Y < 1) || (X > 13 && Y < 1) || (X < 2 && Y > 8) || (X > 13 && Y > 8));
      const tail = Y > 9 && Y <= 12 && X >= 3 && X <= 3 + (12 - Y) * 1.4 + 0.5;
      return inRect || tail;
    };
    const dots = [[4, 4], [5, 4], [4, 5], [5, 5], [7, 4], [8, 4], [7, 5], [8, 5], [10, 4], [11, 4], [10, 5], [11, 5]].slice(0, typed * 4);
    return bevel(15, 12, inside, {
      fill: C.cream, light: C.white, dark: C.creamDark, outline: C.ink,
      paint: (x, y) => (dots.some(([a, b]) => a === x && b === y) ? C.p3 : null),
    });
  };

  S.hammer = () => {
    const head = mask([
      '.##########.',
      '############',
      '############',
      '.##########.',
    ], { fill: C.s5, light: C.s6, dark: C.s3, outline: C.ink });
    const handle = mask(['##', '##', '##', '##', '##', '##', '##', '##'],
      { fill: C.wood, light: C.woodLight, dark: C.woodDark, outline: C.ink });
    return compose(head.w, head.h + handle.h - 1, [[handle, 5, head.h - 1], [head, 0, 0]]);
  };

  // ------------------------------------------------------------- movement
  /** Where the loop is: frame `at` of `frames`. `show` sets it and everything that moves reads it. A PNG is frame 0. */
  const clock = { at: 0, frames: 24 };

  /** A sine wave from -1 to 1 that fits `times` whole periods into 24 frames. It is 0 on the first frame. */
  function sway(times = 1) {
    return Math.sin(2 * Math.PI * clock.at * times / 24);
  }

  /** How far (0..1) something is on its way that starts over `times` times per loop. It is `phase` on the first frame. */
  function loop(times = 1, phase = 0) {
    return ((clock.at * times / clock.frames + phase) % 1 + 1) % 1;
  }

  /** How far (0..1) something is that happens once per loop, from `start` and for `length` (both parts of the loop). */
  function during(start, length) {
    return Math.max(0, Math.min(1, (loop() - start) / length));
  }

  /** A flame that breathes: -1 low, 0 as on the PNG, 1 high. */
  function flicker() {
    return Math.round(0.9 * sway() + 0.9 * sway(3));
  }

  const HEAT = ['#4a1a22', '#8a2a2a', C.ember, C.flame, C.flameHot];

  /** The colour of a glowing coal at (x, y), `color` on the PNG. Each one brightens and dims at its own time. */
  function coal(color, x, y) {
    const start = x * 1.7 + y * 2.9, heat = Math.round(0.7 * (Math.sin(2 * Math.PI * loop() + start) - Math.sin(start)));
    return HEAT[Math.max(0, Math.min(4, HEAT.indexOf(color) + heat))];
  }

  /** A shine that sweeps over a sprite once per loop, from the top left. `t` is how far it is. */
  function glint(spr, t = loop(), color = '#ffffff', keep = C.ink) {
    const at = Math.round(t * (spr.w + spr.h + 6)) - 3;
    return { w: spr.w, h: spr.h, data: spr.data.map((row, y) => row.map((c, x) => (
      c && c !== keep && at > 0 && x + y >= at && x + y < at + 3 ? mix(c, color, x + y === at + 1 ? 0.6 : 0.3) : c))) };
  }

  /**
   * Sparks above a fire, one per [x, y, colour] on the first frame. They rise from `base` to `top`, where they burn
   * out, `times` times per loop.
   */
  function sparks(ctx, list, base, top, times = 1, mask = () => true) {
    list.forEach(([x, y, color], i) => {
      const t = loop(times, (base - y) / (base - top)), Y = base - Math.round(t * (base - top));
      const X = x + Math.round(1.2 * (Math.sin(2 * Math.PI * loop(2) + i) - Math.sin(i)));
      if (mask(X, Y)) px(ctx, X, Y, clock.at > 0 && t > 0.85 ? C.ember : color);
    });
  }

  /** Paints the art `scale` times as big into `into`, and lets the renderer ask for every other frame of the loop. */
  function show(w, h, scale, paint, frames = 1, into = document.getElementById('art')) {
    const big = canvas(w * scale, h * scale), out = big.getContext('2d');
    out.imageSmoothingEnabled = false;
    into.prepend(big);
    global.FRAMES = frames;
    global.renderFrame = (at) => {
      clock.at = at;
      clock.frames = frames;
      const art = canvas(w, h);
      paint(art.getContext('2d', { willReadFrequently: true }));
      out.clearRect(0, 0, big.width, big.height);
      out.drawImage(art, 0, 0, big.width, big.height);
    };
    global.renderFrame(0);
    ready();
  }

  // ------------------------------------------------------------- scenery
  /** Blocky heightmap: steps of random width, flat across `flats` ([x0, x1, y]). */
  function heights(w, seed, base, spread, step, flats = []) {
    const rand = rng(seed), h = [];
    let cur = base, run = 0;
    for (let x = 0; x < w; x++) {
      const flat = flats.find(([a, b]) => x >= a && x <= b);
      if (flat) { cur = flat[2]; run = 0; } else if (run-- <= 0) {
        cur = Math.max(base - spread, Math.min(base + spread, cur + Math.round((rand() - 0.5) * 2 * step)));
        run = 2 + Math.floor(rand() * 6);
      }
      h.push(cur);
    }
    return h;
  }

  /**
   * A tree: a trunk under a lumpy crown made of three overlapping blobs, lit
   * from the top left. `wind` moves the crown that many pixels to the right.
   */
  function tree(ctx, x, ground, h, col, seed = 1, wind = 0) {
    const rand = rng(seed);
    const r = Math.max(3, Math.round(h * 0.6));
    const cy = ground - h - r + 2;
    for (let j = 0; j < h; j++) px(ctx, x, ground - j - 1, col.trunk);
    if (h > 5) for (let j = 0; j < h - 2; j++) px(ctx, x + 1, ground - j - 1, col.trunkDark || col.trunk);
    const blobs = [[0, -r * 0.25, r], [-r * 0.65, r * 0.25, r * 0.72], [r * 0.7, r * 0.2, r * 0.75]];
    const inCrown = (i, j) => blobs.some(([bx, by, br]) => Math.hypot(i + 0.5 - bx, j + 0.5 - by) <= br);
    for (let j = -r * 1.4; j <= r * 1.2; j++) {
      for (let i = -r * 1.6; i <= r * 1.6; i++) {
        const I = Math.round(i), J = Math.round(j);
        if (!inCrown(I, J)) continue;
        const edge = !inCrown(I, J - 1) || !inCrown(I - 1, J) || !inCrown(I + 1, J) || !inCrown(I, J + 1);
        if (edge && rand() < 0.25) continue;
        let c = col.leaf;
        if (col.leafLight && (!inCrown(I, J - 1) || !inCrown(I - 1, J)) && I < r * 0.5) c = col.leafLight;
        else if (col.leafDark && (!inCrown(I, J + 1) || !inCrown(I + 1, J) || J > r * 0.55)) c = col.leafDark;
        px(ctx, x + I + wind, cy + J, c);
      }
    }
  }

  /**
   * Rock texture: sprinkles darker and lighter specks over whatever is there,
   * where `mask` allows. `cols` are [dark, light].
   */
  function grain(ctx, x0, y0, w, h, seed, density, cols, mask) {
    const rand = rng(seed);
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        const r = rand();
        if (r >= density || (mask && !mask(x, y))) continue;
        px(ctx, x, y, r < density * 0.6 ? cols[0] : cols[1]);
      }
    }
  }


  /** Rounded-rectangle frame: clears the corners and draws a 1px outline. */
  function frame(ctx, w, h, r, outlineColor, inner) {
    const inside = (x, y) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return false;
      const cx = x < r ? r : x >= w - r ? w - r : x + 0.5;
      const cy = y < r ? r : y >= h - r ? h - r : y + 0.5;
      return Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r;
    };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!inside(x, y)) ctx.clearRect(x, y, 1, 1);
        else if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) px(ctx, x, y, outlineColor);
        else if (inner && (!inside(x, y - 2) || !inside(x - 2, y) || !inside(x + 2, y))) px(ctx, x, y, inner);
      }
    }
    return inside;
  }

  /** A brick wall: `cols` are { face, light, dark, joint }, drawn where `mask` allows. */
  function bricks(ctx, x0, y0, w, h, cols, mask, opts = {}) {
    const bw = opts.w || 12, bh = opts.h || 5, rand = rng(opts.seed || 5);
    const odd = new Map();
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        if (mask && !mask(x, y)) continue;
        const row = Math.floor(y / bh), X = x + (row % 2) * Math.floor(bw / 2), col = Math.floor(X / bw);
        const key = row + ',' + col;
        if (!odd.has(key)) odd.set(key, rand());
        const c = typeof cols === 'function' ? cols(x, y) : cols;
        const j = y % bh === bh - 1 || X % bw === bw - 1;
        if (j) px(ctx, x, y, c.joint);
        else if (y % bh === 0 && odd.get(key) < 0.35) px(ctx, x, y, c.light);
        else if (odd.get(key) > 0.8) px(ctx, x, y, c.dark);
      }
    }
  }

  /** The stone floor of the smithy: a lit edge over darker slabs. `lit(x)` is 0..1. */
  function floor(ctx, w, y0, h, mask, lit = () => 0) {
    for (let x = 0; x < w; x++) {
      for (let y = y0; y < h; y++) {
        if (mask && !mask(x, y)) continue;
        const j = y - y0;
        let c = j === 0 ? C.f5 : j === 1 ? C.f4 : j < 4 ? C.f3 : C.f2;
        if (j > 1 && (x + (j > 4 ? 9 : 0)) % 19 === 0) c = C.f1;
        if (j === 4) c = C.f1;
        if (j < 2) c = dither(x, y, lit(x) * (j ? 0.7 : 1), c, j ? '#9a5a4a' : '#f0a068');
        px(ctx, x, y, c);
      }
    }
  }

  /** The icon moves in icon.gif: this many frames, then it starts over. The first frame is icon.png. */
  const ICON_FRAMES = 24;

  /** A sparkle that shrinks to its core and grows back. It is full on the first frame. */
  function twinkle(ctx, spr, x, y, f, times = 1) {
    const reach = Math.round(1 + 1.4 * Math.cos(2 * Math.PI * f * times / ICON_FRAMES));
    const m = (spr.w - 1) / 2;
    for (let j = 0; j < spr.h; j++) for (let i = 0; i < spr.w; i++) {
      if (Math.hypot(i - m, j - m) <= reach) px(ctx, x + i, y + j, spr.data[j][i]);
    }
  }

  /** The 32×32 mod icon: the pig ingot, glowing from the forge, on a bevelled plum tile. */
  function icon(f = 0) {
    const W = 32, H = 32;
    const art = canvas(W, H);
    const c = art.getContext('2d', { willReadFrequently: true });
    rect(c, 0, 0, W, H, C.p2);
    const inside = frame(c, W, H, 3, C.ink, null);
    const inner = (x, y) => inside(x, y) && x > 0 && y > 0 && x < W - 1 && y < H - 1;
    vGradient(c, 1, 1, W - 2, H - 2, [C.p2, C.p3, C.p4]);
    bricks(c, 1, 1, W - 2, H - 2, { light: C.p5, dark: C.p2, joint: C.p1 }, inner, { w: 10, h: 5, seed: 8 });
    glow(c, 16, 16, 20 + Math.sin(2 * Math.PI * f / ICON_FRAMES), [C.p4, C.p5, C.p6, '#b8566a', '#e0774a', '#ffa85a', '#ffc878'], inner);
    const pig = S.pigIngot('raw', {
      shine: f * 36 / ICON_FRAMES, sniff: [4, 5, 8, 9].includes(f) ? 1 : 0, blink: f > 14 && f < 18,
    });
    // Sparks from the forge, rising behind it.
    [[5, 5, C.flameHot, 0.5], [9, 3, C.flame, 0.7], [20, 4, C.flameHot, 0.6], [3, 9, C.flame, 0.25]].forEach(([x, y, col, start], i) => {
      const t = (f / ICON_FRAMES + start) % 1, sway = Math.round(1.4 * (Math.sin(7 * t + i) - Math.sin(7 * start + i)));
      px(c, x + sway, y - Math.round(12 * (t - start)), t > 0.85 ? '#b8566a' : col);
    });
    // Its shadow, then the ingot itself.
    for (let x = 4; x < 29; x++) if (inner(x, 28)) { px(c, x, 28, C.p1); if (x > 5 && x < 27) px(c, x, 29, C.p1); }
    draw(c, pig, 2, 7);
    twinkle(c, S.sparkle(C.pinkPale), 24, 2, f);
    frame(c, W, H, 3, C.ink, null);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!inner(x, y)) continue;
      const tl = !inner(x - 1, y) || !inner(x, y - 1), br = !inner(x + 1, y) || !inner(x, y + 1);
      if (tl && !br) px(c, x, y, C.p7);
      else if (br && !tl) px(c, x, y, C.p1);
    }
    return art;
  }

  /** Marks the page as finished once fonts are loaded (the renderer waits on this). */
  function ready() {
    document.fonts.ready.then(() => requestAnimationFrame(() => { document.body.dataset.ready = '1'; }));
  }

  function param(name, fallback) {
    const v = new URLSearchParams(location.search).get(name);
    return v === null ? fallback : v;
  }

  global.PX = {
    C, rng, canvas, px, rect, scaled, shade, mix, dither, vGradient, glow, sprite, bevel, mask, draw, compose,
    outline, shaded, spriteCanvas, texture, textures, S, heights, tree, grain, bricks, floor, frame, icon, twinkle,
    clock, sway, loop, during, flicker, coal, glint, sparks, show, ready, param,
  };
})(window);
