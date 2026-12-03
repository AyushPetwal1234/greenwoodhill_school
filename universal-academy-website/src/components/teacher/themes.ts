/**
 * Per-direction copy for the teacher portal. Layout and logic are shared; the look comes from the
 * student portal's direction tokens (student-{a,b,c}.css) plus teacher.css.
 */
import type { Theme } from "@/components/student/themes";

export type TSection = "today" | "register" | "homework" | "marks" | "insights" | "week" | "duties" | "notice" | "leave" | "classes";

type Copy = {
  home: string;
  portalName: string;
  signInKicker: string;
  signInTitle: [string, string];
  signInLede: string;
  greet: (part: string) => [string, string];
  sections: Record<TSection, { title: string; kicker: string; hi?: string }>;
};

const dayPart = (part: string) =>
  part === "morning" ? "Good morning" : part === "afternoon" ? "Good afternoon" : part === "evening" ? "Good evening" : "Hello";

const BASE: Copy["sections"] = {
  today: { title: "Your day, period by period", kicker: "Timetable" },
  register: { title: "Take the register", kicker: "Attendance · X-B" },
  homework: { title: "Set homework", kicker: "Homework" },
  marks: { title: "Enter marks", kicker: "Unit test" },
  insights: { title: "How X-B is doing", kicker: "Class insights" },
  week: { title: "This week", kicker: "Timetable" },
  duties: { title: "Duties & cover", kicker: "Today and this week" },
  notice: { title: "Class notice", kicker: "To X-B" },
  leave: { title: "Leave", kicker: "Requests" },
  classes: { title: "My classes", kicker: "Classroom" },
};

export const TTHEMES: Record<Theme, Copy> = {
  a: {
    home: "/a",
    portalName: "Staff portal",
    signInKicker: "Teachers & staff",
    signInTitle: ["Your classes,", "in one place."],
    signInLede: "Register, homework, marks and your classroom: materials, assignments, quizzes and the gradebook.",
    greet: (part) => [`${dayPart(part)},`, "Mrs Thapliyal."],
    sections: {
      ...BASE,
      today: { title: "Today, period by period", kicker: "01 · Timetable" },
      register: { title: "Take the register", kicker: "02 · Attendance · X-B" },
      homework: { title: "Set homework", kicker: "03 · Homework" },
      marks: { title: "Enter marks", kicker: "04 · Unit test" },
      insights: { title: "How X-B is doing", kicker: "05 · Class insights" },
      classes: { title: "My classes", kicker: "06 · Classroom" },
      week: { title: "This week", kicker: "07 · Timetable" },
      duties: { title: "Duties & cover", kicker: "08 · This week" },
      notice: { title: "Class notice", kicker: "09 · To X-B" },
      leave: { title: "Leave", kicker: "10 · Requests" },
    },
  },
  b: {
    home: "/b",
    portalName: "Staff portal",
    signInKicker: "Hello, teachers!",
    signInTitle: ["Your week,", "sorted."],
    signInLede: "Take the register in seconds, set homework that lands straight in pupils' portals, and run your classroom.",
    greet: (part) => [`${dayPart(part)},`, "Mrs Thapliyal!"],
    sections: {
      ...BASE,
      today: { title: "Today's classes", kicker: "Timetable" },
      register: { title: "Who's here?", kicker: "Register · X-B" },
      homework: { title: "Set homework", kicker: "To do" },
      insights: { title: "How X-B is doing", kicker: "Insights" },
    },
  },
  c: {
    home: "/c",
    portalName: "Staff portal",
    signInKicker: "Teachers & staff",
    signInTitle: ["The staff", "register"],
    signInLede: "Sign in to the staff record: timetable, attendance register, assessments and the classroom.",
    greet: (part) => [`${dayPart(part)},`, "Mrs Meenakshi Thapliyal"],
    sections: {
      today: { title: "Order of the day", kicker: "Timetable", hi: "समय सारिणी" },
      register: { title: "Attendance register", kicker: "X-B", hi: "उपस्थिति" },
      homework: { title: "Set homework", kicker: "Assignments", hi: "गृहकार्य" },
      marks: { title: "Marks register", kicker: "Unit test", hi: "अंक" },
      insights: { title: "Class report", kicker: "X-B", hi: "कक्षा" },
      week: { title: "Week at a glance", kicker: "Timetable", hi: "सप्ताह" },
      duties: { title: "Duties", kicker: "This week", hi: "दायित्व" },
      notice: { title: "Class notice", kicker: "X-B", hi: "सूचना" },
      leave: { title: "Leave", kicker: "Requests", hi: "अवकाश" },
      classes: { title: "My classes", kicker: "Classroom", hi: "कक्षाएँ" },
    },
  },
};
