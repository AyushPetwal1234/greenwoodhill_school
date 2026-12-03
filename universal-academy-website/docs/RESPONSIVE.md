# Responsive and performance notes · UA demo

Audited 2 Nov 2026 with the `responsive` skill's scanner (headless Chrome) on `/`, `/a`, `/b`, `/c`.

## Matrix
- Widths: 2560 · 1920 · 1536 · 1440 · 1280 · 1097 · 1024 · 960 · 820 · 768 · 430 · 390 · 360 · 320
  (320 = 400% browser zoom of 1280, WCAG 1.4.10 reflow; 1097/1280/1536 = a 1920 screen at 175/150/125%).
- Two passes: `reducedMotion` + scroll-through (every section visible, non-pinned layouts), and motion on
  at desktop widths (pinned GSAP scenes: A's summit trail, front-office wall, gallery zoom, B's episode row,
  C's stacked chapters).
- Re-run: `node ~/.claude/skills/responsive/scripts/scan-web.mjs scripts/responsive/scan.json`
  and `scripts/responsive/scan-motion.json` (dev server on :3100).

## Decisions
- This is a full-width marketing site with no sidebar, so window `@media` queries are fine for page layout.
  Pinned/horizontal scroll scenes run only at ≥1024px with motion allowed (`gsap.matchMedia`); below that,
  and with reduced motion, they become native swipe rows.
- **Every sideways swipe row shows that it continues**: a trailing-edge fade (`mask-image`), both edges on
  drifting marquees. Applies to A `.a-stops__row .a-sum__vp .a-wall__wall .a-clouds__row .a-archive__row
  .a-chips .a-journal__cards .a-arc .a-figs .a-mos__bar .a-filter`, B `.db-scroll .gal-thumbs .ep-chips`,
  C `.c-tabs .c-cloud__leaders .c-gz__archive > ul .c-rail__viewport`.
- **No lone cards**: B's five reward frames are 3 + 2 from 640px up (never 4 + 1).
- Tap targets ≥ 24px on phones (C gallery dots, A map landmarks).
- Large monitors: each direction caps content width (A 1840px, B and C ~1760px) and scales type up from
  ~1800px; imagery stays full-bleed.
- Background film loops only play the clean 33–79s (A, B) / 33–88s (C) stretch; full film in the Play overlays.

## Fixed in this pass
| Finding | Where | Fix |
|---|---|---|
| Hydration mismatch (reduced motion) | overview | same `initial` on server and client |
| Title over the direction badge at 320 | overview | panel `min-h-[max(62vh,560px)]` |
| Day boarding block 10px past the edge at 320 | C | `minmax(0,1fr)` grid + wrapping tracked button labels ≤380px |
| Numerals touching labels | C results | line-height 1 + small margin |
| Arc labels colliding at 768–820 | A day boarding | slot width `clamp(84px,15vw,160px)` |
| Caption / handle / tile label overlaps | B Discover, Follow, Rewards | leading fixes |
| 4 + 1 reward rows | B Rewards | 3 + 2 layout |
| Swipe rows without a cue | all | edge fades (above) |
| Small tap targets | C dots, A map | 24px dots, larger SVG hit areas |

## Accepted
- B "This week / at UA" title card: deliberately tight leading (boxes overlap, glyphs don't).
- B hero "15 years" sticker and one tilted rewards card arrow: decorative, a few px.
- C Gazette masthead: title box spans the meta row by design.
- A front-office wall while it swings in 3D: plaques overlap in perspective, flat once facing you.
- C button labels flagged "clipped": the hover text-roll keeps a hidden second copy of the label.
- Scanner "navigation timeout" on B at some widths: the background film keeps streaming, so the page never
  reaches network-idle. Page responds in ~60ms.

## Not checked
Real iOS/Android devices and touch-scroll smoothness on low-end phones (headless Chrome only);
the 3D scenes under real GPUs (headless uses software WebGL).
