/**
 * Seed for the demo LMS shared by the teacher and student portals. EVERYTHING here is fictional:
 * pupils, marks, submissions, quiz attempts and posts. The sample teacher teaches Chemistry: chapter names follow
 * the ICSE (Classes IX–X) and ISC (Class XI) Chemistry syllabuses of CISCE. Chapter notes are labelled sample
 * placeholders (no file behind them); the school's own textbooks and notes would replace them.
 *
 * `seedLms(now)` builds the whole starting state with dates relative to `now`, so the demo never looks
 * stale. The store (src/lib/lms/store.ts) saves it to data/teacher.json on first use; delete that file
 * to reset the demo.
 */
import { DEMO_STUDENT_ID } from "./student-demo";
import type { Assignment, Attempt, Chapter, Course, LmsState, Material, Post, Pupil, Question, Quiz, Submission, Test } from "@/lib/lms/types";

/* ───────── deterministic randomness ───────── */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ───────── pupils ───────── */
const FIRST = [
  "Aarav", "Ananya", "Arjun", "Avni", "Bhavya", "Chirag", "Dhruv", "Diya", "Gauri", "Harsh", "Ishaan", "Ishita", "Kabir", "Kavya",
  "Krish", "Lakshya", "Mahi", "Manan", "Meher", "Naina", "Nikhil", "Ojas", "Pari", "Pranav", "Riya", "Rudra", "Saanvi", "Shaurya",
  "Siya", "Tanvi", "Utkarsh", "Vani", "Vedant", "Yash", "Zoya", "Aditi", "Ayush", "Devansh", "Garima", "Himani", "Jiya", "Kunal",
];
const LAST = [
  "Bisht", "Negi", "Joshi", "Bhatt", "Nautiyal", "Gusain", "Dobhal", "Kandari", "Verma", "Thapa", "Gurung", "Mehra", "Kapoor",
  "Saklani", "Badoni", "Juyal", "Kothari", "Bhatia", "Rautela", "Purohit", "Raturi", "Bahuguna", "Mamgain", "Butola", "Naithani", "Bartwal", "Kukreti",
];

export const CLASSES = [
  { cls: "X-B", slug: "xb", size: 32, seed: 11 },
  { cls: "X-A", slug: "xa", size: 30, seed: 23 },
  { cls: "IX-A", slug: "ixa", size: 31, seed: 37 },
  { cls: "XI Science", slug: "xis", size: 28, seed: 41 },
];

/** The student portal's sample pupil: X-B, roll 21. */
export const SAMPLE_PUPIL_NAME = "Ishita Negi";

function makeRoster(cls: string, slug: string, size: number, seed: number): Pupil[] {
  const r = rng(seed);
  // Unique first names within a class (a register with three Aditis is hard to read); surnames repeat freely.
  const firsts = FIRST.filter((f) => f !== SAMPLE_PUPIL_NAME.split(" ")[0]);
  for (let i = firsts.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [firsts[i], firsts[j]] = [firsts[j], firsts[i]];
  }
  const names = firsts.slice(0, size).map((f) => `${f} ${LAST[Math.floor(r() * LAST.length)]}`);
  names.sort((a, b) => a.localeCompare(b));
  return names.map((name, i) => {
    const roll = i + 1;
    if (cls === "X-B" && roll === 21) return { id: DEMO_STUDENT_ID, roll, name: SAMPLE_PUPIL_NAME, cls };
    return { id: `${slug}-${String(roll).padStart(2, "0")}`, roll, name, cls };
  });
}

export const ROSTERS: Record<string, Pupil[]> = Object.fromEntries(CLASSES.map((c) => [c.cls, makeRoster(c.cls, c.slug, c.size, c.seed)]));
export const ALL_PUPILS: Pupil[] = Object.values(ROSTERS).flat();
export const pupilById = (id: string) => ALL_PUPILS.find((p) => p.id === id);

/* ───────── courses (ICSE / ISC Chemistry) ───────── */
const ch = (prefix: string, titles: string[]): Chapter[] => titles.map((title, i) => ({ id: `${prefix}${i + 1}`, n: i + 1, title }));

