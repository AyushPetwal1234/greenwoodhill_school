# Staff portal and classroom (LMS) · sample

Routes: `/a/teacher`, `/b/teacher`, `/c/teacher` (one per design direction, same logic and data), plus the classroom
pages under `/{a,b,c}/teacher/classes/…`. Everyone in it is **fictional**: the teacher, the pupils, marks, attendance,
submissions and posts. Every screen carries the "Sample: fictional teacher and pupils" badge.

## Sample account

| Field | Value |
|---|---|
| Teacher | Mrs Meenakshi Thapliyal, Chemistry (ICSE / ISC), class teacher of X-B (fictional) |
| Staff ID | `GHS0412` |
| Password | `Chalk-Doon-6153` |

**Use sample teacher** on the sign-in screen fills these in and signs in. The sample pupil on the student side is
Ishita Negi, X-B roll 21 (`docs/STUDENT_DEMO.md`).

Entry points: every homepage nav has a **Sign in** chooser (Students & parents · Staff · Alumni); the mobile menus and
footers have a **Staff login** link next to Student login.

## Dashboard ("the register, reimagined")

| Tile | What it does |
|---|---|
| Greeting + stats | Classes today, register status, marking queue, the class's Term I average with a sparkline; ⌘K / Ctrl+K palette; "My classes" |
| Day dial | The teacher's own periods across X-B, X-A, IX-A and XI (same dial as the student portal; free periods grey). Every X-B Chemistry period matches Ishita's timetable, room included. |
| Take the register | X-B as a tap grid of monogram tiles: tap cycles present → absent → leave; **All present** in one tap; a live ring; Submit saves it for today (and can be updated). |
| Set homework | Class, due date, title, details. Homework for X-B **appears in the student portal's homework list immediately** with a "New" badge. Recent homework can be removed. |
| Enter marks | Unit test 4 (Organic Chemistry) for X-B: a marks grid with a live class histogram, average, median and a below-40% flag. Saved marks go into the gradebook. |
| Class insights | Attendance over the last 20 school days, the class average by test, and "needs a word": pupils flagged by low attendance, a drop of 12+ points since PT-II, or two missed assignments (computed live from the store). |
| My classes | One card per class: syllabus covered, chapter being taught, work to mark, quizzes open. |
| This week | The week's timetable as a grid (today and the current period highlighted). |
| Duties & cover | Today's duties first, then the week's substitutions, duties and meetings. |
| Class notice | Posts to X-B's notice board; it leads the student portal's Circulars tile. |
| Leave | Balance meters and a request form (requests stay "pending"; nothing is sent). |

## Classroom (LMS)

Per class: `/classes/<id>` with tabs **Materials · Assignments · Quizzes · Gradebook · Discussion**.
Classes: `x-b-sci` (deepest seed), `x-a-sci`, `ix-a-sci`, `xi-chem` (ids kept from the first build; all four are Chemistry).
Chapters follow the CISCE syllabuses: ICSE Chemistry X (12 chapters), ICSE Chemistry IX (8), ISC Chemistry XI (9).

- **My classes** (`/classes`): a card per class with a syllabus ring, work to mark, open quizzes, next due date.
- **Materials**: tick chapters as covered and mark the one being taught; per chapter add a **note** (B / I / heading /
  list toolbar, preview; stored as a safe Markdown subset), a **link**, a **video** link or a **file** (PDF, image or
  text, up to 900 KB, saved to `data/uploads/`, served only to signed-in users by `/api/lms/file/<id>`). Reorder by
  drag or the ↑ ↓ buttons, publish / draft switch, delete. Seeded "file" items without a real file (including the
  "Chapter n notes" items) are labelled placeholders.
- **Assignments**: create one (title, chapter, instructions, due date, max marks, attach materials, publish or draft).
  Each card shows a returned / to-mark / missing / not-yet bar. The **inbox** (`/assignments/<id>`) filters All / To
  mark / Late / Missing / Returned; open a submission to read the answer or file, give marks and a comment (quick
  comment chips), **Return to pupil** (it then moves to the next one to mark), and **Remind** everyone who hasn't
  handed in (recorded; no message is sent).
- **Quizzes**: a builder for multiple choice (pick the right option), true/false and short answers (model answer),
  marks per question, reorder, timer on/off, closing date, publish. **Results** (`/quizzes/<id>`): class average,
  score spread, per-question "% right" bars (hard questions in orange), every attempt with time taken, and short
  answers to mark with one tap (0 … max). Publish toggle in the header.
- **Gradebook**: pupils × assessments (tests, assignments, quizzes in date order), coloured by band; category and
  weighted averages (tests 50 %, assignments 30 %, quizzes 20 %; missing work after its date counts as 0); a
  sparkline per pupil; search, sort by roll / name / average; **Export CSV** (UTF-8 with BOM, opens in Excel).
- **Discussion**: the class feed; announcements, pin / unpin, replies. Pupils post and reply from their side.

## How it works

- Pages: `src/app/{a,b,c}/teacher/[[...path]]/page.tsx` → `src/components/teacher/TeacherPage.tsx` (signed-cookie
  gate, top bar with Today / My classes, routing of the path) → `Dashboard.tsx` or `src/components/lms/teacher/pages.tsx`.
  The pupil's side is `src/components/lms/student/pages.tsx`.
- Look: the student portal's direction tokens (`student-{a,b,c}.css`, `bento.css`) plus `teacher.css` and
  `src/components/lms/lms.css`. Motion is the student dashboard's `DashMotion` (A's vocabulary: SplitText headline,
  clip-path tile reveals, ScrollTrigger staggers, ambient mist, cursor spotlight); reduced motion shows final states.
- Session: `src/lib/portal-session.ts` (shared with the student portal): HMAC-SHA256 signed HttpOnly cookie
  `ua_teacher` (name kept from the first build), secret from `TEACHER_SESSION_SECRET` (16+ chars, else random per server start), scrypt password
  check (N=16384, r=8, p=1), failed-login brake. `POST /api/teacher/login`, `POST /api/teacher/logout`.
- Data: seed in `src/content/lms-demo.ts` (rosters, courses, materials, assignments + submissions, quizzes +
  attempts, tests, posts, attendance) and `src/content/teacher-demo.ts` (teacher, timetable, duties, leave). The seed
  is generated with dates relative to its first use, so nothing looks stale. A saved store from an older seed
  version (`VERSION` in `src/lib/lms/store.ts`) is replaced on the next request.
- Store: `src/lib/lms/store.ts` keeps the whole LMS in **`data/teacher.json`** (git-ignored), shared by both portals,
  with serialised writes. Mutations are Server Actions in `src/lib/lms/actions.ts`; each checks the right cookie
  (teacher or pupil), validates, writes and calls `refresh()`.
- Calculations: `src/lib/lms/grade.ts` (submission status, quiz scoring, gradebook, insights).

## Reset the demo

Delete `data/teacher.json` (and `data/uploads/` for uploaded files). The next request reseeds everything. The
pupil's homework ticks are in `data/student.json`.

## Known gaps

- One sample teacher and one sample pupil; other pupils exist only as data (no logins).
- Leave requests, reminders and absence SMS are recorded or described, never sent.
- Uploads are capped at 900 KB (the Server Actions body limit is 1 MB by default).
- The failed-login brake is in memory per server process.
