/**
 * All homepage content for the demo directions.
 * Shaped like the future Payload CMS collections so the build can swap this
 * file for CMS queries without touching components.
 *
 * Sources: Greenwood Hills School's own website (greenwoodhillsschool.com, Dec 2026) and its photo gallery,
 * saved in ../_research. Items from directories or news that the school has not confirmed are `to-confirm`;
 * anything the school has not published is `placeholder` or `sample` and must be shown with the
 * <Placeholder> badge in the UI.
 */

export type Status = "real" | "placeholder" | "sample" | "to-confirm";

export const school = {
  name: "Greenwood Hills School",
  city: "Dehradun",
  fullName: "Greenwood Hills School, Dehradun",
  short: "GHS",
  tagline: "Dedicated to Excellence",
  motto: "A foundation for learning. A future of possibilities.",
  founded: { month: "April", year: 2013 },
  yearsOfExcellence: 13,
  /** Managing trust or society: not published. */
  society: "Managing society to confirm",
  board: "CISCE",
  /** Class X and Class XII examinations under CISCE. */
  boardExams: "ICSE & ISC",
  level: "Senior Secondary",
  grades: "Playgroup to Class XII",
  gradesShort: "Playgroup – XII",
  /** CISCE school code: not published on the school's site. */
  affiliationNo: "to confirm",
  schoolCode: "to confirm",
  affiliationValid: "to confirm",
  admissionsOpen: "2027–28",
  address: {
    line1: "Mothrowala Road, Daudwala",
    line2: "Mothrowala, Dehradun",
    state: "Uttarakhand",
    mapsQuery: "Greenwood Hills School, Mothrowala, Dehradun",
  },
  /** From the school's Google Maps listing. */
  geo: { lat: 30.24496, lng: 78.02503 },
  phones: ["+91 74650 60606"],
  email: "info@greenwoodhillsschool.com",
  website: "https://www.greenwoodhillsschool.com",
  /** Office hours from public listings. */
  officeHours: { value: "7:00 AM – 5:00 PM", status: "to-confirm" as Status },
  timings: {
    summer: { months: "April – October", hours: "7:40 AM – 1:45 PM" },
    winter: { months: "November – March", hours: "8:40 AM – 2:10 PM" },
  },
  social: [
    { name: "Facebook", href: "https://www.facebook.com/profile.php?id=100063948307309" as string | null, handle: "Greenwood Hills School" },
    { name: "YouTube", href: "https://www.youtube.com/@greenwoodhillsschooldehrad4244" as string | null, handle: "@greenwoodhillsschooldehrad4244" },
    // The school's own site says "Instagram: link coming soon".
    { name: "Instagram", href: null as string | null, handle: "Link coming soon", status: "placeholder" as Status },
    { name: "LinkedIn", href: null as string | null, handle: "URL to come from school", status: "placeholder" as Status },
  ],
};

/** Figures from the school's Facilities page. Teacher numbers and ratios are not published. */
export const stats = {
  classrooms: { value: 48, label: "Classrooms", detail: "In a 77,000 sq ft building" },
  campus: { value: 5, unit: "acres", label: "Campus", detail: "Mothrowala, Dehradun" },
  building: { value: 77000, unit: "sq ft", label: "Academic building", detail: "The new building" },
  labs: { value: 4, label: "Labs", detail: "Physics, Chemistry, Biology and Computer" },
  library: { value: 10000, label: "Library books", detail: "A 60-seat library" },
  computers: { value: 72, label: "Computers", detail: "LAN connected, Wi-Fi enabled" },
  buses: { value: 12, label: "School buses", detail: "Live GPS tracking, about 600 students" },
  cctv: { value: 125, label: "CCTV cameras", detail: "Across the campus" },
  cricket: { value: 60000, unit: "sq ft", label: "Cricket ground" },
  years: { value: 13, label: "Years", detail: "Since April 2013" },
};

