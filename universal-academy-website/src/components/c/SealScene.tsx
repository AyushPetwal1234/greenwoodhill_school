"use client";

import { useEffect, useRef } from "react";
import { school } from "@/content/school";
import { createSealScene, type SealCopyStep, type SealHandle } from "./sealEngine";
import { toRoman } from "./ui";

type Props = {
  rootRef: React.RefObject<HTMLDivElement | null>;
  copyRef: React.RefObject<HTMLDivElement | null>;
  footRef: React.RefObject<HTMLDivElement | null>;
  reduced: boolean;
  /** Start the intro (the preloader has handed off). */
  go: boolean;
  /** The copy was already shown (safety timeout): don't animate it again. */
  skip: boolean;
  onReady: () => void;
  onStamp: () => void;
  onCopyDone: () => void;
  onFail: () => void;
};

/** WebGL layer of the hero: hosts the canvas (plain three.js, see sealEngine) and the copy veil. */
export default function SealScene({ rootRef, copyRef, footRef, reduced, go, skip, onReady, onStamp, onCopyDone, onFail }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const handle = useRef<SealHandle | null>(null);
  const flags = useRef({ go, skip });
  const cbs = useRef({ onReady, onStamp, onCopyDone, onFail });
  useEffect(() => {
    cbs.current = { onReady, onStamp, onCopyDone, onFail };
  });

  useEffect(() => {
    const root = rootRef.current,
      copy = copyRef.current,
      el = host.current;
    if (!root || !copy || !el) return;
    const ac = new AbortController();
    const steps: SealCopyStep[] = Array.from(root.querySelectorAll<HTMLElement>("[data-in]")).map((n) => ({
      el: n,
      kind: (n.dataset.in as SealCopyStep["kind"]) ?? "fade",
      t: Number(n.dataset.t ?? 2),
      d: Number(n.dataset.d ?? 1),
    }));
    const css = getComputedStyle(root);
    const fam = (v: string, fb: string) => css.getPropertyValue(v).trim() || fb;
    createSealScene({
      host: el,
      copy,
      foot: footRef.current,
      headerH: () => (document.querySelector<HTMLElement>(".c-header")?.offsetHeight ?? 76),
      reduced,
      steps,
      sweepEl: root.querySelector<HTMLElement>("[data-sweep]"),
      text: { year: school.admissionsOpen, founded: `${school.founded.month} ${school.founded.year}`, name: school.name, place: school.city, roman: toRoman(school.founded.year) },
      fonts: { display: fam("--font-cormorant", '"Cormorant Garamond", Georgia, serif'), label: fam("--font-golos", '"Golos Text", system-ui, sans-serif') },
      onReady: () => cbs.current.onReady(),
      onStamp: () => cbs.current.onStamp(),
      onCopyDone: () => cbs.current.onCopyDone(),
      onFail: () => cbs.current.onFail(),
      signal: ac.signal,
    })
      .then((h) => {
        if (!h) return;
        if (ac.signal.aborted) return h.dispose();
        handle.current = h;
        if (flags.current.skip) h.skipCopy();
        if (flags.current.go) h.go();
      })
      .catch(() => cbs.current.onFail());
    return () => {
      ac.abort();
      handle.current?.dispose();
      handle.current = null;
    };
  }, [rootRef, copyRef, footRef, reduced]);

  useEffect(() => {
    flags.current.go = go;
    if (go) handle.current?.go();
  }, [go]);
  useEffect(() => {
    flags.current.skip = skip;
    if (skip) handle.current?.skipCopy();
  }, [skip]);

  return (
    <div ref={host} className="c-sh__gl" data-cursor="">
      <div className="c-sh__shade" data-in="fade" data-t="1.6" data-d="0.9" aria-hidden />
    </div>
  );
}
