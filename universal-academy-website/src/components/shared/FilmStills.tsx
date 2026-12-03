"use client";

import Image from "next/image";
import clsx from "clsx";
import { useEffect, useState, useSyncExternalStore } from "react";
import { img } from "@/content/media";

/**
 * Phones, tablets, touch screens and data-saver connections don't stream the 17 MB campus film as a
 * background loop. They get a slow cross-fade of full-HD stills from the same film instead (~1 MB).
 * "Play the film" buttons still open the real film on request.
 */
const LITE_QUERY = "(pointer: coarse), (max-width: 900px)";

export function isLiteMedia(): boolean {
  if (typeof window === "undefined") return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return window.matchMedia(LITE_QUERY).matches || !!conn?.saveData;
}

const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(LITE_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** True when background video should be replaced by stills. False during SSR. */
export function useLiteMedia() {
  return useSyncExternalStore(subscribe, isLiteMedia, () => false);
}

const DEFAULT = ["film-lab-teacher", "film-football", "film-guitar", "film-campus", "film-cricket", "film-kg"];

export default function FilmStills({ keys = DEFAULT, className, interval = 4200 }: { keys?: string[]; className?: string; interval?: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % keys.length), interval);
    return () => window.clearInterval(t);
  }, [keys.length, interval]);

  // Only the current and the next still are mounted, so at most two images load at a time.
  const show = [i, (i + 1) % keys.length];
  return (
    <div className={clsx("ua-stills", className)} aria-hidden>
      {keys.map((k, n) =>
        show.includes(n) ? (
          <div key={k} className={clsx("ua-stills__f", n === i && "is-on")}>
            <Image src={img(k).src} alt="" fill sizes="100vw" loading={n === 0 ? "eager" : "lazy"} />
          </div>
        ) : null,
      )}
      <style>{`
        .ua-stills{position:absolute;inset:0;overflow:hidden;background:#0c1a14}
        .ua-stills__f{position:absolute;inset:0;opacity:0;transition:opacity 1.4s ease}
        .ua-stills__f.is-on{opacity:1}
        .ua-stills__f img{object-fit:cover;transform:scale(1.02);transition:transform ${interval + 1400}ms linear}
        .ua-stills__f.is-on img{transform:scale(1.1)}
        @media (prefers-reduced-motion: reduce){.ua-stills__f,.ua-stills__f img{transition:none;transform:none}}
      `}</style>
    </div>
  );
}