export const results = {
  source: "Results to come from the school (ICSE Class X and ISC Class XII)",
  /** Greenwood has not published year-by-year board results. */
  rows: [] as { cls: "X" | "XII"; year: string; registered: number; passed: number; pct: number }[],
  glance: [
    { label: "ICSE (Class X) pass rate", value: "—", note: "To come from the school", status: "placeholder" as Status },
    { label: "ISC (Class XII) pass rate", value: "—", note: "To come from the school", status: "placeholder" as Status },
    { label: "Highest score", value: "—", note: "To come from the school", status: "placeholder" as Status },
    { label: "Distinctions", value: "90+", note: "Subject scores in English, Science and Computers in past ICSE batches", status: "to-confirm" as Status },
    { label: "Subject toppers", value: "—", note: "To come from the school", status: "placeholder" as Status },
  ],
  buttons: ["View Results", "Previous Results", "Meet Our Toppers", "Academic Achievements"],
  toppers: [
    { name: "ISC (Class XII) topper", cls: "XII", year: "2025–26", score: "—", status: "placeholder" as Status },
    { name: "ICSE (Class X) topper", cls: "X", year: "2025–26", score: "—", status: "placeholder" as Status },
    { name: "Science topper", cls: "XII", year: "2025–26", score: "—", status: "placeholder" as Status },
    { name: "Commerce topper", cls: "XII", year: "2025–26", score: "—", status: "placeholder" as Status },
  ],
};

export type Leader = {
  id: string;
  name: string;
  role: string;
  image: string; // media key
  quote: string;
  message: string[];
  status: Status;
};

/**
 * Messages are the school's own, from its About page. The ids are the slots the layouts use:
 * `director` holds the Academic Advisor. Chairman and CEO come from public listings and have no published
 * portrait or message, so their slots show the crest.
 */
export const leaders: Leader[] = [
  {
    id: "principal",
    name: "Mr. Girish Ahuja",
    role: "Principal",
    image: "leader-principal-2",
    quote: "Children must be taught how to think, not what to think.",
    message: [
      "Education lays the foundation for a meaningful and successful life. At Greenwood Hills School, we strive to nurture every child with knowledge, confidence and strong moral values, preparing them to face life's challenges with courage and wisdom.",
      "We believe in Margaret Mead's words: “Children must be taught how to think, not what to think.” Accordingly, we encourage independent thinking, creativity and curiosity, helping students develop the confidence to question, explore and learn.",
      "With the dedicated efforts of our teachers and the active partnership of parents, we provide a supportive environment that promotes academic excellence and holistic development. We aim to cultivate leadership, life skills and a sense of responsibility, while recognising and nurturing the unique talents of every child.",
      "Our ultimate endeavour is to shape confident, compassionate and responsible individuals who contribute positively to society.",
    ],
    status: "real",
  },
  {
    id: "director",
    name: "Mrs. Nidhi Nanda",
    role: "Academic Advisor",
    image: "leader-director",
    quote: "Learning becomes a joyful process.",
    message: [
      "My idea of a school is a system of education in which every child is given an opportunity to learn through the means he or she is most inclined towards, so that learning becomes a joyful process. This approach helps build an overall personality of the child.",
      "I also want to develop and implement newer and better methods of education, and I would never compromise on the quality of education. The entire purpose of our school is to transform the dreams of parents into reality and help make our students worthy citizens of our country.",
      "I am sure that your child's journey in our school will be a joyous and fruitful one.",
    ],
    status: "real",
  },
  {
    id: "chairman",
    name: "Mr. Sumit Nanda",
    role: "Chairman",
    image: "leader-chairman",
    quote: "Message to come from the school.",
    message: [],
    status: "to-confirm",
  },
  {
    id: "ceo",
    name: "Dr. Uday Nanda",
    role: "CEO",
    image: "leader-headmistress",
    quote: "Message to come from the school.",
    message: [],
    status: "to-confirm",
  },
];

