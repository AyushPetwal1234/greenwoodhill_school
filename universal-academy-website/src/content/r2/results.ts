import { results } from "@/content/school";
import type { Status } from "./types";

/**
 * Results highlights only: pass rates, counts, session. No score sheets, no toppers.
 * Greenwood Hills School has not published year-by-year ICSE (Class X) or ISC (Class XII) results, so `results.rows`
 * is empty and the module shows placeholders until the school sends its figures. Rows added to school.ts appear here.
 */
export type ResultRow = { cls: "X" | "XII"; year: string; registered: number; passed: number; pct: number; status: Status };

export const resultRows: ResultRow[] = results.rows.map((r) => ({
  cls: r.cls as "X" | "XII",
  year: r.year,
  registered: r.registered,
  passed: r.passed,
  pct: r.pct,
  status: "to-confirm",
}));

const latest = (cls: "X" | "XII"): ResultRow | undefined => resultRows.filter((r) => r.cls === cls).at(-1);

export const resultsHighlights = {
  session: "2025–26",
  source: results.source,
  classX: latest("X"),
  classXII: latest("XII"),
  totalStudents: resultRows.reduce((s, r) => s + r.registered, 0),
  totalPassed: resultRows.reduce((s, r) => s + r.passed, 0),
  /** Shown under the figures. Kept as a placeholder until the school publishes three years of results. */
  classXThreeYears: { pct: 0, status: "placeholder" as Status, text: "ICSE (Class X) and ISC (Class XII) results will appear here once the school shares them." },
  /** The figures the module shows while no results are published. */
  pending: [
    { label: "ICSE (Class X) pass rate", sub: "To come from the school" },
    { label: "ISC (Class XII) pass rate", sub: "To come from the school" },
    { label: "Students in the boards", sub: "Class X and XII" },
  ],
  note: "No board results are published on the school's website yet.",
};
