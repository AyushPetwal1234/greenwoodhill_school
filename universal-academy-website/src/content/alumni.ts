/**
 * Alumni portal · DEMO SEED DATA (static, versioned).
 *
 * Every person, organisation, figure, event, job and story in this file is FICTIONAL and exists only to
 * demonstrate the alumni portal to Greenwood Hills School, Dehradun. None of it describes the school's real alumni.
 * Greenwood opened in April 2013, so the earliest Class XII (ISC) batch in the seed is 2016.
 * The UI shows a persistent "Demo data" badge on every alumni page.
 *
 * Demo sign-in (see docs/ALUMNI_DEMO.md):
 *   every seeded alumnus can sign in with their `.test` email and the shared demo password below.
 *   The presenter account is aarav.sharma@alumni.ghs.test.
 *
 * Runtime writes (new accounts, profile edits, RSVPs, job posts, mentoring offers, queries, newsletter sign-ups)
 * are stored in data/alumni.json (git-ignored) and merged over this seed by src/lib/alumni/store.ts.
 */

export const DEMO_PASSWORD = "laurel-lantern-5622";
export const DEMO_EMAIL = "aarav.sharma@alumni.ghs.test";
/** scrypt(DEMO_PASSWORD) with a fixed salt, N=16384 r=8 p=1, keylen 32. */
export const DEMO_PASSWORD_HASH =
  "scrypt$1b2ae7c349277e32670dc34c189c9c92$61e3eee0d5ec4b594125b56e3d0d8afbae4ded97c2a4840a9479257036b5a05f";

/* ───────────────────────── reference lists ───────────────────────── */

export type City = { id: string; name: string; country: string; lat: number; lon: number; hub: string };

export const CITIES: City[] = [
  { id: "dehradun", name: "Dehradun", country: "India", lat: 30.32, lon: 78.03, hub: "Dehradun" },
  { id: "rishikesh", name: "Rishikesh", country: "India", lat: 30.09, lon: 78.27, hub: "Dehradun" },
  { id: "delhi", name: "New Delhi", country: "India", lat: 28.61, lon: 77.21, hub: "Delhi NCR" },
  { id: "gurugram", name: "Gurugram", country: "India", lat: 28.46, lon: 77.03, hub: "Delhi NCR" },
  { id: "noida", name: "Noida", country: "India", lat: 28.54, lon: 77.39, hub: "Delhi NCR" },
  { id: "chandigarh", name: "Chandigarh", country: "India", lat: 30.73, lon: 76.78, hub: "Chandigarh" },
  { id: "jaipur", name: "Jaipur", country: "India", lat: 26.91, lon: 75.79, hub: "Jaipur" },
  { id: "lucknow", name: "Lucknow", country: "India", lat: 26.85, lon: 80.95, hub: "Lucknow" },
  { id: "kolkata", name: "Kolkata", country: "India", lat: 22.57, lon: 88.36, hub: "Kolkata" },
  { id: "mumbai", name: "Mumbai", country: "India", lat: 19.08, lon: 72.88, hub: "Mumbai" },
  { id: "pune", name: "Pune", country: "India", lat: 18.52, lon: 73.86, hub: "Pune" },
  { id: "hyderabad", name: "Hyderabad", country: "India", lat: 17.39, lon: 78.49, hub: "Hyderabad" },
  { id: "bengaluru", name: "Bengaluru", country: "India", lat: 12.97, lon: 77.59, hub: "Bengaluru" },
  { id: "chennai", name: "Chennai", country: "India", lat: 13.08, lon: 80.27, hub: "Chennai" },
  { id: "dubai", name: "Dubai", country: "UAE", lat: 25.2, lon: 55.27, hub: "Dubai" },
  { id: "singapore", name: "Singapore", country: "Singapore", lat: 1.35, lon: 103.82, hub: "Singapore" },
  { id: "melbourne", name: "Melbourne", country: "Australia", lat: -37.81, lon: 144.96, hub: "Melbourne" },
  { id: "london", name: "London", country: "UK", lat: 51.51, lon: -0.13, hub: "London" },
  { id: "berlin", name: "Berlin", country: "Germany", lat: 52.52, lon: 13.4, hub: "Berlin" },
  { id: "toronto", name: "Toronto", country: "Canada", lat: 43.65, lon: -79.38, hub: "Toronto" },
  { id: "newyork", name: "New York", country: "USA", lat: 40.71, lon: -74.01, hub: "New York" },
  { id: "sanfrancisco", name: "San Francisco", country: "USA", lat: 37.77, lon: -122.42, hub: "San Francisco" },
];

export const cityById = (id: string) => CITIES.find((c) => c.id === id);

export const INDUSTRIES = [
  "Technology",
  "Healthcare",
  "Finance",
  "Law",
  "Engineering",
  "Education",
  "Research",
  "Media & Design",
  "Architecture",
  "Armed Forces",
  "Government",
  "Hospitality",
  "Environment",
  "Entrepreneurship",
  "Aviation",
  "Sport",
  "Student",
] as const;
export type Industry = (typeof INDUSTRIES)[number];

export const MENTOR_TOPICS = ["Career choices", "Engineering & tech", "Medicine", "Law", "Design", "Finance & CA", "Armed forces", "Studying abroad", "Entrepreneurship", "Research"] as const;

export const MENTOR_FORMATS = ["One-to-one mentoring", "Career talk at school", "Guest lecture", "Online Q&A", "Internship or work shadowing"] as const;

/** Passing-out (Class XII) years 2016 – 2026: the school opened in April 2013, so 2016 is the earliest plausible batch. */
export const FIRST_BATCH = 2016;
export const BATCHES = Array.from({ length: 2026 - FIRST_BATCH + 1 }, (_, i) => FIRST_BATCH + i);

/* ───────────────────────── alumni ───────────────────────── */

