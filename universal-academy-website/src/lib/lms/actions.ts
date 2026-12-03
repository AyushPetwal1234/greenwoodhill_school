"use server";
/**
 * Server Actions for the demo LMS. Teacher actions need the teacher cookie; pupil actions need the student
 * cookie. Every action validates its input, writes through the serialised store and refreshes the page.
 */
import { refresh } from "next/cache";
import { DEMO_STUDENT_ID } from "@/content/student-demo";
import { ROSTERS } from "@/content/lms-demo";
import { teacherId } from "@/components/teacher/server/session";
import { getSession as studentSession } from "@/components/student/server/session";
import { mutate, newId, saveUpload } from "./store";
import type { Answer, FileMeta, Material, Question, RegisterMark } from "./types";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const isoDate = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
const fail = (error: string): Result => ({ ok: false, error });

async function teacher(): Promise<boolean> {
  return !!(await teacherId());
}
async function pupil(): Promise<string | null> {
  const s = await studentSession();
  return s?.sub === DEMO_STUDENT_ID ? s.sub : null;
}
const SIGNED_OUT = "Your session has ended. Please sign in again.";

/** "2026-11-06" at 8 pm IST → ISO */
const dueIso = (d: string) => new Date(`${d}T20:00:00+05:30`).toISOString();

/* ═════════ teacher: dashboard ═════════ */

export async function submitRegister(cls: string, marks: Record<string, RegisterMark>, date: string): Promise<Result> {
  if (!(await teacher())) return fail(SIGNED_OUT);
  const roster = ROSTERS[cls];
  if (!roster || !isoDate(date)) return fail("Unknown class.");
  const clean: Record<string, RegisterMark> = {};
  for (const p of roster) {
    const m = marks[p.id];
    if (m !== "P" && m !== "A" && m !== "L") return fail(`Mark roll ${p.roll} first.`);
    clean[p.id] = m;
  }
  await mutate((s) => {
    (s.register[date] ??= {})[cls] = { marks: clean, at: new Date().toISOString() };
  });
  refresh();
  return { ok: true };
}

export async function addQuickHomework(input: { cls: string; subject: string; title: string; detail: string; due: string }): Promise<Result> {
  if (!(await teacher())) return fail(SIGNED_OUT);
  const cls = str(input.cls, 20), title = str(input.title, 120), detail = str(input.detail, 400), due = isoDate(input.due);
  if (!ROSTERS[cls]) return fail("Pick a class.");
  if (!title) return fail("Give the homework a title.");
  if (!due) return fail("Pick a due date.");
  const id = newId("hw-");
  await mutate((s) => {
    s.homework.unshift({ id, cls, subject: str(input.subject, 40) || "Chemistry", title, detail, due, at: new Date().toISOString() });
  });
  refresh();
  return { ok: true, id };
}

export async function deleteQuickHomework(id: string): Promise<Result> {
  if (!(await teacher())) return fail(SIGNED_OUT);
  await mutate((s) => {
    s.homework = s.homework.filter((h) => h.id !== id);
  });
  refresh();
  return { ok: true };
}

export async function postClassNotice(input: { cls: string; title: string; body: string }): Promise<Result> {
  if (!(await teacher())) return fail(SIGNED_OUT);
  const title = str(input.title, 100), body = str(input.body, 500), cls = str(input.cls, 20);
  if (!ROSTERS[cls]) return fail("Pick a class.");
  if (!title) return fail("Add a title.");
  await mutate((s) => {
    s.notices.unshift({ id: newId("n"), cls, title, body, at: new Date().toISOString() });
  });
  refresh();
  return { ok: true };
}

export async function requestLeave(input: { type: string; from: string; to: string; reason: string }): Promise<Result> {
  if (!(await teacher())) return fail(SIGNED_OUT);
  const from = isoDate(input.from), to = isoDate(input.to) || from;
  if (!from) return fail("Pick the first day.");
  if (to < from) return fail("The last day is before the first.");
  await mutate((s) => {
    s.leave.unshift({ id: newId("l"), type: str(input.type, 4) || "CL", from, to, reason: str(input.reason, 300), at: new Date().toISOString(), status: "pending" });
  });
  refresh();
  return { ok: true };
}

export async function saveTestMarks(testId: string, marks: Record<string, number | null>): Promise<Result> {
  if (!(await teacher())) return fail(SIGNED_OUT);
  let err = "";
  await mutate((s) => {
    const t = s.tests.find((x) => x.id === testId);
    if (!t) return void (err = "Unknown test.");
    for (const [id, v] of Object.entries(marks)) {
      if (!(id in t.marks)) continue;
      if (v === null) t.marks[id] = null;
      else if (Number.isFinite(v) && v >= 0 && v <= t.max) t.marks[id] = Math.round(v * 2) / 2;
    }
  });
  if (err) return fail(err);
  refresh();
  return { ok: true };
}

