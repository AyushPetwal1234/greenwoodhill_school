"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { preload } from "react-dom";
import { img } from "@/content/media";
import { afterLoadIdle, hasWebGL, isLowEnd, sceneTier } from "@/components/a/hooks";
import { CAMPUS_STOPS } from "../stops";
import { useFilm } from "../FilmDialog";
import { useRide } from "../RideOverlay";
import Icon from "../icons";
import { DayClock } from "./clock";
import Dock from "./Dock";
import type { DayCtl } from "./DayScene";
import { STILLS, stillAt, stillSrc } from "./stills";
import { T0, T1, inSchoolDay, istMinutes } from "./timeline";

const DayScene = dynamic(() => import("./DayScene"), { ssr: false, loading: () => null });
const POSTER = { desktop: "/media/d/campus-1280.webp", mobile: "/media/d/campus-760.webp" };

/**
 * The living campus: a poster first, then the 3D school day once the page has settled. The scene, the scrubber
 * and the status line all read one clock. Building dots, the film and the campus ride work as before.
 */
export default function DayStage() {
  preload(POSTER.desktop, { as: "image", fetchPriority: "high", media: "(min-width: 768px)" });
  preload(POSTER.mobile, { as: "image", fetchPriority: "high", media: "(max-width: 767px)" });
  const root = useRef<HTMLDivElement>(null);
  const clock = useMemo(() => new DayClock(), []);
  const ctl = useRef<DayCtl>({ focus: null, dragAz: 0, dragPol: 0, go: false, phone: false, reduced: false });
  const pinEls = useRef<(HTMLElement | null)[]>([]);
  const film = useFilm();
  const ride = useRide();
  const [active, setActive] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [sceneOn, setSceneOn] = useState(false);
  const [ready, setReady] = useState(false);
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const [tier, setTier] = useState<"high" | "low">("high");
  const [use3d, setUse3d] = useState<boolean | null>(null);
  const [reduced, setReduced] = useState(false);
  const [phone, setPhone] = useState(false);
  const [night, setNight] = useState(false);
  const [booted, setBooted] = useState(false);
  const [still, setStill] = useState(0);
  const started = useRef(false);
  const nightMin = useRef<number | null>(null);

  useEffect(() => {
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ph = window.matchMedia("(max-width: 767px)").matches;
    const real = istMinutes();
    const live = inSchoolDay(real);
    const t = window.setTimeout(() => {
      const gl = hasWebGL() && !isLowEnd();
      setReduced(rm);
      setPhone(ph);
      setUse3d(gl);
      setTier(ph ? "low" : sceneTier());
      setNight(!live);
      nightMin.current = live ? null : real < T0 ? T0 : T1;
      clock.setReduced(rm);
      ctl.current.reduced = rm;
      ctl.current.phone = ph;
      clock.set(live ? real : real < T0 ? T0 : T1);
      setStill(stillAt(clock.min));
      root.current?.closest(".dy-hero")?.classList.toggle("is-dusk", clock.min >= 1035);
    }, 0);
    return () => {
      window.clearTimeout(t);
      clock.dispose();
    };
  }, [clock]);

  // the paper preloader lifts, then the hero arrives
  useEffect(() => {
    const root = document.querySelector(".dir-d");
    const check = () => !root?.classList.contains("d-boot");
    if (check()) {
      ctl.current.go = true;
      const t = window.setTimeout(() => setBooted(true), 0);
      return () => window.clearTimeout(t);
    }
    const iv = window.setInterval(() => {
      if (check()) {
        window.clearInterval(iv);
        ctl.current.go = true;
        setBooted(true);
      }
    }, 80);
    return () => window.clearInterval(iv);
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setOnScreen(e.isIntersecting);
        if (e.isIntersecting) setNear(true);
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const on = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  useEffect(() => {
    clock.setActive(onScreen && pageVisible);
  }, [clock, onScreen, pageVisible]);
  useEffect(() => {
    if (!use3d || !near || sceneOn) return;
    return afterLoadIdle(() => setSceneOn(true));
  }, [use3d, near, sceneOn]);
  // the day begins at "now" once the scene is up and the hero has arrived
  useEffect(() => {
    if (ready && booted && !night && !reduced && !started.current) {
      started.current = true;
      clock.play();
    }
  }, [ready, booted, night, reduced, clock]);
  useEffect(
    () =>
      clock.subscribe(() => {
        setStill((s) => {
          const n = stillAt(clock.min);
          return n === s ? s : n;
        });
        // the evening tone (dark wash, ivory headline) follows the clock without re-rendering React
        root.current?.closest(".dy-hero")?.classList.toggle("is-dusk", clock.min >= 1035);
        // any play or scrub ends the "quiet night" prompt
        if (nightMin.current !== null && (clock.playing || Math.abs(clock.min - nightMin.current) > 0.5)) {
          nightMin.current = null;
          setNight(false);
        }
      }),
    [clock],
  );

  const startDay = useCallback(() => {
    nightMin.current = null;
    setNight(false);
    clock.set(T0);
    started.current = true;
    clock.play();
  }, [clock]);
  const goNow = useCallback(() => {
    const real = istMinutes();
    if (inSchoolDay(real)) {
      nightMin.current = null;
      setNight(false);
      clock.set(real);
    } else {
      clock.pause();
      const m = real < T0 ? T0 : T1;
      clock.set(m);
      nightMin.current = m;
      setNight(true);
    }
  }, [clock]);

  const focus = useCallback((id: string | null) => {
    ctl.current.focus = id;
    ctl.current.dragAz = 0;
    ctl.current.dragPol = 0;
    setActive(id);
  }, []);
  const pick = (id: string) => {
    setTouched(true);
    focus(active === id ? null : id);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && active && focus(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, focus]);

  // drag to turn: horizontal always, vertical only with a mouse (touch keeps vertical for page scroll)
  const drag = useRef<{ x: number; y: number; az: number; pol: number; moved: boolean; id: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button, a, .dy-dock")) return;
    drag.current = { x: e.clientX, y: e.clientY, az: ctl.current.dragAz, pol: ctl.current.dragPol, moved: false, id: e.pointerId };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
    if (!d.moved) {
      d.moved = true;
      setTouched(true);
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    ctl.current.dragAz = d.az - dx * 0.006;
    if (e.pointerType === "mouse") ctl.current.dragPol = Math.max(-0.3, Math.min(0.4, d.pol + dy * 0.004));
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (d && !d.moved && active && !(e.target as HTMLElement).closest("button, a")) focus(null);
  };

  const stop = CAMPUS_STOPS.find((s) => s.id === active);
  const photo = stop ? img(stop.photo) : null;
  const show3d = !!use3d && sceneOn;
  const canNow = true;

  return (
    <div ref={root} className={clsx("dy-wrap", stop && "has-card", ready && "is-ready", use3d === false && "no-3d")} data-testid="explorer">
      <div className="dy-view" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => (drag.current = null)} role="group" aria-label="Interactive 3D model of the Greenwood Hills School campus">
        <picture>
          <source media="(max-width: 767px)" srcSet={POSTER.mobile} type="image/webp" />
          <img src={POSTER.desktop} width={1600} height={900} alt="Morning assembly seen from above: the whole school forms a shield and the letters GH on the field" className="dy-poster" fetchPriority="high" decoding="async" />
        </picture>
        {use3d === false &&
          STILLS.map((s, i) => (
            <picture key={s.id}>
              <source media="(max-width: 767px)" srcSet={stillSrc(s.img, true)} type="image/webp" />
              <img src={stillSrc(s.img, false)} alt={i === still ? s.alt : ""} aria-hidden={i !== still} className={clsx("dy-poster dy-still", i === still && "is-on")} loading={i === 1 ? "eager" : "lazy"} decoding="async" />
            </picture>
          ))}
        {show3d && (
          <div className="dy-gl">
            <DayScene clock={clock} ctl={ctl} running={onScreen && pageVisible} pinEls={pinEls} onReady={() => setReady(true)} tier={tier} phone={phone} reduced={reduced} />
          </div>
        )}
        <div className="dy-wash" aria-hidden />
        {show3d && (
          <div className="d-hots">
            {CAMPUS_STOPS.map((s, i) => (
              <div key={s.id} className="d-hotw" style={{ ["--i" as string]: i }} ref={(el) => { pinEls.current[i] = el; }}>
                <button type="button" className={clsx("d-hot", active === s.id && "is-on")} onClick={() => pick(s.id)} aria-pressed={active === s.id} aria-label={`${s.label}: show details`}>
                  <span className="d-hot__n">{i + 1}</span>
                  <span className="d-hot__t">{s.label}</span>
                </button>
              </div>
            ))}
          </div>
        )}
        <p className={clsx("dy-hint", touched && "is-gone")} aria-hidden>{show3d ? <>Drag to turn<span className="dy-hint__more"> · tap a number</span></> : ""}</p>
        <div className="d-stagectl dy-ctl2">
          <button type="button" onClick={film.open} aria-haspopup="dialog"><Icon name="play" size={13} /> Film</button>
          {ride.can && (
            <button type="button" onClick={ride.open} aria-haspopup="dialog"><Icon name="tour" size={14} /> Campus ride</button>
          )}
        </div>
      </div>

      {stop && photo && (
        <article className="d-card dy-card" aria-live="polite" key={stop.id}>
          <div className="d-card__img">
            <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 767px) 40vw, 160px" />
          </div>
          <div className="d-card__body">
            <h3 className="d-card__h">{stop.title}</h3>
            <ul className="d-card__facts">
              {stop.facts.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <Link href={stop.link.href} className="d-card__link">
              {stop.link.label} <Icon name="arrow" size={16} />
            </Link>
          </div>
          <button type="button" className="d-card__x" onClick={() => focus(null)} aria-label="Close details">
            <Icon name="close" size={16} />
          </button>
        </article>
      )}

      <div className="dy-bottom">
        {!show3d && use3d !== null && (
          <div className="dy-rail2" role="group" aria-label="Places on the campus">
            {CAMPUS_STOPS.map((s) => (
              <button key={s.id} type="button" className={clsx("d-rail__b", active === s.id && "is-on")} aria-pressed={active === s.id} onClick={() => pick(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
        )}
        <Dock clock={clock} night={night} canNow={canNow} onStart={startDay} onNow={goNow} onTake={() => { nightMin.current = null; setNight(false); }} reduced={reduced} still={use3d === false} />
      </div>
    </div>
  );
}