export type Privacy = { listed: boolean; showEmail: boolean; showPhone: boolean; showCity: boolean };

export type Alumnus = {
  id: string;
  name: string;
  batch: number;
  stream: "Science" | "Commerce" | "Humanities";
  profession: string;
  title: string;
  organisation: string;
  industry: Industry;
  city: string;
  email: string;
  phone: string;
  linkedin: string;
  bio: string;
  privacy: Privacy;
  mentor: boolean;
  mentorTopics: string[];
  rep?: boolean;
  /** Set for accounts created through "Join the network" at runtime. */
  joinedAt?: string;
};

type Row = [id: string, name: string, batch: number, stream: Alumnus["stream"], profession: string, title: string, org: string, industry: Industry, city: string, flags?: string];

/* flags: r = batch rep · m = mentor · u = unlisted · e = hide email · p = show phone · c = hide city */
const ROWS: Row[] = [
  ["aarav-sharma", "Aarav Sharma", 2016, "Science", "Designer", "Senior product designer", "Ledgerly", "Technology", "bengaluru", "rm"],
  ["diya-uniyal", "Diya Uniyal", 2016, "Science", "Doctor", "Resident, internal medicine", "Lakeview General Hospital", "Healthcare", "delhi", ""],
  ["yash-khurana", "Yash Khurana", 2016, "Science", "Data scientist", "Lead data scientist", "Monsoon Analytics", "Technology", "hyderabad", "rm"],
  ["simran-kaur", "Simran Kaur", 2016, "Commerce", "Marketer", "Brand manager", "Tealeaf Consumer Goods", "Media & Design", "mumbai", "p"],
  ["kunal-dobhal", "Kunal Dobhal", 2016, "Science", "Environmental scientist", "Forest ecologist", "Saal Forest Trust", "Environment", "dehradun", "rm"],
  ["raghav-negi", "Raghav Negi", 2016, "Commerce", "Entrepreneur", "Founder & CEO", "Pahadi Harvest Co.", "Entrepreneurship", "dehradun", "mp"],

  ["shreya-nautiyal", "Shreya Nautiyal", 2017, "Science", "Software engineer", "Senior software engineer", "Northwind Payments", "Technology", "toronto", "rm"],
  ["aryan-mehta", "Aryan Mehta", 2017, "Commerce", "Entrepreneur", "Co-founder", "Trailhead Mobility", "Entrepreneurship", "bengaluru", "m"],
  ["ishita-kandari", "Ishita Kandari", 2017, "Humanities", "Lawyer", "Legal counsel", "Banyan Legal", "Law", "mumbai", "r"],
  ["manav-bhandari", "Manav Bhandari", 2017, "Science", "Army officer", "Captain", "Indian Army", "Armed Forces", "jaipur", "uc"],
  ["nandini-ghildiyal", "Nandini Ghildiyal", 2017, "Humanities", "Psychologist", "Clinical psychologist", "Open Window Counselling", "Healthcare", "chandigarh", "m"],
  ["tanvi-joshi", "Tanvi Joshi", 2017, "Science", "Architect", "Founder architect", "Studio Deodar", "Architecture", "mumbai", "m"],
  ["meher-kapoor", "Meher Kapoor", 2017, "Science", "Doctor", "Paediatric trainee", "Riverside Children's Clinic", "Healthcare", "london", "m"],

  ["siddharth-juyal", "Siddharth Juyal", 2018, "Science", "Product manager", "Product manager", "Kestrel Cloud", "Technology", "gurugram", "r"],
  ["aditi-mamgain", "Aditi Mamgain", 2018, "Science", "Architect", "Urban designer", "Delta Urban Lab", "Architecture", "london", ""],
  ["harsh-panwar", "Harsh Panwar", 2018, "Science", "Engineer", "Project engineer, hydropower", "Himalaya Grid Energy", "Engineering", "dehradun", "m"],
  ["prisha-sood", "Prisha Sood", 2018, "Humanities", "Designer", "Fashion designer", "Atelier Sood", "Media & Design", "delhi", "rp"],
  ["rehan-qureshi", "Rehan Qureshi", 2018, "Commerce", "Chef", "Sous chef", "The Juniper Table", "Hospitality", "melbourne", ""],
  ["vihaan-malhotra", "Vihaan Malhotra", 2018, "Science", "Software engineer", "Senior software engineer", "Kestrel Cloud", "Technology", "sanfrancisco", "m"],
  ["sanya-bisht", "Sanya Bisht", 2018, "Science", "Researcher", "Doctoral researcher, climate science", "Alpine Climate Institute", "Research", "berlin", "m"],
  ["ishaan-bhatt", "Ishaan Bhatt", 2018, "Science", "Army officer", "Captain", "Indian Army", "Armed Forces", "chandigarh", "em"],

  ["ayesha-khan", "Ayesha Khan", 2019, "Science", "Doctor", "Resident, orthopaedics", "Lakeview General Hospital", "Healthcare", "lucknow", "r"],
  ["dev-rautela", "Dev Rautela", 2019, "Science", "Software engineer", "Backend engineer", "Paperkite", "Technology", "bengaluru", "m"],
  ["mahi-dimri", "Mahi Dimri", 2019, "Science", "Researcher", "PhD scholar, neuroscience", "Graduate school of biomedical sciences", "Research", "newyork", "rm"],
  ["parth-arora", "Parth Arora", 2019, "Commerce", "Chartered accountant", "Analyst, corporate finance", "Pinecrest Capital", "Finance", "mumbai", ""],
  ["zoya-mirza", "Zoya Mirza", 2019, "Humanities", "Journalist", "Video producer", "Monsoon Media", "Media & Design", "delhi", "e"],
  ["kavya-rana", "Kavya Rana", 2019, "Humanities", "Journalist", "Correspondent", "The Valley Ledger", "Media & Design", "delhi", "m"],
  ["riya-thapa", "Riya Thapa", 2019, "Humanities", "Lawyer", "Associate", "Thapa & Rao Advocates", "Law", "delhi", "mp"],
  ["kabir-sethi", "Kabir Sethi", 2019, "Commerce", "Investment professional", "Associate, investments", "Pinecrest Capital", "Finance", "singapore", "e"],

  ["kartik-sajwan", "Kartik Sajwan", 2020, "Science", "Data analyst", "Data analyst", "Monsoon Analytics", "Technology", "hyderabad", "r"],
  ["tara-negi", "Tara Negi", 2020, "Humanities", "Teacher", "Primary teacher", "Cedar Grove International School", "Education", "dehradun", ""],
  ["vedant-joshi", "Vedant Joshi", 2020, "Science", "Engineer", "Graduate engineer trainee", "Voltline Motors", "Engineering", "chennai", ""],
  ["anushka-pundir", "Anushka Pundir", 2020, "Humanities", "Lawyer", "Junior associate", "Thapa & Rao Advocates", "Law", "delhi", "r"],
  ["samar-kohli", "Samar Kohli", 2020, "Commerce", "Entrepreneur", "Founder", "Kohli Cold Brew", "Entrepreneurship", "chandigarh", "mp"],
  ["arjun-chauhan", "Arjun Chauhan", 2020, "Science", "Pilot", "First officer", "Skyline Airways", "Aviation", "gurugram", ""],
  ["pooja-semwal", "Pooja Semwal", 2020, "Science", "Teacher", "Mathematics teacher", "Cedar Grove International School", "Education", "bengaluru", "m"],
  ["ananya-rawat", "Ananya Rawat", 2020, "Humanities", "Civil servant", "Deputy collector", "State civil service", "Government", "dehradun", ""],

  ["myra-chopra", "Myra Chopra", 2021, "Humanities", "Designer", "UX designer", "Ledgerly", "Technology", "bengaluru", "r"],
  ["aniket-bahuguna", "Aniket Bahuguna", 2021, "Science", "Army officer", "Lieutenant", "Indian Army", "Armed Forces", "lucknow", "uc"],
  ["saanvi-tomar", "Saanvi Tomar", 2021, "Science", "Researcher", "Research associate, public health", "Indus Health Labs", "Healthcare", "delhi", ""],
  ["rudra-pant", "Rudra Pant", 2021, "Science", "Software engineer", "Software engineer I", "Paperkite", "Technology", "pune", "r"],
  ["gauri-badoni", "Gauri Badoni", 2021, "Commerce", "Hospitality professional", "Guest relations executive", "Saffron Bay Resorts", "Hospitality", "dubai", ""],
  ["aditya-pandey", "Aditya Pandey", 2021, "Commerce", "Chartered accountant", "Audit associate", "Mehra Sinha & Co.", "Finance", "noida", "mp"],
  ["nikhil-gusain", "Nikhil Gusain", 2021, "Science", "Engineer", "Graduate engineer, EV powertrains", "Voltline Motors", "Engineering", "pune", ""],
  ["rohan-dhawan", "Rohan Dhawan", 2021, "Commerce", "Hotel manager", "Assistant manager, operations", "Saffron Bay Resorts", "Hospitality", "dubai", "e"],

  ["laksh-arya", "Laksh Arya", 2022, "Science", "Student", "B.Tech, computer science · final year", "Engineering college", "Student", "delhi", "r"],
  ["inaya-siddiqui", "Inaya Siddiqui", 2022, "Science", "Student", "MBBS · final year", "Medical college", "Student", "lucknow", ""],
  ["reyansh-goel", "Reyansh Goel", 2022, "Commerce", "Business analyst", "Business analyst", "Northwind Payments", "Finance", "gurugram", "r"],
  ["avni-kothiyal", "Avni Kothiyal", 2022, "Humanities", "Designer", "Graphic designer", "Monsoon Media", "Media & Design", "mumbai", ""],
  ["yuvraj-rana", "Yuvraj Rana", 2022, "Commerce", "Coach", "Junior football coach", "Doon Strikers Academy", "Sport", "dehradun", "p"],

  ["kiara-bhatia", "Kiara Bhatia", 2023, "Humanities", "Student", "B.A. Economics", "University college", "Student", "delhi", "r"],
  ["atharv-mishra", "Atharv Mishra", 2023, "Science", "Officer cadet", "Officer cadet", "Defence training academy", "Armed Forces", "pune", "ruc"],
  ["navya-sundriyal", "Navya Sundriyal", 2023, "Humanities", "Student", "B.Des, communication design", "Design school", "Student", "bengaluru", ""],
  ["krish-malik", "Krish Malik", 2023, "Commerce", "Student", "B.Com (Hons)", "University college", "Student", "chandigarh", ""],
  ["ira-saklani", "Ira Saklani", 2023, "Science", "Student", "B.Sc. Nursing", "College of nursing", "Student", "dehradun", ""],

  ["arnav-chamoli", "Arnav Chamoli", 2024, "Science", "Student", "B.Tech, electronics", "Engineering college", "Student", "hyderabad", "r"],
  ["pihu-agnihotri", "Pihu Agnihotri", 2024, "Science", "Student", "B.Sc. Physics (Hons)", "University college", "Student", "delhi", "r"],
  ["shaurya-thakur", "Shaurya Thakur", 2024, "Commerce", "Student", "Hotel management", "Institute of hotel management", "Student", "jaipur", ""],
  ["anvi-bisht", "Anvi Bisht", 2024, "Humanities", "Student", "Undergraduate, psychology", "University", "Student", "toronto", ""],
  ["rehaan-ali", "Rehaan Ali", 2024, "Science", "Student", "B.Tech, civil engineering", "Engineering college", "Student", "dehradun", ""],

  ["aadhya-rana", "Aadhya Rana", 2025, "Humanities", "Student", "BA LLB · second year", "Law school", "Student", "kolkata", "r"],
  ["vivaan-rawat", "Vivaan Rawat", 2025, "Science", "Student", "B.Sc. Computer Science", "University college", "Student", "bengaluru", "r"],
  ["sara-fernandes", "Sara Fernandes", 2025, "Humanities", "Student", "Foundation year, architecture", "School of architecture", "Student", "london", ""],
  ["ayaan-saini", "Ayaan Saini", 2025, "Commerce", "Student", "B.Com", "University college", "Student", "delhi", ""],
  ["mishka-dangwal", "Mishka Dangwal", 2025, "Humanities", "Student", "Undergraduate, mass communication", "Media school", "Student", "noida", ""],

  ["ved-uniyal", "Ved Uniyal", 2026, "Science", "Student", "B.Tech · first year", "Engineering college", "Student", "chennai", "r"],
  ["anaya-juyal", "Anaya Juyal", 2026, "Science", "Student", "MBBS · first year", "Medical college", "Student", "rishikesh", "r"],
  ["advik-sharma", "Advik Sharma", 2026, "Science", "Student", "Gap year · preparing for the services entry exam", "Self-study", "Student", "dehradun", ""],
  ["ritika-panwar", "Ritika Panwar", 2026, "Commerce", "Student", "BBA · first year", "Business school", "Student", "pune", ""],
  ["zayan-hussain", "Zayan Hussain", 2026, "Science", "Student", "B.Sc. Agriculture · first year", "Agricultural university", "Student", "lucknow", ""],
];

