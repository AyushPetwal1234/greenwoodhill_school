import type { SVGProps } from "react";

const P: Record<string, string> = {
  arrow: "M5 12h14M13 6l6 6-6 6",
  arrowUR: "M7 17 17 7M8 7h9v9",
  play: "M8 5.5v13l11-6.5z",
  pause: "M8 5v14M16 5v14",
  close: "M6 6l12 12M18 6 6 18",
  menu: "M4 8h16M4 16h16",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z",
  chat: "M4 5h16v11H9l-5 4Z",
  pin: "M12 21s7-6 7-11.5A7 7 0 0 0 5 9.5C5 15 12 21 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  mail: "M4 6h16v12H4ZM4 7l8 6 8-6",
  trophy: "M8 4h8v5a4 4 0 0 1-8 0ZM8 6H4v2a3 3 0 0 0 4 3M16 6h4v2a3 3 0 0 1-4 3M12 13v4M8 20h8M9 17h6",
  cap: "M2 9l10-5 10 5-10 5ZM6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5",
  doc: "M7 3h7l4 4v14H7ZM14 3v4h4M10 12h5M10 16h5",
  shield: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6Z",
  bell: "M6 17V11a6 6 0 1 1 12 0v6l1.5 2h-15ZM10 21h4",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4",
  bus: "M5 4h14v13H5ZM5 11h14M8 20v-3M16 20v-3M8 14h.01M16 14h.01",
  ball: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 3c3 3 3 15 0 18M3.5 9c5 1 12 1 17 0M3.5 15c5-1 12-1 17 0",
  chevL: "M15 5l-7 7 7 7",
  chevR: "M9 5l7 7-7 7",
  chevD: "M6 9l6 6 6-6",
  check: "M5 12.5l4.5 4.5L19 7.5",
  flag: "M6 21V4M6 5h11l-2 4 2 4H6",
  book: "M4 5a2 2 0 0 1 2-2h12v15H6a2 2 0 0 0-2 2ZM4 20a2 2 0 0 0 2 2h12",
  spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z",
  heart: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.600-7 10-7 10Z",
  hand: "M8 12V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1c-2 0-3.500-1-4.500-2.500L3 13a1.500 1.500 0 0 1 2.500-1.500L8 14",
  fb: "M14 8h3V4h-3a4 4 0 0 0-4 4v2H7v4h3v7h4v-7h3l1-4h-4V8.500c0-.3.200-.5.500-.5Z",
  ig: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4ZM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM17.500 6.500h.01",
  yt: "M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3ZM10 9v6l5-3Z",
  ln: "M5 9v11M5 5v.01M10 20V9m0 4a4 4 0 0 1 8 0v7",
  external: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  download: "M12 4v11M7 11l5 5 5-5M5 20h14",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2",
  rupee: "M7 5h10M7 9h10M7 13h4a4 4 0 0 0 0-8M8 13l8 7",
  gps: "M12 3v3M12 18v3M3 12h3M18 12h3M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  woman: "M12 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM6 21l2-8h8l2 8M9 21v-3M15 21v-3",
  aid: "M4 7h16v12H4ZM9 7V5h6v2M12 10.500v5M9.500 13h5",
  list: "M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01",
  tour: "M3 17l5-9 4 6 3-4 6 7ZM8 5.500a2 2 0 1 0 0-.01",
};

export type IconName = keyof typeof P;

export default function Icon({ name, size = 20, ...rest }: { name: IconName; size?: number } & Omit<SVGProps<SVGSVGElement>, "name">) {
  const filled = name === "play";
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false" {...rest}>
      <path d={P[name]} />
    </svg>
  );
}
