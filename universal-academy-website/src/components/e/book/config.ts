import { school, stats } from "@/content/school";

/** Shared facts for the pop-up book: size of the pages, the six spreads, copy and film segments. */
export const PW = 1.5; // page width (spine to fore-edge)
export const PH = 2.3; // page height (head to tail)
export const DY = 0.004; // visual thickness of one leaf
export const BT = 0.035; // board thickness
export const TEX_W = 768;
export const TEX_H = 1178;
export const LEAVES = 6; // leaves 0 (cover) .. 5 turn; leaf 6 is the back board
export const SPREADS = 6;

export type Spread = {
  id: string;
  tab: string;
  eyebrow: string;
  title: string; // plain text (the first spread is rendered with an emphasised phrase in Hero)
  lede: string;
  primary: { label: string; href?: string; action?: "admission" | "visit" };
  secondary: { label: string; href?: string; action?: "film" };
  caption: { head: string; body: string };
  /** film window: still shown on the page, and the stretch of the film to play */
  still: string;
  seg: [number, number];
  color: string; // tab colour
  ground: string; // printed ground colour
  filmOnRight: boolean;
};

export const GREEN = "#007046";
export const ORANGE = "#fd4c0e";
export const INK = "#3a3a3a";

export const SPREAD_LIST: Spread[] = [
  {
    id: "welcome",
    tab: "Welcome",
    eyebrow: `${school.board} · Co-ed day school · ${school.gradesShort}`,
    title: "Every child, opened up to the world.",
    lede: `${school.motto} ${school.yearsOfExcellence} years on a ${stats.campus.value}-acre campus: ${stats.classrooms.value} classrooms, four labs and a library of ${stats.library.value.toLocaleString("en-IN")}+ books.`,
    primary: { label: "Book a visit", action: "visit" },
    secondary: { label: "Play the full film", action: "film" },
    caption: { head: "Welcome.", body: "A green campus at Mothrowala, Dehradun." },
    still: "/media/e/book-film-0.webp",
    seg: [9.4, 11.9],
    color: "#007046",
    ground: "#cfe3c4",
    filmOnRight: true,
  },
  {
    id: "admissions",
    tab: "Admissions",
    eyebrow: `Admissions ${school.admissionsOpen}`,
    title: "Five steps to a place on the campus.",
    lede: "Enquiry, documents, an interaction, a short written assessment from Class I, then the formalities. The office walks you through each step.",
    primary: { label: "Apply now", action: "admission" },
    secondary: { label: "Which class?", href: "/e/admissions" },
    caption: { head: "Five steps in.", body: "Form, documents, interaction, assessment, formalities." },
    still: "/media/e/book-film-1.webp",
    seg: [21, 26.5],
    color: "#fd4c0e",
    ground: "#f6dcc8",
    filmOnRight: false,
  },
  {
    id: "classrooms",
    tab: "Classrooms",
    eyebrow: "Classrooms and labs",
    title: "Learning by doing, in four labs.",
    lede: `Physics, Chemistry, Biology and Computer labs, and ${stats.classrooms.value} classrooms, from ${school.grades}.`,
    primary: { label: "See the four stages", href: "/e#academics" },
    secondary: { label: "Play film", action: "film" },
    caption: { head: "Hands on.", body: "Four labs, one habit: ask, then find out." },
    still: "/media/e/book-film-2.webp",
    seg: [33, 39.5],
    color: "#2b6848",
    ground: "#d6e6ec",
    filmOnRight: true,
  },
  {
    id: "sports",
    tab: "Sports",
    eyebrow: "Sports and the field",
    title: "Every child gets a turn on the field.",
    lede: "Cricket on a 60,000 sq ft ground, basketball, fencing, roller skating and taekwondo, all on campus.",
    primary: { label: "Sports at Greenwood", href: "/e/sports" },
    secondary: { label: "Play film", action: "film" },
    caption: { head: "Play hard.", body: "Cricket, basketball, fencing." },
    still: "/media/e/book-film-3.webp",
    seg: [57, 65],
    color: "#e3a21a",
    ground: "#b9d78f",
    filmOnRight: false,
  },
  {
    id: "bus",
    tab: "Bus",
    eyebrow: "Transport",
    title: "Find the bus that stops near home.",
    lede: `${stats.buses.value} buses with live GPS tracking, on routes up to 50 km. Look up the stop closest to home.`,
    primary: { label: "Find my bus", href: "/e/transport" },
    secondary: { label: "Play film", action: "film" },
    caption: { head: "Find my bus.", body: "Pull the tab and watch it roll." },
    still: "/media/e/book-film-4.webp",
    seg: [12.2, 16.3],
    color: "#2f6fb0",
    ground: "#e4e0d6",
    filmOnRight: true,
  },
  {
    id: "week",
    tab: "This week",
    eyebrow: "This week at school",
    title: "A week in the life of the school.",
    lede: "Morning assembly, lab practicals, chess, sport and the arts. See this week at school and the latest notices.",
    primary: { label: "This week at school", href: "/e#tiles" },
    secondary: { label: "Notices", href: "/e#news" },
    caption: { head: "This week.", body: "Assembly, labs, chess and sport." },
    still: "/media/e/book-film-5.webp",
    seg: [84, 89],
    color: "#8a5aa8",
    ground: "#f3e4b8",
    filmOnRight: false,
  },
];

/** Polaroid photos (school's own) held by the last spread: morning assembly, Experience Day, Times Achievers awards. */
export const POLAROIDS = ["campus-sportsday", "dance-solo", "award-stage"];
