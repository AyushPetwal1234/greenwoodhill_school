/** Pure LMS calculations shared by both portals: submission status, quiz scoring, gradebook, insights. */
import { ROSTERS, TERM_TEST } from "@/content/lms-demo";
import type { Assignment, Attempt, Course, LmsState, Pupil, Quiz, Submission } from "./types";

export type SubStatus = "returned" | "submitted" | "late" | "missing" | "open";

export function subStatus(a: Assignment, s: Submission | undefined, now: number): SubStatus {
  const due = Date.parse(a.due);
  if (s?.returnedAt) return "returned";
  if (s) return Date.parse(s.at) > due ? "late" : "submitted";
  return now > due ? "missing" : "open";
}
export const isLate = (a: Assignment, s: Submission | undefined) => !!s && Date.parse(s.at) > Date.parse(a.due);

export const STATUS_LABEL: Record<SubStatus, string> = {
  returned: "Returned",
  submitted: "Submitted",
  late: "Late",
  missing: "Missing",
  open: "Not yet",
};

/* ───────── quizzes ───────── */
export function quizMax(q: Quiz) {
  return q.questions.reduce((s, x) => s + x.marks, 0);
}

/** Marks for one attempt. Short answers count only once the teacher has marked them. */
export function scoreAttempt(q: Quiz, t: Attempt) {
  let score = 0;
  let pending = 0;
  const right: (boolean | null)[] = [];
  q.questions.forEach((x, i) => {
    const a = t.answers[i];
    if (x.kind === "short") {
      const m = t.shortMarks[i];
      if (m === undefined) {
        pending++;
        right.push(null);
      } else {
        score += m;
        right.push(m >= x.marks);
      }
      return;
    }
    const ok = a === x.answer;
    if (ok) score += x.marks;
    right.push(ok);
  });
  return { score, max: quizMax(q), pending, right };
}

/** Per-question share of pupils who got it right (difficulty bars), plus averages. */
export function quizStats(q: Quiz, attempts: Attempt[]) {
  const scored = attempts.map((t) => scoreAttempt(q, t));
  const perQ = q.questions.map((_, i) => {
    const marked = scored.filter((s) => s.right[i] !== null);
    return { right: marked.filter((s) => s.right[i]).length, of: marked.length };
  });
  const avg = scored.length ? scored.reduce((s, x) => s + x.score / x.max, 0) / scored.length : 0;
  const pending = scored.filter((s) => s.pending > 0).length;
  const bins = Array.from({ length: 5 }, () => 0);
  scored.forEach((s) => bins[Math.min(4, Math.floor((s.score / s.max) * 5))]++);
  return { perQ, avg, pending, bins, n: attempts.length };
}

/* ───────── courses ───────── */
export function courseProgress(s: LmsState, c: Course) {
  const p = s.progress[c.id] ?? { covered: [], current: null };
  return { covered: p.covered.length, total: c.chapters.length, pct: c.chapters.length ? p.covered.length / c.chapters.length : 0, current: p.current };
}

export const rosterFor = (c: Course): Pupil[] => ROSTERS[c.cls] ?? [];

/* ───────── gradebook ───────── */
export type GbColumn = { id: string; kind: "test" | "assignment" | "quiz"; name: string; max: number; at: string };
export type GbRow = {
  pupil: Pupil;
  cells: (number | null)[];
  /** Category percentages (null when nothing counts yet). */
  cat: { tests: number | null; assignments: number | null; quizzes: number | null };
  weighted: number | null;
  /** Percentages in date order, for the sparkline. */
  trend: number[];
};