/** Wider leadership team: not published yet. */
export const leadershipTeam: { id: string; name: string; role: string; initials: string; image: string | null; status: Status }[] = [];

/** From the school's Facilities page. Routes and fares are not published. */
export const transport = {
  intro: "A fleet of 12 school buses carries about 600 students on designated routes up to 50 km from the school, with live GPS tracking on every bus.",
  fee: "On request",
  feeNote: "Transport fees by route are to come from the school.",
  feeStatus: "placeholder" as Status,
  safety: [
    "Live GPS tracking on every school bus",
    "125 security cameras across the campus",
    "Male and female security guards check students at the school gates",
    "Designated routes up to 50 km from the school",
    "No student leaves the campus during school hours without the Principal's permission",
    "Students with contagious illnesses return only with a medical fitness certificate",
  ],
};

/** Student login goes to the branded portal at /{a,b,c}/student. */
export const studentLogin = {
  label: "Student login",
};

/** Staff login goes to the branded staff portal and classroom at /{a,b,c}/teacher (a sample). */
export const staffLogin = {
  label: "Staff login",
};

/**
 * Greenwood has not published its syllabus, holiday homework, date sheets or book list online.
 * Every link opens one placeholder PDF until the school sends the documents; labels follow its classes.
 */
const TO_COME = "/docs/greenwood-document-to-come.pdf";
const toCome = (label: string) => ({ label, href: TO_COME });
export const downloads = {
  status: "placeholder" as Status,
  syllabus: [
    "Class I", "Class II", "Class III", "Class IV", "Class V", "Class VI", "Class VII", "Class VIII", "Class IX", "Class X",
    "Class XI Science", "Class XI Commerce", "Class XI Humanities", "Class XII Science", "Class XII Commerce", "Class XII Humanities",
  ].map(toCome),
  summerHomework: [
    "Playgroup", "Nursery", "Kindergarten", "Class I", "Class II", "Class III", "Class IV", "Class V", "Class VI", "Class VII",
    "Class VIII", "Class IX", "Class X", "Class XII Science", "Class XII Commerce", "Class XII Humanities",
  ].map(toCome),
  /** Periodic tests (PT) and term examinations, as the school's Academics page describes. */
  dateSheets: ["PT-1", "PT-2", "PT-3", "PT-4", "Pre-board 2"].map(toCome),
  /** Kept under its old key for the components; it is the ICSE / ISC book list. */
  ncert: { label: "Book list, Classes I–XII (ICSE / ISC)", href: TO_COME },
};

export const welcome = {
  heading: "Discover Greenwood Hills School",
  from: "principal",
  /** Short welcome note for the homepage, drawn from the school's About page and the Principal's message. */
  note: [
    "Welcome to Greenwood Hills School, an English-medium co-educational school at Mothrowala, Dehradun. Since April 2013 we have taught children from their first day in Playgroup to their ISC examinations in Class XII.",
    "We believe every child has a unique spark. Our approach brings academic learning together with sports, music, creativity and practical experiences, so that potential can be discovered, nurtured and turned into confidence, capability and character.",
    "Walk through our 5-acre campus, meet our teachers and see a week in the life of the school. We would love to welcome your family.",
  ],
  signoff: "Mr. Girish Ahuja, Principal",
};

/** The school's philosophy and mission, condensed from its About page. */
export const values = [
  { name: "Individual potential", line: "We recognise and nurture every child's unique abilities and interests." },
  { name: "Balanced learning", line: "We bring academic learning together with sport, music and the arts." },
  { name: "Care & guidance", line: "Experienced educators and staff support every learner." },
  { name: "Future readiness", line: "We develop independent thinkers and responsible citizens." },
  { name: "Kindness", line: "We help make the world a kinder, more beautiful place for every child." },
  { name: "Responsibility", line: "We help every learner grow into a considerate member of society." },
  { name: "All-round growth", line: "We support each child's physical, emotional, intellectual and social growth." },
];

