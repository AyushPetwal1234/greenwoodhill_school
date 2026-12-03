import { school } from "@/content/school";
import type { Status } from "./types";
import { approxKm, routeLines, stopCoords } from "./routeGeometry.generated";

/**
 * SAMPLE bus routes. Greenwood Hills School has not published its routes, stops, timings or fares. The stops below are
 * real places in Dehradun, placed with OpenStreetMap data (scripts/maps/build-routes.mjs), but which stops make a
 * route, and every time, are samples until the school sends its route list.
 * Coordinates are [lng, lat], snapped to a road (see routeGeometry.generated.ts). Each line ends at the school's own
 * map pin at Mothrowala (lat 30.24496, lng 78.02503, from the Google Maps embed on the school's website), after a
 * short run from the lane off the road to Daudwala (the gate position is a guess until the school confirms it).
 */
export const SCHOOL_POINT = { lng: stopCoords.school[0], lat: stopCoords.school[1], label: school.name } as const;

export type Locality = { id: string; name: string; lng: number; lat: number; approxKm: number; /** true when the place is not in OpenStreetMap and its position is a close guess */ approx?: boolean };

const loc = (id: string, name: string, approx = false): Locality => ({ id, name, lng: stopCoords[id][0], lat: stopCoords[id][1], approxKm: approxKm[id] ?? 1, ...(approx ? { approx } : {}) });

export const localities: Locality[] = [
  loc("clock", "Clock Tower"),
  loc("araghar", "Araghar Chowk"),
  loc("nehru", "Nehru Colony"),
  loc("rispana", "Rispana Pul"),
  loc("isbt", "ISBT"),
  loc("kargi", "Kargi Chowk"),
  loc("banjara", "Banjarawala"),
  loc("raipur", "Raipur"),
  loc("ring", "Ring Road"),
  loc("jogiwala", "Jogiwala Chowk"),
  loc("balawala", "Balawala"),
  loc("harrawala", "Harrawala"),
  loc("miyanwala", "Miyanwala Chowk"),
  loc("chandrabani", "Chandrabani"),
  loc("subhash", "Subhash Nagar"),
];

export type RouteStop = { locality: string; minFromFirst: number };

export type BusRoute = {
  id: string;
  name: string;
  corridor: string;
  color: string;
  /** Morning pickup at the first stop. Sample window only. */
  pickup: { from: string; to: string };
  /** Approximate minutes from the first stop to the school gate. */
  totalMinutes: number;
  stops: RouteStop[];
  status: Status;
};

const SCHOOL = (min: number): RouteStop => ({ locality: "school", minFromFirst: min });

const stop = (locality: string, minFromFirst: number): RouteStop => ({ locality, minFromFirst });

/**
 * Sample timings: driving time from the OSRM router x 1.6 plus a minute a stop, with pickups set so every bus reaches
 * the gate by about 7:20 am, before the 7:40 am summer start (April to October). Winter starts at 8:40 am.
 */
export const routes: BusRoute[] = [
  {
    id: "r1", name: "R1 · City Centre", corridor: "Haridwar Road from the Clock Tower to Rispana Pul, then south to Mothrowala", color: "#007046",
    pickup: { from: "6:30 am", to: "6:50 am" }, totalMinutes: 28, status: "sample",
    stops: [stop("clock", 0), stop("araghar", 5), stop("nehru", 9), stop("rispana", 10), SCHOOL(28)],
  },
  {
    id: "r2", name: "R2 · ISBT and Kargi Chowk", corridor: "East from ISBT on the bypass road, then south through Banjarawala", color: "#fd4c0e",
    pickup: { from: "6:35 am", to: "6:55 am" }, totalMinutes: 25, status: "sample",
    stops: [stop("isbt", 0), stop("kargi", 5), stop("banjara", 11), SCHOOL(25)],
  },
  {
    id: "r3", name: "R3 · Raipur and Ring Road", corridor: "From Raipur along Ring Road to Jogiwala, then west to Mothrowala", color: "#d39550",
    pickup: { from: "6:20 am", to: "6:40 am" }, totalMinutes: 37, status: "sample",
    stops: [stop("raipur", 0), stop("ring", 7), stop("jogiwala", 17), SCHOOL(37)],
  },
  {
    id: "r4", name: "R4 · Balawala and Harrawala", corridor: "Up Haridwar Road from Balawala and Harrawala, then across to Mothrowala", color: "#2b6848",
    pickup: { from: "6:25 am", to: "6:45 am" }, totalMinutes: 35, status: "sample",
    stops: [stop("balawala", 0), stop("harrawala", 6), stop("miyanwala", 10), SCHOOL(35)],
  },
  {
    id: "r5", name: "R5 · Chandrabani and Subhash Nagar", corridor: "The west side, from Chandrabani and Subhash Nagar south-east to the school", color: "#5b6fb5",
    pickup: { from: "6:35 am", to: "6:55 am" }, totalMinutes: 26, status: "sample",
    stops: [stop("chandrabani", 0), stop("subhash", 7), SCHOOL(26)],
  },
];

export type MapPlace = { id: string; name: string; lng: number; lat: number };
export const localityById = (id: string): MapPlace | undefined =>
  id === "school" ? { id, name: SCHOOL_POINT.label, lng: SCHOOL_POINT.lng, lat: SCHOOL_POINT.lat } : localities.find((l) => l.id === id);

/** The driving line of a route, [lng, lat] points from the first stop to the school, and where each stop sits on it. */
export const routeLine = (id: string) => routeLines[id];

/** Routes that stop at a locality (by id). */
export const routesForLocality = (id: string) => routes.filter((r) => r.stops.some((s) => s.locality === id));

/** Free-text match on stop names, for a search box. */
export function findRoutes(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const hit = localities.filter((l) => l.name.toLowerCase().includes(q)).map((l) => l.id);
  return routes.filter((r) => r.stops.some((s) => hit.includes(s.locality)));
}

/**
 * Facts from the Transport & Campus Safety section of the school's Facilities page (greenwoodhillsschool.com).
 * Fares are not published there.
 */
export const transportFacts = {
  intro: "A fleet of 12 school buses carries about 600 students on designated routes up to 50 km from the school, with live GPS tracking on every bus.",
  fee: { value: "On request", note: "Transport fees by route are not published yet. Ask the school for the fee to your stop.", status: "placeholder" as Status },
  optional: { text: "The school provides a transport facility on designated routes, with a reported reach of 50 km from the school.", status: "real" as Status },
  safety: [
    "Live GPS tracking on every school bus",
    "Male and female security guards run checks at the school gates",
    "125 security cameras across the campus",
    "A fleet of 12 buses serving about 600 students",
  ].map((text) => ({ text, status: "real" as Status })),
  /** The school's route list is not published: the routes on the map are samples. */
  current: { text: "The routes and stops on this map are samples. The school is to share its own route list.", status: "sample" as Status },
};
