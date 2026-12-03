"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { isLiteMedia } from "@/components/shared/FilmStills";
import { useForms } from "@/components/shared/forms/FormsProvider";
import { CredentialStrip } from "@/components/r2";
import { school } from "@/content/school";
import FilmModal from "./FilmModal";
import { IArrow, IPlay } from "./icons";
import { SPREAD_LIST, SPREADS } from "./book/config";
import type BookScene from "./book/scene";
import { Deco, Surface } from "./book/Backdrop";

const BookCanvas = dynamic(() => import("./book/BookCanvas"), { ssr: false });
/** Still of the open book (desktop framing, and a closer phone framing under 560 px). */
function Poster({ n, className, eager }: { n: number; className: string; eager?: boolean }) {
  return (
    <picture>
      <source media="(max-width: 559px)" srcSet={`/media/e/book-poster-m-${n}.webp`} />
      <img src={`/media/e/book-poster-${n}.webp`} alt="" width={1500} height={1050} className={className} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" />
    </picture>
  );
}
type Mode = "poster" | "gl" | "cards";

/**
 * The hero: a hand-made pop-up book. Copy is real DOM beside the book and follows the open spread.
 * Poster first (a still of the open book), then three.js after idle. No WebGL, data-saver or reduced motion:
 * the same six spreads as stills with the same tabs.
 */
