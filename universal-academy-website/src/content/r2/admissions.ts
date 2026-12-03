import { school } from "@/content/school";
import type { Status } from "./types";

/**
 * Sources: Greenwood Hills School's own Admissions page (process, Playgroup age rule, documents, admission notes,
 * rules and regulations) and Facilities page (transport), saved in ../_research/site. The school publishes no fee
 * card: the only figure is a directory estimate, shown as such.
 */
export const admissionFacts = {
  session: "2027–28",
  /** Sessions the age finder offers. The next session is shown so parents of toddlers can plan. */
  sessions: ["2027–28", "2028–29"],
  open: { text: `Admissions are open for the ${school.admissionsOpen} session, Playgroup to Class XII. Send an enquiry and the admissions team gets in touch.`, status: "real" as Status },
  forms: { text: "Start with the online enquiry or the admission form. The office then asks for the documents on the checklist.", status: "real" as Status },
  criteria: { text: "An interaction with the child and parents, and for Class I and above a written entrance assessment in English and Mathematics. There is no prescribed syllabus: it checks age- and grade-appropriate knowledge and basic aptitude.", status: "real" as Status },
};

export const steps: { id: string; title: string; body: string; status: Status }[] = [
  { id: "form", title: "Send an enquiry or admission form", body: "Use the enquiry form or call the office. The admissions team gets in touch.", status: "real" },
  { id: "docs", title: "Submit the documents", body: "The documents on the checklist: birth and medical certificates, last marksheet, transfer certificate, Aadhaar and photos.", status: "real" },
  { id: "interaction", title: "Interaction with the child and parents", body: "A conversation with the school, so you can ask your questions too.", status: "real" },
  { id: "assessment", title: "Written assessment, Class I and above", body: "Age- and grade-appropriate English and Mathematics, and basic aptitude. No prescribed syllabus.", status: "real" },
  { id: "fees", title: "Complete the admission formalities", body: "As advised by the school. Admission stays provisional until the TC and latest report reach the office.", status: "real" },
];

export const documents: { id: string; text: string; note?: string; status: Status }[] = [
  { id: "birth", text: "Birth certificate", status: "real" },
  { id: "health", text: "Medical certificate", status: "real" },
  { id: "marksheet", text: "Previous class marksheet", status: "real" },
  { id: "tc", text: "Transfer certificate (school leaving certificate)", note: "Signed and authenticated by the District Education Officer (DEO) of the zone. Due within one month of admission.", status: "real" },
  { id: "aadhaar", text: "Aadhaar cards of the student and the parents", status: "real" },
  { id: "photos", text: "Four passport-size photographs of the student", status: "real" },
  { id: "parentPhotos", text: "One passport-size photograph of each parent", status: "real" },
];

/** Admission notes from the school's Admissions page. */
export const admissionNotes: { id: string; title: string; text: string; status: Status }[] = [
  { id: "provisional", title: "Provisional admission", text: "Every admission is provisional until the student submits the Transfer Certificate from the previous school and the latest report confirming promotion to the next grade.", status: "real" },
  { id: "deo", title: "Transfer certificate verification", text: "The Transfer Certificate must be signed and authenticated by the District Education Officer (DEO) of the zone.", status: "real" },
  { id: "deadline", title: "One month to submit", text: "Both documents are due within one month of admission. Otherwise the admission is cancelled and the admission fee is forfeited.", status: "real" },
];

/**
 * FEES: the school has not published a fee card. The numeric fields keep the shape the pages print; 0 means
 * "not published" (never show ₹0: print `display.*` instead). Directories estimate ₹22,800 – ₹60,000 a year by class.
 */
export const fees = {
  registration: 0,
  admission: 0,
  cautionRefundable: 0,
  status: "placeholder" as Status,
  source: "No fee card published by the school. Directories estimate ₹22,800 – ₹60,000 a year, by class: an estimate, to be confirmed.",
  /** Text to print in place of each figure until the school publishes its fee card. */
  display: { registration: "To come from the school", admission: "To come from the school", cautionRefundable: "To come from the school" },
  /** Annual fee range from public directories, not from the school. */
  annualEstimate: { low: 22800, high: 60000, text: "₹22,800 – ₹60,000 a year (directory estimate, to confirm)", status: "to-confirm" as Status },
  /** Fee regulations from the school's Rules & Regulations. */
  rules: [
    "School fees apply from 1 April, the start of the session, whatever the joining date.",
    "Fees are revised upward by 10% a year, based on the year of admission.",
    "Fees once paid are non-refundable, non-transferable and non-adjustable.",
    "Withdrawal at the start of the next term needs 90 days' written notice to the Principal, or three months' tuition fee is charged.",
  ],
};

