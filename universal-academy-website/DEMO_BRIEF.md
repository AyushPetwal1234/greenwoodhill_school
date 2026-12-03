# Universal Academy Dehradun · homepage demo brief

Three homepage prototypes for a school website redesign, shown to the school so they can pick one.
Each direction is a **complete, award-site-quality homepage**: modern, aesthetic, motion everywhere,
built on the school's real photos and facts. Local only (dev server on http://127.0.0.1:3100).

The bar: CSS Design Awards / Awwwards "Site of the Day". Not a template. Every section should
have intentional motion, considered typography, generous space and one memorable moment.

## The school (all real, in `src/content/school.ts`)
CBSE senior secondary school in Clement Town, Dehradun (Doon Valley, Himalayan foothills), Nursery to
Class XII, founded April 2010, 15 years. Tagline "Transforming lives, inspiring change". Logo colours:
green #018349, orange #EF6136, laurel gold #D39550. Results: Class X 100% three years; Class XII
100%, 100%, 99.24%. 63 teachers, 52 classrooms, 7 labs, 6,001 m² campus. Leadership: Chairman Mr. Sunit
Pal Agarwal, Director Mrs. Priya Agarwal, Principal Mrs Rashmi Singh, Headmistress Mrs. Anubha Rawal.
This week (2–7 Nov 2026) and upcoming events come from the school's real academic calendar.

## Homepage sections (required, from the school's brief, in this order unless the direction has a reason)
1. **Hero**: the school's film or photography, a line answering "What makes this school special?",
   CTAs (Apply for 2026–27, Book a visit), and a **quick-access row**: Results, Admissions, Day Boarding,
   Circulars, Transfer Certificate, Mandatory Disclosure. Navigation: About, Academics, Campus,
   Admissions, Results, Alumni.
2. **Discover Universal Academy**: Principal's welcome note (`welcome`), links to Chairman/Director.
3. **This Week at School** (`thisWeek`): the 60-second "micro-animation" idea, shown as an interactive/animated
   piece built from the week's days. Include the archive of past weeks.
4. **Achievements & Excellence** (`achievements`), photos + short descriptions, by category.
5. **Results at a glance** (`results.glance`, `results.rows`) with buttons View Results / Previous Results /
   Meet Our Toppers.
6. **Rewards & Recognitions** (`rewards`).
7. **News & Announcements** (`news`) + **upcoming events as scrolling cards** (`events`, date + title).
8. **Day Boarding** (`dayBoarding`) with the four buttons: View schedule, View fee structure,
   Download guidelines, Enquire now.
9. **Glimpse of Gallery** (`gallery`): large featured photo; hover = semi-transparent overlay with caption and a
   "View →"; smooth continuous carousel with ← → arrows, swipe/drag on touch, dot indicators,
   soft fade or sliding transition.
10. **Follow us / Stay connected**: Facebook, Instagram, YouTube, LinkedIn (LinkedIn is a placeholder).
11. **Footer**: Useful links & downloads · Get in touch (address, phones, email, enquiry, map) ·
    Quick access (Notices & Circulars, Mandatory Disclosure) · Important information (Privacy, Terms, ©).
Also available: `stages` (Kindergarten/Primary/Middle/Senior), `values` (Code of Excellence), `history`,
`leaders`, `testimonials`, `facilities`, `campusStops`, `stats`.

## The client's favourite reference sites (borrow mechanics, never copy)
- **jenamdvacetpet.cz** (Zlín University 25 yrs): one full-screen 3D low-poly city; scroll is a camera
  "ride" between numbered buildings while a giant centred headline word changes per stop
  (Univerzita → Tomáše Bati → ve Zlíně); warm dawn light; preloader of vertical colour stripes that wipe away;
  round "ride" button bottom-centre; sound toggle top-right.