/* ═════════ teacher: courses & materials ═════════ */

export async function setChapter(courseId: string, chapterId: string, covered: boolean, current?: boolean): Promise<Result> {
  if (!(await teacher())) return fail(SIGNED_OUT);
  await mutate((s) => {
    const p = (s.progress[courseId] ??= { covered: [], current: null });
    p.covered = p.covered.filter((x) => x !== chapterId);
    if (covered) p.covered.push(chapterId);
    if (current) p.current = chapterId;
    else if (covered && p.current === chapterId) p.current = null;
  });
  refresh();
  return { ok: true };
}

export async function addMaterial(fd: FormData): Promise<Result> {
  if (!(await teacher())) return fail(SIGNED_OUT);
  const courseId = str(fd.get("courseId"), 40), chapterId = str(fd.get("chapterId"), 20);
  const kind = str(fd.get("kind"), 10) as Material["kind"];
  const title = str(fd.get("title"), 140);
  if (!["note", "link", "video", "file"].includes(kind)) return fail("Pick a type.");
  if (!title) return fail("Give it a title.");
  const m: Omit<Material, "order"> = { id: newId("m"), courseId, chapterId, kind, title, published: fd.get("published") === "on", at: new Date().toISOString() };
  if (kind === "note") {
    m.body = str(fd.get("body"), 6000);
    if (!m.body) return fail("Write the note first.");
  } else if (kind === "link" || kind === "video") {
    const url = str(fd.get("url"), 500);
    try {
      const u = new URL(url);
      if (!/^https?:$/.test(u.protocol)) throw new Error();
    } catch {
      return fail("Paste a full web address, starting with https://");
    }
    m.url = url;
  } else {
    const f = fd.get("file");
    if (!(f instanceof File)) return fail("Choose a file.");
    const meta = await saveUpload(f);
    if ("error" in meta) return fail(meta.error);
    m.file = meta;
  }
  let bad = false;
  await mutate((s) => {
    const c = s.courses.find((x) => x.id === courseId);
    if (!c || !c.chapters.some((x) => x.id === chapterId)) return void (bad = true);
    const order = s.materials.filter((x) => x.courseId === courseId && x.chapterId === chapterId).length;
    s.materials.push({ ...m, order });
  });
  if (bad) return fail("Unknown chapter.");
  refresh();
  return { ok: true, id: m.id };
}

export async function updateMaterial(id: string, patch: { published?: boolean; title?: string; body?: string }): Promise<Result> {
  if (!(await teacher())) return fail(SIGNED_OUT);
  await mutate((s) => {
    const m = s.materials.find((x) => x.id === id);
    if (!m) return;
    if (typeof patch.published === "boolean") m.published = patch.published;
    if (patch.title !== undefined && str(patch.title, 140)) m.title = str(patch.title, 140);
    if (patch.body !== undefined && m.kind === "note") m.body = str(patch.body, 6000);
  });
  refresh();
  return { ok: true };
}

export async function deleteMaterial(id: string): Promise<Result> {
  if (!(await teacher())) return fail(SIGNED_OUT);
  await mutate((s) => {
    s.materials = s.materials.filter((x) => x.id !== id);
  });
  refresh();
  return { ok: true };
}

export async function reorderMaterials(courseId: string, chapterId: string, ids: string[]): Promise<Result> {
  if (!(await teacher())) return fail(SIGNED_OUT);
  await mutate((s) => {
    ids.forEach((id, i) => {
      const m = s.materials.find((x) => x.id === id && x.courseId === courseId && x.chapterId === chapterId);
      if (m) m.order = i;
    });
  });
  refresh();
  return { ok: true };
}

/* ═════════ teacher: assignments ═════════ */

export async function createAssignment(input: { courseId: string; chapterId: string; title: string; instructions: string; due: string; maxMarks: number; materialIds: string[]; published: boolean }): Promise<Result> {
  if (!(await teacher())) return fail(SIGNED_OUT);
  const title = str(input.title, 140), instructions = str(input.instructions, 3000), due = isoDate(input.due);
  const max = Math.round(Number(input.maxMarks));
  if (!title) return fail("Give the assignment a title.");
  if (!instructions) return fail("Add instructions for the class.");
  if (!due) return fail("Pick a due date.");
  if (!(max >= 1 && max <= 100)) return fail("Max marks must be between 1 and 100.");
  const id = newId("a");
  let bad = false;
  await mutate((s) => {
    if (!s.courses.some((c) => c.id === input.courseId)) return void (bad = true);
    const mats = (input.materialIds ?? []).filter((m) => s.materials.some((x) => x.id === m && x.courseId === input.courseId));
    s.assignments.push({ id, courseId: input.courseId, chapterId: str(input.chapterId, 20) || undefined, title, instructions, due: dueIso(due), maxMarks: max, materialIds: mats, published: !!input.published, at: new Date().toISOString(), reminded: {} });
  });
  if (bad) return fail("Unknown class.");
  refresh();
  return { ok: true, id };
}

