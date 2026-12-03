"use client";

import { useEffect, useRef, useState } from "react";
import { leaders, school, type Leader } from "@/content/school";
import Placeholder from "@/components/shared/Placeholder";
import { useLenis } from "@/components/shared/SmoothScroll";
import { Icon, Photo, hasPhoto, initialsOf } from "./ui";

/** Elegant side panel with a leader's desk message. Opened by `openDesk(id)`. */
export default function DeskModal() {
  const [leader, setLeader] = useState<Leader | null>(null);
  const [closing, setClosing] = useState(false);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const lenis = useLenis();

  useEffect(() => {
    const onOpen = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      const l = leaders.find((x) => x.id === id);
      if (!l) return;
      returnTo.current = document.activeElement as HTMLElement | null;
      setClosing(false);
      setLeader(l);
    };
    window.addEventListener("c:desk", onOpen);
    return () => window.removeEventListener("c:desk", onOpen);
  }, []);

  const close = () => {
    setClosing(true);
    window.setTimeout(() => {
      setLeader(null);
      setClosing(false);
      returnTo.current?.focus();
    }, 520);
  };

  useEffect(() => {
    if (!leader) return;
    closeBtn.current?.focus();
    const html = document.documentElement;
    html.classList.add("c-lock");
    lenis?.stop();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      html.classList.remove("c-lock");
      lenis?.start();
      document.removeEventListener("keydown", onKey);
    };
  }, [leader, lenis]);

  if (!leader) return null;
  const others = leaders.filter((l) => l.id !== leader.id);

  return (
    <div className={`c-desk ${closing ? "is-closing" : ""}`} role="dialog" aria-modal="true" aria-labelledby="c-desk-title">
      <button type="button" className="c-desk__scrim" aria-label="Close" tabIndex={-1} onClick={close} />
      <div className="c-desk__panel" data-lenis-prevent>
        <button ref={closeBtn} type="button" className="c-round c-desk__close" onClick={close} aria-label="Close message">
          <Icon name="close" />
        </button>
        <div className="c-desk__top">
          <div className="c-desk__arch">
            {hasPhoto(leader.image) ? (
              <Photo k={leader.image} sizes="200px" style={{ objectPosition: "50% 25%" }} />
            ) : (
              <span className="c-mono" style={{ position: "absolute", inset: 0 }} aria-hidden>
                <span className="c-mono__ring">
                  <span className="c-mono__initials">{initialsOf(leader.name)}</span>
                </span>
              </span>
            )}
          </div>
          <div>
            <p className="c-label c-label--ink">From the {leader.role}&apos;s desk</p>
            <h2 id="c-desk-title" className="c-desk__name">
              {leader.name}
            </h2>
            <p className="c-desk__role">
              {leader.role} · {school.name} <Placeholder status={leader.status} label="Identity to confirm" />
            </p>
          </div>
        </div>
        {leader.quote && <blockquote className="c-desk__quote">“{leader.quote}”</blockquote>}
        <div className="c-desk__body">
          {leader.message.length ? (
            leader.message.map((p) => <p key={p.slice(0, 24)}>{p}</p>)
          ) : (
            <p>
              The {leader.role}&apos;s message is to come from the school. <Placeholder status="placeholder" />
            </p>
          )}
        </div>
        <div className="c-desk__others">
          <span className="c-label c-label--ink">Other desks</span>
          {others.map((o) => (
            <button key={o.id} type="button" className="c-textbtn" onClick={() => setLeader(o)}>
              {o.role} <Icon name="arrow" size={16} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
