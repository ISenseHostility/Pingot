<img src="logo.gif" alt="Pingot" width="520">

# Branding

The logo, banner, diagrams, section headers and badges for Pingot. They are all
drawn in code, from the HTML pages in [`src/`](src), and rendered to GIF and PNG
with Chromium, so they stay crisp and can be re-rendered when something changes.

## Assets

| File | Size | Used for |
| --- | --- | --- |
| [`icon.gif`](icon.gif) | 512 × 512 | Project avatar on CurseForge |
| [`logo.gif`](logo.gif) | 776 × 300 | Icon and wordmark, transparent background |
| [`banner.gif`](banner.gif) | 1600 × 512 | Hero banner at the top of the README and the CurseForge page |
| [`recipes.gif`](recipes.gif) | 1600 × 384 | From porkchop to Cooked Pingot in five steps |
| [`shortcut.gif`](shortcut.gif) | 1600 × 384 | From cooked porkchop to Cooked Pingot |
| [`food-value.gif`](food-value.gif) | 1600 × 544 | Hunger and saturation compared with porkchops |
| [`footer.gif`](footer.gif) | 1600 × 208 | Closing banner |
| [`headers/`](headers) | 1600 × 160 | Section headers |
| [`badges/`](badges) | 80 px high | Download, loader, version, dependency and license badges. Show them at `height="40"` |
| [`items/`](items) | 64 × 64 | The in-game textures at 4×, for the tables. Show them at 32 px |
| [`../common/src/main/resources/pingot.png`](../common/src/main/resources/pingot.png) | 256 × 256 | The in-game mod icon (mod list, Mod Menu) |

The full-width images share the same width, so they line up when shown at 100%.
The badges are rendered at twice their display size so they stay sharp on
high-density screens.

Every GIF has a PNG of the same name next to it: its first frame, for places
that don't show GIFs. Don't delete those, because older versions of the
CurseForge page load them.

## Where they're used

- [`README.md`](../README.md) uses relative paths.
- [`curseforge.html`](../curseforge.html) (pasted into CurseForge's description
  editor in source mode) loads the images from
  `https://raw.githubusercontent.com/ISenseHostility/Pingot/HEAD/branding/…`
  (`HEAD` is the repository's default branch), so they only show up once this
  folder is on the default branch.

## Rendering

```bash
cd branding
npm install
npx playwright install chromium
npm run render              # everything
npm run render -- headers/  # only outputs whose path contains "headers/"
npm run render -- .gif      # only what moves
npm run render -- sprites   # a preview sheet of every sprite, in build/
```

[`render.js`](render.js) lists every output: to add a section header, add a line
to its `headers` list and run the render again. The diagrams and item icons read
the mod's own textures from `common/src/main/resources`, so they follow along
when a texture changes.

| Source | What it draws |
| --- | --- |
| [`src/lib/pixel.js`](src/lib/pixel.js) | Palette, sprites and helpers for movement, dithered gradients, glows and frames. The 32 × 32 mod icon is `PX.icon()` |
| [`src/lib/base.css`](src/lib/base.css) | Fonts, the wordmark styles and chips |
| [`src/icon.html`](src/icon.html) | The mod icon, `?scale=` sets the size |
| [`src/logo.html`](src/logo.html) | Icon and wordmark |
| [`src/banner.html`](src/banner.html) | The hero banner (a 200 × 64 pixel scene at 8×) |
| [`src/recipes.html`](src/recipes.html) | Both recipe diagrams, `?row=steps` or `?row=shortcut` |
| [`src/food-value.html`](src/food-value.html) | The hunger and saturation chart |
| [`src/header.html`](src/header.html) | Section headers |
| [`src/badge.html`](src/badge.html) | Badges |
| [`src/item.html`](src/item.html) | Item icons |
| [`src/footer.html`](src/footer.html) | The closing banner |
| [`src/sprites.html`](src/sprites.html) | The sprite preview sheet |

## Movement

A page that moves hands its drawing to `show` in [`pixel.js`](src/lib/pixel.js),
which draws one frame at a time. `clock` holds the current frame, and everything
that moves reads it, mostly through `sway`, `loop`, `during` and `flicker`. A
frame takes 80 ms.

- The first frame has to be the picture without any movement, because it's also
  the PNG.
- Use a multiple of 24 frames, so that everything is back in its place at the end
  of the loop.
- To add movement to a page, list it with `moving` in [`render.js`](render.js).

## Fonts

The fonts in [`src/fonts/`](src/fonts) are licensed under the
[SIL Open Font License](src/fonts/OFL.txt).
