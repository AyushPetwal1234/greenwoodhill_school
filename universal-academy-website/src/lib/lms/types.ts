/** Types for the demo LMS shared by the teacher and student portals. All data is fictional. */

export type Pupil = { id: string; roll: number; name: string; cls: string };

export type Chapter = { id: string; n: number; title: string };

export type Course = {
  id: string;
  cls: string;
  subject: string;
  title: string;
  room: string;
  /** Book the chapters follow. */
  book: string;
  chapters: Chapter[];
  /** Weights for the gradebook: tests, assignments, quizzes (sum 100). */
  weights: { tests: number; assignments: number; quizzes: number };
};

export type FileMeta = { id: string; name: string; size: number; type: string };

export type Material = {
  id: string;
  courseId: string;
  chapterId: string;
  kind: "note" | "link" | "video" | "file";
  title: string;
  body?: string;
  url?: string;
  file?: FileMeta;
  /** Seeded file items with no real file behind them. */
  placeholder?: boolean;
  published: boolean;
  order: number;
  at: string;
};

export type Assignment = {
  id: string;
  courseId: string;
  chapterId?: string;
  title: string;
  instructions: string;
  due: string; // ISO
  maxMarks: number;
  materialIds: string[];
  published: boolean;
  at: string;
  /** pupil id → when a reminder went out. */
  reminded: Record<string, string>;
};

export type Submission = {
  id: string;
  assignmentId: string;
  pupilId: string;
  at: string;
  text: string;
  file?: FileMeta;
  marks?: number;
  comment?: string;
  returnedAt?: string;
};

export type Question =
  | { id: string; kind: "mcq"; text: string; options: string[]; answer: number; marks: number }
  | { id: string; kind: "tf"; text: string; answer: boolean; marks: number }
  | { id: string; kind: "short"; text: string; answer: string; marks: number };

export type Quiz = {
  id: string;
  courseId: string;
  chapterId?: string;
  title: string;
  /** Minutes, or null for untimed. */
  timeLimit: number | null;
  questions: Question[];
  published: boolean;
  closes: string; // ISO
  at: string;
};

export type Answer = number | boolean | string | null;

export type Attempt = {
  id: string;
  quizId: string;
  pupilId: string;
  at: string;
  seconds: number;
  answers: Answer[];
  /** Teacher marks for short answers (index → marks). */
  shortMarks: Record<number, number>;
};

export type Test = { id: string; courseId: string; name: string; max: number; at: string; marks: Record<string, number | null> };

export type Post = {
  id: string;
  courseId: string;
  author: string; // "teacher" or a pupil id
  text: string;
  pinned: boolean;
  announcement: boolean;
  at: string;
  replies: { id: string; author: string; text: string; at: string }[];
};

/** Quick homework set from the teacher dashboard (shows in the student portal's homework list). */
export type QuickHomework = { id: string; cls: string; subject: string; title: string; detail: string; due: string; at: string };

export type ClassNotice = { id: string; cls: string; title: string; body: string; at: string };

export type Leave = { id: string; type: string; from: string; to: string; reason: string; at: string; status: "pending" };

export type RegisterMark = "P" | "A" | "L";

export type LmsState = {
  v: number;
  seededAt: string;
  courses: Course[];
  /** courseId → chapter ids covered, and the chapter being taught now. */
  progress: Record<string, { covered: string[]; current: string | null }>;
  materials: Material[];
  assignments: Assignment[];
  submissions: Submission[];
  quizzes: Quiz[];
  attempts: Attempt[];
  tests: Test[];
  posts: Post[];
  homework: QuickHomework[];
  notices: ClassNotice[];
  leave: Leave[];
  /** date (YYYY-MM-DD) → class → register. */
  register: Record<string, Record<string, { marks: Record<string, RegisterMark>; at: string }>>;
  /** Seeded attendance % for the session so far, per pupil (for insights). */
  attendancePct: Record<string, number>;
  /** Daily class attendance % for the last 20 school days, per class (for insights). */
  attendanceTrend: Record<string, { date: string; pct: number }[]>;
};