const X_CHEMISTRY = [
  "Periodic Table, Periodic Properties and Variations of Properties",
  "Chemical Bonding",
  "Acids, Bases and Salts",
  "Analytical Chemistry",
  "Mole Concept and Stoichiometry",
  "Electrolysis",
  "Metallurgy",
  "Study of Compounds: Hydrogen Chloride",
  "Study of Compounds: Ammonia",
  "Study of Compounds: Nitric Acid",
  "Study of Compounds: Sulphuric Acid",
  "Organic Chemistry",
];
const IX_CHEMISTRY = [
  "The Language of Chemistry",
  "Chemical Changes and Reactions",
  "Water",
  "Atomic Structure and Chemical Bonding",
  "The Periodic Table",
  "Study of the First Element: Hydrogen",
  "Study of Gas Laws",
  "Atmospheric Pollution",
];
const XI_CHEMISTRY = [
  "Some Basic Concepts of Chemistry",
  "Structure of Atom",
  "Classification of Elements and Periodicity in Properties",
  "Chemical Bonding and Molecular Structure",
  "Chemical Thermodynamics",
  "Equilibrium",
  "Redox Reactions",
  "Organic Chemistry: Some Basic Principles and Techniques",
  "Hydrocarbons",
];

/** The name of the term examination in the gradebook (Greenwood holds periodic tests and term examinations). */
export const TERM_TEST = "Term I";

const W = { tests: 50, assignments: 30, quizzes: 20 };
export const COURSES: Course[] = [
  { id: "x-b-sci", cls: "X-B", subject: "Chemistry", title: "Chemistry · X-B", room: "Room 204", book: "ICSE Chemistry, Class X", chapters: ch("x", X_CHEMISTRY), weights: W },
  { id: "x-a-sci", cls: "X-A", subject: "Chemistry", title: "Chemistry · X-A", room: "Room 203", book: "ICSE Chemistry, Class X", chapters: ch("x", X_CHEMISTRY), weights: W },
  { id: "ix-a-sci", cls: "IX-A", subject: "Chemistry", title: "Chemistry · IX-A", room: "Room 108", book: "ICSE Chemistry, Class IX", chapters: ch("ix", IX_CHEMISTRY), weights: W },
  { id: "xi-chem", cls: "XI Science", subject: "Chemistry", title: "Chemistry · XI Science", room: "Chemistry lab", book: "ISC Chemistry, Class XI", chapters: ch("xi", XI_CHEMISTRY), weights: W },
];

/** A chapter's notes as a labelled sample file (no file behind it in the demo). */
const chapterNotes = (course: string, n: number, size = 140_000 + n * 9_216) => ({
  kind: "file" as const,
  title: `Chapter ${n} notes (PDF)`,
  file: { id: `seed-notes-${course}-${n}`, name: `chapter-${n}-notes.pdf`, size, type: "application/pdf" },
  placeholder: true,
});

/* ───────── questions ───────── */
const mcq = (id: string, text: string, options: string[], answer: number, marks = 1): Question => ({ id, kind: "mcq", text, options, answer, marks });
const tf = (id: string, text: string, answer: boolean, marks = 1): Question => ({ id, kind: "tf", text, answer, marks });
const short = (id: string, text: string, answer: string, marks = 2): Question => ({ id, kind: "short", text, answer, marks });