const TOPICS_BY_INDUSTRY: Partial<Record<Industry, string[]>> = {
  Technology: ["Engineering & tech", "Career choices"],
  Healthcare: ["Medicine", "Career choices"],
  Finance: ["Finance & CA", "Career choices"],
  Law: ["Law", "Career choices"],
  Engineering: ["Engineering & tech"],
  Research: ["Research", "Studying abroad"],
  "Media & Design": ["Design", "Career choices"],
  Architecture: ["Design", "Studying abroad"],
  "Armed Forces": ["Armed forces"],
  Entrepreneurship: ["Entrepreneurship", "Career choices"],
  Education: ["Career choices"],
};

const ABROAD = new Set(["london", "berlin", "toronto", "newyork", "sanfrancisco", "singapore", "dubai", "melbourne"]);

/** Short first-person bios. Kept generic on purpose: these people do not exist. */
function bioFor(r: Row): string {
  const [, name, batch, , , title, org, industry, city] = r;
  const first = name.split(" ")[0];
  const where = cityById(city)?.name ?? "";
  if (industry === "Student") return `Class of ${batch}. Now studying (${title}) in ${where}. Happy to talk to Class XII about the switch from school to college.`;
  const abroad = ABROAD.has(city) ? ` Moved abroad after college and still follows every Doon monsoon from ${where}.` : "";
  return `${first} is ${/^[AEIOU]/.test(title) ? "an" : "a"} ${title.toLowerCase()} at ${org}, ${where}.${abroad} Class of ${batch}.`;
}

