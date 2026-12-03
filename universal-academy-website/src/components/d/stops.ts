/** The six places on the 3D campus you can tap. Camera and pin positions follow direction A's model (same world). */
import { stats } from "@/content/school";

const n = (v: number) => v.toLocaleString("en-IN");

export type V3 = [number, number, number];

export type CampusStop = {
  id: string;
  /** Short label on the model. */
  label: string;
  title: string;
  photo: string;
  facts: string[];
  link: { href: string; label: string };
  cam: V3;
  look: V3;
  pin: V3;
  h: number;
};

export const CAMPUS_STOPS: CampusStop[] = [
  {
    id: "blocks",
    label: "Academic blocks",
    title: "Academic blocks",
    photo: "campus-main",
    facts: [`${stats.classrooms.value} classrooms in a ${n(stats.building.value)} sq ft building`, `A ${stats.campus.value}-acre campus at Mothrowala`, "English medium, Playgroup to Class XII"],
    link: { href: "/d#why", label: "See what we teach" },
    cam: [16, 22, 26],
    look: [-16, 7, -34],
    pin: [-14, 11.3, -34],
    h: 3,
  },
  {
    id: "labs",
    label: "Labs",
    title: "Four labs",
    photo: "lab-chemistry",
    facts: ["Physics, Chemistry and Biology labs", `A computer lab with ${stats.computers.value} computers, LAN and Wi-Fi`],
    link: { href: "/d#why", label: "See what we teach" },
    cam: [-2, 18, 30],
    look: [-42, 6, -8],
    pin: [-42, 11.3, -4],
    h: 3,
  },
  {
    id: "library",
    label: "Library",
    title: "The library",
    photo: "library",
    facts: [`${n(stats.library.value)}+ books`, "Seats for 60 readers"],
    link: { href: "/d#week", label: "A week at school" },
    cam: [2, 21, 10],
    look: [30, 6, -34],
    pin: [30, 11.3, -36],
    h: 3,
  },
  {
    id: "field",
    label: "Sports field",
    title: "The sports field",
    photo: "sport-pyramid",
    facts: [`A ${n(stats.cricket.value)} sq ft cricket ground`, "Basketball, fencing, roller skating and taekwondo", "Football, chess and athletics too"],
    link: { href: "/d/sports", label: "Sports at Greenwood" },
    cam: [36, 78, 92],
    look: [2, 0, 2],
    pin: [3, 0.2, 7],
    h: 12,
  },
  {
    id: "kg",
    label: "Early Years",
    title: "Early Years",
    photo: "kg-room",
    facts: ["Playgroup, Nursery and Kindergarten", "Exploration, communication and creativity", "A colourful activity room built for play"],
    link: { href: "/d/admissions#class", label: "Which class for my child?" },
    cam: [-4, 17, 8],
    look: [-38, 3, 32],
    pin: [-40, 5, 32],
    h: 3,
  },
  {
    id: "stage",
    label: "Stage",
    title: "The stage",
    photo: "stage-wide",
    facts: ["Experience Day: folk dance, theatre and science models", "Hindi Pakhwara, Independence Day and assemblies"],
    link: { href: "/d#week", label: "A week at school" },
    cam: [6, 15, 34],
    look: [42, 4, 2],
    pin: [44, 7.6, 2],
    h: 3,
  },
];
