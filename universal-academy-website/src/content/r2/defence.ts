import { school } from "@/content/school";
import type { Status } from "./types";

/**
 * "Families moving to Dehradun" (the module keeps its old export name `defence` and the form kind "defence").
 * Greenwood runs no service-family programme, so this only restates the school's own admission rules for a family
 * that arrives during the year: provisional admission, the TC countersigned by the District Education Officer, one
 * month to submit it, the documents list and the entrance assessment. Seat and mid-session policy stay to-confirm.
 */
export const defence = {
  title: "Families moving to Dehradun",
  lead: "Moving to Dehradun during the year? Send an enquiry and the office explains the seats, the papers and the next step.",
  points: [
    { id: "near", title: "In Mothrowala, south-east Dehradun", body: `The campus is on ${school.address.line1}, and 12 GPS-tracked school buses run routes of up to 50 km.`, status: "real" as Status },
    { id: "board", title: "CISCE: ICSE and ISC", body: `${school.grades}. Class X sits the ICSE and Class XII the ISC examination of the CISCE, New Delhi.`, status: "real" as Status },
    { id: "mid", title: "Enquiries welcome during the year", body: "Families arriving mid-session can enquire at any time. A place depends on seats in the class.", status: "to-confirm" as Status },
    { id: "docs", title: "Provisional admission while the papers arrive", body: "Admission stays provisional until the transfer certificate, countersigned by the District Education Officer, and the latest report reach the office, within one month.", status: "real" as Status },
    { id: "contact", title: "One call to the office", body: `Call ${school.phones[0]} or write to ${school.email}.`, status: "real" as Status },
  ],
  /** Checklist for a move: the school's own documents list. */
  checklist: [
    { id: "tc", text: "Transfer certificate, signed and authenticated by the District Education Officer (DEO)", status: "real" as Status },
    { id: "report", text: "Latest report card confirming promotion, or the previous class marksheet", status: "real" as Status },
    { id: "birth", text: "Birth certificate and medical certificate", status: "real" as Status },
    { id: "id", text: "Aadhaar cards of the student and the parents", status: "real" as Status },
    { id: "photos", text: "Four passport-size photos of the student and one of each parent", status: "real" as Status },
  ],
  /** Dev note, never shown on the page. */
  doNotSay: ["day boarding or hostel", "service-family or posting schemes", "fee concessions or guaranteed seats", "any board other than CISCE"],
  cta: { label: "Talk to the admissions office", form: "defence" as const },
};
