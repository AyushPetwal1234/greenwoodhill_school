/**
 * Demo student portal seed (/a/student, /b/student, /c/student).
 *
 * EVERYTHING here is fictional demo data: the student, timetable, homework, attendance, marks,
 * fees and bus stop. Nothing is a real Greenwood Hills School student. This portal shows how a branded one could
 * look for an ICSE (Class X) pupil: subjects, periodic tests and term examinations follow the CISCE pattern.
 *
 * Documents the portal links to (date sheets, syllabus, holiday homework, book list) and notices come from
 * `downloads` / `news` / `events` in school.ts; until the school sends its files they point to a "to come" page.
 *
 * Credentials: see docs/STUDENT_DEMO.md. The server checks the password against the scrypt hash
 * below (never the plain value). The plain value is kept only so the "Use demo student" button
 * can fill the form; it is passed to that button as a prop from the server page.
 */

export const DEMO_STUDENT_ID = "demo-x-b-21";

/** What the "Use demo student" button types into the form. Server-only import; passed to the client as props. */
export const demoLogin = {
  schoolCode: "GHS",
  admissionNo: "GHS24187",
  password: "River-Tons-2748",
};

/** scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }) — hex. */
export const demoCredential = {
  schoolCode: "GHS",
  admissionNo: "GHS24187",
  studentId: DEMO_STUDENT_ID,
  salt: "fa748eb2ec6a85a5311524f68215b3e7",
  hash: "c7b72bcb5ee0772995eff511b813b5e0ae3b370a24c47c025592d3ffd8603b2e86e31c7b293dc990eb21fbdd42b00776fb2a27d42d28cdd5dd3a9e3fc0765ad0",
  params: { N: 16384, r: 8, p: 1, keylen: 64 },
};

export const demoStudent = {
  id: DEMO_STUDENT_ID,
  name: "Ishita Negi",
  first: "Ishita",
  initials: "IN",
  cls: "X",
  section: "B",
  classLabel: "Class X",
  rollNo: 21,
  admissionNo: "GHS24187",
  session: "2026–27",
  stream: null as string | null,
  /** Labels in school.ts `downloads` for this student's class. */
  downloadsKey: "Class X",
};

/* ───────── Timetable ───────── */

export type Bell = { id: string; label: string; start: string; end: string; kind: "period" | "break" | "assembly" };

/**
 * Bell schedule (24 h, IST). The school day follows the school's published winter timings, 8:40 am – 2:10 pm
 * (November – March); in summer (April – October) it runs 7:40 am – 1:45 pm. The periods inside it are a demo.
 */
export const bells: Bell[] = [
  { id: "asm", label: "Assembly", start: "08:40", end: "08:55", kind: "assembly" },
  { id: "p1", label: "Period 1", start: "08:55", end: "09:30", kind: "period" },
  { id: "p2", label: "Period 2", start: "09:30", end: "10:05", kind: "period" },
  { id: "p3", label: "Period 3", start: "10:05", end: "10:40", kind: "period" },
  { id: "brk", label: "Short break", start: "10:40", end: "10:55", kind: "break" },
  { id: "p4", label: "Period 4", start: "10:55", end: "11:30", kind: "period" },
  { id: "p5", label: "Period 5", start: "11:30", end: "12:05", kind: "period" },
  { id: "p6", label: "Period 6", start: "12:05", end: "12:40", kind: "period" },
  { id: "lunch", label: "Lunch", start: "12:40", end: "13:00", kind: "break" },
  { id: "p7", label: "Period 7", start: "13:00", end: "13:35", kind: "period" },
  { id: "p8", label: "Period 8", start: "13:35", end: "14:10", kind: "period" },
];

export type Lesson = { subject: string; room: string };

const L = (subject: string, room = "Room 204"): Lesson => ({ subject, room });

/** Eight lessons per day, Monday (1) to Saturday (6). ICSE Class X subjects; Chemistry matches the sample teacher. */
export const timetable: Record<number, Lesson[]> = {
  1: [L("Mathematics"), L("English"), L("Chemistry", "Chemistry lab"), L("Hindi"), L("History & Civics"), L("Computer Applications", "Computer lab"), L("Mathematics"), L("Games", "Sports field")],
  2: [L("English"), L("Mathematics"), L("Hindi"), L("Chemistry", "Chemistry lab"), L("Chemistry", "Chemistry lab"), L("Geography"), L("Library", "Library"), L("Mathematics")],
  3: [L("Biology", "Biology lab"), L("Mathematics"), L("English"), L("History & Civics"), L("Hindi"), L("Mathematics"), L("Computer Applications", "Computer lab"), L("Art", "Art room")],
  4: [L("Hindi"), L("Physics", "Physics lab"), L("Mathematics"), L("English"), L("Geography"), L("Biology"), L("Games", "Sports field"), L("Chemistry")],
  5: [L("Mathematics"), L("Physics"), L("English"), L("Chemistry", "Chemistry lab"), L("Computer Applications", "Computer lab"), L("Hindi"), L("Mathematics"), L("Music", "Music room")],
  6: [L("English"), L("Mathematics"), L("Physics", "Physics lab"), L("History & Civics"), L("Biology", "Biology lab"), L("Club activity", "Activity Room"), L("SUPW"), L("Games", "Sports field")],
};

