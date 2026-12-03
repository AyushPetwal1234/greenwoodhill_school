/**
 * Teacher portal demo data. EVERYTHING here is fictional: the teacher, the timetable, duties and leave.
 * The class rosters and the LMS content (courses, materials, assignments, quizzes) are in lms-demo.ts.
 *
 * Credentials: see docs/TEACHER_DEMO.md. The server checks the password against the scrypt hash below;
 * the plain value is only passed (as a prop, from the server page) to the "Use demo teacher" button.
 */
import type { Lesson } from "./student-demo";

export const DEMO_TEACHER_ID = "demo-t-sci";

/** What the "Use demo teacher" button types into the form. Server-only import. */
export const demoTeacherLogin = {
  staffId: "GHS0412",
  password: "Chalk-Doon-6153",
};

/** scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }) — hex. */
export const demoTeacherCredential = {
  staffId: "GHS0412",
  teacherId: DEMO_TEACHER_ID,
  salt: "1f3b4b57ee458ca666d13cc8b7502618",
  hash: "dd6e62bb9c86124887d4bb77280f7419c4ce3ff71043af4e2d57903fe12ee816bd8f6920da49d079421faf10a0a376cfbf1d30f44b2dfc956818095ded44f916",
  params: { N: 16384, r: 8, p: 1, keylen: 64 },
};

export const demoTeacher = {
  id: DEMO_TEACHER_ID,
  name: "Meenakshi Thapliyal",
  /** How students and the greeting address her. */
  short: "Mrs Thapliyal",
  first: "Meenakshi",
  initials: "MT",
  staffId: "GHS0412",
  subject: "Chemistry",
  department: "Science department",
  classTeacherOf: "X-B",
  session: "2026–27",
};

/** A teacher's lesson: the student timetable's Lesson plus the class taught. */
export type TLesson = Lesson & { cls?: string };

const X = (room = "Room 204"): TLesson => ({ subject: "Chemistry", room, cls: "X-B" });
const XA: TLesson = { subject: "Chemistry", room: "Room 203", cls: "X-A" };
const IX: TLesson = { subject: "Chemistry", room: "Room 108", cls: "IX-A" };
const XI: TLesson = { subject: "Chemistry", room: "Chemistry lab", cls: "XI Science" };
const FREE: TLesson = { subject: "Free period", room: "Staff room" };

/**
 * Eight periods a day, Monday (1) to Saturday (6). Every X-B Chemistry period matches the demo student's
 * timetable in student-demo.ts (same period, same room), so the two portals tell one story.
 */
export const teacherTimetable: Record<number, TLesson[]> = {
  1: [XI, FREE, X("Chemistry lab"), IX, FREE, XA, XI, FREE],
  2: [IX, XA, FREE, X("Chemistry lab"), X("Chemistry lab"), FREE, XI, FREE],
  3: [IX, FREE, XI, XA, IX, FREE, FREE, XI],
  4: [FREE, XA, IX, XI, FREE, XA, FREE, X()],
  5: [XA, XI, FREE, X("Chemistry lab"), IX, FREE, XI, FREE],
  6: [FREE, IX, FREE, XA, FREE, { subject: "Club activity", room: "Activity Room", cls: "Science club" }, FREE, FREE],
};

/** Duties and substitutions for the week (by weekday). Fictional. */
export const duties: { dow: number; when: string; what: string; where: string; kind: "duty" | "sub" | "meeting" }[] = [
  { dow: 1, when: "8:20", what: "Gate duty", where: "Main gate", kind: "duty" },
  { dow: 2, when: "Period 6", what: "Substitution: IX-B Mathematics", where: "Room 109", kind: "sub" },
  { dow: 2, when: "2:10", what: "Bus duty, routes 4–6", where: "Bus bay", kind: "duty" },
  { dow: 3, when: "2:20", what: "Science department meeting", where: "Physics lab", kind: "meeting" },
  { dow: 4, when: "Lunch", what: "Lunch supervision", where: "Junior block", kind: "duty" },
  { dow: 5, when: "Period 8", what: "Substitution: X-A English", where: "Room 203", kind: "sub" },
  { dow: 6, when: "12:05", what: "Science club", where: "Activity Room", kind: "duty" },
];

/** Leave entitlement for the session (demo). */
export const leaveBalance = [
  { key: "CL", label: "Casual leave", total: 12, used: 4 },
  { key: "ML", label: "Medical leave", total: 10, used: 1 },
  { key: "EL", label: "Earned leave", total: 15, used: 0 },
];
