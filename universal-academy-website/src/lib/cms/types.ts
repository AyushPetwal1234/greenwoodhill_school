import type { Status } from "@/content/school";

export type { Status };

export const DOC_CATEGORIES = [
  { id: "disclosure", label: "Mandatory disclosure" },
  { id: "circular", label: "Circular" },
  { id: "syllabus", label: "Syllabus" },
  { id: "datesheet", label: "Date sheet" },
  { id: "fee", label: "Fee structure" },
  { id: "form", label: "Form" },
  { id: "other", label: "Other" },
] as const;
export type DocCategory = (typeof DOC_CATEGORIES)[number]["id"];
export const DOC_CATEGORY_IDS = DOC_CATEGORIES.map((c) => c.id) as DocCategory[];

export type DocMeta = {
  id: string;
  title: string;
  category: DocCategory;
  /** Optional class, e.g. "Class X". Empty when not class specific. */
  cls: string;
  visible: boolean;
  filename: string;
  mime: string;
  ext: string;
  size: number;
  /** Number of stored chunks (0 for documents that already live in /public). */
  chunks: number;
  /** Version token that names the chunk keys, so a replacement never mixes with the old bytes. */
  ver: string;
  /** Existing public file (seeded documents). Uploaded documents are served from /files. */
  href?: string;
  createdAt: string;
  updatedAt: string;
  by: string;
};

export const NOTICE_CATEGORIES = ["General", "Admissions", "Academics", "Exams", "Fees", "Circular", "Holiday"] as const;
export type NoticeCategory = (typeof NOTICE_CATEGORIES)[number];

export type Notice = {
  id: string;
  title: string;
  body: string;
  category: NoticeCategory;
  /** ISO date shown on the site. */
  date: string;
  /** Seeded items keep their original wording ("Apr 2026"). */
  dateLabel?: string;
  /** Hidden until this date (schedule). Empty means now. */
  publishAt: string;
  /** Drops off the site after this date. Empty means never. */
  expiresAt: string;
  docId: string;
  status: "draft" | "published";
  createdAt: string;
  updatedAt: string;
  by: string;
};

export const EVENT_KINDS = ["Event", "Holiday", "Notice", "Trip", "Assembly", "PTM", "Exams", "Quiz"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export type SchoolEvent = {
  id: string;
  title: string;
  kind: EventKind;
  date: string;
  endDate: string;
  detail: string;
  docId: string;
  publishAt: string;
  expiresAt: string;
  status: "draft" | "published";
  createdAt: string;
  updatedAt: string;
  by: string;
};

export type WeekDay = { day: string; date: string; title: string; who: string; /** Media library key, or "" when an upload is used. */ image: string; /** Uploaded image document id. */ docId: string };
export type Week = { week: number; range: string; note: string; days: WeekDay[]; updatedAt: string; by: string };

export const VOICE_CATEGORIES = ["writing", "science", "sport", "art", "trip"] as const;
export type VoiceCat = (typeof VOICE_CATEGORIES)[number];
export type VoiceStatus = "pending" | "published" | "returned";

export type VoiceRecord = {
  id: string;
  title: string;
  body: string;
  category: VoiceCat;
  /** First name only. There is no surname field. */
  firstName: string;
  /** Class label such as "VIII-B". */
  cls: string;
  house: string;
  /** Date shown on the site (publication date). */
  date: string;
  submittedAt: string;
  status: VoiceStatus;
  consent: boolean;
  featured: boolean;
  pick: boolean;
  claps: number;
  editorNote: string;
  approvedBy: { role: string; name: string };
  /** House points awarded by this post (already counted in the seed totals for sample posts). */
  awarded: { published: number; featured: number; pick: number };
  seed?: boolean;
  /** Student account that wrote it, if any. */
  studentId?: string;
  updatedAt: string;
  by: string;
};

export type DisclosureOverride = { value?: string; docId?: string; confirmed?: boolean; updatedAt: string; by: string };
export type CredentialOverride = { value?: string; note?: string; confirmed?: boolean; updatedAt: string; by: string };

export type Settings = {
  credentials: Record<string, CredentialOverride>;
  contact: Record<"timings" | "phone" | "whatsapp", CredentialOverride>;
  updatedAt: string;
};

export type EnquiryMeta = { status: "new" | "contacted" | "closed"; notes: string; updatedAt: string; by: string };

export type Activity = { id: string; at: string; by: string; action: string; target: string };

export type AdminUser = { id: string; name: string; role: string };
