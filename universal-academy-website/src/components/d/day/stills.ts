/**
 * Pre-rendered stills of the day, used when 3D is off (no WebGL, data saver, low memory). `img` names the file in
 * /media/d; after school the quiet daytime campus reuses the "classes" picture (nobody outside, buses away).
 */
export const STILLS = [
  { id: "dawn", img: "dawn", from: 390, alt: "Dawn over the campus, the first school buses arriving" },
  { id: "assembly", img: "assembly", from: 460, alt: "Morning assembly: the whole school forms a shield and the letters GH on the field" },
  { id: "classes", img: "classes", from: 520, alt: "Classes in session across the campus" },
  { id: "break", img: "break", from: 615, alt: "Break time, children spilling onto the playground" },
  { id: "sport", img: "sport", from: 745, alt: "Games on the field: runners on the track and a football match" },
  { id: "after", img: "classes", from: 862, alt: "After school: the buses have gone home and the campus is quiet" },
  { id: "dusk", img: "dusk", from: 1010, alt: "Dusk over the empty campus and the first stars" },
] as const;
export const stillAt = (m: number) => {
  let k = 0;
  STILLS.forEach((s, i) => m >= s.from && (k = i));
  return k;
};
export const stillSrc = (img: string, phone: boolean) => `/media/d/day-${img}-${phone ? "800" : "1600"}.webp`;
