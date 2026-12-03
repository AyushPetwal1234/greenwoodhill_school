import type { Status } from "./types";

/**
 * "Student Voices": ALL FICTIONAL SAMPLES written for the demo (status "sample"), not Greenwood students' work.
 * Authors are invented first names and classes only.
 * In real use a teacher approves each post and parents give consent for each child (see docs/ROUND2_RESEARCH.md, 5.1).
 */
export type VoiceCategory = "writing" | "science" | "sport" | "art" | "trip";

export const voiceCategories: { id: VoiceCategory; label: string }[] = [
  { id: "writing", label: "Writing" },
  { id: "science", label: "Science" },
  { id: "sport", label: "Sport" },
  { id: "art", label: "Art" },
  { id: "trip", label: "Trips" },
];

export type VoicePost = {
  id: string;
  title: string;
  excerpt: string;
  category: VoiceCategory;
  /** First name and class only, e.g. "Ananya, VIII-B". */
  author: string;
  house: string;
  date: string;
  readingMinutes: number;
  claps: number;
  approvedBy: { role: string; name: string };
  status: Status;
};

const approvedBy = (role: string) => ({ role, name: "Teacher name to come" });

export const voices: VoicePost[] = [
  {
    id: "v1", title: "The Morning the Valley Went Quiet", category: "writing", author: "Ananya, VIII-B", house: "Green", date: "2026-11-12", readingMinutes: 3, claps: 42, approvedBy: approvedBy("English teacher"), status: "sample",
    excerpt: "On the first foggy morning of November, the bus slowed down and the whole valley seemed to hold its breath. I pressed my forehead against the cold glass and watched the hills disappear one by one, like pages being turned. Nobody on the bus spoke. Even the boys at the back, who are never quiet, stopped laughing. I think the fog made us listen. I heard the engine, the crows, and a tea seller far away calling out to nobody. When we reached school the bell sounded softer than usual. That was the day I learned that silence has its own sound.",
  },
  {
    id: "v2", title: "Why Does Ice Float? Our Lab Experiment", category: "science", author: "Rohan, VII-A", house: "Blue", date: "2026-11-05", readingMinutes: 4, claps: 31, approvedBy: approvedBy("Science teacher"), status: "sample",
    excerpt: "Our teacher asked a simple question: why does ice float when most solids sink? We filled three beakers, one with water, one with salt water and one with oil, and dropped in small ice cubes. In the water the cube floated with a small part above the surface. In the salt water it floated higher. In the oil it sank straight to the bottom! We measured, drew diagrams and argued for ten minutes. In the end we learned that ice is less dense than water because its molecules spread out into a pattern when they freeze. Science is just curiosity with a notebook.",
  },
  {
    id: "v3", title: "My First Skating Lap", category: "sport", author: "Meher, V-C", house: "Yellow", date: "2026-11-19", readingMinutes: 2, claps: 58, approvedBy: approvedBy("PE teacher"), status: "sample",
    excerpt: "I put on my helmet, my knee pads and my elbow pads, and my legs were still shaking. The first time I stood up on the skates I held the railing so tightly that my fingers hurt. Our coach told us to bend our knees, look ahead and push with one foot at a time. I fell twice. The second time I laughed, because everyone falls. By the end of the class I skated one whole lap without holding anything. It was slow and wobbly, but it was mine. Next term I want to learn how to stop without crashing into the wall.",
  },
  {
    id: "v4", title: "Painting the Himalayas from Memory", category: "art", author: "Tanvi, IX-A", house: "Orange", date: "2026-10-29", readingMinutes: 3, claps: 37, approvedBy: approvedBy("Art teacher"), status: "sample",
    excerpt: "We were asked to paint the mountains without looking at a photograph. At first I was worried, because I always copy. Then I closed my eyes and remembered the view from our terrace in the evening, when the snow turns the colour of a peach. I mixed pink with a little grey, and I left white gaps for the clouds. My painting is not perfect. The peaks are uneven and the sky is too bright. But when my teacher looked at it she said it looked like a memory, and I liked that very much.",
  },
  {
    id: "v5", title: "A Day at the Forest Research Walk", category: "trip", author: "Kabir, VI-B", house: "Blue", date: "2026-10-22", readingMinutes: 4, claps: 29, approvedBy: approvedBy("Class teacher"), status: "sample",
    excerpt: "We walked in a line along the forest edge with our notebooks and one rule: touch nothing, notice everything. I counted eleven kinds of leaves, three kinds of ants and one very patient spider. Our guide showed us how to read an animal track in the mud. The best moment was when everyone stopped at the same time because we heard a deer somewhere in the trees. Nobody said a word. On the way back I was tired and happy, and I had mud on my shoes that I did not want to clean.",
  },
  {
    id: "v6", title: "Letters to My Future Self", category: "writing", author: "Ishita, X-A", house: "Green", date: "2026-11-02", readingMinutes: 3, claps: 51, approvedBy: approvedBy("English teacher"), status: "sample",
    excerpt: "Our English teacher gave us an unusual homework: write a letter to ourselves five years from now. I wrote about my fears, my favourite songs, and the book that made me cry last month. I also wrote a promise, that I will still ask questions even when I am afraid of looking silly. We sealed the letters in envelopes and handed them in. I wonder who I will be when I open mine. Maybe a doctor, maybe a writer, maybe both. I hope she remembers how nervous and excited I am today.",
  },
  {
    id: "v7", title: "Building a Solar Oven from a Cardboard Box", category: "science", author: "Arjun, VIII-C", house: "Orange", date: "2026-11-09", readingMinutes: 4, claps: 36, approvedBy: approvedBy("Science teacher"), status: "sample",
    excerpt: "Four of us built a solar oven from a pizza box, foil, black paper and plastic wrap. The hardest part was angling the foil flap so that it caught the sun. On the first try the oven reached only warm. On the second try we added black paper inside and sealed the edges with tape, and the temperature climbed past anything we expected. We melted a piece of chocolate in forty minutes. It tasted like victory. Our group learned that small changes matter, and that failing once is simply the first step of an experiment.",
  },
  {
    id: "v8", title: "Football in the Drizzle", category: "sport", author: "Zoya, VII-C", house: "Yellow", date: "2026-11-16", readingMinutes: 2, claps: 44, approvedBy: approvedBy("PE teacher"), status: "sample",
    excerpt: "It started to drizzle just as the football match began, and everyone thought the coach would call it off. Instead he smiled and told us to play on. The ball became heavy and slippery, and we kept falling over and laughing. I tried to dribble past two players and ended up sitting in a puddle. We lost by one goal, but nobody wanted to go home. My socks were soaked and my hair was a mess. It was the best match I have ever played, and I would play it again tomorrow.",
  },
];