/* ───────── Homework ───────── */

/** `due` is days from today (school days are not counted specially; Sundays are skipped by the page). */
export type HomeworkSeed = { id: string; subject: string; title: string; detail: string; dueIn: number };

export const homework: HomeworkSeed[] = [
  { id: "hw-math-quad", subject: "Mathematics", title: "Quadratic equations, practice set 2", detail: "Questions 1–8 in the notebook. Show the discriminant each time.", dueIn: 1 },
  { id: "hw-sci-carbon", subject: "Chemistry", title: "Organic chemistry worksheet", detail: "Name and draw the structures of the first six alkanes.", dueIn: 1 },
  { id: "hw-eng-letter", subject: "English", title: "Formal letter to the editor", detail: "About plastic waste near the Rispana river. 120–150 words.", dueIn: 2 },
  { id: "hw-sst-map", subject: "Geography", title: "Map work: major dams of India", detail: "Mark and label 8 dams on the outline map.", dueIn: 3 },
  { id: "hw-hin-kavita", subject: "Hindi", title: "कविता: भावार्थ लिखिए", detail: "Write the meaning of the first two stanzas of the poem from class.", dueIn: 6 },
  { id: "hw-it-sheet", subject: "Computer Applications", title: "Java: marks analysis", detail: "Write a program that reads five marks and prints the total and the average. Use a for loop.", dueIn: 8 },
];

/* ───────── Attendance ───────── */

/** P present · A absent · L approved leave · H holiday / Sunday */
export type Mark = "P" | "A" | "L" | "H";

export type RegisterDay = { iso: string; y: number; m: number; d: number; dow: number; mark: Mark; note?: string };

/** Holidays in the demo register. Summer vacation and the gazetted days are demo estimates, not the school's calendar. */
const HOLIDAYS: Record<string, string> = {
  "2026-04-14": "Ambedkar Jayanti",
  "2026-08-15": "Independence Day",
  "2026-10-02": "Gandhi Jayanti",
  "2026-10-20": "Dussehra",
};
const SUMMER = { from: "2026-06-01", to: "2026-06-30" };
/** The fictional student's days off. */
const OFF: Record<string, Mark> = {
  "2026-04-22": "A",
  "2026-05-14": "L",
  "2026-05-15": "L",
  "2026-07-09": "A",
  "2026-08-20": "A",
  "2026-09-03": "L",
  "2026-10-13": "A",
  "2026-10-27": "L",
  "2026-10-28": "L",
};

const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/** Every day of the session so far, 1 April to 31 October 2026 (the last complete month). Fictional. */
export const register: RegisterDay[] = (() => {
  const out: RegisterDay[] = [];
  for (let t = Date.UTC(2026, 3, 1); t <= Date.UTC(2026, 9, 31); t += 86_400_000) {
    const dt = new Date(t);
    const y = dt.getUTCFullYear(), m = dt.getUTCMonth(), d = dt.getUTCDate(), dow = dt.getUTCDay();
    const k = iso(y, m, d);
    const note = dow === 0 ? "Sunday" : HOLIDAYS[k] ?? (k >= SUMMER.from && k <= SUMMER.to ? "Summer vacation" : undefined);
    const mark: Mark = note ? "H" : OFF[k] ?? "P";
    out.push({ iso: k, y, m, d, dow, mark, note });
  }
  return out;
})();

const working = register.filter((r) => r.mark !== "H");