/** Stage list, from the school's Academics page. */
export const stages = [
  {
    id: "kindergarten",
    name: "Early Years",
    grades: "Playgroup · Nursery · Kindergarten",
    title: "First discoveries",
    body: "A welcoming beginning focused on exploration, communication, creativity and early social development. Children discover the world around them with curiosity and confidence, in an activity room built for play.",
    image: "kg-jars",
  },
  {
    id: "primary",
    name: "Primary",
    grades: "Classes I – V",
    title: "Strong foundations",
    body: "Students develop essential skills, strengthen their understanding of core concepts and build positive learning habits through classroom experiences, regular practice, spell bees and creative-writing competitions.",
    image: "class-writing",
  },
  {
    id: "middle",
    name: "Middle",
    grades: "Classes VI – VIII",
    title: "Expanding perspectives",
    body: "Learners explore subjects in greater depth, ask thoughtful questions, express their ideas and develop independent thinking and problem-solving, in the labs, the library and on stage.",
    image: "smartclass",
  },
  {
    id: "senior",
    name: "Senior",
    grades: "Classes IX – XII",
    title: "Preparing for tomorrow",
    body: "The CISCE pathways: ICSE in Class X and ISC in Class XII. Students deepen subject knowledge in the physics, chemistry, biology and computer labs, develop analytical thinking and take ownership of their next steps.",
    image: "lab-chemistry",
  },
];

export type Achievement = {
  title: string;
  year: string;
  category: "Academic" | "Sports" | "Cultural" | "Institutional" | "Inter-school";
  body: string;
  image?: string;
  status: Status;
};

/** From the school's photo gallery. Details and dates are to be confirmed with the school. */
export const achievements: Achievement[] = [
  {
    title: "Times Achievers awards 2026",
    year: "2026",
    category: "Academic",
    body: "Greenwood students honoured on stage at the Times Achievers awards 2026.",
    image: "award-ranking",
    status: "to-confirm",
  },
  {
    title: "DDPSA Inter-School Cricket Tournament",
    year: "2025–26",
    category: "Inter-school",
    body: "Greenwood's ground hosted teams from across Dehradun for the DDPSA inter-school cricket tournament.",
    image: "award-class",
    status: "to-confirm",
  },
  {
    title: "Trophy at the awards ceremony",
    year: "2025–26",
    category: "Sports",
    body: "Students receive a trophy from the school's leadership.",
    image: "award-podium",
    status: "to-confirm",
  },
  {
    title: "Fencing in Uttarakhand",
    year: "2025–26",
    category: "Sports",
    body: "Greenwood fencers on the piste at a Fencing Association of Uttarakhand event.",
    image: "sport-torch",
    status: "to-confirm",
  },
  {
    title: "School chess competition",
    year: "2025–26",
    category: "Sports",
    body: "Players and their certificates after the school chess competition.",
    image: "award-row",
    status: "real",
  },
  {
    title: "Experience Day",
    year: "2025–26",
    category: "Cultural",
    body: "Folk dance, theatre, maths and science models from every wing of the school.",
    image: "stage-red",
    status: "real",
  },
];

export const rewards = [
  { title: "Times Achievers awards 2026", by: "Times Achievers", to: "Greenwood Hills School students", image: "award-conclave-2", status: "to-confirm" as Status },
  { title: "DDPSA Inter-School Cricket Tournament", by: "DDPSA, Dehradun", to: "The school cricket team", image: "award-class", status: "to-confirm" as Status },
  { title: "Affiliation", by: "Council for the Indian School Certificate Examinations, New Delhi", to: "ICSE & ISC", image: "cbse-certificate", status: "real" as Status },
  { title: "Hindi Pakhwara certificates", by: "Greenwood Hills School", to: "Students, Hindi fortnight", image: "award-certificate", status: "real" as Status },
  { title: "Chess competition certificates", by: "Greenwood Hills School", to: "Students, all classes", image: "award-row", status: "real" as Status },
];