/* ---------------------------- rewards model ---------------------------- */

export const rewards = {
  status: "sample" as Status,
  /** House points are the only currency. No cash, no gifts, no public view-count leaderboards. */
  points: { published: 10, featured: 5, editorsPick: 5, monthlyCap: 3, note: "Points go to the author's house. At most three posts a month count." },
  badges: [
    { id: "first", name: "First Post", how: "Your first approved piece" },
    { id: "featured", name: "Featured", how: "Chosen for the home page" },
    { id: "editors", name: "Editor's Pick", how: "Chosen by the teacher-editor" },
    { id: "series", name: "Series Writer", how: "Three posts on one theme" },
  ],
  writerOfTheMonth: { month: "November 2026", author: "Ananya, VIII-B", house: "Green", reason: "The Morning the Valley Went Quiet", picked: "Chosen by teachers" },
};

export type House = { id: string; name: string; color: string; points: number };
/** Sample houses and points. Greenwood's house names and colours are to come from the school. */
export const houses: House[] = [
  { id: "green", name: "Green", color: "#007046", points: 412 },
  { id: "orange", name: "Orange", color: "#fd4c0e", points: 388 },
  { id: "yellow", name: "Yellow", color: "#e6b422", points: 365 },
  { id: "blue", name: "Blue", color: "#3b5ba9", points: 351 },
];

export const voicesNote = "Sample posts, written for the demo. Real posts will be written by students, approved by a teacher, and published only with parent consent. Names show first name and class only.";