export const SEED_ALUMNI: Alumnus[] = ROWS.map((r, i) => {
  const [id, name, batch, stream, profession, title, organisation, industry, city, flags = ""] = r;
  const handle = id.split("-")[0];
  const isDemo = id === "aarav-sharma";
  return {
    id,
    name,
    batch,
    stream,
    profession,
    title,
    organisation,
    industry,
    city,
    email: isDemo ? DEMO_EMAIL : `${handle}.${String(batch).slice(2)}@alumni.ghs.test`,
    phone: `+91 90000 ${String(10000 + i * 137).slice(0, 5)}`,
    // The demo account leaves a couple of fields empty so the profile-completeness nudge has something to do.
    linkedin: isDemo ? "" : `https://www.linkedin.com/in/ghs-${id}-${String(batch).slice(2)}`,
    bio: isDemo ? "" : bioFor(r),
    privacy: { listed: !flags.includes("u"), showEmail: !flags.includes("e"), showPhone: flags.includes("p"), showCity: !flags.includes("c") },
    mentor: flags.includes("m"),
    mentorTopics: flags.includes("m") ? (TOPICS_BY_INDUSTRY[industry] ?? ["Career choices"]) : [],
    rep: flags.includes("r") || undefined,
  };
});

/* ───────────────────────── distinguished alumni ───────────────────────── */

export type Distinguished = { id: string; designation: string; citation: string; achievements: string[] };

export const DISTINGUISHED: Distinguished[] = [
  {
    id: "raghav-negi",
    designation: "Founder & CEO, Pahadi Harvest Co.",
    citation: "Built a farm-to-shelf brand for hill produce from a single stall in Dehradun.",
    achievements: ["Works with 200+ hill farmers", "Young Entrepreneur of the Year", "Mentors Class XII commerce students"],
  },
  {
    id: "meher-kapoor",
    designation: "Paediatric doctor, London",
    citation: "Works at a children's clinic and runs a weekend health camp for families new to the city.",
    achievements: ["Specialty training in paediatrics", "Runs a free monthly health camp", "Speaker at the 2025 Career Day"],
  },
  {
    id: "tanvi-joshi",
    designation: "Founder architect, Studio Deodar",
    citation: "Designs low-energy buildings with local stone and timber across the Himalayan states.",
    achievements: ["A green-building award", "Visiting faculty at a design school", "Studio internships for GHS alumni"],
  },
  {
    id: "vihaan-malhotra",
    designation: "Senior software engineer, Kestrel Cloud",
    citation: "Works on systems that keep large websites online, and teaches coding to first-generation learners.",
    achievements: ["A patent in distributed systems", "Open-source maintainer", "Hosts the alumni coding circle"],
  },
  {
    id: "sanya-bisht",
    designation: "Climate researcher, Alpine Climate Institute",
    citation: "Studies glacier melt in the Garhwal Himalaya from a lab in Berlin.",
    achievements: ["Doctoral fellowship in earth sciences", "Published in leading climate journals", "Research internships for students"],
  },
  {
    id: "kavya-rana",
    designation: "Correspondent, The Valley Ledger",
    citation: "Reports on education and the environment across the hill states.",
    achievements: ["Young journalist fellowship", "Runs the school's journalism workshop", "Edits the alumni bulletin"],
  },
];

