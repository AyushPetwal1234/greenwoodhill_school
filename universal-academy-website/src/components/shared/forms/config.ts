/**
 * Form definitions for every form the school's brief asks for:
 * admission enquiry, campus visit, school day enquiry (form id "dayboarding", kept for the layouts), job application (Current Openings → Apply Now),
 * alumni registration, and the footer's general enquiry.
 * Shared by all three directions; each direction only themes the modal.
 */

import { school } from "@/content/school";

export type FieldType = "text" | "email" | "tel" | "date" | "select" | "textarea" | "chips" | "number" | "toggle" | "url" | "file";

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: string[];
  placeholder?: string;
  half?: boolean;
  hint?: string;
  min?: number;
  max?: number;
  /** For dates: must be today or later. */
  future?: boolean;
};

export type Step = { title: string; blurb?: string; fields: Field[] };

export type FormKind = "admission" | "visit" | "dayboarding" | "career" | "alumni" | "contact" | "newsletter" | "sports" | "transport" | "defence";

export type FormDef = {
  id: FormKind;
  eyebrow: string;
  title: string;
  intro: string;
  submit: string;
  steps: Step[];
  next: string[];
  /** Options shown in this form that are samples until the school confirms them. */
  sampleNote?: string;
};

/** The classes on the school's own enquiry form: Playgroup, Nursery, Kindergarten, then Classes I – XII. */
export const CLASSES = ["Playgroup", "Nursery", "Kindergarten", ...["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"].map((c) => `Class ${c}`)];

const parent: Field[] = [
  { name: "parentName", label: "Parent or guardian's name", type: "text", required: true, placeholder: "Full name" },
  { name: "relation", label: "Relationship", type: "chips", options: ["Mother", "Father", "Guardian"], required: true },
  { name: "phone", label: "Mobile number", type: "tel", required: true, placeholder: "+91 98765 43210", half: true },
  { name: "email", label: "Email", type: "email", required: true, placeholder: "name@example.com", half: true },
];

