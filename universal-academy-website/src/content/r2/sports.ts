import type { Status } from "./types";

/**
 * Sports on the school's own Facilities page: basketball, cricket (a 60,000 sq ft ground), fencing, roller skating and
 * taekwondo. Football and chess are in the school's gallery (girls' football on the ground; a chess competition with
 * certificates), so football is to-confirm as a regular sport. The school hosted the DDPSA inter-school cricket
 * tournament (dates unknown). Coaches, training days and timings are not published: they stay placeholders.
 * The names match the sport options of the shared sports enquiry form (components/shared/forms/config.ts).
 */
export type Sport = {
  id: string;
  name: string;
  blurb: string;
  /** Keys in src/content/media.ts */
  media: string[];
  /** Does the school say it is offered? */
  status: Status;
  coach: { name: string; status: Status };
  training: { days: string; time: string; venue: string; status: Status };
};

const coach = { name: "Coach name to come", status: "placeholder" as Status };
const train = (venue: string) => ({ days: "To come", time: "To come", venue, status: "placeholder" as Status });

export const sports: Sport[] = [
  { id: "cricket", name: "Cricket", blurb: "Outdoor cricket on the school's 60,000 sq ft ground, building sportsmanship, concentration and team spirit. The ground has hosted the DDPSA inter-school cricket tournament.", media: ["sport-cricket", "sport-pyramid", "campus-sprint"], status: "real", coach, training: train("Cricket ground") },
  { id: "basketball", name: "Basketball", blurb: "A dedicated court where students develop coordination, agility and teamwork.", media: ["sport-basketball", "campus-grounds-2"], status: "real", coach, training: train("Basketball court") },
  { id: "fencing", name: "Fencing", blurb: "A sport of focus, discipline, precision and quick decisions. Students have fenced at a Fencing Association of Uttarakhand event.", media: ["sport-fencing"], status: "real", coach, training: train("To come") },
  { id: "skating", name: "Roller skating", blurb: "Guided skating practice that builds balance, coordination and confidence. Helmets and pads on.", media: ["sport-skating"], status: "real", coach, training: train("To come") },
  { id: "taekwondo", name: "Taekwondo", blurb: "Martial arts for self-discipline, respect, fitness and confidence.", media: ["sport-taekwondo"], status: "real", coach, training: train("School court") },
  { id: "chess", name: "Chess", blurb: "The school has held a chess competition, with certificates for the players.", media: ["sport-chess", "award-row"], status: "real", coach, training: train("To come") },
  { id: "football", name: "Football", blurb: "Girls' football on the school ground is in the school's gallery. Coaching and training times to be confirmed.", media: ["sport-football-ground"], status: "to-confirm", coach, training: train("School ground") },
];

/** The `court` entry is shown as a note line on /d/sports, not as a card. */
export const facilities: { id: string; name: string; fact: string; media: string[]; status: Status }[] = [
  { id: "ground", name: "Cricket ground", fact: "A 60,000 sq ft cricket ground. It has hosted the DDPSA inter-school cricket tournament.", media: ["campus-grounds", "sport-play"], status: "real" },
  { id: "basketball", name: "Basketball court", fact: "A dedicated court beside the classroom blocks.", media: ["sport-dribble", "sport-hoop-2"], status: "real" },
  { id: "activity", name: "Activity spaces", fact: "Room for creativity, collaboration and self-expression, and a colourful activity room for the youngest learners.", media: ["kg-room", "kg-craft"], status: "real" },
  { id: "martial", name: "Skating, fencing and taekwondo", fact: "Roller skating, fencing and taekwondo are part of the school's sports programme.", media: ["sport-taekwondo", "sport-skating"], status: "real" },
  { id: "court", name: "Coaching and timings", fact: "Coaches, training days and the sports timetable are to come from the school.", media: [], status: "placeholder" },
];

/** A real event the school hosted (gallery): the DDPSA inter-school cricket tournament. Date to be confirmed. */
export const sportsDay = { title: "DDPSA Inter-School Cricket Tournament", media: ["sport-pyramid", "campus-sprint", "sportsday-crowd", "award-class"], status: "real" as Status, note: "Hosted on the school's cricket ground. Date to be confirmed." };

export type Fixture = { id: string; date: string; title: string; venue: string; sport: string; status: Status };
/** Sample fixtures only. The school supplies the real list. */
export const fixtures: Fixture[] = [
  { id: "f1", date: "2027-01-16", title: "Inter-house cricket", venue: "Cricket ground", sport: "cricket", status: "sample" },
  { id: "f2", date: "2027-01-30", title: "Inter-house basketball", venue: "Basketball court", sport: "basketball", status: "sample" },
  { id: "f3", date: "2027-02-13", title: "Taekwondo practice meet", venue: "School court", sport: "taekwondo", status: "sample" },
  { id: "f4", date: "2027-02-27", title: "Inter-house chess", venue: "To come", sport: "chess", status: "sample" },
];

export const sportsTrials = { text: "Trials and sports enquiries go to the school office. Dates to come.", status: "placeholder" as Status };