/* ───────────────────────── stories ───────────────────────── */

export type StoryKind = "Where are they now?" | "Career journey" | "School memories";
export type Story = { slug: string; kind: StoryKind; alumnusId: string; title: string; dek: string; minutes: number; quote: string; body: string[] };

export const STORIES: Story[] = [
  {
    slug: "a-climate-lab-in-berlin",
    kind: "Where are they now?",
    alumnusId: "sanya-bisht",
    title: "From the Doon valley to a climate lab in Berlin",
    dek: "Sanya studies the glaciers she first read about in a Class IX geography lesson.",
    minutes: 4,
    quote: "I still measure every new place against the view from the school field.",
    body: [
      "Sanya Bisht spends her days with satellite images of Himalayan glaciers. Her lab is in Berlin, but the valleys she studies are a few hours' drive from her old school in Dehradun.",
      "She traces the interest back to school: a geography project on rivers, a field trip, and a teacher who let her keep asking questions after the bell.",
      "Today she runs a small remote internship for students who want to try research before college. Two Greenwood students joined it last summer.",
    ],
  },
  {
    slug: "the-long-way-to-the-cockpit",
    kind: "Career journey",
    alumnusId: "arjun-chauhan",
    title: "The long way to the cockpit",
    dek: "Two attempts, one medical, eighteen months of training, and a first flight over home.",
    minutes: 5,
    quote: "Nobody tells you how much of flying is studying. School got me used to that.",
    body: [
      "Arjun Chauhan wanted to fly since he was nine. The path took longer than he expected: entrance exams, a medical, and a long stretch of flight school.",
      "He says the habits that carried him through were simple ones from school: a timetable on the wall, early mornings, and friends who checked on him.",
      "His advice to Class XII: talk to people already doing the job before you pay for any course. He now answers those questions himself in the portal's mentoring section.",
    ],
  },
  {
    slug: "the-sports-day-we-lost",
    kind: "School memories",
    alumnusId: "pooja-semwal",
    title: "The sports day we lost, and what we kept",
    dek: "A maths teacher remembers the relay, the march past and the friends in her house.",
    minutes: 3,
    quote: "We came last in the relay. I remember it more fondly than anything we won.",
    body: [
      "Pooja Semwal now teaches mathematics, and every sports day she thinks of her own: the march past, the house colours and a relay her team did not win.",
      "What stayed with her was the time spent practising together after school, and the way the seniors cheered for the juniors anyway.",
      "She hopes the alumni portal brings that same house spirit back for her batch.",
    ],
  },
  {
    slug: "building-with-the-hills",
    kind: "Where are they now?",
    alumnusId: "tanvi-joshi",
    title: "Building with the hills, not against them",
    dek: "Tanvi's studio designs homes and schools from local stone and timber.",
    minutes: 4,
    quote: "Good buildings in the hills borrow from the old houses: thick walls, small windows facing the sun.",
    body: [
      "Tanvi Joshi's studio works across the Himalayan states. Her buildings use local stone, timber and the sun to stay warm in winter.",
      "She took art and physics at school, which she calls the perfect pairing for an architect.",
      "Her studio offers two internships a year to Greenwood alumni in architecture school.",
    ],
  },
  {
    slug: "a-business-from-the-hills",
    kind: "Career journey",
    alumnusId: "raghav-negi",
    title: "A business that started at a weekend market",
    dek: "Raghav's first stall sold forty jars of hill honey. Now his brand works with hundreds of farmers.",
    minutes: 5,
    quote: "Commerce class taught me the balance sheet. The farmers taught me everything else.",
    body: [
      "Raghav Negi started with one stall at a weekend market and forty jars of honey from his uncle's village.",
      "He studied commerce, worked for two years in a city job, then came home to build Pahadi Harvest Co.",
      "He mentors students who want to start something of their own, and asks every one of them the same first question: who is your customer?",
    ],
  },
  {
    slug: "library-afternoons",
    kind: "School memories",
    alumnusId: "kavya-rana",
    title: "Library afternoons",
    dek: "A journalist on the quiet room where she learned to read slowly.",
    minutes: 3,
    quote: "The library was the one place you could disappear for an hour and still be learning.",
    body: [
      "Kavya Rana remembers the library more than any classroom: the long tables, the newspaper rack and the rule about silence.",
      "She read the papers there every afternoon and started writing her own reports for the school notice board.",
      "Today she edits the alumni bulletin, and still reads three newspapers before breakfast.",
    ],
  },
  {
    slug: "code-coffee-and-time-zones",
    kind: "Career journey",
    alumnusId: "shreya-nautiyal",
    title: "Code, coffee and a ten-hour time difference",
    dek: "Shreya moved to Toronto for a master's and stayed to build payment systems.",
    minutes: 4,
    quote: "Learn one thing deeply. Everything else gets easier after that.",
    body: [
      "Shreya Nautiyal wrote her first program in the school's computer lab and has not stopped since.",
      "After an engineering degree she moved to Toronto for a master's, and now builds payment systems used by small shops.",
      "She runs a monthly online session for students on choosing a college abroad, scheduled for Indian evenings.",
    ],
  },
  {
    slug: "back-in-the-valley",
    kind: "Where are they now?",
    alumnusId: "kunal-dobhal",
    title: "Back in the valley",
    dek: "Kunal left for college, then came back to study the forests around Dehradun.",
    minutes: 3,
    quote: "I left to see the world and came back to see the forest properly.",
    body: [
      "Kunal Dobhal is a forest ecologist. His work takes him into the sal forests that ring the Doon valley.",
      "He leads nature walks for school groups and hopes some of them become scientists.",
      "He is one of the batch reps for the Class of 2016 and is organising its ten-year reunion.",
    ],
  },
];