/** Timeline. Only April 2013 is from the school's site; later dates are read from gallery photos. */
export const history = [
  { year: "2013", title: "Doors open", body: "Greenwood Hills School welcomes its first students at Mothrowala, Dehradun, in April.", image: "campus-main", status: "real" as Status },
  { year: "2025", title: "Hindi Pakhwara", body: "A Hindi fortnight of performances, recitation and certificates, and a talk to senior students by Major Abhimanyu on Operation Sindoor.", image: "stage-green", status: "to-confirm" as Status },
  { year: "2026", title: "Times Achievers awards", body: "Greenwood students honoured at the Times Achievers awards 2026, in the school's thirteenth year.", image: "award-ranking", status: "to-confirm" as Status },
  { year: "2027", title: "Admissions 2027–28", body: "Enquiries open for Playgroup to Class XII.", image: "class-primary", status: "real" as Status },
];

/**
 * This Week at School. Greenwood's 2026–27 calendar is not published, so the week is a sample built from the
 * school's real activities (assembly, labs, chess, sport, Experience Day).
 */
export const thisWeek = {
  week: 49,
  range: "30 Nov – 5 Dec 2026",
  days: [
    { day: "Mon", date: "30 Nov", title: "Morning assembly on the field", who: "Whole school", image: "students-assembly" },
    { day: "Tue", date: "1 Dec", title: "Chemistry practicals", who: "Classes XI – XII", image: "lab-chemistry" },
    { day: "Wed", date: "2 Dec", title: "Chess competition", who: "Classes III – XII", image: "award-row" },
    { day: "Thu", date: "3 Dec", title: "Basketball and taekwondo", who: "Classes IV – X", image: "sport-basketball" },
    { day: "Fri", date: "4 Dec", title: "Mini lab and science models", who: "Middle school", image: "farewell-arch" },
    { day: "Sat", date: "5 Dec", title: "Art and craft in the activity room", who: "Early Years", image: "kg-hands" },
  ],
  note: "A sample week built from the school's real activities; the 2026–27 calendar is to come from the school.",
  archive: [
    { week: 48, range: "23 – 28 Nov", highlights: ["Roller skating", "Spell bee"], image: "sport-hurdles" },
    { week: 47, range: "16 – 21 Nov", highlights: ["Experience Day", "Folk dance", "Maths models"], image: "stage-orange" },
    { week: 46, range: "9 – 14 Nov", highlights: ["Cricket practice", "Library week"], image: "sport-play" },
    { week: 45, range: "2 – 7 Nov", highlights: ["Winter timings begin", "Nukkad natak"], image: "stage-white" },
    { week: 44, range: "26 – 31 Oct", highlights: ["Science exhibition", "PTM"], image: "students-line" },
  ],
};

/** Upcoming dates. Rules and timings are the school's; the PTM and holiday dates are samples to confirm. */
export const events = [
  { date: "2026-12-05", day: "05", month: "Dec", title: "Parent–Teacher Meeting", kind: "PTM", detail: "Sample date, to confirm" },
  { date: "2026-12-07", day: "07", month: "Dec", title: "Admissions 2027–28", kind: "Admissions", detail: "Enquiries open, Playgroup to XII" },
  { date: "2026-12-25", day: "25", month: "Dec", title: "Christmas", kind: "Holiday", detail: "To confirm with the school" },
  { date: "2027-01-26", day: "26", month: "Jan", title: "Republic Day", kind: "Assembly", detail: "Attendance compulsory" },
  { date: "2027-03-31", day: "31", month: "Mar", title: "Playgroup age cut-off", kind: "Admissions", detail: "3 years old by 31 March" },
  { date: "2027-04-01", day: "01", month: "Apr", title: "Session 2027–28 begins", kind: "Notice", detail: "Summer timings 7:40 AM – 1:45 PM" },
  { date: "2027-08-15", day: "15", month: "Aug", title: "Independence Day", kind: "Event", detail: "Attendance compulsory" },
];

