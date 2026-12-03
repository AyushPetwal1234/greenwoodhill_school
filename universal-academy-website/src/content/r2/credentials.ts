import { school, stats } from "@/content/school";
import type { Status, Tagged } from "./types";

/** Items for the header credentials strip and the facts row. Sources: school.ts (the school's own website). */
export type Credential = Tagged<{ id: string; label: string; value: string; note?: string }>;

/** school.ts holds "to confirm" until the school sends its CISCE code. */
const known = (v: string) => !!v && !/to confirm/i.test(v);
const code = (v: string): { value: string; status: Status } => (known(v) ? { value: v, status: "real" } : { value: "To confirm", status: "placeholder" });

export const credentials: Credential[] = [
  { id: "board", label: "Board", value: school.board, note: `${school.boardExams} · New Delhi`, status: "real" },
  { id: "affiliation", label: "CISCE affiliation no.", ...code(school.affiliationNo), note: "To come from the school" },
  { id: "code", label: "CISCE school code", ...code(school.schoolCode), note: "To come from the school" },
  { id: "classes", label: "Classes", value: school.gradesShort, note: "Day school", status: "real" },
  { id: "founded", label: "Founded", value: `${school.founded.month} ${school.founded.year}`, note: `${school.yearsOfExcellence} years`, status: "real" },
  { id: "campus", label: "Campus", value: `${stats.campus.value} ${stats.campus.unit}`, note: stats.campus.detail, status: "real" },
  { id: "teachers", label: "Teachers", value: "—", note: "To come from the school", status: "placeholder" },
  { id: "classrooms", label: "Classrooms", value: String(stats.classrooms.value), note: stats.classrooms.detail, status: "real" },
  { id: "labs", label: "Labs", value: String(stats.labs.value), note: stats.labs.detail, status: "real" },
  { id: "medium", label: "Medium", value: "English", note: "Co-educational", status: "real" },
  // Greenwood does not publish a student–teacher ratio. The school must supply a measured figure.
  { id: "ratio", label: "Student–teacher ratio", value: "—", note: "To come from the school", status: "placeholder" },
];

/** Short list for the header strip. */
export const stripIds = ["board", "affiliation", "classes", "founded", "campus"] as const;

export const credentialById = (id: string) => credentials.find((c) => c.id === id);

export const society = { name: school.society, status: (known(school.society) ? "real" : "placeholder") as Status };
export const contact = { phone: school.phones[0], phones: school.phones, email: school.email, address: [school.address.line1, school.address.line2], mapsQuery: school.address.mapsQuery };
