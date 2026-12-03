"use client";

import dynamic from "next/dynamic";
import { useRef, useState, useSyncExternalStore } from "react";
import { FormButton } from "@/components/shared/forms/FormsProvider";
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { school, stats, thisWeek } from "@/content/school";
import { onPageReady } from "./ready";
import { MOBILE_MQ, clamp, ease, easeOut, type TiffinRuntime } from "./tiffin-runtime";

/** The Three.js layer is its own chunk, loaded after the preloader hands over: first paint is blobs + headline. */
const TiffinScene = dynamic(() => import("./TiffinScene"), { ssr: false });

/* ───────── week label, from today's date (school weeks run Monday to Saturday) ───────── */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function isoWeek(d: Date) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - y0.getTime()) / 864e5 + 1) / 7);
}
function weekLabel(d: Date) {
  const day = d.getDay() || 7;
  const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (day - 1));
  const sat = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 5);
  const range =
    mon.getMonth() === sat.getMonth()
      ? `${mon.getDate()}–${sat.getDate()} ${MONTHS[sat.getMonth()]}`
      : `${mon.getDate()} ${MONTHS[mon.getMonth()]} – ${sat.getDate()} ${MONTHS[sat.getMonth()]}`;
  return `Week ${isoWeek(d)} · ${range}`;
}
/** Server render (and hydration) use the content's week; the client swaps in today's week straight after. */
const SERVER_WEEK = `Week ${thisWeek.week} · ${thisWeek.range.replace(/\s*\d{4}$/, "").replace(/\s*–\s*/, "–")}`;
const noSubscribe = () => () => {};
const useWeekLabel = () => useSyncExternalStore(noSubscribe, () => weekLabel(new Date()), () => SERVER_WEEK);

/* ───────── the six cards ───────── */
const CARDS = [
  { title: "Academics", line: `${school.board} · ICSE & ISC · ${stats.classrooms.value} classrooms`, href: "#academics", obj: "notebook", c: "var(--sun)" },
  { title: "Labs", line: "Science and computer labs", href: "#campus", obj: "geobox", c: "var(--sky)" },
  { title: "Arts & Stage", line: "Music, dance, art and craft", href: "#gallery", obj: "pencils", c: "var(--peach)" },
  { title: "Sports", line: "Cricket, basketball, fencing, taekwondo", href: "#achievements", obj: "ball", c: "var(--mint)" },
  { title: "Campus", line: `${Number(stats.campus.value).toLocaleString("en-IN")} ${stats.campus.unit} at Mothrowala`, href: "#campus", obj: "bottle", c: "var(--orange)" },
  { title: "School Day", line: "Timings, buses, safety, activities", href: "#day-boarding", obj: "tiffin", c: "var(--green)", dark: true },
];

/* ───────── morphing blobs ───────── */
type Blob = { x: number; y: number; r: number; s: number };
const BLOBS_D: Blob[] = [
  { x: 0.74, y: 0.5, r: 0.44, s: 1.3 }, // sun
  { x: -0.02, y: 1.08, r: 0.26, s: 4.1 }, // orange
  { x: 1.0, y: 0.02, r: 0.2, s: 2.7 }, // green
  { x: 0.34, y: 0.06, r: 0.2, s: 6.0 }, // paper
];
const BLOBS_M: Blob[] = [
  { x: 0.62, y: 0.7, r: 0.62, s: 1.3 },
  { x: 1.02, y: 0.08, r: 0.3, s: 4.1 },
  { x: -0.06, y: 0.96, r: 0.3, s: 2.7 },
  { x: 0.1, y: 0.2, r: 0.3, s: 6.0 },
];
const BLOB_CLASS = ["t-bl--sun", "t-bl--or", "t-bl--green", "t-bl--paper"];