/** News & Announcements, from the school's site. */
export const news = [
  { title: "Admissions open for 2027–28", body: "Enquiries are open for Playgroup to Class XII. Submit an enquiry online or visit the Mothrowala campus.", tag: "Admissions", date: "2026", expires: "2027-03-31" },
  { title: "Winter timings", body: "From November to March, school runs from 8:40 AM to 2:10 PM.", tag: "Notice", date: "Nov 2026", expires: "2027-03-31" },
  { title: "Times Achievers awards 2026", body: "Greenwood students were honoured on stage at the Times Achievers awards.", tag: "Achievements", date: "2026", expires: "2027-06-30" },
  { title: "Documents for admission", body: "Birth certificate, medical certificate, previous marksheet, transfer certificate, Aadhaar cards and photographs.", tag: "Admissions", date: "2026", expires: "2027-03-31" },
  { title: "Live GPS on every bus", body: "All 12 school buses carry live GPS tracking.", tag: "Transport", date: "2026", expires: "2027-12-31" },
];

/**
 * Greenwood has no day boarding or hostel. This slot, kept under its old name for the layouts, now describes
 * the school day: timings, transport, safety and activities, all from the school's site.
 */
export const dayBoarding = {
  intro: "A full school day on a safe, 5-acre campus: lessons and labs, sport and the arts, with GPS-tracked buses on routes up to 50 km.",
  classes: "Playgroup – XII",
  features: [
    { title: "School timings", body: "Summer (April – October) 7:40 AM – 1:45 PM. Winter (November – March) 8:40 AM – 2:10 PM." },
    { title: "Transport", body: "12 buses carry about 600 students on routes up to 50 km, with live GPS tracking." },
    { title: "Safety", body: "125 CCTV cameras and male and female guards at the gates." },
    { title: "Sport", body: "Cricket, basketball, fencing, roller skating and taekwondo." },
    { title: "Arts & activities", body: "Music, dance, art and craft, debate and public speaking." },
    { title: "Library & labs", body: "10,000 books, and physics, chemistry, biology and computer labs." },
  ],
  schedule: [
    { time: "7:40 AM", activity: "School begins (summer, April – October)" },
    { time: "1:45 PM", activity: "School ends (summer)" },
    { time: "8:40 AM", activity: "School begins (winter, November – March)" },
    { time: "2:10 PM", activity: "School ends (winter)" },
    { time: "75%", activity: "Minimum attendance to sit examinations" },
  ],
  buttons: ["See school timings", "Transport & safety", "Rules & regulations", "Enquire now"],
};

/** Greenwood has not published parent testimonials; these slots wait for quotes from the school. */
export const testimonials = [
  { quote: "A Greenwood parent's words will appear here once the school shares its testimonials.", by: "Parent testimonial", cls: "To come from the school", status: "placeholder" as Status },
  { quote: "A second parent's experience of Greenwood Hills School, to be collected by the school.", by: "Parent testimonial", cls: "To come from the school", status: "placeholder" as Status },
  { quote: "A third family's story, from Playgroup to Class XII, to be supplied by the school.", by: "Parent testimonial", cls: "To come from the school", status: "placeholder" as Status },
];

export const facilities = [
  { name: "Science labs", detail: "Physics, Chemistry and Biology", image: "lab-chemistry-room" },
  { name: "Computer lab", detail: "72 computers, LAN and Wi-Fi", image: "computer-lab" },
  { name: "Library", detail: "10,000 books, 60 seats", image: "library" },
  { name: "Classrooms", detail: "48 classrooms in a 77,000 sq ft building", image: "class-writing" },
  { name: "Cricket ground", detail: "60,000 sq ft", image: "sport-cricket" },
  { name: "Basketball court", detail: "Plus fencing, skating and taekwondo", image: "campus-grounds-2" },
  { name: "Activity room", detail: "Creativity, collaboration, expression", image: "kg-room" },
  { name: "Transport & safety", detail: "12 GPS-tracked buses, 125 CCTV cameras", image: "bus-fleet" },
];

