# Greenwood Hills School, Dehradun · website demo

Homepage prototypes for Greenwood Hills School (CISCE · ICSE & ISC, Mothrowala, Dehradun) to choose from.
Local only. This branch (`greenwood-hills`) re-materials the Universal Academy template (still on `main`): same
layouts and motion, Greenwood's text, photos, crest and location.

```bash
npm install
# for the presentation (fast, minified):
npx next build && npx next start -p 3200 -H 127.0.0.1    # http://127.0.0.1:3200
# while editing:
npx next dev -p 3100                                      # http://127.0.0.1:3100
```

Forms (Apply, Book a visit, School day, Careers, Alumni, Contact) open a modal and save to the local
inbox at **/submissions** (`data/submissions.json`, git-ignored).

| Route | Direction |
|---|---|
| `/` | Overview: pick a direction |
| `/a` | A · Rooted in the Doon: 3D campus ride, Westbourne-style stage list |
| `/b` | B · Every Week Is a Story: 60-second weekly episode, stickers, velocity type |
| `/c` | C · Stacked sections, portrait cloud, honours board, gold crest |

On desktop, the **Demo** tab on the left edge switches directions during a presentation.
Each direction's intro animation plays once per browser session; open a new tab or private window to see it again.

**Alumni network & portal** (works with any direction): `/alumni`, sign in at `/alumni/login` with
**Use demo account**. Fictional demo data; details and credentials in `docs/ALUMNI_DEMO.md`.

## Where things live

- `src/content/school.ts`: all copy and figures, from greenwoodhillsschool.com (Dec 2026), shaped like the future
  CMS collections. Every item that is not confirmed real carries a `status` and shows a badge
  (Placeholder / Sample / To confirm). The facts used are listed in `../_research/GREENWOOD_FACTS.md`.
- `src/content/media.ts` + `media.generated.json`: the school's own photos (its website gallery, plus one campus
  photo from the client), cropped to each slot by `python scripts/build-media-greenwood.py` from
  `../_source/greenwood` (metadata stripped, never upscaled).
- `public/brand/`: the crest and lockups, built by `python scripts/build-brand-greenwood.py` from the crest on the
  school's website (raster stand-ins until a vector file arrives).
- `public/media/video/`: **stand-in** films made from the school's photos by `python scripts/build-film-greenwood.py`
  (same length and segment windows as before). Replace `campus-film.mp4` with the school's own campus tour
  (YouTube: @greenwoodhillsschooldehrad4244) when it is supplied; background loops play 33–79s (`src/lib/video.ts`).
- `public/docs/greenwood-document-to-come.pdf`: every syllabus / date-sheet / book-list link opens this until the
  school sends its documents.
- `src/components/{a,b,c}/`: one folder per direction. `src/components/shared/`: smooth scroll, badges, demo switcher.
- `DEMO_BRIEF.md`: the brief the three directions were built from, including the reference-site mechanics.

## Responsive and performance

See `docs/RESPONSIVE.md`. Scanner configs: `scripts/responsive/scan.json` (all widths, reduced motion) and
`scan-motion.json` (pinned desktop scenes). Phones, tablets and data-saver connections get film stills
instead of the 17 MB background film (`src/components/shared/FilmStills.tsx`).

## Checks

```bash
npx tsc --noEmit
npx eslint src
node scripts/shot.mjs /a              # headless desktop screenshots down the page (uses installed Chrome)
node scripts/shot.mjs /b --mobile     # 390×844 phone
```

## Known gaps (need the school)

ICSE / ISC results, toppers and pass rates · CISCE school code · teacher numbers · fee card and transport fares
and routes (the maps show sample routes) · 2026–27 academic calendar (the week and events are samples) · parent
testimonials · Chairman's and CEO's portraits and messages · Instagram and LinkedIn links · syllabus and other
documents · the school's campus film · dates of the gallery events. Greenwood has no day boarding: those sections
now describe the school day (timings, transport, safety, activities).
