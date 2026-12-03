import type { SVGProps } from "react";

/** Small line icons (24px grid, 1.8 stroke) used across the Open Book concept. */
type IP = SVGProps<SVGSVGElement> & { size?: number };
const base = (size = 24): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
});
const mk = (d: React.ReactNode) =>
  function Icon({ size, ...p }: IP) {
    return (
      <svg {...base(size)} {...p}>
        {d}
      </svg>
    );
  };

export const IPlay = mk(<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none" />);
export const IClose = mk(<path d="M6 6l12 12M18 6L6 18" />);
export const IMenu = mk(<path d="M4 7h16M4 12h16M4 17h10" />);
export const IArrow = mk(<path d="M5 12h14M13 6l6 6-6 6" />);
export const IArrowUp = mk(<path d="M7 17L17 7M9 7h8v8" />);
export const IChevL = mk(<path d="M15 5l-7 7 7 7" />);
export const IChevR = mk(<path d="M9 5l7 7-7 7" />);
export const IPhone = mk(<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" />);
export const IPin = mk(<><path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.4" /></>);
export const IClock = mk(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>);
export const IMail = mk(<><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M3.5 7l8.5 6 8.5-6" /></>);
export const IWhats = mk(<><path d="M4 20l1.2-4A8.5 8.5 0 1112 20.5a8.5 8.5 0 01-4-1z" /><path d="M9 8.5c0 3 3 6 6 6l1-1.5-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2z" /></>);
export const ITrophy = mk(<><path d="M8 4h8v5a4 4 0 01-8 0V4zM8 6H4.5v1.5A3 3 0 008 10.5M16 6h3.5v1.5a3 3 0 01-3.5 3M12 13v4M8.5 20h7M9.5 17h5" /></>);
export const ICap = mk(<><path d="M2.5 9.5L12 5l9.5 4.5L12 14 2.5 9.5z" /><path d="M6.5 11.5V16c0 1.4 2.5 3 5.5 3s5.5-1.6 5.5-3v-4.5M21.5 9.5V15" /></>);
export const IWallet = mk(<><rect x="3" y="6" width="18" height="13" rx="3" /><path d="M3 10h18M16.5 14.5h1" /></>);
export const IBell = mk(<><path d="M6 16V11a6 6 0 1112 0v5l1.5 2h-15L6 16z" /><path d="M10 20.5a2 2 0 004 0" /></>);
export const IDoc = mk(<><path d="M7 3h7l4 4v14H7V3z" /><path d="M14 3v4h4M9.5 12h5M9.5 15.5h5" /></>);
export const IShield = mk(<><path d="M12 3l7.5 3v5.5c0 4.5-3 7.8-7.5 9.5-4.5-1.7-7.5-5-7.5-9.5V6L12 3z" /><path d="M8.8 12l2.2 2.2 4.2-4.4" /></>);
export const IBus = mk(<><rect x="4" y="4" width="16" height="13" rx="3" /><path d="M4 11h16M7 17v2.5M17 17v2.5M7.5 14h.01M16.5 14h.01" /></>);
export const IBall = mk(<><circle cx="12" cy="12" r="9" /><path d="M3.5 9.5c4 1 7 1 11 0M9.5 3.5c-1 4-1 7 0 11M20 14.5c-4-1-7-1-11 0" /></>);
export const IPen = mk(<><path d="M4 20l1-4L16.5 4.5a2 2 0 013 3L8 19l-4 1zM14 7l3 3" /></>);
export const ISun = mk(<><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" /></>);
export const ICal = mk(<><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>);
export const IImage = mk(<><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="1.8" /><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5" /></>);
export const IChat = mk(<><path d="M4 5h16v11H9l-5 4V5z" /><path d="M8.5 10h7" /></>);
export const IUsers = mk(<><circle cx="9" cy="8.5" r="3" /><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 6a3 3 0 010 5.5M18 14.8c2 .6 3.5 2.3 3.5 5.2" /></>);
export const IGlobe = mk(<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>);
export const IUser = mk(<><circle cx="12" cy="8" r="3.5" /><path d="M5 20c0-3.6 3-6 7-6s7 2.4 7 6" /></>);
export const IFacebook = mk(<path d="M14 8.5h2.5V5H14a3.5 3.5 0 00-3.5 3.5V11H8v3.5h2.5V21H14v-6.5h2.5L17 11h-3V8.5z" />);
export const IInstagram = mk(<><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17 7h.01" /></>);
export const IYoutube = mk(<><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path d="M10 9.5v5l4.5-2.5-4.5-2.5z" fill="currentColor" /></>);
export const ILinkedin = mk(<><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="M8 10.5V16M8 7.5h.01M11.5 16v-5.5M11.5 13c0-1.7 1-2.5 2.3-2.5S16 11.3 16 13v3" /></>);
export const IBook = mk(<><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5c-3.5-.5-6.5 0-8.5 1.5zM12 6.5V19.5" /></>);
export const IStar = mk(<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8L12 3.5z" />);
export const ISearch = mk(<><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></>);
export const ICheck = mk(<path d="M5 12.5l4.5 4.5L19 7.5" />);