/** Campus tour pins for the 3D ride (direction A). Positions are for the stylised model, not a survey. */
export const campusStops = [
  { id: "gate", n: "01", title: "Greenwood", caption: "Mothrowala, Dehradun" },
  { id: "blocks", n: "02", title: "Hills", caption: "48 classrooms in a 77,000 sq ft building" },
  { id: "labs", n: "03", title: "Labs", caption: "Physics, Chemistry, Biology and Computers" },
  { id: "library", n: "04", title: "Library", caption: "10,000 books and 60 seats" },
  { id: "field", n: "05", title: "Field", caption: "A 60,000 sq ft cricket ground" },
  { id: "kg", n: "06", title: "Early Years", caption: "The activity room, Playgroup to UKG" },
  { id: "stage", n: "07", title: "Stage", caption: "Experience Day and the annual celebration" },
  { id: "valley", n: "08", title: "Dehradun", caption: "Rooted in the Doon. Dedicated to excellence." },
];

export const gallery = {
  categories: ["Campus Life", "Sports", "Outdoor Education", "Cultural Events"] as const,
  items: [
    { image: "campus-main", category: "Campus Life", caption: "The campus below the hills" },
    { image: "kg-hands", category: "Campus Life", caption: "Rakhi making in the Early Years" },
    { image: "sport-pyramid", category: "Sports", caption: "DDPSA cricket tournament" },
    { image: "stage-fire", category: "Cultural Events", caption: "On the school stage" },
    { image: "march-flags", category: "Outdoor Education", caption: "Independence Day" },
    { image: "sport-yoga", category: "Sports", caption: "Taekwondo" },
    { image: "stage-red", category: "Cultural Events", caption: "Folk dance at Experience Day" },
    { image: "lab-chemistry", category: "Campus Life", caption: "The chemistry lab" },
    { image: "sport-flag", category: "Outdoor Education", caption: "Morning assembly" },
    { image: "stage-pink", category: "Cultural Events", caption: "Experience Day" },
    { image: "sport-basketball", category: "Sports", caption: "On the court" },
    { image: "library", category: "Campus Life", caption: "The library" },
    { image: "march-house", category: "Outdoor Education", caption: "Tree plantation drive" },
    { image: "stage-green", category: "Cultural Events", caption: "Hindi Pakhwara" },
    { image: "sport-hurdles", category: "Sports", caption: "Roller skating" },
    { image: "farewell-friends", category: "Campus Life", caption: "Science models" },
  ],
};

export const nav = [
  { label: "About", href: "#about" },
  { label: "Academics", href: "#academics" },
  { label: "Campus", href: "#campus" },
  { label: "Admissions", href: "#admissions" },
  { label: "Results", href: "#results" },
  { label: "Alumni", href: "/alumni" },
];

export const quickAccess = [
  { label: "Results", href: "#results", icon: "trophy" },
  { label: "Admissions", href: "#admissions", icon: "cap" },
  { label: "School Day", href: "#day-boarding", icon: "sun" },
  { label: "Circulars", href: "#news", icon: "bell" },
  { label: "Rules & Regulations", href: "#footer", icon: "doc" },
  { label: "School Information", href: "#footer", icon: "shield" },
];

export const footer = {
  useful: ["Admission Process", "Documents to Prepare", "School Timings", "Rules & Regulations", "Fee Regulations"],
  quick: ["Notices & Circulars", "School Information", "Transport & Safety", "Careers"],
  important: ["Privacy Policy", "Terms & Conditions", `© ${new Date().getFullYear()} Greenwood Hills School`],
};