/* ───────────────────────── events ───────────────────────── */

export type AlumniEvent = {
  id: string;
  title: string;
  kind: "Reunion" | "Career session" | "Guest lecture" | "Chapter meet-up" | "Webinar";
  date: string; // ISO date-time, IST
  end?: string;
  venue: string;
  online?: boolean;
  capacity: number;
  /** Seats already taken by people not in the seed (walk-ins, guests). */
  baseTaken: number;
  attendees: string[];
  batches?: number[];
  summary: string;
  highlights?: string[];
};

export const EVENTS: AlumniEvent[] = [
  {
    id: "monsoon-meet-2026",
    title: "Monsoon Meet 2026",
    kind: "Reunion",
    date: "2026-07-25T16:00:00+05:30",
    venue: "School campus, Mothrowala",
    capacity: 180,
    baseTaken: 121,
    attendees: ["raghav-negi", "ananya-rawat", "kunal-dobhal", "harsh-panwar", "tara-negi", "yuvraj-rana", "ira-saklani", "rehaan-ali"],
    summary: "Tea on the field, a walk through the new labs and a slideshow of every batch photo the office could find.",
    highlights: ["Batch photo walls for 2016 – 2026", "A short talk by the Principal", "Students' band in the hall", "Rain, as promised"],
  },
  {
    id: "ncr-evening-2026",
    title: "Delhi NCR chapter evening",
    kind: "Chapter meet-up",
    date: "2026-09-12T19:00:00+05:30",
    venue: "Gurugram",
    capacity: 60,
    baseTaken: 31,
    attendees: ["riya-thapa", "arjun-chauhan", "siddharth-juyal", "aditya-pandey", "prisha-sood", "reyansh-goel", "anushka-pundir", "saanvi-tomar"],
    summary: "Forty-odd alumni from nine batches over dinner. The 2017s won the quiz.",
    highlights: ["Quiz: 2017 beat 2020 by one point", "Mentoring sign-ups for Career Day", "New chapter reps chosen"],
  },
  {
    id: "career-day-2026",
    title: "Career Day: alumni with Class XII",
    kind: "Career session",
    date: "2026-11-28T10:00:00+05:30",
    end: "2026-11-28T14:00:00+05:30",
    venue: "School auditorium, Mothrowala",
    capacity: 40,
    baseTaken: 12,
    attendees: ["raghav-negi", "pooja-semwal", "harsh-panwar", "kunal-dobhal", "nandini-ghildiyal", "samar-kohli"],
    summary: "Twenty-minute career talks and an open table for questions. Alumni speakers needed from every field.",
  },
  {
    id: "abroad-webinar-2026",
    title: "Studying abroad: an alumni panel",
    kind: "Webinar",
    date: "2026-12-06T18:30:00+05:30",
    venue: "Online",
    online: true,
    capacity: 300,
    baseTaken: 142,
    attendees: ["shreya-nautiyal", "sanya-bisht", "mahi-dimri", "anvi-bisht", "sara-fernandes"],
    summary: "Five alumni in four countries on applications, scholarships, costs and homesickness. For students, parents and alumni.",
  },
  {
    id: "winter-homecoming-2026",
    title: "Winter Homecoming 2026",
    kind: "Reunion",
    date: "2026-12-27T15:00:00+05:30",
    venue: "School campus, Mothrowala",
    capacity: 250,
    baseTaken: 96,
    attendees: ["diya-uniyal", "yash-khurana", "kunal-dobhal", "simran-kaur", "myra-chopra", "rudra-pant", "gauri-badoni", "ananya-rawat", "tara-negi"],
    batches: [2016, 2021],
    summary: "The whole network comes home for an evening. Ten-year reunion for the Class of 2016 and five-year reunion for 2021.",
  },
  {
    id: "bengaluru-meetup-2027",
    title: "Bengaluru chapter meet-up",
    kind: "Chapter meet-up",
    date: "2027-01-16T18:00:00+05:30",
    venue: "Indiranagar, Bengaluru (venue shared with RSVPs)",
    capacity: 40,
    baseTaken: 9,
    attendees: ["pooja-semwal", "aryan-mehta", "dev-rautela", "navya-sundriyal", "vivaan-rawat"],
    summary: "An informal evening for alumni in Bengaluru. Bring a batch-mate.",
  },
];

/* ───────────────────────── jobs ───────────────────────── */

export type JobType = "Full-time" | "Internship" | "Part-time";
export type Job = {
  id: string;
  title: string;
  company: string;
  type: JobType;
  location: string;
  remote?: boolean;
  industry: Industry;
  postedBy: string;
  postedAt: string;
  deadline?: string;
  description: string;
  apply: string;
};

