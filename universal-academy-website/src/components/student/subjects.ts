/**
 * One subject colour system for the whole dashboard (day dial, homework, results radar).
 * The colours themselves are CSS tokens (`--s-math`, `--s-sci` …) set per direction in
 * student-{a,b,c}.css, so each direction keeps its own palette with enough contrast.
 */
export type SubjectKey = "eng" | "hin" | "math" | "sci" | "sst" | "it" | "other";

const MAP: Record<string, SubjectKey> = {
  English: "eng",
  Hindi: "hin",
  Mathematics: "math",
  Science: "sci",
  Physics: "sci",
  Chemistry: "sci",
  Biology: "sci",
  "History & Civics": "sst",
  Geography: "sst",
  "History, Civics & Geography": "sst",
  "Computer Applications": "it",
};

export const subjectKey = (subject: string): SubjectKey => MAP[subject] ?? "other";

/** `style` for an element whose `--c` should be the subject's colour. */
export const subjectStyle = (subject: string) => ({ "--c": `var(--s-${subjectKey(subject)})` }) as React.CSSProperties;

const SHORT: Record<string, string> = {
  English: "Eng",
  Hindi: "Hin",
  Mathematics: "Maths",
  Science: "Sci",
  Physics: "Phy",
  Chemistry: "Chem",
  Biology: "Bio",
  "History & Civics": "Hist",
  Geography: "Geo",
  "History, Civics & Geography": "HCG",
  "Computer Applications": "Comp",
  "Club activity": "Club",
  "Free period": "Free",
};
export const subjectShort = (subject: string) => SHORT[subject] ?? subject;