export async function returnSubmission(id: string, marks: number, comment: string): Promise<Result> {
  if (!(await teacher())) return fail(SIGNED_OUT);
  let err = "";
  await mutate((s) => {
    const sub = s.submissions.find((x) => x.id === id);
    const a = sub && s.assignments.find((x) => x.id === sub.assignmentId);
    if (!sub || !a) return void (err = "Unknown submission.");
    const m = Number(marks);
    if (!(Number.isFinite(m) && m >= 0 && m <= a.maxMarks)) return void (err = `Marks must be 0 to ${a.maxMarks}.`);
    sub.marks = Math.round(m * 2) / 2;
    sub.comment = str(comment, 800);
    sub.returnedAt = new Date().toISOString();
  });
  if (err) return fail(err);
  refresh();
  return { ok: true };
}

export async function remindMissing(assignmentId: string): Promise<Result & { count?: number }> {
  if (!(await teacher())) return fail(SIGNED_OUT);
  let count = 0;
  await mutate((s) => {
    const a = s.assignments.find((x) => x.id === assignmentId);
    const c = a && s.courses.find((x) => x.id === a.courseId);
    if (!a || !c) return;
    const now = new Date().toISOString();
    for (const p of ROSTERS[c.cls] ?? []) {
      if (s.submissions.some((x) => x.assignmentId === a.id && x.pupilId === p.id)) continue;
      a.reminded[p.id] = now;
      count++;
    }
  });
  refresh();
  return { ok: true, count };
}

/* ═════════ teacher: quizzes ═════════ */

function cleanQuestions(raw: unknown): Question[] | string {
  if (!Array.isArray(raw) || !raw.length) return "Add at least one question.";
  if (raw.length > 30) return "Keep a quiz to 30 questions.";
  const out: Question[] = [];
  for (const [i, q] of raw.entries()) {
    const text = str(q?.text, 400);
    const marks = Math.max(1, Math.min(10, Math.round(Number(q?.marks) || 1)));
    if (!text) return `Question ${i + 1} needs its text.`;
    const id = `q${i + 1}`;
    if (q.kind === "mcq") {
      const options = (Array.isArray(q.options) ? q.options : []).map((o: unknown) => str(o, 160)).filter(Boolean);
      if (options.length < 2) return `Question ${i + 1} needs at least two options.`;
      const answer = Number(q.answer);
      if (!(answer >= 0 && answer < options.length)) return `Pick the right option for question ${i + 1}.`;
      out.push({ id, kind: "mcq", text, options, answer, marks });
    } else if (q.kind === "tf") {
      out.push({ id, kind: "tf", text, answer: !!q.answer, marks });
    } else if (q.kind === "short") {
      out.push({ id, kind: "short", text, answer: str(q.answer, 400), marks });
    } else return `Question ${i + 1} has an unknown type.`;
  }
  return out;
}

export async function createQuiz(input: { courseId: string; chapterId: string; title: string; timeLimit: number | null; closes: string; questions: unknown; published: boolean }): Promise<Result> {
  if (!(await teacher())) return fail(SIGNED_OUT);
  const title = str(input.title, 140), closes = isoDate(input.closes);
  if (!title) return fail("Give the quiz a title.");
  if (!closes) return fail("Pick a closing date.");
  const qs = cleanQuestions(input.questions);
  if (typeof qs === "string") return fail(qs);
  const tl = input.timeLimit === null ? null : Math.max(1, Math.min(120, Math.round(Number(input.timeLimit) || 10)));
  const id = newId("q");
  let bad = false;
  await mutate((s) => {
    if (!s.courses.some((c) => c.id === input.courseId)) return void (bad = true);
    s.quizzes.push({ id, courseId: input.courseId, chapterId: str(input.chapterId, 20) || undefined, title, timeLimit: tl, questions: qs, published: !!input.published, closes: dueIso(closes), at: new Date().toISOString() });
  });
  if (bad) return fail("Unknown class.");
  refresh();
  return { ok: true, id };
}

export async function setQuizPublished(id: string, published: boolean): Promise<Result> {
  if (!(await teacher())) return fail(SIGNED_OUT);
  await mutate((s) => {
    const q = s.quizzes.find((x) => x.id === id);
    if (q) q.published = published;
  });
  refresh();
  return { ok: true };
}

