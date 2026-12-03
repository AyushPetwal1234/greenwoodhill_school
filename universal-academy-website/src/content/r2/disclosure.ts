import { leaders, school, stats } from "@/content/school";
import { resultRows } from "./results";
import type { Status } from "./types";

/**
 * School information, in the disclosure table the template was built with. Greenwood Hills School is a CISCE
 * (ICSE / ISC) school, so the old board-specific format does not apply; this page lists what a parent would look for,
 * in five sections. Filled only from the school's own website (Admissions, Facilities, About and Contact pages, saved in
 * ../_research/site). Anything the school has not published is an empty row and shows "Not yet supplied".
 * `file` links a public copy in /public/docs when the school sends one; none exist yet.
 */
export type DisclosureRow = { id: string; label: string; value: string; status: Status; /** Public URL when a copy exists in /public/docs */ file: string | null; /** Original file the school can upload */ sourceFile?: string };
export type DisclosureSection = { id: "A" | "B" | "C" | "D" | "E"; title: string; rows: DisclosureRow[] };

const row = (id: string, label: string, value: string, status: Status = "real", extra: Partial<DisclosureRow> = {}): DisclosureRow => ({ id, label, value, status, file: null, ...extra });
const missing = (id: string, label: string, extra: Partial<DisclosureRow> = {}) => row(id, label, "", "placeholder", extra);
const known = (v: string) => !!v && !/to confirm/i.test(v);
const leader = (id: string) => leaders.find((l) => l.id === id);
const principal = leader("principal");
const advisor = leader("director");
const T = school.timings;

export const disclosure: DisclosureSection[] = [
  {
    id: "A", title: "General information",
    rows: [
      row("a1", "Name of school", school.fullName.toUpperCase()),
      row("a2", "Board", `${school.board}, New Delhi: ICSE (Class X) and ISC (Class XII)`),
      known(school.affiliationNo) ? row("a3", "CISCE school code", school.affiliationNo) : missing("a3", "CISCE school code"),
      row("a4", "Address", `${school.address.line1}, Dehradun, ${school.address.state}`),
      missing("a4b", "PIN code"),
      row("a5", "Principal", principal ? principal.name : "", principal ? "real" : "placeholder"),
      row("a5b", "Academic Advisor", advisor ? advisor.name : "", advisor ? "real" : "placeholder"),
      row("a6", "School email", school.email),
      row("a7", "Phone", school.phones.join(", ")),
      row("a8", "Website", school.website.replace(/^https?:\/\//, "")),
      row("a9", "Established", `${school.founded.month} ${school.founded.year}`),
      row("a10", "Classes, medium and type", `${school.grades} · English medium · co-educational day school`),
    ],
  },
  {
    id: "B", title: "Documents and certificates",
    rows: [
      missing("b1", "CISCE affiliation letter"),
      missing("b2", "Society / trust registration"),
      missing("b3", "No-objection certificate from the State Government"),
      missing("b4", "Recognition under the RTE Act 2009"),
      missing("b5", "Building safety certificate"),
      missing("b6", "Fire safety certificate"),
      missing("b8a", "Health and sanitation certificate"),
      missing("b8b", "Drinking water test report"),
    ],
  },
  {
    id: "C", title: "Admissions, fees and results",
    rows: [
      row("c0", "Admissions open", `${school.admissionsOpen} session, Playgroup to Class XII`),
      row("c0b", "Admission process", "Enquiry or admission form · documents · interaction with the child and parents · written assessment in English and Mathematics for Class I and above · admission formalities"),
      row("c0c", "Transfer certificate", "Signed and authenticated by the District Education Officer (DEO); due within one month of admission, which is provisional until then"),
      row("c1", "Fee structure", "Not published by the school. Directories estimate ₹22,800 – ₹60,000 a year, by class", "to-confirm"),
      row("c1b", "Fee regulations", "Fees apply from 1 April · 10% annual revision · non-refundable, non-transferable and non-adjustable · 90 days' written notice to withdraw"),
      row("c1c", "School timings", `Summer (${T.summer.months}) ${T.summer.hours} · Winter (${T.winter.months}) ${T.winter.hours}`),
      row("c1d", "Attendance", "At least 75% to sit examinations; compulsory on 26 January, 15 August and the first and last days of each term"),
      missing("c2", "Academic calendar 2026–27"),
      missing("c3", "School management committee"),
      ...(resultRows.length
        ? resultRows.map((r) => row(`c5-${r.cls}-${r.year}`, `${r.cls === "X" ? "ICSE (Class X)" : "ISC (Class XII)"} · ${r.year}`, `${r.registered} registered · ${r.passed} passed · ${r.pct}%`, r.status))
        : [missing("c5x", "ICSE (Class X) results"), missing("c5xii", "ISC (Class XII) results")]),
    ],
  },
  {
    id: "D", title: "Staff",
    rows: [
      row("d1", "Principal", principal ? principal.name : "1", principal ? "real" : "placeholder"),
      row("d1b", "Academic Advisor", advisor ? advisor.name : "", advisor ? "real" : "placeholder"),
      missing("d4", "Total number of teachers"),
      missing("d4d", "Teachers with designation and qualification"),
      missing("d5", "Student–teacher ratio"),
      missing("d6", "Special educator"),
      missing("d7", "Counsellor and wellness teacher"),
    ],
  },
  {
    id: "E", title: "Campus and facilities",
    rows: [
      row("e1", "Campus area", `${stats.campus.value} ${stats.campus.unit}`),
      row("e1b", "New building", `${stats.building.value.toLocaleString("en-IN")} ${stats.building.unit}`),
      row("e2", "Classrooms", String(stats.classrooms.value)),
      row("e3", "Laboratories", "Physics, Chemistry, Biology and Computer"),
      row("e3e", "Computer lab", `${stats.computers.value} computers, LAN connected, Wi-Fi enabled`),
      row("e3h", "Activity spaces", "An activity room and dedicated activity spaces"),
      row("e4", "Library", `${stats.library.value.toLocaleString("en-IN")}+ books, 60 seats`),
      row("e5", "Internet facility", "Yes (LAN and Wi-Fi in the computer lab)"),
      row("e10", "Sports", `A ${stats.cricket.value.toLocaleString("en-IN")} sq ft cricket ground, a basketball court, fencing, roller skating and taekwondo`),
      row("e11", "School transport", `${stats.buses.value} buses, about 600 students, routes up to 50 km, live GPS tracking on every bus`),
      row("e12", "Security", `${stats.cctv.value} CCTV cameras; male and female guards check at the gates`),
      missing("e6", "Number of girls' toilets"),
      missing("e7", "Number of boys' toilets"),
      missing("e8", "Toilets for children with special needs (CWSN)"),
    ],
  },
];

export const disclosureMeta = {
  /** Date the page was last checked against the school's website. */
  lastUpdated: { value: "3 December 2026", status: "to-confirm" as Status, note: "Compiled from the school's website. The school confirms each item." },
  format: "CISCE · ICSE & ISC",
  /** CISCE affiliation details are not published on the school's website. */
  affiliationValidTo: { value: known(school.affiliationValid) ? school.affiliationValid : "to be confirmed", status: (known(school.affiliationValid) ? "real" : "placeholder") as Status, note: "The CISCE school code and affiliation details are to come from the school." },
  note: "Greenwood is a CISCE school. This page gathers the school's own published information for parents; empty rows wait for the school.",
};
