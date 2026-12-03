/**
 * Per-direction slots for the shared student portal: copy, labels and which visual variant to use.
 * Layout and logic are shared; each direction's CSS lives in src/app/{a,b,c}/student/student-{a,b,c}.css.
 */
export type Theme = "a" | "b" | "c";

export type SectionKey = "today" | "homework" | "attendance" | "exams" | "results" | "notices" | "downloads" | "fees" | "bus" | "focus" | "classroom";

type ThemeCopy = {
  home: string;
  portalName: string;
  /** Sign-in screen */
  signInKicker: string;
  signInTitle: [string, string]; // plain, accent
  signInLede: string;
  /** Dashboard greeting, `{name}` replaced. */
  greet: (part: string) => [string, string];
  sections: Record<SectionKey, { title: string; kicker: string; hi?: string }>;
};

const BASE: ThemeCopy["sections"] = {
  today: { title: "Today's timetable", kicker: "Timetable" },
  homework: { title: "Homework due", kicker: "Homework" },
  attendance: { title: "Attendance", kicker: "Attendance" },
  exams: { title: "Upcoming exams", kicker: "Exams" },
  results: { title: "Recent results", kicker: "Results" },
  notices: { title: "Circulars & notices", kicker: "Notices" },
  downloads: { title: "Downloads for Class X", kicker: "Downloads" },
  fees: { title: "Fees & transport", kicker: "Fees · Bus" },
  bus: { title: "Where's my bus?", kicker: "Transport" },
  focus: { title: "Focus timer", kicker: "Study" },
  classroom: { title: "My classes", kicker: "Classroom" },
};

const dayPart = (part: string) =>
  part === "morning" ? "Good morning" : part === "afternoon" ? "Good afternoon" : part === "evening" ? "Good evening" : "Hello";

export const THEMES: Record<Theme, ThemeCopy> = {
  a: {
    home: "/a",
    portalName: "Student portal",
    signInKicker: "Students & parents",
    signInTitle: ["Your day at GHS,", "in one place."],
    signInLede: "Timetable, homework, attendance, results and circulars, from Playgroup to Class XII.",
    greet: (part) => [`${dayPart(part)},`, "Ishita."],
    sections: {
      today: { title: "Today, period by period", kicker: "01 · Timetable" },
      homework: { title: "Homework due", kicker: "02 · Homework" },
      attendance: { title: "Attendance", kicker: "03 · Attendance" },
      exams: { title: "Upcoming exams", kicker: "04 · Exams" },
      results: { title: "Recent results", kicker: "05 · Results" },
      notices: { title: "Circulars", kicker: "06 · Notices" },
      downloads: { title: "Downloads for Class X", kicker: "07 · Downloads" },
      fees: { title: "School fees", kicker: "08 · Fees" },
      bus: { title: "The bus, live", kicker: "09 · Transport" },
      focus: { title: "Focus timer", kicker: "10 · Study" },
      classroom: { title: "Chemistry classroom", kicker: "11 · My classes" },
    },
  },
  b: {
    home: "/b",
    portalName: "Student portal",
    signInKicker: "Hi there!",
    signInTitle: ["Your week,", "all in one place."],
    signInLede: "Homework, timetable, marks and what's on this week. Sign in to see yours.",
    greet: (part) => [`${dayPart(part)},`, "Ishita!"],
    sections: {
      ...BASE,
      today: { title: "Today's classes", kicker: "Timetable" },
      homework: { title: "Homework", kicker: "To do" },
      results: { title: "How you're doing", kicker: "Results" },
      notices: { title: "On the notice board", kicker: "Circulars" },
      fees: { title: "Fees", kicker: "Paid so far" },
      bus: { title: "Where's my bus?", kicker: "Bus" },
      focus: { title: "Focus mode", kicker: "Study" },
      classroom: { title: "Chemistry class", kicker: "My classes" },
    },
  },
  c: {
    home: "/c",
    portalName: "Student portal",
    signInKicker: "Students & parents",
    signInTitle: ["The student", "register"],
    signInLede: "Sign in to the school record: timetable, attendance, examinations and the report card.",
    greet: (part) => [`${dayPart(part)},`, "Ishita Negi"],
    sections: {
      today: { title: "Order of the day", kicker: "Timetable", hi: "समय सारिणी" },
      homework: { title: "Homework", kicker: "Assignments", hi: "गृहकार्य" },
      attendance: { title: "Attendance", kicker: "Register", hi: "उपस्थिति" },
      exams: { title: "Examinations", kicker: "Upcoming", hi: "परीक्षा" },
      results: { title: "Report card", kicker: "Results", hi: "परिणाम" },
      notices: { title: "Circulars", kicker: "Notices", hi: "सूचना" },
      downloads: { title: "Documents", kicker: "Class X", hi: "दस्तावेज़" },
      fees: { title: "School fees", kicker: "Accounts", hi: "शुल्क" },
      bus: { title: "Route 6", kicker: "Transport", hi: "परिवहन" },
      focus: { title: "Study hour", kicker: "Focus", hi: "एकाग्रता" },
      classroom: { title: "Classroom", kicker: "Chemistry", hi: "कक्षा" },
    },
  },
};