/** Longest and current runs of present days (holidays don't break a run). */
function streaks() {
  let run = 0, best = 0;
  for (const r of working) {
    run = r.mark === "P" ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return { current: run, best };
}

export const attendance = {
  range: "1 Apr – 31 Oct 2026",
  present: working.filter((r) => r.mark === "P").length,
  working: working.length,
  absent: working.filter((r) => r.mark === "A").length,
  leave: working.filter((r) => r.mark === "L").length,
  streak: streaks(),
};

/* ───────── Exams ───────── */

/** `dateSheet` is the label of the date sheet in school.ts downloads.dateSheets. */
export const exams = [
  { id: "pt3", name: "Periodic Test III", short: "PT-III", when: "From 7 Dec 2026", start: "2026-12-07", note: "Demo dates: the school's calendar is to come", dateSheet: "PT-3", demo: true },
  { id: "pb2", name: "Pre-board II", short: "Pre-board", when: "Jan 2027", start: "2027-01-11", note: "Dates on the date sheet", dateSheet: "Pre-board 2", demo: true },
  { id: "pt4", name: "Periodic Test IV", short: "PT-IV", when: "Early Feb 2027", start: "2027-02-01", note: "Dates on the date sheet", dateSheet: "PT-4", demo: true },
];
/** Earlier date sheets (labels in school.ts downloads.dateSheets). */
export const pastDateSheets = ["PT-1", "PT-2"];

/**
 * The whole exam year, for the session timeline: periodic tests, the Term I examination, the pre-board and the
 * ICSE (Class X) board examinations. Every month is a demo estimate until the school's 2026–27 calendar arrives.
 * `dateSheet` names an entry in school.ts downloads.dateSheets.
 */
export const examYear: { short: string; when: string; end: string; approx: boolean; dateSheet?: string }[] = [
  { short: "PT-I", when: "Jul 2026", end: "2026-07-31", approx: true, dateSheet: "PT-1" },
  { short: "PT-II", when: "Aug 2026", end: "2026-08-31", approx: true, dateSheet: "PT-2" },
  { short: "Term I", when: "Sep 2026", end: "2026-09-30", approx: true },
  { short: "PT-III", when: "Dec 2026", end: "2026-12-15", approx: true, dateSheet: "PT-3" },
  { short: "Pre-board II", when: "Jan 2027", end: "2027-01-31", approx: true, dateSheet: "Pre-board 2" },
  { short: "PT-IV", when: "Feb 2027", end: "2027-02-10", approx: true, dateSheet: "PT-4" },
  { short: "ICSE Board", when: "From Feb 2027", end: "2027-03-31", approx: true },
];

/* ───────── Results ───────── */

export const terms = ["PT-I", "PT-II", "Term I"] as const;

/** Percentages per term, in the order of `terms`. ICSE reports Science and History, Civics & Geography as one subject each. Fictional. */
export const marks: { subject: string; short: string; scores: [number, number, number] }[] = [
  { subject: "English", short: "Eng", scores: [78, 82, 85] },
  { subject: "Hindi", short: "Hin", scores: [71, 76, 74] },
  { subject: "Mathematics", short: "Math", scores: [64, 72, 79] },
  { subject: "Science", short: "Sci", scores: [81, 77, 84] },
  { subject: "History, Civics & Geography", short: "HCG", scores: [75, 80, 78] },
  { subject: "Computer Applications", short: "Comp", scores: [88, 91, 93] },
];

/* ───────── Fees & transport ───────── */

export const fees = {
  perQuarter: "₹ 11,250",
  instalments: [
    { label: "Q1 · Apr – Jun", status: "paid" as const, note: "Paid 6 Apr 2026" },
    { label: "Q2 · Jul – Sep", status: "paid" as const, note: "Paid 3 Jul 2026" },
    { label: "Q3 · Oct – Dec", status: "paid" as const, note: "Paid 8 Oct 2026" },
    { label: "Q4 · Jan – Mar", status: "due" as const, note: "Due 10 Jan 2027" },
  ],
};

/**
 * Route 6, morning run (24 h). Stop names are Dehradun localities on the way to Mothrowala; the timings and the
 * order are a demo (the school runs 12 buses with live GPS). The afternoon run (`pm`) goes back the same way.
 * `you` marks the student's stop.
 */
export const busStops: { name: string; am: string; pm: string; you?: boolean; school?: boolean }[] = [
  { name: "Clock Tower", am: "07:40", pm: "15:00" },
  { name: "Prince Chowk", am: "07:47", pm: "14:52" },
  { name: "Dharampur", am: "07:53", pm: "14:46" },
  { name: "Ajabpur chowk", am: "08:00", pm: "14:40", you: true },
  { name: "Mothrowala", am: "08:09", pm: "14:30" },
  { name: "School", am: "08:20", pm: "14:20", school: true },
];

export const bus = {
  route: "Route 6",
  name: "Mothrowala – Ajabpur – Clock Tower",
  stop: "Ajabpur chowk",
  pickup: "8:00 am",
  drop: "2:40 pm",
  monthly: "₹ 1,450",
};