export const FORMS: Record<FormKind, FormDef> = {
  admission: {
    id: "admission",
    eyebrow: `Admissions ${school.admissionsOpen}`,
    title: "Begin your child's admission",
    intro: "Three short steps. The admissions office will call you back.",
    submit: "Send enquiry",
    steps: [
      {
        title: "About your child",
        fields: [
          { name: "childName", label: "Child's full name", type: "text", required: true, placeholder: "As in the birth certificate" },
          { name: "grade", label: "Applying for", type: "select", options: CLASSES, required: true, half: true },
          { name: "dob", label: "Date of birth", type: "date", required: true, half: true },
          { name: "currentSchool", label: "Current school (if any)", type: "text", placeholder: "Leave blank for Playgroup" },
        ],
      },
      { title: "About you", fields: parent },
      {
        title: "A little more",
        fields: [
          { name: "interests", label: "Also interested in", type: "chips", options: ["School transport", "Campus visit", "Fee details", "Sports & activities"] },
          { name: "heard", label: "How did you hear about us?", type: "select", options: ["Friends or family", "Google search", "Instagram or Facebook", "Newspaper", "Passing by", "Other"] },
          { name: "message", label: "Anything we should know?", type: "textarea", placeholder: "Questions, siblings at Greenwood, special needs…" },
        ],
      },
    ],
    next: ["The admissions office reviews your enquiry and calls you", "You submit the admission form and documents", "An interaction with you and your child", "A written entrance assessment for Class I and above"],
  },
  visit: {
    id: "visit",
    eyebrow: "Campus visit",
    title: "Book a visit to the campus",
    intro: "Walk the campus at Mothrowala, see the labs and meet the admissions team.",
    submit: "Request this visit",
    steps: [
      {
        title: "When would you like to come?",
        fields: [
          { name: "date", label: "Preferred date", type: "date", required: true, future: true, half: true },
          { name: "slot", label: "Time", type: "chips", options: ["9 – 11 am", "11 am – 1 pm", "2 – 4 pm"], required: true, half: true },
          { name: "visitors", label: "Number of visitors", type: "number", min: 1, max: 6, required: true, half: true },
          { name: "grade", label: "Class of interest", type: "select", options: CLASSES, half: true },
        ],
      },
      {
        title: "Your details",
        fields: [
          { name: "parentName", label: "Your name", type: "text", required: true },
          { name: "phone", label: "Mobile number", type: "tel", required: true, half: true },
          { name: "email", label: "Email", type: "email", required: true, half: true },
        ],
      },
    ],
    next: ["We confirm your slot by phone", "Report at the main gate, Mothrowala Road", "A guided tour of the campus"],
  },
  dayboarding: {
    id: "dayboarding",
    eyebrow: `School day · ${school.gradesShort}`,
    title: "Ask about the school day",
    intro: "Timings, buses, safety and activities: ask the office anything about a day at Greenwood.",
    submit: "Send enquiry",
    steps: [
      {
        title: "Your child",
        fields: [
          { name: "childName", label: "Child's name", type: "text", required: true },
          { name: "grade", label: "Class", type: "select", options: CLASSES, required: true, half: true },
          { name: "start", label: "Start from", type: "select", options: ["This month", "Next month", "Next term", "Next session"], half: true },
          { name: "needs", label: "Interested in", type: "chips", options: ["School timings", "Bus transport", "Sports & activities", "Safety & security"] },
        ],
      },
      { title: "Your details", fields: parent },
    ],
    next: ["The office reads your enquiry", "A call to answer your questions", "Registration through the admissions office"],
  },
  career: {
    id: "career",
    eyebrow: "Current openings",
    title: `Apply to teach at ${school.name}`,
    intro: "Select a post and tell us about yourself. Shortlisted candidates are contacted for an interview and demo class.",
    submit: "Submit application",
    sampleNote: "Vacancies shown are samples until the school publishes its openings.",
    steps: [
      {
        title: "Choose a post",
        fields: [
          { name: "post", label: "Post", type: "chips", required: true, options: ["PGT Physics", "PGT Commerce", "TGT English", "TGT Mathematics", "PRT (Primary)", "Pre-primary teacher", "Counsellor", "Front office"] },
          { name: "experience", label: "Years of experience", type: "number", min: 0, max: 45, required: true, half: true },
          { name: "qualification", label: "Highest qualification", type: "select", options: ["B.Ed", "M.Ed", "Graduate", "Post-graduate", "PhD", "Diploma (NTT / ECCE)", "Other"], required: true, half: true },
        ],
      },
      {
        title: "About you",
        fields: [
          { name: "name", label: "Full name", type: "text", required: true },
          { name: "phone", label: "Mobile number", type: "tel", required: true, half: true },
          { name: "email", label: "Email", type: "email", required: true, half: true },
          { name: "cv", label: "CV (PDF or Word)", type: "file", hint: "In this demo only the file name is saved." },
          { name: "note", label: "Why Greenwood?", type: "textarea", placeholder: "A few lines about your teaching" },
        ],
      },
    ],
    next: ["HR reviews your application", "Shortlisted candidates are called for an interview", "Demo class with the subject head"],
  },
  alumni: {
    id: "alumni",
    eyebrow: "Alumni network",
    title: `Join the ${school.short} alumni network`,
    intro: "Stay connected, hear about reunions and help today's students with careers and mentoring.",
    submit: "Register",
    steps: [
      {
        title: `You at ${school.short}`,
        fields: [
          { name: "name", label: "Full name", type: "text", required: true },
          { name: "batch", label: "Batch (year you left)", type: "number", min: school.founded.year, max: new Date().getFullYear(), required: true, half: true },
          { name: "lastClass", label: `Last class at ${school.short}`, type: "select", options: CLASSES.slice(3), half: true },
        ],
      },
      {
        title: "You today",
        fields: [
          { name: "profession", label: "Profession", type: "text", half: true, placeholder: "e.g. Software engineer" },
          { name: "organisation", label: "Organisation or university", type: "text", half: true },
          { name: "city", label: "City", type: "text", half: true },
          { name: "linkedin", label: "LinkedIn", type: "url", half: true, placeholder: "https://linkedin.com/in/…" },
          { name: "email", label: "Email", type: "email", required: true, half: true },
          { name: "phone", label: "Mobile number", type: "tel", half: true },
        ],
      },
      {
        title: "Privacy and help",
        blurb: "You choose what appears in the alumni directory.",
        fields: [
          { name: "directory", label: "List me in the alumni directory", type: "toggle" },
          { name: "mentor", label: "I can help", type: "chips", options: ["Mentor students", "Career talk", "Guest lecture", "Internships", "Reunion planning"] },
        ],
      },
    ],
    next: ["The alumni team verifies your batch", "You receive the alumni newsletter", "Invitations to reunions and events"],
  },
  contact: {
    id: "contact",
    eyebrow: "Get in touch",
    title: "Send the school a message",
    intro: "For admissions, fees, transport or anything else. The office replies on working days.",
    submit: "Send message",
    steps: [
      {
        title: "Your message",
        fields: [
          { name: "name", label: "Your name", type: "text", required: true },
          { name: "phone", label: "Mobile number", type: "tel", required: true, half: true },
          { name: "email", label: "Email", type: "email", half: true },
          { name: "topic", label: "About", type: "chips", options: ["Admissions", "Fees", "Transport", "Transfer certificate", "Other"], required: true },
          { name: "message", label: "Message", type: "textarea", required: true },
        ],
      },
    ],
    next: ["The office reads every message", "We reply by phone or email on working days"],
  },
  sports: {
    id: "sports",
    eyebrow: "Sports",
    title: "Sports enquiry",
    intro: "Tell us which sport and the sports department will get back to you.",
    submit: "Send enquiry",
    sampleNote: "Trials and coaches are samples until the school confirms them.",
    steps: [
      {
        title: "Your child and the sport",
        fields: [
          { name: "childName", label: "Child's name", type: "text", required: true },
          { name: "grade", label: "Class", type: "select", options: CLASSES, required: true, half: true },
          { name: "sport", label: "Sport", type: "select", options: ["Cricket", "Basketball", "Fencing", "Roller skating", "Taekwondo", "Football", "Chess", "Athletics", "Other"], required: true, half: true },
          { name: "experience", label: "Experience so far", type: "textarea", placeholder: "Clubs, events, anything useful" },
        ],
      },
      { title: "Your details", fields: parent },
    ],
    next: ["The sports department reads your enquiry", "We call you about trials and training days"],
  },
  transport: {
    id: "transport",
    eyebrow: "School transport",
    title: "Ask about a bus route",
    intro: "Tell us where you live and which class your child is in. The transport office replies with the nearest route.",
    submit: "Send enquiry",
    sampleNote: "Routes shown on the website are samples until the school confirms them.",
    steps: [
      {
        title: "Where to pick up",
        fields: [
          { name: "locality", label: "Locality or landmark", type: "text", required: true, placeholder: "e.g. Kalagaon" },
          { name: "route", label: "Route you looked at (optional)", type: "text", half: true },
          { name: "grade", label: "Class", type: "select", options: CLASSES, half: true },
        ],
      },
      { title: "Your details", fields: parent },
    ],
    next: ["The transport office checks the nearest route", "We call you with the stop, timing and fee"],
  },
  defence: {
    id: "defence",
    eyebrow: "Moving to Dehradun",
    title: "Admission after a move",
    intro: "Moving to Dehradun? Tell us the class and when you arrive. The office will call and explain the documents, including the transfer certificate countersigned by the District Education Officer.",
    submit: "Request a call back",
    steps: [
      {
        title: "Your child",
        fields: [
          { name: "childName", label: "Child's full name", type: "text", required: true },
          { name: "grade", label: "Class needed", type: "select", options: CLASSES, required: true, half: true },
          { name: "arrival", label: "Arriving in Dehradun", type: "date", half: true },
          { name: "currentSchool", label: "Current school and board", type: "text", placeholder: "e.g. school name, city and board" },
        ],
      },
      { title: "Your details", fields: parent },
    ],
    next: ["The admissions office calls you", "We explain the documents and seats", "You visit the campus or we continue by phone"],
  },
  /** Footer "Stay connected" sign-up. Usually posted inline via useNewsletter(), not opened as a modal. */
  newsletter: {
    id: "newsletter",
    eyebrow: "Stay connected",
    title: "Get school news by email",
    intro: "Admissions, events and results, about once a month. Unsubscribe any time.",
    submit: "Subscribe",
    steps: [{ title: "Your email", fields: [{ name: "email", label: "Email", type: "email", required: true, placeholder: "name@example.com" }] }],
    next: ["You are on the list for the next school bulletin"],
  },
};

export function validateField(f: Field, raw: unknown): string | null {
  const v = Array.isArray(raw) ? raw : typeof raw === "string" ? raw.trim() : raw;
  const empty = v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);
  if (f.required && empty) return f.type === "chips" ? "Choose at least one" : "Required";
  if (empty) return null;
  const s = String(v);
  if (s.length > 2000) return "Too long";
  if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) return "Enter a valid email";
  if (f.type === "tel" && !/^\d{10,13}$/.test(s.replace(/[\s+\-()]/g, ""))) return "Enter a 10-digit mobile number";
  if (f.type === "url" && !/^https?:\/\/\S+\.\S+/.test(s)) return "Enter a full link starting with https://";
  if (f.type === "number") {
    const n = Number(s);
    if (Number.isNaN(n)) return "Enter a number";
    if (f.min !== undefined && n < f.min) return `At least ${f.min}`;
    if (f.max !== undefined && n > f.max) return `At most ${f.max}`;
  }
  if (f.type === "date" && f.future) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (new Date(s) < today) return "Choose today or a later date";
  }
  return null;
}