const Q_REACTIONS: Question[] = [
  mcq("q1", "Which of these is a decomposition reaction?", ["CaO + H₂O → Ca(OH)₂", "2H₂O → 2H₂ + O₂", "Zn + CuSO₄ → ZnSO₄ + Cu", "NaOH + HCl → NaCl + H₂O"], 1),
  mcq("q2", "Rancidity of fats and oils is caused by…", ["Reduction", "Oxidation", "Neutralisation", "Precipitation"], 1),
  tf("q3", "A balanced chemical equation has equal numbers of atoms of each element on both sides.", true),
  mcq("q4", "Fe + CuSO₄ → FeSO₄ + Cu is an example of…", ["Combination", "Decomposition", "Displacement", "Double displacement"], 2),
  tf("q5", "Respiration is an endothermic process.", false),
  mcq("q6", "The white precipitate formed when BaCl₂ is added to Na₂SO₄ solution is…", ["NaCl", "BaSO₄", "Na₂Ba", "BaCl₂"], 1),
  mcq("q7", "Silver chloride turns grey in sunlight. This is a…", ["Thermal decomposition", "Photolytic decomposition", "Electrolytic decomposition", "Combination"], 1),
  short("q8", "Why is a solution of quicklime in water used for whitewashing walls? One sentence.", "It forms calcium hydroxide, which reacts slowly with CO₂ in air to give a thin, shiny layer of calcium carbonate."),
];
const Q_CARBON: Question[] = [
  mcq("q1", "The general formula of alkanes is…", ["CₙH₂ₙ", "CₙH₂ₙ₊₂", "CₙH₂ₙ₋₂", "CₙHₙ"], 1),
  mcq("q2", "Which functional group is present in ethanoic acid?", ["–OH", "–CHO", "–COOH", ">C=O"], 2),
  tf("q3", "Carbon forms ionic bonds because it can easily gain four electrons.", false),
  mcq("q4", "Which of these is an unsaturated hydrocarbon?", ["Methane", "Ethane", "Ethene", "Propane"], 2),
  tf("q5", "Ethanol and ethanoic acid react to form an ester.", true),
  short("q6", "Name the next member after propane in the alkane series and write its formula.", "Butane, C₄H₁₀."),
];
const Q_MATTER: Question[] = [
  mcq("q1", "The valency of aluminium is…", ["1", "2", "3", "4"], 2),
  tf("q2", "The formula of calcium chloride is CaCl₂.", true),
  mcq("q3", "The symbol Na comes from the Latin name…", ["Sodium", "Natrium", "Kalium", "Stannum"], 1),
  short("q4", "Write the formula of aluminium sulphate.", "Al₂(SO₄)₃"),
];
const Q_ATOM: Question[] = [
  mcq("q1", "Who proposed the planetary model of the atom?", ["Dalton", "Thomson", "Rutherford", "Bohr"], 2),
  mcq("q2", "The maximum electrons in the n = 2 shell is…", ["2", "8", "18", "32"], 1),
  tf("q3", "Isotopes have the same mass number.", false),
  mcq("q4", "Which quantum number gives the shape of an orbital?", ["n", "l", "mₗ", "mₛ"], 1),
];

/** Varied pupil answers for each short question (keyed by the question text), so results read like a class. */
const SHORT_ANS: Record<string, { right: string[]; part: string[]; wrong: string[] }> = {
  [Q_REACTIONS[7].text]: {
    right: [
      "Slaked lime reacts with carbon dioxide in the air and forms calcium carbonate, which gives a shiny finish.",
      "Ca(OH)₂ slowly takes in CO₂ from air and makes a thin layer of CaCO₃ on the wall.",
      "It forms calcium carbonate after 2–3 days, which makes the walls shine.",
    ],
    part: ["Because it becomes calcium hydroxide which is white.", "It reacts with air and dries on the wall."],
    wrong: ["Because it is cheap and white.", "It kills germs on the wall.", "Not sure."],
  },
  [Q_CARBON[5].text]: {
    right: ["Butane, C₄H₁₀", "butane – C4H10", "Butane (C₄H₁₀), four carbons."],
    part: ["Butane", "C₄H₁₀"],
    wrong: ["Pentane, C₅H₁₂", "Butene, C₄H₈"],
  },
  [Q_MATTER[3].text]: {
    right: ["Al₂(SO₄)₃", "Al2(SO4)3", "Al₂(SO₄)₃ (Al is 3, SO₄ is 2)"],
    part: ["Al₂SO₄", "Al(SO₄)₃"],
    wrong: ["AlSO₄", "Al₃(SO₄)₂"],
  },
};

/* ───────── helpers ───────── */
const DAY = 86_400_000;
const at = (now: number, days: number, hour = 10, min = 0) => {
  const d = new Date(now + days * DAY);
  d.setUTCHours(hour - 5, min - 30, 0, 0); // IST wall clock → UTC
  return d.toISOString();
};