export const JOBS: Job[] = [
  { id: "j-ledgerly-design-intern", title: "Product design intern (summer 2027)", company: "Ledgerly", type: "Internship", location: "Bengaluru", remote: true, industry: "Technology", postedBy: "myra-chopra", postedAt: "2026-10-30", deadline: "2026-12-15", description: "Eight weeks on a real product team. A portfolio of any kind is welcome, including school projects.", apply: "myra.21@alumni.ghs.test" },
  { id: "j-paperkite-frontend", title: "Frontend engineer", company: "Paperkite", type: "Full-time", location: "Pune", industry: "Technology", postedBy: "dev-rautela", postedAt: "2026-10-28", description: "React and TypeScript, 0 – 2 years. You will ship to production in your first month.", apply: "dev.19@alumni.ghs.test" },
  { id: "j-alpine-research-intern", title: "Research intern, climate data", company: "Alpine Climate Institute", type: "Internship", location: "Remote", remote: true, industry: "Research", postedBy: "sanya-bisht", postedAt: "2026-10-22", deadline: "2026-11-30", description: "Help clean and map glacier data. Python helps; curiosity matters more. Open to college students.", apply: "sanya.18@alumni.ghs.test" },
  { id: "j-mehra-articleship", title: "CA articleship", company: "Mehra Sinha & Co.", type: "Internship", location: "Noida", industry: "Finance", postedBy: "aditya-pandey", postedAt: "2026-10-18", description: "Three-year articleship in statutory audit and tax for CA intermediate students.", apply: "aditya.21@alumni.ghs.test" },
  { id: "j-monsoon-analyst", title: "Junior data analyst", company: "Monsoon Analytics", type: "Full-time", location: "Hyderabad", industry: "Technology", postedBy: "yash-khurana", postedAt: "2026-10-15", description: "SQL, spreadsheets and clear writing. Fresh graduates in any quantitative subject.", apply: "yash.16@alumni.ghs.test" },
  { id: "j-thapa-legal-intern", title: "Legal intern (winter)", company: "Thapa & Rao Advocates", type: "Internship", location: "New Delhi", industry: "Law", postedBy: "riya-thapa", postedAt: "2026-10-11", deadline: "2026-11-20", description: "Four weeks of research and drafting with the litigation team. For law students in year 2 or above.", apply: "riya.19@alumni.ghs.test" },
  { id: "j-saal-field-assistant", title: "Field research assistant", company: "Saal Forest Trust", type: "Part-time", location: "Dehradun", industry: "Environment", postedBy: "kunal-dobhal", postedAt: "2026-10-06", description: "Weekend fieldwork in the forests around the valley. Good walking shoes required.", apply: "kunal.16@alumni.ghs.test" },
  { id: "j-ledger-writer", title: "Contributing writer, education desk", company: "The Valley Ledger", type: "Part-time", location: "Remote", remote: true, industry: "Media & Design", postedBy: "kavya-rana", postedAt: "2026-09-29", description: "Two stories a month on schools and colleges in the hill states. Paid per story.", apply: "kavya.19@alumni.ghs.test" },
  { id: "j-saffron-trainee", title: "Management trainee, hotel operations", company: "Saffron Bay Resorts", type: "Full-time", location: "Dubai", industry: "Hospitality", postedBy: "rohan-dhawan", postedAt: "2026-09-24", description: "Eighteen-month rotation across front office, food and beverage and housekeeping.", apply: "rohan.21@alumni.ghs.test" },
  { id: "j-voltline-get", title: "Graduate engineer trainee", company: "Voltline Motors", type: "Full-time", location: "Pune", industry: "Engineering", postedBy: "nikhil-gusain", postedAt: "2026-09-19", description: "Mechanical and electrical graduates for the EV powertrain programme.", apply: "nikhil.21@alumni.ghs.test" },
  { id: "j-deodar-intern", title: "Architecture studio internship", company: "Studio Deodar", type: "Internship", location: "Mumbai", industry: "Architecture", postedBy: "tanvi-joshi", postedAt: "2026-09-12", deadline: "2027-01-10", description: "Six months in the studio for architecture students in year 3 or 4. Site visits in the hills.", apply: "tanvi.17@alumni.ghs.test" },
  { id: "j-kohli-growth", title: "Growth marketing intern", company: "Kohli Cold Brew", type: "Internship", location: "Chandigarh", remote: true, industry: "Entrepreneurship", postedBy: "samar-kohli", postedAt: "2026-09-05", description: "Run our social channels and two local pop-ups. Good for BBA and B.Com students.", apply: "samar.20@alumni.ghs.test" },
];

/* ───────────────────────── mentoring ───────────────────────── */

export type MentorRequest = { id: string; from: string; topic: string; detail: string; tags: string[]; postedAt: string };

/** Requests from current students. Anonymised by design: students are minors, so only class and stream are shown. */
export const MENTOR_REQUESTS: MentorRequest[] = [
  { id: "mr-1", from: "Class XII · Science (PCM)", topic: "Engineering or a pure science degree?", detail: "I like physics more than coding. Is a B.Sc. a risk compared with B.Tech?", tags: ["Engineering & tech", "Research"], postedAt: "2026-10-31" },
  { id: "mr-2", from: "Class XII · Commerce", topic: "CA, or B.Com first?", detail: "Can I do CA foundation alongside college? How hard is articleship?", tags: ["Finance & CA"], postedAt: "2026-10-29" },
  { id: "mr-3", from: "Class XI · Humanities", topic: "How do I build a design portfolio?", detail: "I draw a lot but have never made a portfolio. What do design schools look for?", tags: ["Design"], postedAt: "2026-10-24" },
  { id: "mr-4", from: "Class XII · Science (PCB)", topic: "Life in medical college", detail: "What is the first year of MBBS really like? How did you manage NEET and boards?", tags: ["Medicine"], postedAt: "2026-10-20" },
  { id: "mr-5", from: "Class XII · Science (PCM)", topic: "Joining the forces after school", detail: "Looking for advice on the services entry exam and the interview.", tags: ["Armed forces"], postedAt: "2026-10-14" },
  { id: "mr-6", from: "Class XII · Humanities", topic: "Applying to universities abroad", detail: "When should I start applications to the UK and Canada, and what do scholarships need?", tags: ["Studying abroad"], postedAt: "2026-10-08" },
];

/* ───────────────────────── achievements feed ───────────────────────── */

