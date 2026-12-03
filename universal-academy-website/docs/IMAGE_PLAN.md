# Image plan: replace stand-ins with proper images

For the coding agent (Codex) that will generate and insert images in this repo.
Scope: the two final concepts, `/d` (Green Days) and `/e` (Open Book), and the shared modules in `src/components/r2`.
The older directions `/a`, `/b`, `/c` and the portals are out of scope.

## What a "slot" is

Every place that shows a vector, gradient, empty box or weak photo where a proper image belongs
carries `data-img-slot="<id>"` in the JSX. Find them with:

```
grep -rn 'data-img-slot' src/components/d src/components/e src/components/r2 src/app/d src/app/e
```

Full details per slot (what is there now, subject, mood, crop, rendered size) are in:

- [image-slots/d.md](image-slots/d.md)
- [image-slots/e.md](image-slots/e.md)
- [image-slots/r2.md](image-slots/r2.md)

Line numbers in those files drift; always locate a slot by its id.

## Hard rules

1. **No generated people.** No AI or stock image of a child, parent, teacher or any person, and no faces. The
   school is real and its pupils are minors.
2. **Nothing generated may pass as the real school.** No generated school building, gate, classroom, bus with the
   school's name, certificate, trophy or award.
3. **Never touch `_source/docs`.** It holds Transfer Certificate PDFs with student personal data. Do not read,
   copy, link or publish anything from it.
4. **No military imagery.** The "service families" slots must not show uniforms, insignia, weapons or any hint
   of an Army or NCC link.
5. **Mark every generated file.** See "Recording what you made".
6. **Do not edit** `/a`, `/b`, `/c`, the portals, `src/content/school.ts`, or the text of any page.
7. **Keep layouts.** An image must fit the slot's existing box (aspect ratio, radius, overlay text). Do not
   change section structure, copy or spacing.
8. Do not commit, deploy or start a server on port 3000. The dev server is `npx next dev -p 3100 -H 127.0.0.1`.

## Part A: generate now

These need no input from the school. Generate, save, insert.

| Slot id | Image to make | Notes |
|---|---|---|
| `d-hero-bg` | Very soft painted Doon hills at morning, cream and pale green | Low contrast; headline sits on it. Optional: skip if it hurts legibility. |
| `d-sports-band-bg` | Abstract running-track lanes and field lines in brand orange | Texture only; three real photos sit on top. |
| `r2-writer-art` | Open notebook, pen and hills at dawn, flat illustration | Dark-green tones; white text sits on it, keep the left side dark. |
| `r2-age-empty` | Small school bag with a book, flat illustration | Transparent PNG or SVG, 168 x 168; must work on light and dark. |
| `r2-sport-nophoto`, `r2-sport-card-plain` | Chess board and pieces, still life, warm daylight | No hands, no people. Lower 40% darker for the caption. |
| `d-phero-transport`, `e-transport-hero` | Plain yellow school bus on a green hill road, morning light | No school name, no number plate, no people visible. Add the caption "Illustration" in the corner. Wide 3:1 crop for `/e`, 3:2 for `/d`. |
| `d-footer-map`, `e-map` | Street map of Turner Road, Clement Town with one pin | Render from OpenStreetMap data, brand green and orange, and keep the "© OpenStreetMap contributors" credit. Do not ask an image model to invent a map. |

## Two styles for every Part A image

The owner wants to compare an illustrated look with a realistic look, so make **both** for each Part A slot
(the map is the exception: one version, from map data).

| Variant | File | Look |
|---|---|---|
| Illustrated | `public/media/slots/<slot-id>.illustrated.webp` | Flat or softly painted illustration, brand palette |
| Realistic | `public/media/slots/<slot-id>.realistic.webp` | Photo-real render of the same subject and framing |

- Both variants: same subject, same crop, same quiet areas for text. Brand palette from `src/content/brand.ts`
  (green `#007046`, orange `#fd4c0e`, charcoal `#3a3a3a`, warm paper). No text inside the image, no logos.
- The hard rules apply to both. Realistic is for objects and scenery only (hills, track, notebook, school bag,
  chess board, a plain bus): still no people, and nothing that could pass as this school's building or bus.
