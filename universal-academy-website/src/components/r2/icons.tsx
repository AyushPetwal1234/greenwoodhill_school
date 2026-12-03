import type { ReactNode } from "react";

type P = { size?: number; className?: string };
const base = (size: number) => ({ width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, focusable: false });
const I = ({ size = 22, className, children }: P & { children: ReactNode }) => (
  <svg {...base(size)} className={className}>
    {children}
  </svg>
);

export const Phone = (p: P) => <I {...p}><path d="M5 4h3.2l1.5 4-2 1.3a10 10 0 0 0 5 5l1.3-2 4 1.5V17a2 2 0 0 1-2 2A13 13 0 0 1 3 6a2 2 0 0 1 2-2Z" /></I>;
export const Chat = (p: P) => <I {...p}><path d="M4 19.5 5.3 16A8 8 0 1 1 8 18.7L4 19.5Z" /><path d="M9 9.5c.3 2 2.5 4.2 5 4.8l1.2-1.2-1.8-1-.8.6a4 4 0 0 1-1.6-1.6l.6-.8-1-1.8L9 9.5Z" /></I>;
export const Pencil = (p: P) => <I {...p}><path d="M4 20l1-4L16.5 4.5a2 2 0 0 1 3 3L8 19l-4 1Z" /><path d="M14.5 6.5l3 3" /></I>;
export const Bus = (p: P) => <I {...p}><rect x="4" y="3.5" width="16" height="14" rx="3" /><path d="M4 11h16M8 21v-3.5M16 21v-3.5" /><circle cx="8" cy="14.5" r=".6" fill="currentColor" /><circle cx="16" cy="14.5" r=".6" fill="currentColor" /></I>;
export const Check = (p: P) => <I {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></I>;
export const Search = (p: P) => <I {...p}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></I>;
export const Pin = (p: P) => <I {...p}><path d="M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 0 1 13 0c0 5.3-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></I>;
export const Clock = (p: P) => <I {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></I>;
export const Plus = (p: P) => <I {...p}><path d="M12 5v14M5 12h14" /></I>;
export const Chevron = (p: P) => <I {...p}><path d="m6 9 6 6 6-6" /></I>;
export const Arrow = (p: P) => <I {...p}><path d="M5 12h14M13 6l6 6-6 6" /></I>;
export const Print = (p: P) => <I {...p}><path d="M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5a1 1 0 0 1-1 1h-2" /><rect x="7" y="14" width="10" height="6" rx="1" /></I>;
export const Doc = (p: P) => <I {...p}><path d="M7 3h7l4 4v14H7V3Z" /><path d="M14 3v4h4M9.5 12h5M9.5 15.5h5" /></I>;
export const Crown = (p: P) => <I {...p}><path d="M4 8l4 4 4-6 4 6 4-4-1.5 10h-13L4 8Z" /></I>;
export const Pause = (p: P) => <I {...p}><path d="M8 5v14M16 5v14" /></I>;
export const Play = (p: P) => <I {...p}><path d="M7 5l12 7-12 7V5Z" /></I>;
export const Star = (p: P) => <I {...p}><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9L3.5 9.7l5.9-.8L12 3.5Z" /></I>;
export const Clap = (p: P) => <I {...p}><path d="M9.5 3.5v3M6.5 4.7l1.2 2.2M12.7 4.8l-1 2.4" /><path d="M8 12.5 6.2 10.7a1.4 1.4 0 0 1 2-2l3.2 3.2 3.3-3.3a1.5 1.5 0 0 1 2.1 2.1L14.8 14l2.3 2.3a1.5 1.5 0 0 1 0 2.1l-.6.6a6 6 0 0 1-8.5 0l-2.6-2.6a1.4 1.4 0 0 1 2-2l1.6 1.6" /></I>;
export const Shield = (p: P) => <I {...p}><path d="M12 3.5 5 6v5.5c0 4.2 2.8 7.3 7 9 4.2-1.7 7-4.8 7-9V6l-7-2.5Z" /><path d="m9 12 2.2 2.2L15.5 10" /></I>;
export const Home = (p: P) => <I {...p}><path d="M4 11 12 4l8 7M6 10v10h12V10" /><path d="M10 20v-5h4v5" /></I>;
export const Book = (p: P) => <I {...p}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15ZM4 20.5A2.5 2.5 0 0 0 6.5 23H20" /></I>;
export const Pen = (p: P) => <I {...p}><path d="M14 4l6 6-9.5 9.5L4 21l1.5-6.5L14 4Z" /></I>;

/* Sport icons: simple, drawn in code, same stroke style. */
export const SPORT_ICONS: Record<string, (p: P) => ReactNode> = {
  athletics: (p) => <I {...p}><circle cx="14.5" cy="4.5" r="1.8" /><path d="M9 21l3-6 3 1.5 2 4.5M12 15l-1.5-4 3.5-2.5 2.5 3 3 .5M10.5 11 7 12.5 5 10" /></I>,
  football: (p) => <I {...p}><circle cx="12" cy="12" r="8.5" /><path d="m12 8 3.2 2.3-1.2 3.8h-4l-1.2-3.8L12 8ZM12 8V3.5M15.2 10.3l4-1.2M14 14.1l2.5 3.4M10 14.1l-2.5 3.4M8.8 10.3l-4-1.2" /></I>,
  basketball: (p) => <I {...p}><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5v17M6 5.8c3 2.5 3 9.9 0 12.4M18 5.8c-3 2.5-3 9.9 0 12.4" /></I>,
  yoga: (p) => <I {...p}><circle cx="12" cy="5" r="1.9" /><path d="M12 8v4.5M5 9.5c3 .5 5 1 7 3 2-2 4-2.5 7-3M7 20c1.5-3 3-4.5 5-4.5s3.5 1.5 5 4.5M4 20h16" /></I>,
  chess: (p) => <I {...p}><path d="M9 4h6M12 4v2.5M8.5 10c0-2 1.5-3.5 3.5-3.5s3.5 1.5 3.5 3.5c0 1.8-1 2.8-1.5 4.5h-4c-.5-1.7-1.5-2.7-1.5-4.5ZM7 20l1-3.5h8L17 20H7Z" /></I>,
  badminton: (p) => <I {...p}><path d="m14 10 6-6M13 11l-2.5 2.5M5.5 12.5l6 6M4 20l3.5-1M20 4l-1 3.5" /><path d="M7.5 9.5 4.5 14l5.5 5.5L14.5 16.5 7.5 9.5Z" /></I>,
  cricket: (p) => <I {...p}><path d="m6 4 5 5-6.5 8.5L3 20l2.5-1.5L14 12l5 5" /><path d="m11 9 4-4 4 4-4 4" /><circle cx="19" cy="19" r="1.6" /></I>,
  fencing: (p) => <I {...p}><path d="M4 20 17.5 6.5M20 20 6.5 6.5M17.5 6.5 19.5 4.5M6.5 6.5 4.5 4.5M6 15.5l2.5 2.5M18 15.5 15.5 18" /></I>,
  skating: (p) => <I {...p}><path d="M6 3.5h5v7.5l5.5 1.8a2.5 2.5 0 0 1 1.7 2.4V17H6V3.5Z" /><path d="M6 14h12.2" /><circle cx="8.5" cy="19.5" r="1.6" /><circle cx="15.5" cy="19.5" r="1.6" /></I>,
  taekwondo: (p) => <I {...p}><circle cx="6.5" cy="4.5" r="1.8" /><path d="M6.5 7.5 7.5 13l-2 7M7.5 13l12-4.5M6.8 9 3.5 11.5M6.8 9l3.2 1.5" /></I>,
  volleyball: (p) => <I {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5c1 3.5 0 6.5-3 8.5M20 9.5c-3.5-1-6.5 0-8.5 3M5 17c3.2-1 5.8-.5 7.5 1.5M16.5 19.5c-.5-3.5 1-6 4-7.5M5.5 7c3 .2 5 1.5 6.5 5" /></I>,
};
export const Sparkle = (p: P) => <I {...p}><path d="M12 3.5c.6 4.4 2.1 5.9 6.5 6.5-4.4.6-5.9 2.1-6.5 6.5-.6-4.4-2.1-5.9-6.5-6.5 4.4-.6 5.9-2.1 6.5-6.5Z" /><path d="M18.5 15.5c.2 1.6.8 2.2 2.3 2.4-1.5.2-2.1.8-2.3 2.3-.2-1.5-.8-2.1-2.3-2.3 1.5-.2 2.1-.8 2.3-2.4Z" /></I>;
export const Close = (p: P) => <I {...p}><path d="M6 6l12 12M18 6 6 18" /></I>;