function blobPath(cx: number, cy: number, r: number, t: number, seed: number) {
  const n = 8;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + seed;
    const rr = r * (1 + 0.13 * Math.sin(t * 0.55 + seed * 3 + i * 1.7) + 0.07 * Math.sin(t * 0.9 + seed + i * 2.9));
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.92]);
  }
  const f = (v: number) => v.toFixed(1);
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
  }
  return d + "Z";
}
/** `p` = scroll progress (blobs shrink as the bag tips), `k` = intro scale. */
function blobDs(mobile: boolean, W: number, H: number, t: number, p: number, k: number) {
  const defs = mobile ? BLOBS_M : BLOBS_D;
  const base = Math.sqrt(W * H) * (mobile ? 0.62 : 0.92);
  const pe = ease(clamp(p / 0.6));
  return defs.map((b, i) => {
    const shrink = 1 - (i >= 2 ? 0.75 : 0.28) * pe;
    const cx = (b.x + Math.sin(t * 0.11 + b.s) * 0.025) * W;
    const cy = (b.y + Math.cos(t * 0.09 + b.s * 2) * 0.03) * H;
    return blobPath(cx, cy, Math.max(1, b.r * base * shrink * k), t, b.s);
  });
}
/* Server-rendered first frame for both layouts, so the blobs are there before any JS runs. */
const SSR_D = { W: 1440, H: 900, d: blobDs(false, 1440, 900, 0, 0, 1) };
const SSR_M = { W: 390, H: 844, d: blobDs(true, 390, 844, 0, 0, 1) };

/** Pin length beyond the first screen, in viewport heights (the prototype's 290vh section). */
const PIN_VH = 1.9;