/* ----------------------------- age rule ----------------------------- */

/**
 * The school publishes one rule: a Playgroup child must be 3 years old by 31 March of the admission year (and asks
 * parents to confirm it for 2027–28). The later classes follow the enquiry form's order, one year apart:
 * Playgroup 3+, Nursery 4+, Kindergarten 5+, Class I 6+, Class N about N + 5. Treat every result as to-confirm.
 */
export const AGE_RULE = {
  cutoff: { month: 3, day: 31 },
  minAge: { Playgroup: 3, Nursery: 4, Kindergarten: 5, "Class I": 6 } as Record<string, number>,
  status: "to-confirm" as Status,
  text: "Playgroup: 3 years old by 31 March of the admission year (the school's rule; confirm for 2027–28). Other classes follow one year apart.",
};

export type AgeResult =
  | { kind: "class"; cls: string; ageYears: number; cutoff: string; status: Status; note?: string }
  | { kind: "too-young"; ageYears: number; cutoff: string; eligibleFrom: string; status: Status }
  | { kind: "older"; cls: string | null; ageYears: number; cutoff: string; status: Status; note: string }
  | { kind: "invalid"; status: Status };

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

/**
 * Which class is a child eligible for?
 * @param dob ISO date "YYYY-MM-DD"
 * @param session "2027-28", "2027–28" or just the start year 2027
 */