export default function Hero() {
  const forms = useForms();
  const [spread, setSpread] = useState(0);
  const [mode, setMode] = useState<Mode>("poster");
  const [glReady, setGlReady] = useState(false);
  const [filmOpen, setFilmOpen] = useState(false);
  const [err, setErr] = useState("");
  const [cfg, setCfg] = useState({ video: false, lite: false, closed: false });
  const api = useRef<BookScene | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  const hold = useRef(0);
  const hover = useRef(false);
  const seen = useRef(true);
  const reduced = useRef(false);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const spreadRef = useRef(0);
  useEffect(() => {
    spreadRef.current = spread;
  }, [spread]);

  // choose how to show the book
  useEffect(() => {
    const html = document.querySelector<HTMLElement>(".dir-e");
    const first = html?.getAttribute("data-e-intro") === "1";
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
    let gl = false;
    try {
      const c = document.createElement("canvas");
      gl = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      gl = false;
    }
    const lite = isLiteMedia();
    const saver = !!nav.connection?.saveData;
    setCfg({ video: !lite && !saver, lite, closed: first && !reduced.current });
    if (reduced.current || !gl || saver || (nav.deviceMemory ?? 8) <= 2) {
      setMode("cards");
      return;
    }
    const start = () => setMode("gl");
    if (first) {
      start();
      return;
    }
    type W = Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (n: number) => void };
    const w = window as W;
    const ric = w.requestIdleCallback as W["requestIdleCallback"] | undefined;
    const id = ric ? ric.call(window, start, { timeout: 1500 }) : window.setTimeout(start, 900);
    return () => {
      if (ric && w.cancelIdleCallback) w.cancelIdleCallback(id);
      else window.clearTimeout(id);
    };
  }, []);

  const go = useCallback((s: number, user = true) => {
    const n = Math.max(0, Math.min(SPREADS - 1, s));
    setSpread(n);
    api.current?.goTo(n);
    if (user) hold.current = Date.now() + 16000;
  }, []);

  const onReady = useCallback((s: BookScene) => {
    api.current = s;
    setGlReady(true);
    const html = document.querySelector<HTMLElement>(".dir-e");
    if (s.spread === -1) {
      // closed cover: open once the startup overlay has landed on it
      let t = 0;
      const check = () => {
        if (html?.getAttribute("data-e-intro") !== "1") {
          window.clearTimeout(t);
          t = window.setTimeout(() => s.openCover(), 380);
          mo.disconnect();
        }
      };
      const mo = new MutationObserver(check);
      if (html) mo.observe(html, { attributes: true, attributeFilter: ["data-e-intro"] });
      check();
    }
  }, []);

  const onSpread = useCallback((s: number) => setSpread(Math.max(0, s)), []);

  /** the index tabs ride on the 3D fore-edge: the scene hands over projected positions every frame */
  const onTabs = useCallback((p: { x: number; y: number; a: number; len: number }[] | null) => {
    const els = tabs.current;
    const chips = window.innerWidth < 1024; // phones and tablets: tabs are a row of chips under the book
    for (let i = 0; i < els.length; i++) {
      const el = els[i];
      if (!el) continue;
      if (chips) {
        for (const k of ["left", "top", "opacity", "transform", "pointer-events"]) el.style.removeProperty(k);
        continue;
      }
      if (!p) {
        el.style.opacity = "0";
        el.style.pointerEvents = "none";
        continue;
      }
      const t = p[i];
      const on = i === spreadRef.current;
      el.style.left = "0";
      el.style.top = "0";
      el.style.opacity = "1";
      el.style.pointerEvents = "auto";
      el.style.transform = `translate3d(${t.x.toFixed(1)}px,${t.y.toFixed(1)}px,0) rotate(${t.a.toFixed(4)}rad) translate(${on ? 16 : -8}px,-50%)`;
    }
  }, []);

  // turn a page about every 7 s, unless the visitor is busy or it is off-screen
  useEffect(() => {
    if (mode === "poster" || reduced.current) return;
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => (seen.current = e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    const t = window.setTimeout(() => {
      const busy = hover.current || Date.now() < hold.current || !seen.current || document.hidden || filmOpen || (mode === "gl" && (!api.current || api.current.spread < 0 || !!api.current.drag));
      if (busy) setSpread((n) => n);
      else go((spread + 1) % SPREADS, false);
    }, 7000);
    return () => {
      window.clearTimeout(t);
      io.disconnect();
    };
  }, [mode, spread, go, filmOpen, glReady]);

  // pause on hover or keyboard focus inside the hero
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const on = () => (hover.current = true);
    const off = () => (hover.current = false);
    el.addEventListener("pointerenter", on);
    el.addEventListener("pointerleave", off);
    el.addEventListener("focusin", on);
    el.addEventListener("focusout", off);
    return () => {
      el.removeEventListener("pointerenter", on);
      el.removeEventListener("pointerleave", off);
      el.removeEventListener("focusin", on);
      el.removeEventListener("focusout", off);
    };
  }, []);

  // the desk and the paper things on it drift a little with the pointer (not for reduced motion or touch)
  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.matchMedia("(hover: hover)").matches) return;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let raf = 0;
    const step = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      el.style.setProperty("--px", cx.toFixed(3));
      el.style.setProperty("--py", cy.toFixed(3));
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.002 ? requestAnimationFrame(step) : 0;
    };
    const move = (e: PointerEvent) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(step);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, []);

  // keyboard: arrows turn the page when the visitor is not typing
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey || filmOpen) return;
      const r = root.current?.getBoundingClientRect();
      if (!r || r.bottom < 80 || r.top > window.innerHeight * 0.6) return;
      if (e.key === "ArrowRight") go(spread + 1);
      else if (e.key === "ArrowLeft") go(spread - 1);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [spread, go, filmOpen]);

  // swipe in the still-image version
  useEffect(() => {
    const el = frame.current;
    if (!el || mode === "gl") return;
    let x0 = 0;
    let y0 = 0;
    const d = (e: PointerEvent) => {
      x0 = e.clientX;
      y0 = e.clientY;
    };
    const u = (e: PointerEvent) => {
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - y0)) go(spread + (dx < 0 ? 1 : -1));
    };
    el.addEventListener("pointerdown", d);
    el.addEventListener("pointerup", u);
    return () => {
      el.removeEventListener("pointerdown", d);
      el.removeEventListener("pointerup", u);
    };
  }, [mode, spread, go]);

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    let n = i;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % SPREADS;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i + SPREADS - 1) % SPREADS;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = SPREADS - 1;
    else return;
    e.preventDefault();
    go(n);
    tabs.current[n]?.focus();
  };

  const submit = (kind: "visit" | "admission") => (e: React.FormEvent<HTMLFormElement> | React.MouseEvent) => {
    e.preventDefault();
    const f = (e.currentTarget as HTMLElement).closest("form") as HTMLFormElement;
    const data = new FormData(f);
    const name = String(data.get("name") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    if (phone.replace(/\D/g, "").length < 10) {
      setErr("Please enter a 10-digit mobile number.");
      return;
    }
    setErr("");
    forms.open(kind, { parentName: name, phone });
  };

  const act = (a: { label: string; href?: string; action?: string }, cls: string, icon?: React.ReactNode) => {
    const inner = (
      <>
        {a.action === "film" && <span className="e-btn__ico"><IPlay size={14} /></span>}
        {a.label}
        {icon}
      </>
    );
    if (a.href) {
      return (
        <Link href={a.href} className={`e-btn ${cls}`}>
          {inner}
        </Link>
      );
    }
    return (
      <button type="button" className={`e-btn ${cls}`} onClick={() => (a.action === "film" ? setFilmOpen(true) : forms.open(a.action === "admission" ? "admission" : "visit"))}>
        {inner}
      </button>
    );
  };

  const sp = SPREAD_LIST[spread];
  return (
    <section ref={root} className="hero hb" aria-labelledby="hero-title" style={{ "--sp": SPREAD_LIST[spread].color } as React.CSSProperties}>
      <Surface />
      <div className="hb__stage">
        <div id="hb-copy" className="hero__copy hb__copy">
          {SPREAD_LIST.map((s, i) => {
            const on = i === spread;
            const H = i === 0 ? "h1" : "h2";
            return (
              <div key={s.id} className="hb__panel" data-on={on ? "" : undefined} inert={!on} aria-hidden={!on}>
                <p className="e-eyebrow">{s.eyebrow}</p>
                <H id={i === 0 ? "hero-title" : undefined} className="hero__title">
                  {i === 0 ? (
                    <>
                      Every child, <em>opened up</em> to the world.
                    </>
                  ) : (
                    s.title
                  )}
                </H>
                <p className="hero__lede">
                  {s.lede}
                </p>
                <div className="hb__acts">
                  {i === 0 ? (
                    <button type="button" className="e-btn e-btn--orange hb__only-m" onClick={() => forms.open("visit")}>
                      Book a visit <IArrow size={18} />
                    </button>
                  ) : (
                    act(s.primary, "e-btn--orange", <IArrow size={18} />)
                  )}
                  {act(s.secondary, "e-btn--ghost")}
                </div>
              </div>
            );
          })}
          <div className="hero__chips" aria-label="School facts">
            <CredentialStrip variant="chips" ids={["board", "classes", "founded"]} />
          </div>
        </div>

        <div className="hb__book">
          <Deco />
          <div ref={frame} className="hb__frame" data-mode={mode} data-gl={glReady ? "" : undefined} data-closed={cfg.closed && !glReady ? "" : undefined}>
            <Poster n={0} className="hb__poster" eager />
            {mode === "cards" &&
              SPREAD_LIST.map((s, i) => (
                <Poster key={s.id} n={i} className={`hb__card${i === spread ? " is-on" : ""}`} eager={i === 0} />
              ))}
            {mode === "gl" && <BookCanvas startClosed={cfg.closed} video={cfg.video} lite={cfg.lite} onSpread={onSpread} onTabs={onTabs} onReady={onReady} onFail={() => setMode("cards")} />}
            {mode === "gl" && glReady && <p className="hb__hint" aria-hidden>Drag a page to turn it</p>}
            <button type="button" className="hb__arrow hb__arrow--prev" aria-label="Previous page" onClick={() => go(spread - 1)} disabled={spread === 0}>
              <IArrow size={18} />
            </button>
            <button type="button" className="hb__arrow hb__arrow--next" aria-label="Next page" onClick={() => go(spread + 1)} disabled={spread === SPREADS - 1}>
              <IArrow size={18} />
            </button>
          </div>
          <div className="hb__tabs" role="tablist" aria-label="Book sections" aria-controls="hb-copy">
            {SPREAD_LIST.map((s, i) => (
              <button
                key={s.id}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`hb-tab-${i}`}
                aria-selected={i === spread}
                tabIndex={i === spread ? 0 : -1}
                className="hb__tab"
                style={{ "--tab": s.color } as React.CSSProperties}
                onClick={() => go(i)}
                onKeyDown={(e) => onTabKey(e, i)}
              >
                {s.tab}
              </button>
            ))}
          </div>
          {mode === "gl" && glReady && spread === 4 && (
            <label className="hb__bus">
              <span>Move the bus</span>
              <input type="range" min={0} max={100} defaultValue={15} aria-label="Move the school bus along the road" onChange={(e) => api.current?.setBus(Number(e.target.value) / 100)} />
            </label>
          )}
          <p className="hb__sr" aria-live="polite">
            Page {spread + 1} of {SPREADS}: {sp.tab}
          </p>
        </div>

        <form className="starter hb__starter" onSubmit={submit("visit")} noValidate aria-label="Book a visit">
          <div className="starter__row">
            <label>
              <span>Your name</span>
              <input name="name" autoComplete="name" placeholder="Parent's name" />
            </label>
            <label>
              <span>Mobile number</span>
              <input name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" aria-invalid={!!err} aria-describedby={err ? "starter-err" : undefined} />
            </label>
            <button type="submit" className="e-btn e-btn--orange">
              Book a visit <IArrow size={18} />
            </button>
          </div>
          {err && (
            <p id="starter-err" className="starter__err" role="alert">
              {err}
            </p>
          )}
          <p className="starter__alt">
            The office calls you back. Or{" "}
            <button type="button" onClick={submit("admission")}>
              enquire about admission {school.admissionsOpen}
            </button>
            .
          </p>
        </form>
      </div>
      <FilmModal open={filmOpen} onClose={() => setFilmOpen(false)} />
    </section>
  );
}
