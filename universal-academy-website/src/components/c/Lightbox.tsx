"use client";

import { useEffect, useRef, useState } from "react";
import { useLenis } from "@/components/shared/SmoothScroll";
import Placeholder from "@/components/shared/Placeholder";
import type { Status } from "@/content/school";
import { Icon, Photo } from "./ui";

export type LightboxItem = { image?: string; title: string; lines?: string[]; status?: Status; label?: string };

/** Full-screen view that opens behind a gold curtain wipe. */
export default function Lightbox({ item, onClose }: { item: LightboxItem; onClose: () => void }) {
  const [closing, setClosing] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const lenis = useLenis();
  const closeRef = useRef<() => void>(() => {});

  useEffect(() => {
    closeRef.current = () => {
      setClosing(true);
      window.setTimeout(onClose, 650);
    };
  }, [onClose]);

  useEffect(() => {
    lenis?.stop();
    const prev = document.activeElement as HTMLElement | null;
    btn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    return () => {
      lenis?.start();
      document.removeEventListener("keydown", onKey);
      prev?.focus();
    };
  }, [lenis]);

  return (
    <div className={`c-lb ${closing ? "is-closing" : ""}`} role="dialog" aria-modal="true" aria-label={item.title}>
      <div className="c-lb__curtain c-lb__curtain--l" aria-hidden />
      <div className="c-lb__curtain c-lb__curtain--r" aria-hidden />
      <button type="button" className="c-lb__scrim" tabIndex={-1} aria-label="Close" onClick={() => closeRef.current()} />
      <figure className="c-lb__fig">
        {item.image ? (
          <div className="c-lb__img">
            <Photo k={item.image} sizes="90vw" fill={false} />
          </div>
        ) : (
          <div className="c-lb__plate">
            <span>{item.title}</span>
          </div>
        )}
        <figcaption className="c-lb__cap">
          {item.label && <span className="c-label">{item.label}</span>}
          <strong>{item.title}</strong>
          {item.lines?.map((l) => (
            <span key={l}>{l}</span>
          ))}
          {item.status && <Placeholder status={item.status} />}
        </figcaption>
      </figure>
      <button ref={btn} type="button" className="c-round c-lb__close" onClick={() => closeRef.current()} aria-label="Close">
        <Icon name="close" />
      </button>
    </div>
  );
}
