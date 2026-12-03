# Brand v2 (stand-in logo files): Greenwood Hills School

Built by `scripts/build-brand-greenwood.py` from the crest on the school's website (`favicon.png`, transparent
PNG). Replace them with the school's vector file when it arrives. Keep the file names so nothing else changes
(`uad*.svg` now hold the "GHS" monogram).

## Colours

| Name | Hex |
|---|---|
| Crest green | `#0f5a2a` |
| Crest yellow | `#f2e205` |
| Wordmark | `#223428` |

The site's UI colours are unchanged from the template (`brandV2.colors`).

## Files

| File | What |
|---|---|
| `mark.svg` | Crest, full colour |
| `mark-mono.svg` | Crest silhouette, one colour (for CSS masks) |
| `lockup-horizontal.svg` and `-tagline`, `-light` | Crest left, wordmark right (Cinzel) |
| `lockup-stacked.svg` and `-tagline`, `-light` | Crest above wordmark |
| `uad.svg`, `uad-light.svg` | "GHS" over the crest |
| `*@2x.png`, `icon.png` | Transparent PNG fallbacks (2x, and 512 px icon) |

Each SVG keeps the viewBox of the file it replaced and embeds a 2x PNG (an SVG loaded through `<img>` cannot load
an external image). `-light` files have white text for dark backgrounds.
