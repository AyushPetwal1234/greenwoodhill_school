"use client";

import { useState } from "react";
import clsx from "clsx";
import { Ext } from "./ui";

export type Notice = { tag: string; title: string; body: string; date: string; href?: string };

/**
 * Circulars as a slow carousel. The progress bar is a CSS animation; when it ends the next notice
 * shows, so pausing (button, hover or keyboard focus) is just `animation-play-state`. With reduced
 * motion the bar doesn't run and nothing advances on its own.
 */
export default function Notices({ items }: { items: Notice[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hold, setHold] = useState(false);
  const go = (n: number) => setI((n + items.length) % items.length);
  const n = items[i];
  // A word joiner after en dashes keeps ranges like "2026–27" on one line.
  const words = n.title.replace(/–/g, "–\u2060").split(" ");
  const running = !paused && !hold;

  return (
    <div
      className={clsx("sx-news", !running && "is-paused")}
      aria-roledescription="carousel"
      aria-label="Circulars"
      onPointerEnter={() => setHold(true)}
      onPointerLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHold(false)}
    >
      <div className="sx-news__stage" aria-live={running ? "off" : "polite"}>
        <article key={i} className="sx-news__slide" aria-roledescription="slide" aria-label={`${i + 1} of ${items.length}`}>
          <p className="sx-news__meta">
            <span className="sx-news__tag">{n.tag}</span>
            <span>{n.date}</span>
          </p>
          <h3 className="sx-news__title">
            {n.href ? (
              <a href={n.href} target="_blank" rel="noopener noreferrer">
                {words.slice(0, -1).join(" ")}{" "}
                <span className="sx-nowrap">
                  {words.at(-1)}
                  <Ext />
                </span>
                <span className="sp-sr"> (document, opens in a new tab)</span>
              </a>
            ) : (
              n.title
            )}
          </h3>
          <p className="sx-news__body">{n.body}</p>
        </article>
      </div>

      <div className="sx-news__ctrl">
        <div className="sx-news__dots">
          {items.map((it, k) => (
            <button key={it.title} type="button" className={clsx("sx-news__dot", k === i && "is-on")} aria-label={`Show circular ${k + 1}: ${it.title}`} aria-current={k === i ? "true" : undefined} onClick={() => go(k)}>
              {k === i && <span key={i} className="sx-news__fill" onAnimationEnd={() => go(i + 1)} />}
            </button>
          ))}
        </div>
        <div className="sx-news__btns">
          <button type="button" className="sx-icon-btn" onClick={() => go(i - 1)} aria-label="Previous circular">
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
              <path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" className="sx-icon-btn sx-news__play" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play circulars" : "Pause circulars"} aria-pressed={paused}>
            {paused ? (
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden>
                <path d="M7 5v14l12-7z" fill="currentColor" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden>
                <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />
              </svg>
            )}
          </button>
          <button type="button" className="sx-icon-btn" onClick={() => go(i + 1)} aria-label="Next circular">
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
              <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
      <ul className="sp-sr">
        {items.map((it) => (
          <li key={it.title}>
            {it.tag}: {it.title}. {it.body}
          </li>
        ))}
      </ul>
    </div>
  );
}