export type Achievement = { id: string; alumnusId: string; date: string; kind: "Career" | "Award" | "Education" | "Milestone" | "Giving back"; text: string };

export const ACHIEVEMENTS: Achievement[] = [
  { id: "ach-1", alumnusId: "shreya-nautiyal", date: "2026-10-27", kind: "Career", text: "promoted to senior software engineer at Northwind Payments." },
  { id: "ach-2", alumnusId: "sanya-bisht", date: "2026-10-19", kind: "Award", text: "won an early-career research grant for her glacier-melt study." },
  { id: "ach-3", alumnusId: "aryan-mehta", date: "2026-10-11", kind: "Milestone", text: "Trailhead Mobility launched electric shuttles on two hill routes." },
  { id: "ach-4", alumnusId: "mahi-dimri", date: "2026-10-02", kind: "Education", text: "passed her PhD qualifying exam in neuroscience." },
  { id: "ach-5", alumnusId: "pooja-semwal", date: "2026-09-25", kind: "Giving back", text: "ran a maths olympiad workshop for Classes VIII – X." },
  { id: "ach-6", alumnusId: "tanvi-joshi", date: "2026-09-14", kind: "Award", text: "Studio Deodar's mountain school won a green-building award." },
  { id: "ach-7", alumnusId: "yuvraj-rana", date: "2026-09-03", kind: "Career", text: "earned a national football coaching licence." },
  { id: "ach-8", alumnusId: "kavya-rana", date: "2026-08-21", kind: "Award", text: "shortlisted for a national reporting award." },
  { id: "ach-9", alumnusId: "samar-kohli", date: "2026-08-09", kind: "Milestone", text: "opened Kohli Cold Brew's second café." },
  { id: "ach-10", alumnusId: "atharv-mishra", date: "2026-07-30", kind: "Education", text: "completed his first term as an officer cadet." },
];

/* ───────────────────────── news & newsletter ───────────────────────── */

export type AlumniNews = { id: string; date: string; tag: string; title: string; body: string };

export const NEWS: AlumniNews[] = [
  { id: "n-1", date: "2026-11-02", tag: "Portal", title: "The alumni portal opens", body: "Register, find your batch, RSVP to reunions and post opportunities for students and fellow alumni." },
  { id: "n-2", date: "2026-10-20", tag: "Career Day", title: "Speakers wanted for Career Day on 28 November", body: "Twenty minutes on your work and an hour of questions from Class XII. Sign up from the Events page." },
  { id: "n-3", date: "2026-10-05", tag: "Batches", title: "Batch reps for 2026 – 27 announced", body: "Two reps per batch keep their classmates in touch and help plan reunions. See your batch page." },
  { id: "n-4", date: "2026-09-15", tag: "Reunion", title: "Class of 2016: ten years on", body: "The ten-year reunion is part of Winter Homecoming on 27 December. RSVP early: seats are limited." },
];

export type Issue = { no: number; date: string; title: string; lead: string; sections: { heading: string; body: string }[] };

export const NEWSLETTER: Issue[] = [
  {
    no: 4,
    date: "2026-11-01",
    title: "Homecoming season",
    lead: "Winter Homecoming is eight weeks away, Career Day needs speakers, and the portal is open.",
    sections: [
      { heading: "From the alumni office", body: "Thank you to everyone who came to Monsoon Meet. This issue rounds up what is next and how to take part." },
      { heading: "Career Day, 28 November", body: "We are looking for twelve alumni speakers across medicine, law, engineering, design, finance and the armed forces." },
      { heading: "Ten years of the Class of 2016", body: "Batch reps Aarav Sharma, Yash Khurana and Kunal Dobhal are collecting photos for a reunion slideshow." },
      { heading: "Opportunities", body: "Twelve internships and jobs posted by alumni this term, from climate research to hotel operations." },
    ],
  },
  {
    no: 3,
    date: "2026-08-01",
    title: "After the monsoon meet",
    lead: "Highlights from the July reunion, and a new mentoring programme for Class XII.",
    sections: [
      { heading: "Monsoon Meet in pictures", body: "Photos from the evening will be added to the gallery once the school's photographer shares them." },
      { heading: "Mentoring starts", body: "Thirty alumni have offered to mentor students. Requests arrive through the portal." },
      { heading: "Spotlight", body: "Raghav Negi (2016) on building a business with hill farmers." },
    ],
  },
  {
    no: 2,
    date: "2026-05-01",
    title: "Results season",
    lead: "Board results are in, and a welcome to the Class of 2026 as they become alumni.",
    sections: [
      { heading: "Welcome, Class of 2026", body: "Our newest batch joins the network. Their reps are Ved Uniyal and Anaya Juyal." },
      { heading: "Where are they now?", body: "Sanya Bisht (2018) writes from a climate lab in Berlin." },
    ],
  },
  {
    no: 1,
    date: "2026-02-01",
    title: "Hello again",
    lead: "The first alumni bulletin: what it is for and how to send us your news.",
    sections: [
      { heading: "Why a bulletin", body: "Four issues a year with reunions, opportunities and stories from every batch." },
      { heading: "Send us your news", body: "New job, new degree, new city? Tell us through the portal's Me page or the Connect form." },
    ],
  },
];

/* ───────────────────────── gallery ───────────────────────── */

/** Real school photos, shown only as "School memories" with their registry captions. */
export const SCHOOL_MEMORIES = ["farewell-class", "farewell-walk", "award-class", "march-flags", "stage-ensemble", "library", "film-lab-teacher", "campus-sportsday", "band", "farewell-friends"];

/* ───────────────────────── portal stats helpers ───────────────────────── */

export const ALUMNI_OFFICE = {
  /** Not confirmed by the school: shown with a placeholder badge. */
  email: "alumni@greenwoodhillsschool.com",
};
