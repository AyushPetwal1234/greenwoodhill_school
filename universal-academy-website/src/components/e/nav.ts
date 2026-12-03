import { school } from "@/content/school";
import { alumniHref } from "@/lib/concept";

export const NAV = [
  { label: "About", href: "/e#welcome" },
  { label: "Academics", href: "/e#academics" },
  { label: "Sports", href: "/e/sports" },
  { label: "Admissions", href: "/e/admissions" },
  { label: "Transport", href: "/e/transport" },
  { label: "Results", href: "/e#results" },
  { label: "Alumni", href: alumniHref("e", "/alumni") },
];

export const QUICK = [
  { label: "Results", sub: "ICSE and ISC results", href: "/e#results", icon: "trophy" },
  { label: "Admissions", sub: `Apply for ${school.admissionsOpen}`, href: "/e/admissions", icon: "cap" },
  { label: "Fee & documents", sub: "Fees and downloads", href: "/e/disclosure#fees", icon: "wallet" },
  { label: "Circulars", sub: "Notices and events", href: "/e#news", icon: "bell" },
  { label: "Transfer Certificate", sub: "How to request a TC", href: "/e/disclosure#tc", icon: "doc" },
  { label: "Mandatory Disclosure", sub: "The school's public disclosure", href: "/e/disclosure", icon: "shield" },
] as const;
