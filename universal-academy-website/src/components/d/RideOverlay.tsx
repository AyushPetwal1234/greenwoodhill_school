"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { campusStops, school, stats } from "@/content/school";
import { img } from "@/content/media";
import { useLenis } from "@/components/shared/SmoothScroll";
import { hasWebGL, isLowEnd, sceneTier } from "@/components/a/hooks";
import type { Ride as RideState } from "@/components/a/campus/CampusScene";
import { CAMPUS_STOPS } from "./stops";
import Icon from "./icons";
import { Logo } from "./Logo";

/* The second 3D scene exists only while the overlay is open. */
const CampusScene = dynamic(() => import("@/components/a/campus/CampusScene"), { ssr: false, loading: () => null });

const N = campusStops.length;
const pad = (n: number) => String(n).padStart(2, "0");
const AUTO_MS = 6500;

const CARDS: Record<string, { photo: string; title: string; facts: string[]; link: { href: string; label: string } }> = {
  gate: {
    photo: "campus-main",
    title: school.address.line2,
    facts: [school.address.line1, "CISCE: ICSE (Class X) and ISC (Class XII)", `${school.grades} since ${school.founded.month} ${school.founded.year}`],
    link: { href: "/d/admissions#visit", label: "Plan a visit" },
  },
  valley: {
    photo: "campus-grounds",
    title: "Rooted in the Doon",
    facts: [`A ${stats.campus.value}-acre campus with a ${stats.building.value.toLocaleString("en-IN")} sq ft building`, `${stats.cctv.value} CCTV cameras and ${stats.buses.value} GPS-tracked buses`],
    link: { href: "/d/admissions#enquire", label: "Enquire about admission" },
  },
};
const cardFor = (id: string) => {
  if (CARDS[id]) return CARDS[id];
  const s = CAMPUS_STOPS.find((x) => x.id === id)!;
  return { photo: s.photo, title: s.title, facts: s.facts, link: s.link };
};

const Ctx = createContext<{ open: () => void; can: boolean }>({ open: () => {}, can: false });
/** Open the campus ride from anywhere inside Green Days. `can` is false without WebGL or on low-end devices. */
export const useRide = () => useContext(Ctx);

export default function RideProvider({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const [can, setCan] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setCan(hasWebGL() && !isLowEnd()), 0);
    return () => window.clearTimeout(t);
  }, []);
  const open = useCallback(() => setOpen(true), []);
  const value = useMemo(() => ({ open, can }), [open, can]);
  return (
    <Ctx.Provider value={value}>
      {children}
      {isOpen && <Overlay onClose={() => setOpen(false)} />}
    </Ctx.Provider>
  );
}