export default function Tiffin() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const rt = useRef<TiffinRuntime>({
    progress: 0,
    W: 1440,
    H: 900,
    mobile: false,
    rm: false,
    copyDy: 0,
    introDone: false,
    scene: null,
    kick: () => {},
  });
  const [sceneOn, setSceneOn] = useState(false);
  const week = useWeekLabel();

  useGSAP(
    () => {
      const st = stage.current!;
      const section = root.current!;
      const r = rt.current;
      const q = gsap.utils.selector(st);
      const copy = q(".t-copy")[0] as HTMLElement;
      const rowhead = q(".t-rowhead")[0] as HTMLElement;
      const cardsNav = q(".t-cards")[0] as HTMLElement;
      const cue = q(".t-cue")[0] as HTMLElement;
      const story = q(".t-story")[0] as HTMLElement;
      const cards = q(".t-card") as HTMLElement[];
      const cardParts = cards.map((c) => [c.querySelector<HTMLElement>(".t-card-bg")!, c.querySelector<HTMLElement>(".t-card-txt")!] as const);
      const svgs = { d: st.querySelector<SVGSVGElement>(".t-blobs--d")!, m: st.querySelector<SVGSVGElement>(".t-blobs--m")! };
      const paths = { d: [...st.querySelectorAll<SVGPathElement>(".t-blobs--d path")], m: [...st.querySelectorAll<SVGPathElement>(".t-blobs--m path")] };
      const mq = window.matchMedia(MOBILE_MQ);
      r.rm = prefersReducedMotion();
      const intro = { k: 1 };
      const t0 = performance.now();

      const measure = () => {
        r.W = st.clientWidth;
        r.H = st.clientHeight;
        r.mobile = mq.matches;
        (r.mobile ? svgs.m : svgs.d).setAttribute("viewBox", `0 0 ${r.W} ${r.H}`);
      };
      const drawBlobs = (t: number) => {
        const list = r.mobile ? paths.m : paths.d;
        blobDs(r.mobile, r.W, r.H, t, r.rm ? 0 : r.progress, intro.k).forEach((d, i) => list[i].setAttribute("d", d));
      };

      /* scroll-driven copy / row head / cards (straight from the prototype) */
      let lastP = -1;
      const applyScrollUI = () => {
        if (r.rm) return;
        const p = r.progress;
        if (p === lastP) return;
        lastP = p;
        const out = ease(clamp(p / 0.24));
        r.copyDy = -out * 140;
        copy.style.transform = `translate3d(0, ${r.copyDy}px, 0)`;
        copy.style.opacity = String(1 - out);
        copy.style.visibility = out > 0.99 ? "hidden" : "";
        cue.style.opacity = String(1 - clamp(p / 0.06));
        const rh = easeOut(clamp((p - 0.42) / 0.2));
        rowhead.style.opacity = String(rh);
        rowhead.style.visibility = rh > 0.01 ? "visible" : "hidden";
        rowhead.style.transform = `translate3d(0, ${(1 - rh) * 40}px, 0)`;
        section.classList.toggle("is-row", p > 0.2);
        cardsNav.classList.toggle("on", p > 0.44);
        cardParts.forEach(([bg, txt], i) => {
          const k = clamp((p - 0.44 - i * 0.03) / 0.2);
          const e = 1 - Math.pow(1 - k, 3) * Math.cos(k * 4.2); // a little overshoot
          bg.style.transform = k >= 1 ? "" : `translate3d(0, ${(1 - e) * 70}px, 0) scaleY(${0.6 + 0.4 * e})`;
          bg.style.opacity = txt.style.opacity = String(clamp(k * 2.2));
          txt.style.transform = k >= 1 ? "" : `translate3d(0, ${(1 - e) * 40}px, 0)`;
        });
      };

      /* one loop for blobs, scroll UI and the 3D scene, on GSAP's ticker (same frame as Lenis + ScrollTrigger) */
      let running = false;
      let visible = true;
      let lastT = t0;
      const frame = () => {
        const now = performance.now();
        const dt = Math.min(0.033, (now - lastT) / 1000);
        lastT = now;
        const t = (now - t0) / 1000;
        applyScrollUI();
        drawBlobs(t);
        r.scene?.step(dt, t);
      };
      const sync = () => {
        const want = visible && !document.hidden && !r.rm;
        if (want && !running) {
          lastT = performance.now();
          gsap.ticker.add(frame);
          running = true;
        } else if (!want && running) {
          gsap.ticker.remove(frame);
          running = false;
        }
      };
      /** A still frame (reduced motion, or the loop is paused). */
      r.kick = () => {
        if (running) return;
        applyScrollUI();
        drawBlobs(r.rm ? 0 : (performance.now() - t0) / 1000);
        r.scene?.step(0, r.rm ? 0 : (performance.now() - t0) / 1000);
      };

      measure();
      drawBlobs(0);

      /* the pin: ScrollTrigger holds the stage for PIN_VH screens while the bag tips out */
      let pinST: ScrollTrigger | null = null;
      if (!r.rm) {
        pinST = ScrollTrigger.create({
          trigger: st,
          start: "top top",
          end: () => `+=${Math.round(window.innerHeight * PIN_VH)}`,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            r.progress = self.progress;
          },
        });
        r.progress = pinST.progress;
        applyScrollUI();
      }

      /* keyboard: tabbing into a card before the bag has tipped jumps to the end of the sequence */
      const onCardFocus = () => {
        if (!pinST || r.progress >= 0.7) return;
        window.scrollTo({ top: pinST.end, behavior: "instant" });
      };
      cardsNav.addEventListener("focusin", onCardFocus);

      /* intro after the preloader (stripes) clears */
      const words = q(".t-w");
      const sub = [q(".t-lead")[0], q(".t-ctas")[0]];
      if (!r.rm) {
        intro.k = 0.15;
        gsap.set(words, { yPercent: 60, rotate: 4, autoAlpha: 0 });
        gsap.set(sub, { y: 24, autoAlpha: 0 });
        drawBlobs(0);
      }
      const finishIntro = () => {
        r.introDone = true;
        r.scene?.startNotes();
      };
      const stopReady = onPageReady(() => {
        requestAnimationFrame(() => setSceneOn(true));
        if (r.rm) {
          story.classList.add("drawn");
          finishIntro();
          return;
        }
        gsap
          .timeline({ defaults: { ease: "expo.out" }, onComplete: finishIntro })
          .to(intro, { k: 1, duration: 1.8, ease: "elastic.out(1, 0.7)" }, 0)
          .to(words, { yPercent: 0, rotate: 0, autoAlpha: 1, duration: 1, stagger: 0.07, ease: "back.out(1.7)" }, 0.1)
          .to(sub, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.06 }, 0.45)
          .add(() => story.classList.add("drawn"), 0.6)
          .set(sub, { clearProps: "transform,opacity,visibility" });
      });

      /* only run while on screen and the tab is visible */
      const io = new IntersectionObserver(
        ([e]) => {
          visible = e.isIntersecting;
          sync();
        },
        { rootMargin: "60px 0px" },
      );
      io.observe(st);
      document.addEventListener("visibilitychange", sync);

      /* sizes: the stage, the card slots and the copy's safe zones all follow layout */
      let rzT = 0;
      const onResize = () => {
        window.clearTimeout(rzT);
        rzT = window.setTimeout(() => {
          measure();
          lastP = -1;
          r.scene?.resize();
          r.kick();
        }, 80);
      };
      const ro = new ResizeObserver(onResize);
      ro.observe(st);
      document.fonts?.ready.then(() => {
        ScrollTrigger.refresh();
        onResize();
      });
      if (r.rm) r.kick();

      return () => {
        stopReady();
        io.disconnect();
        ro.disconnect();
        window.clearTimeout(rzT);
        document.removeEventListener("visibilitychange", sync);
        cardsNav.removeEventListener("focusin", onCardFocus);
        if (running) gsap.ticker.remove(frame);
        running = false;
        r.kick = () => {};
        story.classList.remove("drawn");
        section.classList.remove("is-row");
      };
    },
    { scope: root },
  );

  return (
    <section ref={root} id="top" className="t-hero" aria-labelledby="b-hero-title">
      <div ref={stage} className="t-stage">
        <svg className="t-blobs t-blobs--d" viewBox={`0 0 ${SSR_D.W} ${SSR_D.H}`} preserveAspectRatio="xMidYMid slice" aria-hidden>
          {SSR_D.d.map((d, i) => (
            <path key={BLOB_CLASS[i]} className={BLOB_CLASS[i]} d={d} />
          ))}
        </svg>
        <svg className="t-blobs t-blobs--m" viewBox={`0 0 ${SSR_M.W} ${SSR_M.H}`} preserveAspectRatio="xMidYMid slice" aria-hidden>
          {SSR_M.d.map((d, i) => (
            <path key={BLOB_CLASS[i]} className={BLOB_CLASS[i]} d={d} />
          ))}
        </svg>

        <p className="t-c t-c--tl">Tiffin Time · {week}</p>
        <p className="t-c t-c--tr">
          {school.name} · {school.city} · {school.gradesShort.replace(/\s/g, "")}
        </p>

        <div className="t-copy">
          <h1 id="b-hero-title" className="t-h">
            <span className="t-ln">
              <span className="t-w">Every</span> <span className="t-w">week</span>
            </span>{" "}
            <span className="t-ln">
              <span className="t-w">is</span> <span className="t-w">a</span>{" "}
              <span className="t-w t-story">
                story.
                <svg viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden>
                  <path d="M6 26 C 60 10, 120 34, 180 18 S 270 12, 294 22" />
                </svg>
              </span>
            </span>
          </h1>
          <p className="t-lead">
            {school.grades} at Mothrowala, {school.city}, since {school.founded.month} {school.founded.year}. Here&rsquo;s what&rsquo;s in
            the bag this month.
          </p>
          <div className="t-ctas">
            <FormButton kind="admission" className="t-btn t-btn--ink">
              Apply {school.admissionsOpen}
            </FormButton>
            <a className="t-btn t-btn--paper" href="#this-week">
              This week at Greenwood
            </a>
          </div>
        </div>

        <div className="t-rowhead">
          <h2>What&rsquo;s in the bag?</h2>
          <p>Six things every Greenwood week runs on. Pick one.</p>
        </div>

        <nav className="t-cards" aria-label="School sections">
          {CARDS.map((c, i) => (
            <a
              key={c.title}
              className={c.dark ? "t-card t-card--dark" : "t-card"}
              href={c.href}
              data-obj={c.obj}
              style={{ "--c": c.c } as React.CSSProperties}
            >
              <span className="t-slot" />
              <span className="t-card-bg" />
              <span className="t-card-txt">
                <small aria-hidden>{String(i + 1).padStart(2, "0")}</small>
                <b>{c.title}</b>
                <em>{c.line}</em>
              </span>
            </a>
          ))}
        </nav>

        {sceneOn && <TiffinScene rt={rt} stage={stage} />}
        <p className="t-cue" aria-hidden>
          scroll to tip the bag out <span>↓</span>
        </p>
        <div className="t-grain" aria-hidden />
      </div>
    </section>
  );
}