const ANSWERS = [
  "I have attached my working. I balanced each equation by counting atoms on both sides and fixing oxygen last.",
  "Report attached. Red cabbage turned pink in lemon juice and green in soap solution.",
  "Done in my notebook and photographed. Question 4 was tricky; I think it is a displacement reaction.",
  "Please see my answers below. I used turmeric as the indicator.",
  "Submitted. I drew all structures and named them using the IUPAC rules from class.",
  "Here is my work. I was absent on Tuesday so I followed the notes posted on the portal.",
];
const COMMENTS = [
  "Clear and neat. Watch the state symbols next time.",
  "Good observations. Add a conclusion about why the colour changed.",
  "Well done! Your diagram is excellent.",
  "Two equations still unbalanced; see question 6 and 9.",
  "Good effort. Revise the difference between oxidation and reduction.",
  "Excellent, thorough work.",
];

function ability(id: string): number {
  if (id === DEMO_STUDENT_ID) return 0.82;
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const r = rng(h);
  return 0.45 + r() * 0.5;
}

/* ───────── the seed ───────── */
export function seedLms(now: number): LmsState {
  const r = rng(2026);
  const materials: Material[] = [];
  const assignments: Assignment[] = [];
  const submissions: Submission[] = [];
  const quizzes: Quiz[] = [];
  const attempts: Attempt[] = [];
  const tests: Test[] = [];
  const posts: Post[] = [];
  let mid = 0;
  const M = (m: Omit<Material, "id" | "order" | "at" | "published"> & { published?: boolean; daysAgo?: number }) => {
    const order = materials.filter((x) => x.chapterId === m.chapterId && x.courseId === m.courseId).length;
    const { daysAgo = 30, published = true, ...rest } = m;
    materials.push({ ...rest, id: `m${++mid}`, order, published, at: at(now, -daysAgo) });
  };

  /* materials: X-B Chemistry (the deep one). Organic Chemistry is the chapter in class now. */
  const xb = "x-b-sci";
  M({ courseId: xb, chapterId: "x5", ...chapterNotes("x-b", 5), daysAgo: 110 });
  M({
    courseId: xb,
    chapterId: "x5",
    kind: "note",
    title: "Balancing equations: the four-step method",
    body:
      "## The four steps\n1. Write the word equation, then the skeletal equation.\n2. Count atoms of each element on both sides.\n3. Balance the element that appears in the **fewest** compounds first; leave oxygen and hydrogen for last.\n4. Add **state symbols**: (s), (l), (g), (aq).\n\n## Remember\n- Never change a formula to balance; only change the numbers in front.\n- Check once more at the end, then read the mole ratio off the equation.",
    daysAgo: 108,
  });
  M({ courseId: xb, chapterId: "x5", kind: "file", title: "Worksheet 5.2: equations and mole ratios", file: { id: "seed-ws52", name: "worksheet-5-2.pdf", size: 184_320, type: "application/pdf" }, placeholder: true, daysAgo: 104 });
  M({ courseId: xb, chapterId: "x5", kind: "note", title: "Revision: mole calculations", body: "Draft: mass ↔ moles ↔ gas volume at STP (22.4 L). Add two worked examples from the lab.", published: false, daysAgo: 20 });
  M({ courseId: xb, chapterId: "x3", ...chapterNotes("x-b", 3), daysAgo: 90 });
  M({
    courseId: xb,
    chapterId: "x3",
    kind: "note",
    title: "Indicators you can make at home",
    body: "Natural indicators change colour with acids and bases.\n\n- **Red cabbage**: red/pink in acids, green/yellow in bases.\n- **Turmeric**: yellow stays yellow in acid, turns **red-brown** in a base.\n- **Hibiscus petals**: dark pink in acid, green in base.\n\nTry them with lemon juice, vinegar, baking soda and soap solution. Note what you see.",
    daysAgo: 88,
  });
  M({ courseId: xb, chapterId: "x1", ...chapterNotes("x-b", 1), daysAgo: 70 });
  M({ courseId: xb, chapterId: "x12", ...chapterNotes("x-b", 12), daysAgo: 9 });
  M({
    courseId: xb,
    chapterId: "x12",
    kind: "note",
    title: "Organic chemistry: the big ideas",
    body:
      "## Why carbon is special\n- **Catenation**: carbon links to other carbon atoms in long chains, branches and rings.\n- **Tetravalency**: four bonds per carbon atom.\n\n## Families to know\n- Alkanes (single bonds), alkenes (one double bond), alkynes (one triple bond).\n- Functional groups: alcohol –OH, aldehyde –CHO, ketone >C=O, carboxylic acid –COOH, halo –Cl/–Br.\n\nWe finish **alcohols and carboxylic acids** on Thursday.",
    daysAgo: 8,
  });
  M({
    courseId: xb,
    chapterId: "x12",
    kind: "note",
    title: "Naming compounds in five rules",
    body: "1. Find the longest carbon chain: meth, eth, prop, but, pent…\n2. Pick the ending from the bonds: -ane, -ene, -yne.\n3. Add the functional group as prefix or suffix: chloro-, -ol, -al, -one, -oic acid.\n4. Number the chain so the group gets the lowest number.\n5. Write it as one word: e.g. **propanol**, **ethanoic acid**.",
    daysAgo: 6,
  });
  M({ courseId: xb, chapterId: "x12", kind: "file", title: "Functional groups chart", file: { id: "seed-fgchart", name: "functional-groups.pdf", size: 96_256, type: "application/pdf" }, placeholder: true, daysAgo: 5 });
  M({ courseId: xb, chapterId: "x12", kind: "video", title: "Esterification demo (to record in the lab)", url: "", published: false, daysAgo: 2 });
  for (const n of [2, 4, 6, 7]) M({ courseId: xb, chapterId: `x${n}`, ...chapterNotes("x-b", n), daysAgo: 70 - n * 6 });

  /* materials: the other courses (lighter) */
  for (const n of [1, 2, 3, 4]) M({ courseId: "x-a-sci", chapterId: `x${n}`, ...chapterNotes("x-a", n), daysAgo: 110 - n * 20 });
  for (const n of [1, 2, 3, 4, 5, 6, 7]) M({ courseId: "ix-a-sci", chapterId: `ix${n}`, ...chapterNotes("ix-a", n), daysAgo: 120 - n * 14 });
  M({ courseId: "ix-a-sci", chapterId: "ix7", kind: "note", title: "Boyle's law in one graph", body: "At constant temperature, **P × V stays the same**. Plot P against 1/V: a straight line through the origin. Plot P against V: a curve.", daysAgo: 4 });
  M({ courseId: "xi-chem", chapterId: "xi1", kind: "note", title: "Mole concept: worked examples", body: "1 mole = 6.022 × 10²³ particles.\n\n- Moles = mass ÷ molar mass\n- Molarity = moles of solute ÷ litres of solution", daysAgo: 100 });
  M({ courseId: "xi-chem", chapterId: "xi5", kind: "note", title: "First law of thermodynamics", body: "ΔU = q + w. Use the **IUPAC sign convention**: work done on the system is positive.", daysAgo: 3 });

  /* tests (gradebook): PT-I, PT-II and the Term I examination for every course */
  for (const c of COURSES) {
    const roster = ROSTERS[c.cls];
    const defs = [
      { name: "PT-I", max: 40, days: -120 },
      { name: "PT-II", max: 40, days: -75 },
      { name: TERM_TEST, max: 80, days: -40 },
    ];
    defs.forEach((d, i) => {
      const marks: Record<string, number | null> = {};
      for (const p of roster) {
        if (p.id === DEMO_STUDENT_ID) {
          marks[p.id] = [32, 31, 67][i];
          continue;
        }
        const a = ability(p.id) + (r() - 0.5) * 0.16;
        marks[p.id] = Math.max(0, Math.min(d.max, Math.round(a * d.max)));
      }
      tests.push({ id: `${c.id}-t${i + 1}`, courseId: c.id, name: d.name, max: d.max, at: at(now, d.days), marks });
    });
  }

  /* a unit test still being marked (the dashboard's marks-entry tile) */
  {
    const marks: Record<string, number | null> = {};
    ROSTERS["X-B"].forEach((p, i) => {
      marks[p.id] = i % 5 === 3 ? null : Math.max(3, Math.min(25, Math.round((ability(p.id) + (r() - 0.5) * 0.2) * 25)));
    });
    tests.push({ id: "x-b-sci-ut4", courseId: "x-b-sci", name: "Unit test 4 · Organic", max: 25, at: at(now, -1), marks });
  }

  /* assignments + submissions */
  let sid = 0;
  const A = (a: Omit<Assignment, "at" | "reminded" | "published"> & { createdDays: number }, opts: { submitRate: number; lateRate: number; returnedRate: number; demo?: "returned" | "submitted" | "none" }) => {
    const { createdDays, ...rest } = a;
    assignments.push({ ...rest, published: true, at: at(now, createdDays), reminded: {} });
    const course = COURSES.find((c) => c.id === a.courseId)!;
    const dueMs = Date.parse(a.due);
    for (const p of ROSTERS[course.cls]) {
      const isDemo = p.id === DEMO_STUDENT_ID;
      if (isDemo && (opts.demo ?? "none") === "none") continue;
      if (!isDemo && r() > opts.submitRate) continue;
      const late = !isDemo && r() < opts.lateRate;
      const when = late ? dueMs + (1 + r() * 2) * DAY : Math.min(now - 3_600_000, dueMs - (0.2 + r() * 3) * DAY);
      if (when > now) continue;
      const s: Submission = { id: `s${++sid}`, assignmentId: a.id, pupilId: p.id, at: new Date(when).toISOString(), text: ANSWERS[Math.floor(r() * ANSWERS.length)] };
      const ret = isDemo ? opts.demo === "returned" : r() < opts.returnedRate;
      if (ret) {
        s.marks = Math.max(1, Math.min(a.maxMarks, Math.round((ability(p.id) + (r() - 0.5) * 0.2) * a.maxMarks)));
        s.comment = COMMENTS[Math.floor(r() * COMMENTS.length)];
        s.returnedAt = new Date(Math.min(now - 1_800_000, Math.max(when, dueMs) + 2 * DAY)).toISOString();
        if (isDemo) {
          s.marks = Math.round(a.maxMarks * 0.85);
          s.comment = "Lovely observations and a clear table. Add one line on why turmeric changes colour.";
        }
      }
      submissions.push(s);
    }
  };
  A(
    { id: "a1", courseId: xb, chapterId: "x5", title: "Balance ten equations", instructions: "Balance the ten equations on Worksheet 5.2 and add state symbols. Show your atom count for questions 6–10.", due: at(now, -20, 20), maxMarks: 10, materialIds: ["m3"], createdDays: -27 },
    { submitRate: 0.94, lateRate: 0.06, returnedRate: 1, demo: "returned" },
  );
  A(
    { id: "a2", courseId: xb, chapterId: "x3", title: "Home indicator lab report", instructions: "Test lemon juice, vinegar, baking soda solution and soap water with two natural indicators (see the note). Record your results in a table with a one-line conclusion for each.", due: at(now, -3, 20), maxMarks: 20, materialIds: ["m6"], createdDays: -12 },
    { submitRate: 0.86, lateRate: 0.12, returnedRate: 0.7, demo: "returned" },
  );
  A(
    { id: "a3", courseId: xb, chapterId: "x12", title: "Organic compounds: structures and names", instructions: "Draw the structures of the first six alkanes and name three compounds with a functional group each. Use the five naming rules in the note.", due: at(now, 3, 20), maxMarks: 15, materialIds: ["m10"], createdDays: -2 },
    { submitRate: 0.3, lateRate: 0, returnedRate: 0, demo: "none" },
  );
  A(
    { id: "a4", courseId: "x-a-sci", chapterId: "x3", title: "pH of things at home", instructions: "Use universal indicator paper on five household liquids and arrange them on a pH scale.", due: at(now, -5, 20), maxMarks: 10, materialIds: [], createdDays: -14 },
    { submitRate: 0.85, lateRate: 0.1, returnedRate: 0.5 },
  );
  A(
    { id: "a5", courseId: "ix-a-sci", chapterId: "ix7", title: "Graph Boyle's law", instructions: "Use the class readings to plot P against V and P against 1/V. Say which graph is a straight line and why.", due: at(now, 2, 20), maxMarks: 10, materialIds: [], createdDays: -3 },
    { submitRate: 0.35, lateRate: 0, returnedRate: 0 },
  );
  A(
    { id: "a6", courseId: "xi-chem", chapterId: "xi5", title: "Thermodynamics problem set 1", instructions: "Solve problems 1 to 10 from the chapter exercise in your textbook. Show units throughout.", due: at(now, -1, 20), maxMarks: 20, materialIds: [], createdDays: -8 },
    { submitRate: 0.8, lateRate: 0.15, returnedRate: 0.2 },
  );

  /* quizzes + attempts */
  let qid = 0;
  const Qz = (z: Omit<Quiz, "at" | "published"> & { createdDays: number }, opts: { rate: number; demo?: boolean }) => {
    const { createdDays, ...rest } = z;
    quizzes.push({ ...rest, published: true, at: at(now, createdDays) });
    const course = COURSES.find((c) => c.id === z.courseId)!;
    const diffs = z.questions.map(() => r() * 0.55);
    for (const p of ROSTERS[course.cls]) {
      const isDemo = p.id === DEMO_STUDENT_ID;
      if (isDemo ? !opts.demo : r() > opts.rate) continue;
      const ab = ability(p.id);
      const answers = z.questions.map((q, i) => {
        const right = r() < ab * (1 - diffs[i]) + 0.12;
        if (q.kind === "mcq") return right ? q.answer : (q.answer + 1 + Math.floor(r() * (q.options.length - 1))) % q.options.length;
        if (q.kind === "tf") return right ? q.answer : !q.answer;
        const alts = SHORT_ANS[q.text];
        if (!alts) return right ? q.answer : "Not sure.";
        const pool = right ? alts.right : r() < 0.5 ? alts.part : alts.wrong;
        return pool[Math.floor(r() * pool.length)];
      });
      const shortMarks: Record<number, number> = {};
      z.questions.forEach((q, i) => {
        if (q.kind !== "short" || r() >= 0.75) return;
        const alts = SHORT_ANS[q.text];
        const a = String(answers[i]);
        shortMarks[i] = !alts ? (a === q.answer ? q.marks : 0) : alts.right.includes(a) ? q.marks : alts.part.includes(a) ? Math.ceil(q.marks / 2) : 0;
      });
      const done = Math.min(now - 3_600_000, Date.parse(z.closes) - (0.3 + r() * 4) * DAY);
      attempts.push({ id: `t${++qid}`, quizId: z.id, pupilId: p.id, at: new Date(done).toISOString(), seconds: Math.round(180 + r() * 360), answers, shortMarks });
    }
  };
  Qz({ id: "q1", courseId: xb, chapterId: "x5", title: "Equations and reactions: quick check", timeLimit: 10, questions: Q_REACTIONS, closes: at(now, -6, 20), createdDays: -14 }, { rate: 0.9, demo: true });
  Qz({ id: "q2", courseId: xb, chapterId: "x12", title: "Organic chemistry warm-up", timeLimit: 8, questions: Q_CARBON, closes: at(now, 4, 20), createdDays: -1 }, { rate: 0.22 });
  Qz({ id: "q3", courseId: "x-a-sci", chapterId: "x5", title: "Equations and reactions: quick check", timeLimit: 10, questions: Q_REACTIONS, closes: at(now, -8, 20), createdDays: -16 }, { rate: 0.85 });
  Qz({ id: "q4", courseId: "ix-a-sci", chapterId: "ix1", title: "The language of chemistry", timeLimit: null, questions: Q_MATTER, closes: at(now, -30, 20), createdDays: -40 }, { rate: 0.9 });
  Qz({ id: "q5", courseId: "xi-chem", chapterId: "xi2", title: "Structure of atom: recap", timeLimit: 6, questions: Q_ATOM, closes: at(now, -18, 20), createdDays: -25 }, { rate: 0.85 });

  /* discussion */
  const xbPupils = ROSTERS["X-B"];
  const pick = (i: number) => xbPupils[i % xbPupils.length].id;
  posts.push(
    { id: "p1", courseId: xb, author: "teacher", announcement: true, pinned: true, at: at(now, -5, 15), text: "PT-III covers chapters 1 to 8. Revise the worked examples in the notes and the two quizzes. Bring your doubts on Friday.", replies: [] },
    {
      id: "p2",
      courseId: xb,
      author: pick(6),
      announcement: false,
      pinned: false,
      at: at(now, -2, 19, 12),
      text: "Is the alcohol in hand sanitiser the same as ethanol from our chapter?",
      replies: [
        { id: "p2r1", author: pick(13), text: "I think some sanitisers use isopropyl alcohol instead.", at: at(now, -2, 19, 40) },
        { id: "p2r2", author: "teacher", text: "Good question! Many use ethanol (C₂H₅OH); some use propan-2-ol. Both are alcohols: same –OH group, different chains. We'll look at a label in class.", at: at(now, -1, 8, 5) },
      ],
    },
    { id: "p3", courseId: xb, author: "teacher", announcement: true, pinned: false, at: at(now, -1, 13), text: "Lab on Thursday (periods 4–5): esterification, the fruity-smell test. Bring your lab coat. Notes are under Chapter 12.", replies: [] },
    {
      id: "p4",
      courseId: xb,
      author: pick(2),
      announcement: false,
      pinned: false,
      at: at(now, -6, 18),
      text: "Turmeric turned red in soap water, so soap is basic. Did anyone get a different colour with hibiscus?",
      replies: [{ id: "p4r1", author: pick(19), text: "Mine went green with the soap and pink with lemon.", at: at(now, -6, 18, 30) }],
    },
    { id: "p5", courseId: "x-a-sci", author: "teacher", announcement: true, pinned: true, at: at(now, -4, 15), text: "PT-III covers chapters 1 to 8. Revision sheet coming on Friday.", replies: [] },
    { id: "p6", courseId: "ix-a-sci", author: "teacher", announcement: true, pinned: false, at: at(now, -3, 15), text: "Bring a ruler and graph paper tomorrow for the gas-law graphs.", replies: [] },
    { id: "p7", courseId: "xi-chem", author: "teacher", announcement: true, pinned: true, at: at(now, -2, 15), text: "Unit test on thermodynamics next Wednesday. Formula sheet allowed: one side of A4, handwritten.", replies: [] },
  );

  /* attendance seeds */
  const attendancePct: Record<string, number> = {};
  for (const p of ALL_PUPILS) attendancePct[p.id] = p.id === DEMO_STUDENT_ID ? 94.2 : Math.round((84 + ability(p.id) * 14 + (r() - 0.5) * 4) * 10) / 10;
  // A few pupils the insights should pick up.
  attendancePct[xbPupils[4].id] = 78.4;
  attendancePct[xbPupils[27].id] = 81.6;
  const attendanceTrend: LmsState["attendanceTrend"] = {};
  for (const c of CLASSES) {
    const days: { date: string; pct: number }[] = [];
    for (let k = 1; days.length < 20 && k < 40; k++) {
      const d = new Date(now - k * DAY);
      if (d.getUTCDay() === 0) continue;
      days.unshift({ date: d.toISOString().slice(0, 10), pct: Math.round((88 + r() * 10 - (k % 6 === 0 ? 6 : 0)) * 10) / 10 });
    }
    attendanceTrend[c.cls] = days;
  }

  return {
    v: 2,
    seededAt: new Date(now).toISOString(),
    courses: COURSES,
    progress: {
      "x-b-sci": { covered: ["x1", "x2", "x3", "x4", "x5", "x6", "x7", "x8", "x9", "x10", "x11"], current: "x12" },
      "x-a-sci": { covered: ["x1", "x2", "x3", "x4", "x5", "x6", "x7", "x8", "x9", "x10"], current: "x12" },
      "ix-a-sci": { covered: ["ix1", "ix2", "ix3", "ix4", "ix5", "ix6"], current: "ix7" },
      "xi-chem": { covered: ["xi1", "xi2", "xi3", "xi4"], current: "xi5" },
    },
    materials,
    assignments,
    submissions,
    quizzes,
    attempts,
    tests,
    posts,
    homework: [],
    notices: [{ id: "n1", cls: "X-B", title: "Parent–teacher meeting, Saturday", body: "X-B parents: 9:30 to 11:30 in Room 204. Report cards for the Term I examination will be shared.", at: at(now, -1, 16) }],
    leave: [],
    register: {},
    attendancePct,
    attendanceTrend,
  };
}