export function gradebook(s: LmsState, c: Course, now: number) {
  const tests = s.tests.filter((t) => t.courseId === c.id);
  const asg = s.assignments.filter((a) => a.courseId === c.id && a.published);
  const qz = s.quizzes.filter((q) => q.courseId === c.id && q.published);
  const cols: GbColumn[] = [
    ...tests.map((t) => ({ id: t.id, kind: "test" as const, name: t.name, max: t.max, at: t.at })),
    ...asg.map((a) => ({ id: a.id, kind: "assignment" as const, name: a.title, max: a.maxMarks, at: a.due })),
    ...qz.map((q) => ({ id: q.id, kind: "quiz" as const, name: q.title, max: quizMax(q), at: q.closes })),
  ].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));

  const rows: GbRow[] = rosterFor(c).map((p) => {
    const cells: (number | null)[] = [];
    const pcts: Record<GbColumn["kind"], number[]> = { test: [], assignment: [], quiz: [] };
    const trend: number[] = [];
    for (const col of cols) {
      let v: number | null = null;
      let counts = false;
      if (col.kind === "test") {
        v = tests.find((t) => t.id === col.id)?.marks[p.id] ?? null;
        counts = v !== null;
      } else if (col.kind === "assignment") {
        const a = asg.find((x) => x.id === col.id)!;
        const sub = s.submissions.find((x) => x.assignmentId === a.id && x.pupilId === p.id);
        if (sub?.returnedAt && sub.marks !== undefined) {
          v = sub.marks;
          counts = true;
        } else if (!sub && now > Date.parse(a.due)) {
          v = 0; // missing work counts as zero once it is past due
          counts = true;
        }
      } else {
        const q = qz.find((x) => x.id === col.id)!;
        const t = s.attempts.find((x) => x.quizId === q.id && x.pupilId === p.id);
        if (t) {
          v = scoreAttempt(q, t).score;
          counts = true;
        } else if (now > Date.parse(q.closes)) {
          v = 0;
          counts = true;
        }
      }
      cells.push(v);
      if (counts && v !== null) {
        const pc = (v / col.max) * 100;
        pcts[col.kind].push(pc);
        trend.push(pc);
      }
    }
    const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
    const cat = { tests: mean(pcts.test), assignments: mean(pcts.assignment), quizzes: mean(pcts.quiz) };
    const parts = [
      [cat.tests, c.weights.tests],
      [cat.assignments, c.weights.assignments],
      [cat.quizzes, c.weights.quizzes],
    ].filter((x): x is [number, number] => x[0] !== null);
    const wsum = parts.reduce((a, [, w]) => a + w, 0);
    const weighted = wsum ? parts.reduce((a, [v, w]) => a + v * w, 0) / wsum : null;
    return { pupil: p, cells, cat, weighted, trend };
  });
  return { cols, rows };
}

/* ───────── class insights ───────── */
export type Concern = { pupil: Pupil; reasons: string[] };

export function concerns(s: LmsState, cls: string, now: number): Concern[] {
  const roster = ROSTERS[cls] ?? [];
  const courseIds = s.courses.filter((c) => c.cls === cls).map((c) => c.id);
  const asg = s.assignments.filter((a) => courseIds.includes(a.courseId) && a.published && Date.parse(a.due) < now);
  const out: Concern[] = [];
  for (const p of roster) {
    const reasons: string[] = [];
    const att = s.attendancePct[p.id];
    if (att !== undefined && att < 85) reasons.push(`Attendance ${att}%`);
    for (const cid of courseIds) {
      const t2 = s.tests.find((t) => t.courseId === cid && t.name === "PT-II");
      const t3 = s.tests.find((t) => t.courseId === cid && t.name === TERM_TEST);
      const a = t2?.marks[p.id], b = t3?.marks[p.id];
      if (t2 && t3 && a != null && b != null) {
        const drop = (a / t2.max - b / t3.max) * 100;
        if (drop >= 12) reasons.push(`Down ${Math.round(drop)} pts since PT-II`);
      }
    }
    const missing = asg.filter((a) => !s.submissions.some((x) => x.assignmentId === a.id && x.pupilId === p.id)).length;
    if (missing >= 1) reasons.push(`${missing} assignment${missing > 1 ? "s" : ""} missing`);
    // One missed assignment alone isn't a concern; anything else (or two missed) is.
    const onlyOneMissed = reasons.length === 1 && missing === 1;
    if (reasons.length && !onlyOneMissed) out.push({ pupil: p, reasons });
  }
  return out.sort((a, b) => b.reasons.length - a.reasons.length);
}

/** Class average per assessment (tests, in order) for one course. */
export function testAverages(s: LmsState, courseId: string) {
  return s.tests
    .filter((t) => t.courseId === courseId)
    .map((t) => {
      const vals = Object.values(t.marks).filter((v): v is number => v !== null);
      return { name: t.name, pct: vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length / t.max) * 100 : 0 };
    });
}