- **95.donstu.ru** (DSTU 95 yrs): dark graphite UI (#222428), logo reveal on black with circular text
  ("EVERYONE MATTERS" around the 95); horizontal history slider of photo cards with a **ruler of years with tick
  marks underneath** that moves with the cards; a "Rectorate" section where **portraits of different sizes float
  in a cloud around a centred heading** and drift with parallax; footer "Learn. Explore. Act." with one word
  in yellow. Font: Golos.
- **westbournegrammar.com/learning/our-approach**: floating **navy pill navigation** centred at top + round menu
  button right; full-bleed video hero with a big serif title bottom-centre; large serif statements ("We show the
  way. Our young people make it their own."); text that **un-blurs word by word** as it enters; a **pinned stage
  list** where Early Learning / Prep–Year 4 / Years 5–8 / Years 9–12 open one at a time on the right while the
  photo on the left **wipes to the matching image**; full-bleed portrait video with a centred white "Play" pill.
- **likova.space**: **stacked full-height sticky sections that slide over the previous one**; a **white title
  tab** (the wordmark in a white box) overlapping the dark hero image; giant ghost letter behind copy; faint
  vertical grid lines over images; wide-tracked uppercase labels; WebGL building; very restrained luxury.

## Tech (already installed and wired)
- Next.js 16 App Router + TypeScript + Tailwind v4 (use Tailwind and/or your direction's CSS file).
- `@/lib/gsap`: `gsap`, `ScrollTrigger`, `SplitText`, `useGSAP`, `prefersReducedMotion()` (plugins registered).
- `@/components/shared/SmoothScroll`: Lenis already wraps your route in its layout; `useLenis()` gives the instance.
- `motion` (Framer Motion v12+, import from `motion/react`), `three`, `@react-three/fiber`, `@react-three/drei`.
- `@/content/school` (all copy) and `@/content/media` (`img(key)` → {src,width,height,alt}; `byTag()`; `video.campus`
  = the school's 16:9 campus film, `video.vertical` = 720×1280 clip; `brand.crest`, `brand.lockup`).
- Use `next/image` for photos (`<Image src={m.src} width={m.width} height={m.height} alt={m.alt} sizes=… />`,
  or `fill` in a sized box). Media keys are listed in `src/content/media.generated.json`.
- `@/components/shared/Placeholder`: `<Placeholder status={item.status} />`. **Every item whose status is not
  "real" must show this badge** (placeholder / sample / to-confirm). Never invent facts, names, scores or awards.
  Never present a stock or generated person as a student. You may write short marketing lines.
- Fonts are loaded by your route layout as CSS variables (see `src/fonts.ts`).

## Rules for the builders
- Own only: `src/app/<d>/page.tsx`, `src/app/<d>/<d>.css`, `src/components/<d>/**` (create it). Do not edit
  anything else (shared content, lib, layouts, other directions). Need a shared change? Say so in your report.
- Client components need `"use client"`. Clean up every GSAP context / ScrollTrigger / listener (use `useGSAP`
  with `scope`). No `window` access during render.
- Respect `prefers-reduced-motion`: content complete and readable without animation. Content must be visible at
  rest (no section stuck at opacity 0 if JS is slow); hide-then-reveal only inside `useGSAP` after mount.
- Desktop pinning/horizontal scroll via `gsap.matchMedia()` at ≥ 1024px; on phones use native swipe rows.
  No horizontal page overflow at 390px. Touch targets ≥ 44px.
- Performance: the 3D scene and video load after first paint (dynamic import with `ssr:false`); `priority` only
  on the hero image; `sizes` on every image; DPR clamp `[1, 1.75]` on canvases.
- Accessibility: semantic landmarks, alt text from the registry, buttons are buttons, visible focus, AA contrast.
- Verify before you finish (the dev server is already running on :3100; do NOT start or stop it, do NOT run
  `next build`):
  - `npx tsc --noEmit 2>&1 | grep -E "src/(app|components)/<d>/" || echo clean`
  - `npx eslint src/app/<d> src/components/<d>`
  - `node scripts/shot.mjs /<d> --steps 12 --out <scratch>/<d>-desktop` and `--mobile`; **open and look at
    the screenshots**, fix what looks wrong, check `errors` and `horizontalOverflowPx` are empty/0.
    Use `--at <scrollY>` for a single frame mid-animation.
  - Do not use the Chrome extension browser (other builders share it).

---

# Round 2 (client feedback, 2 Nov 2026) — applies to all three directions

## 1. Image-led, not text-led
The client wants **more visuals and fewer paragraphs**. Every card grid (day boarding features, facilities,
values, "why UA" blocks, news, events…) should be **image-based**: a photo (or a film still) fills the card, with
a short title over it and one line at most. Use icons as accents, not as the main visual.
**132 photos are now in the registry** (`src/content/media.generated.json`), including:
- 17 full-HD stills from the school's own campus film, keys `film-*`: `film-campus`, `film-campus-2` (building,
  blue sky), `film-lab-teacher`, `film-lab-hands`, `film-lab-beaker`, `film-lab-pour`, `film-guitar`, `film-keys`,
  `film-cricket`, `film-football`, `film-header`, `film-run`, `film-badminton`, `film-badminton-2`, `film-play`,
  `film-kg`, `film-drama`.
- More sports, stage, kindergarten, farewell and award photos (`sport-*`, `stage-*`, `field-dance-*`, `kg-*`,
  `farewell-*`, `band`, `march-past-2`, …). Use `byTag("sports")` etc. to browse.
- Day boarding mapping suggestion: Guided study → `class-seniors` / `film-lab-beaker`; Meals → no school photo
  exists, use a warm illustrated/graphic treatment, not a fake photo; Sport → `film-football`; Supervision →
  `film-lab-teacher`; Transport → no photo, graphic treatment; Safety → `film-campus-2`.
- Never present a person who isn't from the school as a student or teacher.

## 2. Forms are modals that save
All CTAs that collect information must open the shared form modal, never `mailto:`:
```tsx
import { useForms } from "@/components/shared/forms/FormsProvider";
const forms = useForms();
forms.open("admission");            // Apply / Begin admission / Enroll
forms.open("visit");                // Book a visit
forms.open("dayboarding");          // Day boarding "Enquire now"
forms.open("career");               // Careers / Current openings / Apply now (Teach)
forms.open("alumni");               // Alumni nav item, alumni registration
forms.open("contact");              // Footer "Send an enquiry" / Contact us
```
It's already mounted in each direction's layout and themed per direction (`forms.css`). Submissions save to the
local demo inbox at `/submissions`. Phone numbers can stay as `tel:` links.

## 3. Match the school's PDF brief exactly (homepage scope)
- Hero: school video + "what makes this school special" + CTAs; **Results** visible in quick access.
- Welcome note from Principal/Chairman/Director.
- "This Week at School" 60-second micro-animation.
- Achievements & Excellence (photos + short descriptions, colourful).
- Rewards & Recognitions (institutional + individual).
- Results at a glance: Highest Score, **Average Performance**, Distinction Rate, **Subject Toppers**, Overall Pass %
  (`results.glance`, new items are placeholders); buttons **View Results · Previous Results · Meet Our Toppers ·
  Academic Achievements** (`results.buttons`).
- News & Announcements (old ones archived) + **upcoming events scrolling in a card format (date + event)**.
- **Follow Us / Stay Connected** icons on the homepage **and** in the footer (Facebook, Instagram, YouTube, LinkedIn).
- Day boarding homepage buttons: VIEW DAY BOARDING SCHEDULE · VIEW FEE STRUCTURE · DOWNLOAD GUIDELINES · ENQUIRE NOW.
- Gallery: large featured photo → hover = semi-transparent overlay + short caption + "View →"; smooth continuous
  carousel; ← → arrows; swipe/drag; dot indicators; soft fade or smooth slide.
- Footer: USEFUL LINKS / DOWNLOADS (Fee Structure, TC, Important Documents & Downloads) · GET IN TOUCH / GOOGLE MAP
  (address, number, email, **enquiry form**, contact us) · QUICK ACCESS (Notices & Circulars, Mandatory Disclosure) ·
  IMPORTANT INFORMATION (Privacy, Terms, Copyright).
- Faculty "Current Openings" (Vacancies, Apply Now → select post & form, Download job description) and Alumni
  registration are reachable from the homepage (nav/footer) via the forms above.

## 4. Fast and responsive everywhere
Phones (360–430), tablets (768–1024, both orientations), laptops (1280–1536), large monitors (1920–2560+).
- On ≥1920px don't let content float in a sea: cap line length, scale type with `clamp()`, let imagery go full-bleed.
- No jank: animate only `transform`/`opacity`/`clip-path`; no layout-thrashing reads inside scroll callbacks;
  `will-change` only during the animation; images inside pinned/scaled layers must be preloaded (`loading="eager"`
  or decoded before the pin starts) so they never pop or flicker; avoid `filter: blur()` on large moving layers.
- Pinned scenes only at ≥1024px; on touch devices use native scroll with snap.