function Overlay({ onClose }: { onClose: () => void }) {
  const lenis = useLenis();
  const ride = useRef<RideState>({ progress: 0, go: 1 });
  const pinEls = useRef<(HTMLElement | null)[]>([]);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const [stop, setStop] = useState(0);
  const [ready, setReady] = useState(false);
  const [auto, setAuto] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [tier] = useState<"high" | "low">(() => (window.matchMedia("(max-width: 1023px)").matches ? "low" : sceneTier()));
  const lock = useRef(0);

  const go = useCallback((i: number) => {
    const n = Math.max(0, Math.min(N - 1, i));
    setStop(n);
    ride.current.progress = n / (N - 1);
  }, []);
  const step = useCallback(
    (d: number) => {
      const now = performance.now();
      if (now - lock.current < 650) return;
      lock.current = now;
      setStop((s) => {
        const n = Math.max(0, Math.min(N - 1, s + d));
        ride.current.progress = n / (N - 1);
        return n;
      });
    },
    [],
  );

  // scroll lock, focus, keys, wheel, swipe
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    closeBtn.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (["ArrowRight", "ArrowDown", "PageDown"].includes(e.key)) { e.preventDefault(); step(1); }
      else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) { e.preventDefault(); step(-1); }
    };
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > 24) step(e.deltaY > 0 ? 1 : -1);
    };
    const vis = () => setPageVisible(!document.hidden);
    window.addEventListener("keydown", key);
    window.addEventListener("wheel", wheel, { passive: true });
    document.addEventListener("visibilitychange", vis);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("wheel", wheel);
      document.removeEventListener("visibilitychange", vis);
      document.documentElement.style.overflow = "";
      lenis?.start();
      prev?.focus?.();
    };
  }, [lenis, onClose, step]);

  useEffect(() => {
    if (!auto) return;
    const t = window.setInterval(() => {
      setStop((s) => {
        if (s >= N - 1) {
          setAuto(false);
          return s;
        }
        ride.current.progress = (s + 1) / (N - 1);
        return s + 1;
      });
    }, AUTO_MS);
    return () => window.clearInterval(t);
  }, [auto]);

  const sw = useRef<{ x: number; y: number } | null>(null);
  const cs = campusStops[stop];
  const card = cardFor(cs.id);
  const m = img(card.photo);

  return (
    <div className={clsx("d-ride", ready && "is-ready")} role="dialog" aria-modal="true" aria-label="Campus ride" data-lenis-prevent
      onPointerDown={(e) => { if (!(e.target as HTMLElement).closest("button, a")) sw.current = { x: e.clientX, y: e.clientY }; }}
      onPointerUp={(e) => {
        const s = sw.current; sw.current = null;
        if (!s) return;
        const dx = e.clientX - s.x, dy = e.clientY - s.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 50) step(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : -1) : dy < 0 ? 1 : -1);
      }}
    >
      <div className="d-ride__stage">
        {/* poster: the same first frame the 3D opens on; also what shows while it loads */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="d-ride__poster" src="/media/a/hero-still-1920.webp" alt="" width={1920} height={1080} decoding="async" />
        <div className="d-ride__gl" data-cursor-hide>
          <CampusScene ride={ride} running={pageVisible} onReady={() => setReady(true)} pinEls={pinEls} tier={tier} />
        </div>
        <div className="d-ride__veil" aria-hidden />
        <div className="d-hots d-ride__pins">
          {campusStops.map((s, i) => (
            <div key={s.id} className="d-hotw" ref={(el) => { pinEls.current[i] = el; }}>
              <button type="button" className={clsx("d-hot", i === stop && "is-on")} onClick={() => go(i)} aria-label={`Go to stop ${i + 1}: ${s.title}`}>
                <span className="d-hot__n">{i + 1}</span>
                <span className="d-hot__t">{s.title}</span>
              </button>
            </div>
          ))}
        </div>

        <div className="d-ride__top">
          <span className="d-ride__logo"><Logo /></span>
          <button ref={closeBtn} type="button" className="d-ride__close" onClick={onClose} aria-label="Close the campus ride (Esc)">
            <Icon name="close" size={22} />
          </button>
        </div>

        <div className="d-ride__title" key={cs.id} aria-live="polite">
          <p>{pad(stop + 1)} / {pad(N)}</p>
          <h2>{cs.title}</h2>
          <span>{cs.caption}</span>
        </div>

        <article className="d-ride__card" key={`c-${cs.id}`}>
          <div className="d-ride__img">
            <Image src={m.src} alt={m.alt} fill sizes="200px" />
          </div>
          <div>
            <h3>{card.title}</h3>
            <ul>{card.facts.map((f) => <li key={f}>{f}</li>)}</ul>
            <Link href={card.link.href} className="d-card__link" onClick={onClose}>
              {card.link.label} <Icon name="arrow" size={16} />
            </Link>
          </div>
        </article>

        <div className="d-ride__bar">
          <button type="button" className="d-ride__nav" onClick={() => step(-1)} disabled={stop === 0} aria-label="Previous stop"><Icon name="chevL" size={20} /></button>
          <ol className="d-ride__rail" aria-label="Tour progress">
            {campusStops.map((s, i) => (
              <li key={s.id}>
                <button type="button" className={clsx(i === stop && "is-on", i < stop && "is-past")} onClick={() => go(i)} aria-label={`Stop ${i + 1}: ${s.title}`} aria-current={i === stop}>
                  <i />
                  <span>{pad(i + 1)}</span>
                </button>
              </li>
            ))}
          </ol>
          <button type="button" className="d-ride__nav" onClick={() => step(1)} disabled={stop === N - 1} aria-label="Next stop"><Icon name="chevR" size={20} /></button>
          <button type="button" className={clsx("d-ride__auto", auto && "is-on")} onClick={() => setAuto((a) => !a)} aria-pressed={auto}>
            <Icon name={auto ? "pause" : "play"} size={14} /> Auto-play
          </button>
        </div>
        <p className="d-ride__hint" aria-hidden>Scroll, swipe or use the arrow keys · Esc to close</p>
      </div>
    </div>
  );
}
