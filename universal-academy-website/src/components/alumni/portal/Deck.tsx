"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, useTransition, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import clsx from "clsx";
import { toggleHelp } from "@/app/alumni/actions";
import type { MentorRequest } from "@/content/alumni";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { fmtDate } from "@/lib/alumni/util";
import Icon from "../icons";

type Card = MentorRequest & { helping: boolean; count: number };
type Dir = 1 | -1; // 1 = help (right), -1 = skip (left)

const SWIPE = 90; // px of drag that counts as a decision
const FLICK = 0.55; // px/ms: a fast flick decides even when short

/**
 * Student requests as a deck. "I can help" records the offer (same Server Action as the mentoring page)
 * and throws the card right; "Skip" throws it left and it goes to the back. Drag/swipe with real throw
 * physics (release velocity carries the card; short, slow drags spring back elastically). ← / → work when
 * the deck has focus. Every action is announced in a polite live region. Reduced motion: no throw, no spring.
 */
export default function Deck({ requests }: { requests: Card[] }) {
  const [cards, setCards] = useState(requests);
  const [order, setOrder] = useState(() => requests.map((r) => r.id));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const topEl = useRef<HTMLElement>(null);
  const drag = useRef<{ id: number; x0: number; y0: number; x: number; y: number; t: number; vx: number } | null>(null);
  const promoted = useRef(false);

  const byId = new Map(cards.map((c) => [c.id, c]));
  const top = byId.get(order[0]);
  const offered = cards.filter((c) => c.helping).length;

  // After a card leaves, the next one rises into place.
  useLayoutEffect(() => {
    const el = topEl.current;
    if (!el || !promoted.current) return;
    promoted.current = false;
    gsap.set(el.querySelectorAll(".ob-card__stamp"), { opacity: 0 });
    if (prefersReducedMotion()) return;
    gsap.fromTo(el, { y: 12, scale: 0.955, opacity: 0.7 }, { y: 0, scale: 1, opacity: 1, duration: 0.6, ease: "expo.out", clearProps: "transform,opacity" });
  }, [order]);

  const stamps = (x: number) => {
    const el = topEl.current;
    if (!el) return;
    gsap.set(el.querySelector(".ob-card__stamp--yes"), { opacity: gsap.utils.clamp(0, 1, x / SWIPE) });
    gsap.set(el.querySelector(".ob-card__stamp--no"), { opacity: gsap.utils.clamp(0, 1, -x / SWIPE) });
  };

  /** Throw the top card off in `dir`, carrying `v` (px/ms), then move it to the back. */
  const throwCard = (dir: Dir, v = 1.2, after?: () => void) => {
    const el = topEl.current;
    setBusy(true);
    const done = () => {
      if (el) gsap.set(el, { clearProps: "transform,opacity,visibility" });
      promoted.current = true;
      setOrder((o) => [...o.slice(1), o[0]]);
      setBusy(false);
      after?.();
    };
    if (!el || prefersReducedMotion()) return done();
    const w = el.offsetWidth;
    const speed = Math.max(Math.abs(v), 0.9);
    gsap.to(el, {
      x: dir * (w * 1.3 + 120),
      y: (drag.current?.y ?? 0) + 40,
      rotation: dir * 26,
      autoAlpha: 0,
      duration: gsap.utils.clamp(0.28, 0.6, 0.75 / speed),
      ease: "power2.in",
      onComplete: done,
    });
    stamps(dir * SWIPE);
  };

  const springBack = () => {
    const el = topEl.current;
    if (!el) return;
    stamps(0);
    if (prefersReducedMotion()) return void gsap.set(el, { clearProps: "transform" });
    gsap.to(el, { x: 0, y: 0, rotation: 0, duration: 1, ease: "elastic.out(1, 0.45)", clearProps: "transform" });
  };

  function skip(v?: number) {
    if (!top || busy) return;
    setMsg(`Skipped “${top.topic}”. It moves to the back of the deck.`);
    throwCard(-1, v);
  }

  function help(v?: number) {
    if (!top || busy || pending) return;
    const card = top;
    // Throw first (feels instant), save in the background, then update the count.
    throwCard(1, v);
    start(async () => {
      const res = await toggleHelp(card.id);
      setCards((cs) => cs.map((c) => (c.id === card.id ? { ...c, helping: res.helping, count: res.count } : c)));
      setMsg(res.helping ? `Thank you. The school will introduce you to the student asking “${card.topic}”.` : `Offer withdrawn for “${card.topic}”.`);
    });
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      skip();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      help();
    }
  };

  const onDown = (e: PointerEvent<HTMLElement>) => {
    if (busy || e.button !== 0 || (e.target as HTMLElement).closest("button, a")) return;
    gsap.killTweensOf(e.currentTarget);
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0, t: e.timeStamp, vx: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.classList.add("is-dragging");
  };
  const onMove = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const now = e.timeStamp;
    const x = e.clientX - d.x0;
    const y = (e.clientY - d.y0) * 0.35;
    const dt = Math.max(1, now - d.t);
    d.vx = d.vx * 0.6 + ((x - d.x) / dt) * 0.4; // smoothed velocity
    d.x = x;
    d.y = y;
    d.t = now;
    gsap.set(e.currentTarget, { x, y, rotation: x / 18 });
    stamps(x);
  };
  const onUp = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    e.currentTarget.classList.remove("is-dragging");
    const flick = Math.abs(d.vx) > FLICK && Math.sign(d.vx) === Math.sign(d.x) && Math.abs(d.x) > 24;
    if (d.x > SWIPE || (flick && d.x > 0)) help(d.vx);
    else if (d.x < -SWIPE || (flick && d.x < 0)) skip(d.vx);
    else springBack();
    drag.current = null;
  };

  if (!top) return <p className="al-dim">No open requests right now.</p>;

  return (
    <div className="ob-deck">
      <div className="ob-deck__stack" tabIndex={0} onKeyDown={onKey} aria-label="Student requests. Left arrow skips, right arrow offers help." role="group">
        {order.slice(0, 3).map((id, depth) => {
          const c = byId.get(id)!;
          const isTop = depth === 0;
          return (
            <article
              key={id}
              ref={isTop ? topEl : undefined}
              className={clsx("ob-card", isTop ? "ob-card--top" : "ob-card--under", c.helping && "is-helping")}
              style={isTop ? undefined : ({ "--depth": depth } as CSSProperties)}
              aria-hidden={!isTop || undefined}
              onPointerDown={isTop ? onDown : undefined}
              onPointerMove={isTop ? onMove : undefined}
              onPointerUp={isTop ? onUp : undefined}
              onPointerCancel={isTop ? onUp : undefined}
            >
              {isTop && (
                <>
                  <span className="ob-card__stamp ob-card__stamp--yes" aria-hidden>
                    I can help
                  </span>
                  <span className="ob-card__stamp ob-card__stamp--no" aria-hidden>
                    Skip
                  </span>
                </>
              )}
              <p className="al-mono ob-card__from">
                {c.from} · {fmtDate(c.postedAt, { day: "numeric", month: "short" })}
              </p>
              <h3 className="ob-card__q">{c.topic}</h3>
              <p className="ob-card__detail">{c.detail}</p>
              <ul className="ob-card__tags">
                {c.tags.map((t) => (
                  <li key={t} className="al-tag">
                    {t}
                  </li>
                ))}
              </ul>
              <p className="al-mono al-dim ob-card__count">
                {c.helping ? "You offered to help" : `${c.count} ${c.count === 1 ? "alumnus has" : "alumni have"} offered`}
              </p>
            </article>
          );
        })}
      </div>

      <div className="ob-deck__actions">
        <button type="button" className="al-btn al-btn--ghost al-btn--sm" onClick={() => skip()} disabled={busy}>
          <Icon name="skip" size={15} /> Skip
        </button>
        <button type="button" className={clsx("al-btn al-btn--sm", top.helping ? "al-btn--going" : "al-btn--gold")} onClick={() => help()} disabled={pending || busy} aria-pressed={top.helping}>
          {top.helping ? <Icon name="check" size={15} /> : <Icon name="hands" size={15} />}
          {pending ? "Saving…" : top.helping ? "Offered · undo" : "I can help"}
        </button>
      </div>
      <p className="ob-deck__meta al-mono al-dim">
        <span>
          {requests.findIndex((r) => r.id === top.id) + 1} / {requests.length} · {offered} offered
        </span>
        <Link href="/alumni/portal/mentoring" className="al-link">
          All requests <Icon name="arrow" size={13} />
        </Link>
      </p>
      <p className="sr-only" role="status" aria-live="polite">
        {msg}
      </p>
    </div>
  );
}
