# Student portal demo

Routes: `/a/student`, `/b/student`, `/c/student` (one per design direction, same logic and data).

The old site's link to the school's external ERP was **removed on request (3 Nov 2026)**; "Student login" everywhere now opens this portal. This demo shows how a branded portal
could look for Greenwood Hills School (CISCE: ICSE in Class X, ISC in Class XII); the student (**Ishita Negi, X-B, roll 21**),
marks, attendance, fees and bus stop are fictional.

## Demo account

| Field | Value |
|---|---|
| School code | `GHS` |
| Admission number | `GHS24187` |
| Password | `River-Tons-2748` |

The **Use demo student** button on the sign-in screen fills these in and signs in.
Parents use the same login as their child (stated on the sign-in screen).

## The dashboard ("mission control for a school day")

A bento of live tiles, the same in A, B and C; each direction only changes tokens.

| Tile | What it does |
|---|---|
| Greeting + stats | SplitText headline, 4 stat tiles that count up (attendance, homework left, days to the next exam, latest average with a sparkline), the **⌘K / Ctrl+K command palette** button |
| Day dial | Today's bells as arcs in subject colours on an 8:40–2:10 dial (the school's winter timings, Nov – Mar; summer is 7:40–1:45), a needle at now, current period with a live "min left" countdown and the next period. Hover a segment to preview it. "Full timetable" lists every bell. Outside school hours it runs on a labelled demo clock (11:05). |
| Homework | Subject-coloured tasks, tick with a burst, a liquid orb that fills, confetti when all are done. Homework the class teacher sets in the staff portal appears at the top with a **New** badge. Ticks persist via `/api/student/homework`. |
| My classes (Classroom) | What's to hand in, an open quiz, the last returned mark with the teacher's comment, new materials this week. Links into the classroom pages below. |
| Results | Radar of the six ICSE subjects (English, Hindi, Mathematics, Science, History, Civics & Geography, Computer Applications); PT-I / PT-II / Term I morphs the polygon (gsap), previous term as a dashed ghost; best subject, most improved since PT-I. A full marks table is in the DOM for screen readers. |
| Exams | Rolling-digit countdown to the next exam, the exam year as a timeline with "you are here" (periodic tests, Term I, pre-board, ICSE board exams); date sheets linked from `downloads`. |
| Focus timer | 25 / 5 study timer, local to the tab, nothing saved. The palette can start it. |
| Attendance | Every day of the session (1 Apr – 31 Oct 2026) as a contribution grid, ring, current and best streak. |
| Bus | Route 6 stops on a line (Clock Tower to Mothrowala), the bus placed by time of day, ETA at the student's stop. Outside the morning/afternoon runs it shows a labelled demo (the 7:56 am run). |
| Fees | Four quarters as a segmented bar, Q4 due. |
| Circulars | Notices the class teacher posts come first ("From Mrs Thapliyal"), then the school's. Auto-advancing carousel (pauses on hover, focus or the pause button; never auto-advances with reduced motion). |
| Downloads | Syllabus, summer homework, book list (ICSE / ISC), next date sheet, all from `downloads` in `school.ts` (a "to come" page until the school sends its files). |

Command palette: jump to any tile, tick or untick homework, open any real document or date sheet, start a focus block,
go home. Native `<dialog>` with a combobox + listbox.

