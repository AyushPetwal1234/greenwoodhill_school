# Alumni network & portal · demo

An inner page that works with any of the three homepage directions. Everything in it is **fictional demo
data**; every page shows a "Demo data. Names and figures are fictional" badge.

## Routes

| Route | What it is |
|---|---|
| `/alumni` | Public landing: intro + batch constellation, distinguished alumni, achievements feed, world map, batch numerals, stories, events & past gatherings, mentoring / career sessions / guest lectures, school memories, news + e-bulletin sign-up, connect form + social links |
| `/alumni/stories/[slug]` | 8 stories (Where are they now? · Career journey · School memories) |
| `/alumni/login` | Sign in (with **Use demo account**) and Join the network |
| `/alumni/portal` | Gated dashboard "Your orbit": batch-orbit hero + bento (event ticket, mentoring deck, footprint, batch map, school memory, achievements ticker, jobs rail). See below |
| `/alumni/portal/directory` | Search + Batch / Profession / Location / Industry filters, "open to mentoring", FLIP re-flow |
| `/alumni/portal/batch`, `/batch/[year]` | Batch index; batch page with reps, classmates, reunion countdown, class-photo placeholder |
| `/alumni/portal/people/[id]` | Profile (contact details follow the person's privacy toggles) |
| `/alumni/portal/me` | Profile edit + privacy toggles + mentoring preference |
| `/alumni/portal/events` | RSVP (persists, live seat count) + past gatherings |
| `/alumni/portal/jobs` | Jobs & internships, filter by type / remote, **Post an opportunity** |
| `/alumni/portal/mentoring` | Offer to mentor (topics, formats, capacity), student requests with "I can help", mentor list |
| `/alumni/portal/newsletter` | E-bulletin archive (4 issues) + updates |
| `/alumni/portal/gallery` | Reunion photo/video placeholders, the school's campus film, school memories |

## Portal home · "Your orbit"

| Part | What it does | File |
|---|---|---|
| Batch orbit | You in the centre; batch-mates on the inner ring (keyboard links, tooltips, glowing spokes on hover); the batches ±1 and ±2 on fainter outer rings (pointer-only; batch pages linked under it). Only `privacy.listed` people. Pause button; pauses on hover/focus | `components/alumni/portal/Orbit.tsx` |
| Years numeral | Years since the batch passed out, drawn on as an SVG outline | `app/alumni/portal/page.tsx` |
| Ticket | Next event: date, live countdown, seats, the same RSVP action as the events page, tear-off stub | `page.tsx`, `RsvpButton.tsx`, `Countdown.tsx` |
| Mentoring deck | Student requests as cards: drag/swipe with throw physics, or Skip / I can help, or ← → on the focused deck. Uses `toggleHelp` | `Deck.tsx` |
| Footprint | Profile ring, requests you offered to help, events you are going to, mentoring status or nudge | `page.tsx` |
| Batch map | Dot-matrix map framed to your batch's cities, arcs from Dehradun, land ripples out from your own city | `MiniMap.tsx`, `components/alumni/mapgeo.ts` |
| School memory | A real school photo from `SCHOOL_MEMORIES` (rotates daily) with its registry caption. Never presented as alumni | `page.tsx` |
| Achievements | Vertical ticker, pausable; plain list with reduced motion | `Ticker.tsx` |
| Opportunities | Scroll-snap rail with previous/next buttons; links to `/alumni/portal/jobs#job-<id>` | `Rail.tsx` |
| Command palette | ⌘K / Ctrl+K on every portal page (also the sidebar, header and hero buttons): pages, people, batches, events, jobs. Native `<dialog>` + combobox/listbox. Index built in the portal layout from listed alumni only | `Palette.tsx`, `app/alumni/portal/layout.tsx` |

Motion follows direction A's toolkit (`@/lib/gsap`): `DashMotion.tsx` runs the SplitText headline (clip wipe +
blur-to-sharp, desktop only), the numeral stroke, orbit lines drawing and nodes flying out from the centre, tile
clip-path reveals with staggered children (ScrollTrigger below the fold), ticket stub/countdown/seat meter,
count-ups, map ripple, deck fan-out, ticker slide and photo reveal. `components/alumni/Ambient.tsx` adds drifting
mist and a gold sweep to the hero (paused off-screen). The shared cursor engine (skin A) runs in the portal shell:
magnetic buttons and orbit nodes, spotlight on tiles. `app/alumni/portal/template.tsx` gives every portal page a
quick clip/fade entrance. With `prefers-reduced-motion` everything renders in its final state and nothing moves.
The animated parts are hidden only until `DashMotion` mounts; a CSS failsafe shows them after 2.5 s if it never does.

## Demo sign-in

- Presenter account: **aarav.sharma@alumni.ghs.test** (Aarav Sharma, Class of 2016, fictional).
- Demo password: **laurel-lantern-5622**. It is also `DEMO_PASSWORD` in `src/content/alumni.ts`.
  Every seeded alumnus (`<first>.<yy>@alumni.ghs.test`) signs in with the same password.
- The **Use demo account** button on `/alumni/login` types these in and submits.
- **Join the network** creates a real (local) account, approved instantly for the demo. The real build has the
  school verify the batch first.

## How it works

- Session: HttpOnly, SameSite=Lax cookie `ua_alumni_session` = base64url payload + HMAC-SHA256 (node:crypto).
  Secret from `ALUMNI_SESSION_SECRET`, else random per server start (restarting the server signs everyone out).
  Set `ALUMNI_SECURE_COOKIE=1` when served over https.
- Passwords: scrypt (N=16384, r=8, p=1) with a random salt (`src/lib/alumni/auth.ts`).
- Gate: `src/app/alumni/portal/layout.tsx` and every portal page call `requireUser()` on the server.
- Data: static seed in `src/content/alumni.ts` (70 alumni across the Class XII batches 2016–2026, 6 distinguished, 8 stories,
  6 events, 12 jobs, 4 bulletins, 6 mentoring requests). Runtime writes go to `data/alumni.json`
  (git-ignored) and are merged over the seed by `src/lib/alumni/store.ts`; writes are serialised.
  Mutations are Server Actions in `src/app/alumni/actions.ts`.
- **Reset the demo:** delete `data/alumni.json`.
- World map: dot matrix generated from the land mask string in `src/content/alumni-landmask.ts`; no map library.
- Batches: Greenwood Hills School opened in April 2013, so the earliest Class XII batch in the seed is 2016
  (`FIRST_BATCH` / `BATCHES` in `alumni.ts`). The oldest alumni are about 28, and their job titles are pitched to that.

## Honesty rules

- No photos of people for alumni: avatars are generated monogram art (`src/components/alumni/Avatar.tsx`).
- Real school photos appear only as "School memories" with their registry captions; past reunions show
  "Photos after the event" placeholders.
- The alumni office email (alumni@greenwoodhillsschool.com) is a placeholder ("To confirm").
