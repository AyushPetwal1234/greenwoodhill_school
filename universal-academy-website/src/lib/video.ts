/**
 * The school's campus film has title cards burned in at 0–8s, 17–19s and 29–31s
 * ("Welcome / To A Place / Beyond Boundaries", "A Rich … Education Experience").
 * Background loops play only the clean stretch (labs, music, sport) so the titles
 * never clash with page copy. Full "Play the film" players keep the whole film.
 */
export const CAMPUS_LOOP = { start: 33, end: 79 } as const;

/** Make a muted background <video> loop between `start` and `end` seconds. Returns a cleanup function. */
export function loopSegment(v: HTMLVideoElement, start: number = CAMPUS_LOOP.start, end: number = CAMPUS_LOOP.end) {
  v.loop = false;
  const toStart = () => {
    if (v.currentTime < start - 0.5 || v.currentTime >= end) v.currentTime = start;
  };
  const onTime = () => {
    if (v.currentTime >= end) v.currentTime = start;
  };
  const onEnded = () => {
    v.currentTime = start;
    v.play().catch(() => {});
  };
  if (v.readyState >= 1) toStart();
  v.addEventListener("loadedmetadata", toStart);
  v.addEventListener("timeupdate", onTime);
  v.addEventListener("ended", onEnded);
  return () => {
    v.removeEventListener("loadedmetadata", toStart);
    v.removeEventListener("timeupdate", onTime);
    v.removeEventListener("ended", onEnded);
  };
}