Motion (`DashMotion.tsx`, A's vocabulary via `@/lib/gsap`): headline character rise with blur under a clip wipe; tiles
open with a `clip-path: inset(… round)` reveal and their children rise in a stagger as they scroll in (ScrollTrigger
batch); dial arcs draw in sequence and the needle sweeps to now; numbers count up; digits roll; heatmap cells ripple in
(grid stagger); the bus glides to its place; ambient mist and a light sweep drift behind the grid while on screen.
Spotlight hover and magnetic buttons come from the shared cursor engine (A's layout has the selectors; B and C mount
their own instance). The server HTML is the final state; the root carries `sx-pre`, which (only under
`prefers-reduced-motion: no-preference`, in CSS) hides what is about to animate until DashMotion takes over, with a CSS
failsafe after 2.5 s. No inline script. With `prefers-reduced-motion` nothing animates.

Subject colours are one system (`subjects.ts` + `--s-eng`, `--s-math` … tokens per direction) used by the dial,
homework, radar and palette.

## How it works

- `src/content/student-demo.ts`: seed data and the credential, stored as a scrypt hash
  (N=16384, r=8, p=1, 64-byte key, random salt). The plain password is kept there only for the demo button
  and is passed to it as a prop by the server page; the server always checks the hash.
- `POST /api/student/login`: validates fields, checks the hash in constant time, brakes repeated failures,
  and sets `ua_student` (cookie name kept from the first build): an HttpOnly, SameSite=Lax cookie (Secure in production), `payload.HMAC-SHA256`.
  "Remember me" keeps it for 30 days; otherwise it is a browser-session cookie that also expires after 12 h.
- Secret: `STUDENT_SESSION_SECRET` env var (16+ chars). Without it, a random secret is made per server start,
  so restarting the dev server signs everyone out.
- `POST /api/student/logout`: clears the cookie; a plain form post redirects back to the same direction.
- `GET/POST /api/student/homework`: the homework "done" ticks, saved in `web/data/student.json`
  (git-ignored) with serialised writes. Ticks are per student, so they carry across A, B and C.
- The dashboard is gated in the server page (`src/components/student/StudentPage.tsx`): no valid cookie,
  no dashboard markup.

## Files

- `src/app/{a,b,c}/student/page.tsx` and `student-{a,b,c}.css`: the route and its direction's look.
- `src/components/student/*`: shared components. Sign-in: `SignIn`, `Aside`. Dashboard: `Dashboard` (server, the
  bento), `DayDial`, `Homework`, `Radar`, `BusStrip`, `Notices`, `FocusTimer`, `Palette`, `DashMotion`, `charts`
  (heatmap, exam year, fees), `ui` (tile, count-up number, rolling digits), `clock` (shared clock + the school day),
  `subjects`. Layout and structure in `bento.css`; copy per direction in `themes.ts`; server code in `server/`.
- Direction tokens for the dashboard are the `.sx--{a,b,c}` blocks at the end of `student-{a,b,c}.css`.

## Documents linked

Date sheets (PT-1 … PT-4, Pre-board 2), the Class X syllabus and summer holiday homework, and the book list
(ICSE / ISC), all from `downloads` in `school.ts`. Until the school sends its documents they point to a
"document to come" page. Notices come from `news`. Transfer certificates are never linked.

## Known gaps

- The school's 2026–27 calendar and date sheets are not published yet, so every exam date (including PT-III from
  7 Dec) is a demo estimate and is marked as one.
- One bell schedule: the winter timings (8:40 am – 2:10 pm, November – March). The summer day (7:40 am – 1:45 pm,
  April – October) is not modelled separately.
- Outside school hours (and on Sundays) the day dial shows a labelled demo clock at 11:05 so a current period is
  always visible, and the bus shows the 7:56 am run. School holidays are not modelled in the timetable.
- The attendance register (summer vacation 1–30 Jun, four gazetted holidays, the student's days off) is fictional;
  totals are computed from it (145 of 154 days, 94.2%).
- Exam months marked "~" are demo estimates.
- Bus stop names are Dehradun localities, but the order and timings are a demo. A real build would read transport GPS.
- The demo session secret changes on every dev-server restart unless `STUDENT_SESSION_SECRET` is set.
- The failed-login brake is in memory, per server process.


## My classes (the pupil's side of the LMS)

Routes (signed in): `/{a,b,c}/student/classes`, `/classes/x-b-sci` (materials), `/classes/x-b-sci/work`
(assignments & quizzes), `/classes/x-b-sci/assignments/<id>`, `/classes/x-b-sci/quizzes/<id>`,
`/classes/x-b-sci/discussion`. Served by `src/app/{a,b,c}/student/[...path]/page.tsx` → `StudentPage` →
`src/components/lms/student/pages.tsx`. "Dashboard · My classes" tabs sit in the top bar.

- **Materials**: published notes (safe mini-Markdown), chapter notes (labelled sample placeholders), links, videos and uploaded files, grouped
  by chapter with the chapter "in class now" first. Drafts never show.
- **Assignments**: status per assignment (due / submitted / late / missing / returned). Open one to read the
  instructions and attached materials, hand in a written answer and/or a file (PDF or photo, up to 900 KB), update it
  until it is marked, and see the marks and comment once returned.
- **Quizzes**: one question at a time, progress dots, optional countdown (auto-hands-in at zero). Multiple choice and
  true/false are marked on hand-in; short answers wait for the teacher. Correct answers never reach the browser and
  are shown only after the quiz closes.
- **Discussion**: the class feed; pupils can post and reply.
- Only Chemistry (taught by the sample teacher) has a classroom; the page says other subjects appear when their
  teachers start using it.

Everything here reads and writes the shared LMS store described in `docs/TEACHER_DEMO.md` (`data/teacher.json`).