export async function markShort(attemptId: string, index: number, marks: number): Promise<Result> {
  if (!(await teacher())) return fail(SIGNED_OUT);
  await mutate((s) => {
    const t = s.attempts.find((x) => x.id === attemptId);
    const q = t && s.quizzes.find((x) => x.id === t.quizId);
    const question = q?.questions[index];
    if (!t || !question || question.kind !== "short") return;
    t.shortMarks[index] = Math.max(0, Math.min(question.marks, Math.round(Number(marks))));
  });
  refresh();
  return { ok: true };
}

/* ═════════ discussion (both) ═════════ */

async function author(): Promise<string | null> {
  if (await teacher()) return "teacher";
  return pupil();
}

export async function addPost(courseId: string, text: string, announcement = false): Promise<Result> {
  const who = await author();
  if (!who) return fail(SIGNED_OUT);
  const body = str(text, 1500);
  if (!body) return fail("Write something first.");
  await mutate((s) => {
    if (!s.courses.some((c) => c.id === courseId)) return;
    s.posts.unshift({ id: newId("p"), courseId, author: who, text: body, pinned: false, announcement: who === "teacher" && announcement, at: new Date().toISOString(), replies: [] });
  });
  refresh();
  return { ok: true };
}

export async function addReply(postId: string, text: string): Promise<Result> {
  const who = await author();
  if (!who) return fail(SIGNED_OUT);
  const body = str(text, 1000);
  if (!body) return fail("Write a reply first.");
  await mutate((s) => {
    s.posts.find((p) => p.id === postId)?.replies.push({ id: newId("r"), author: who, text: body, at: new Date().toISOString() });
  });
  refresh();
  return { ok: true };
}

export async function togglePin(postId: string): Promise<Result> {
  if (!(await teacher())) return fail(SIGNED_OUT);
  await mutate((s) => {
    const p = s.posts.find((x) => x.id === postId);
    if (p) p.pinned = !p.pinned;
  });
  refresh();
  return { ok: true };
}

/* ═════════ pupil ═════════ */

export async function submitAssignment(fd: FormData): Promise<Result> {
  const me = await pupil();
  if (!me) return fail(SIGNED_OUT);
  const assignmentId = str(fd.get("assignmentId"), 40);
  const text = str(fd.get("text"), 4000);
  const f = fd.get("file");
  let file: FileMeta | undefined;
  if (f instanceof File && f.size > 0) {
    const meta = await saveUpload(f);
    if ("error" in meta) return fail(meta.error);
    file = meta;
  }
  if (!text && !file) return fail("Write your answer or attach a file.");
  let err = "";
  await mutate((s) => {
    const a = s.assignments.find((x) => x.id === assignmentId && x.published);
    if (!a) return void (err = "This assignment isn't open.");
    const existing = s.submissions.find((x) => x.assignmentId === a.id && x.pupilId === me);
    if (existing?.returnedAt) return void (err = "Your teacher has already returned this one.");
    if (existing) {
      existing.text = text;
      existing.at = new Date().toISOString();
      if (file) existing.file = file;
    } else s.submissions.push({ id: newId("s"), assignmentId: a.id, pupilId: me, at: new Date().toISOString(), text, file });
  });
  if (err) return fail(err);
  refresh();
  return { ok: true };
}

export async function submitQuiz(quizId: string, answers: Answer[], seconds: number): Promise<Result> {
  const me = await pupil();
  if (!me) return fail(SIGNED_OUT);
  let err = "";
  let id = "";
  await mutate((s) => {
    const q = s.quizzes.find((x) => x.id === quizId && x.published);
    if (!q) return void (err = "This quiz isn't open.");
    if (Date.now() > Date.parse(q.closes)) return void (err = "This quiz has closed.");
    if (s.attempts.some((x) => x.quizId === q.id && x.pupilId === me)) return void (err = "You've already taken this quiz.");
    const clean: Answer[] = q.questions.map((x, i) => {
      const a = Array.isArray(answers) ? answers[i] : null;
      if (x.kind === "mcq") return typeof a === "number" && a >= 0 && a < x.options.length ? a : null;
      if (x.kind === "tf") return typeof a === "boolean" ? a : null;
      return typeof a === "string" ? a.trim().slice(0, 600) : null;
    });
    id = newId("t");
    s.attempts.push({ id, quizId: q.id, pupilId: me, at: new Date().toISOString(), seconds: Math.max(0, Math.min(7200, Math.round(seconds))), answers: clean, shortMarks: {} });
  });
  if (err) return fail(err);
  refresh();
  return { ok: true, id };
}