export function classForDob(dob: string, session: string | number = admissionFacts.session): AgeResult {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
  const sy = typeof session === "number" ? session : Number(String(session).slice(0, 4));
  if (!m || !Number.isFinite(sy)) return { kind: "invalid", status: "to-confirm" };
  const [by, bm, bd] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (bm < 1 || bm > 12 || bd < 1 || bd > 31 || by > sy) return { kind: "invalid", status: "to-confirm" };
  const { month, day } = AGE_RULE.cutoff;
  const cutoff = `${sy}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  let age = sy - by;
  if (bm > month || (bm === month && bd > day)) age -= 1;
  const status = AGE_RULE.status;
  if (age < 3) {
    const y = sy + (3 - age);
    return { kind: "too-young", ageYears: age, cutoff, eligibleFrom: `${y}–${String(y + 1).slice(2)}`, status };
  }
  if (age === 3) return { kind: "class", cls: "Playgroup", ageYears: age, cutoff, status };
  if (age === 4) return { kind: "class", cls: "Nursery", ageYears: age, cutoff, status };
  if (age === 5) return { kind: "class", cls: "Kindergarten", ageYears: age, cutoff, status };
  const n = age - 5;
  if (n <= 12) return { kind: "class", cls: `Class ${ROMAN[n]}`, ageYears: age, cutoff, status, note: "Class I and above also sit a short written assessment in English and Mathematics. Placement depends on the last class passed and the transfer certificate." };
  return { kind: "older", cls: null, ageYears: age, cutoff, status, note: "Please speak to the admissions office." };
}

/* ------------------------------- FAQs ------------------------------- */

export type Faq = { id: string; q: string; a: string; tags: string[]; status: Status };

const T = school.timings;

export const faqs: Faq[] = [
  { id: "open", q: "When are admissions open?", a: `Admission enquiries are open for the ${school.admissionsOpen} session, Playgroup to Class XII.`, tags: ["admission", "dates", "apply", "2027"], status: "real" },
  { id: "form", q: "How do I apply?", a: "Send the online enquiry or an admission form, then submit the documents. The school holds an interaction with the child and parents, a written assessment for Class I and above, and then the admission formalities.", tags: ["form", "registration", "apply", "process", "steps"], status: "real" },
  { id: "documents", q: "Which documents do I need?", a: "Birth certificate, medical certificate, previous class marksheet, transfer certificate, Aadhaar cards of the student and parents, four passport-size photos of the student and one of each parent.", tags: ["documents", "papers", "tc", "birth certificate", "aadhaar", "photos"], status: "real" },
  { id: "selection", q: "Is there an entrance test?", a: "For Class I and above, a written entrance assessment in English and Mathematics. There is no prescribed syllabus: it checks age- and grade-appropriate knowledge and basic aptitude. Younger children have an interaction with their parents.", tags: ["test", "entrance", "assessment", "exam", "interview", "interaction"], status: "real" },
  { id: "tc", q: "What about the transfer certificate?", a: "Admission is provisional until the transfer certificate, signed and authenticated by the District Education Officer (DEO) of the zone, and the latest report reach the school office. Both are due within one month of admission, or the admission is cancelled and the admission fee forfeited.", tags: ["tc", "transfer", "certificate", "deo", "provisional", "leaving"], status: "real" },
  { id: "fees", q: "What are the fees?", a: "The school has not published its fee card yet; please ask the office. Directories estimate ₹22,800 to ₹60,000 a year depending on the class. Fees apply from 1 April, rise by 10% a year, and are non-refundable.", tags: ["fees", "fee", "cost", "tuition", "price"], status: "to-confirm" },
  { id: "board", q: "Which board is the school affiliated to?", a: "CISCE, New Delhi. Class X students sit the ICSE and Class XII students the ISC examination. The CISCE school code is to come from the school.", tags: ["cisce", "icse", "isc", "board", "affiliation", "cbse"], status: "real" },
  { id: "classes", q: "Which classes are taught?", a: `${school.grades}: Early Years (Playgroup to Kindergarten), Primary (I–V), Middle (VI–VIII) and Senior (IX–XII). English medium and co-educational.`, tags: ["classes", "playgroup", "nursery", "kindergarten", "senior secondary"], status: "real" },
  { id: "transport", q: "Is school transport available?", a: "Yes. A fleet of 12 buses carries about 600 students on routes up to 50 km from the school, with live GPS tracking on every bus. Routes and fares are to be confirmed with the school.", tags: ["bus", "transport", "route", "van", "gps"], status: "real" },
  { id: "dayboarding", q: "Is there day boarding or a hostel?", a: `No. Greenwood Hills School is a day school. Summer (${T.summer.months}) ${T.summer.hours}; winter (${T.winter.months}) ${T.winter.hours}.`, tags: ["day boarding", "boarding", "hostel", "after school"], status: "real" },
  { id: "age", q: "What is the age for each class?", a: "Playgroup: 3 years old by 31 March of the admission year (please confirm for 2027–28). Use the age finder for the other classes, which follow one year apart.", tags: ["age", "dob", "playgroup", "nursery", "eligible"], status: "to-confirm" },
  { id: "midsession", q: "Can my child join in the middle of the session?", a: "Enquiries are welcome at any time. A place depends on seats in the class, and admission is provisional until the DEO-countersigned TC and latest report arrive. The school to confirm its policy.", tags: ["mid session", "transfer", "seat", "vacancy", "moving"], status: "to-confirm" },
  { id: "visit", q: "Can I visit the campus first?", a: "Yes. Book a visit and the office confirms your slot by phone.", tags: ["visit", "tour", "campus"], status: "to-confirm" },
  { id: "timings", q: "What are the school timings?", a: `Summer (${T.summer.months}): ${T.summer.hours}. Winter (${T.winter.months}): ${T.winter.hours}.`, tags: ["timing", "timings", "hours", "time"], status: "real" },
  { id: "attendance", q: "Is there an attendance rule?", a: "Students need at least 75% attendance to sit examinations. Attendance is compulsory on 26 January, 15 August and the first and last days of each term.", tags: ["attendance", "leave", "75"], status: "real" },
  { id: "medium", q: "What is the medium of instruction?", a: "English. Greenwood is an English-medium, co-educational school.", tags: ["medium", "english", "hindi", "language", "co-ed"], status: "real" },
  { id: "safety", q: "How is the campus kept safe?", a: "125 CCTV cameras across the campus, male and female security guards checking at the gates, and live GPS tracking on the school buses.", tags: ["safety", "security", "cctv", "guard"], status: "real" },
  { id: "siblings", q: "Is there a sibling policy?", a: "To come from the school.", tags: ["sibling", "brother", "sister"], status: "placeholder" },
];

/** Simple instant search for the "Ask Greenwood" box. */
export function searchFaqs(query: string, list: Faq[] = faqs): Faq[] {
  const words = query.toLowerCase().split(/[^a-z0-9₹]+/).filter((w) => w.length > 1);
  if (!words.length) return list;
  return list
    .map((f) => {
      const hay = `${f.q} ${f.tags.join(" ")}`.toLowerCase();
      const body = f.a.toLowerCase();
      const score = words.reduce((s, w) => s + (hay.includes(w) ? 3 : 0) + (body.includes(w) ? 1 : 0), 0);
      return { f, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.f);
}