- `r2-age-empty` needs a transparent background in both variants (PNG).
- In `src/content/slots.json` store both: `{ "<slot-id>": { "illustrated": {…}, "realistic": {…} } }`.
- Add `src/content/slots.ts` exporting `SLOT_STYLE: "illustrated" | "realistic"` (default `"realistic"`, chosen by the owner 2026-11-24) and
  `slotImg(id)` that returns the chosen variant. A `?img=realistic` or `?img=illustrated` query on any page
  overrides it for that visit (store the choice in `sessionStorage`), so the owner can flip the whole site.
- Build a compare page at `/image-lab` (`src/app/image-lab/page.tsx`, `noindex`): one row per slot showing
  the current stand-in, the illustrated variant and the realistic variant side by side, each in the slot's
  real aspect ratio, with the slot id and where it is used. It must work at 390 px (stack the three).

## Part B: better crops from photos the school already gave

The originals are in `../_source/images` (most are 4000 to 6000 px). Several slots show a soft or badly
cropped copy. For these, pick a sharper original or re-crop; do not generate.

| Slot id | Problem now | What to do |
|---|---|---|
| `d-stage-card` (x4) | Kindergarten and Primary photos are soft | Choose sharper originals per stage; export at 900 px wide or more, 4:5. |
| `e-adm-kids` | Portrait photo forced into a wide card | Find a landscape classroom photo; 2:1 on desktop. |
| `d-dayboarding-photo`, `e-day-photo` | Stand-in class photo / film still | Use the best study-time or lab photo available; keep the "to confirm" mark. |
| `d-phero-sports`, `e-sports-hero` | Fine, but check sharpness at 1440 | Re-export from the original if it is upscaled. |

Add each new pick to `PICKS` in `scripts/build-media.py` (key, source file, width, alt, tags), run
`python3 -I scripts/build-media.py`, then use the key through `img("<key>")` from `src/content/media.ts`.
That script strips GPS data; never copy an original into `public/` by hand.

## Part C: wait for the school

Leave these exactly as they are. They need a real photo or document from the school.

| Slot id | Needed from the school |
|---|---|
| `d-principal-portrait`, `e-welcome-portrait` | Confirmed portrait of the Principal |
| `r2-topper-portrait` (x3) | Topper photos, with written parent consent |
| `d-defence-bg`, `e-def-photo` | A family or campus photo, no uniforms |
| `d-phero-admissions`, `e-adm-hero`, `e-adm-tile` | Parents and children at the gate or admission desk |
| `e-ach-text`, `e-rew-empty` | Photos of the real awards |
| `d-phero-mandatory-disclosure`, `e-disc-hero` | Front of the school or the office |
| Transport slots (to replace the Part A illustration) | A photo of the school's own bus |

When such files arrive, put them in `../_source/images/new/` and follow the Part B steps.

## How to insert a generated image

1. Save both variants under `public/media/slots/` with the names above (`.png` when it needs transparency). Export at 2x the
   largest rendered size in the slot file, quality 85, sRGB, metadata stripped.
2. Add both to `src/content/slots.json` (create it if missing). Each variant is
   `{ "src": "/media/slots/<file>", "width": 0, "height": 0, "alt": "", "generated": true }` with real pixel
   sizes. Decorative backgrounds get an empty `alt`.
3. At the element with that `data-img-slot`, render `slotImg("<slot-id>")` with `next/image` (`fill` or explicit size, a correct
   `sizes` value, `loading="lazy"` unless it is in the first screen). Keep the attribute and add
   `data-generated="true"`.
4. Keep any existing gradient as the fallback behind the image so text stays readable.

## Recording what you made

Create `docs/GENERATED_ASSETS.md` with one row per file: slot id, variant, file, tool and model, the prompt used, date.
Anything not in that list is treated as a real school photo, so keep it complete.

## Checks before you finish

- `npx tsc --noEmit` and `npx eslint src` are clean.
- Open `/d`, `/e` and their four sub-pages at 390 px and 1440 px: no layout shift, no stretched image, text
  over images still readable, no horizontal scroll, console clean.
- Every Part A slot shows its image in both styles (`?img=illustrated`, `?img=realistic`), `/image-lab` lists
  them all, and every Part C slot is unchanged.
- `git status` shows changes only in `public/media/slots`, `public/media` (Part B), `src/content/slots.*`,
  `src/app/image-lab`,
  `src/content/media.generated.json`, `scripts/build-media.py`, the slot components, and `docs/`.
