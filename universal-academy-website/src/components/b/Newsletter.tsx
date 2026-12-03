"use client";

import { useId } from "react";
import { useNewsletter } from "@/components/shared/forms/useNewsletter";
import { IArrowR, ICheck } from "./icons";

const BITS = [
  [-38, -30, "#F2C14E"],
  [34, -34, "#EF6136"],
  [44, 8, "#DFE9E2"],
  [-44, 12, "#F2C14E"],
  [-10, -46, "#ffffff"],
  [14, 40, "#EF6136"],
] as const;

/** "Stay connected" sign-up in the footer. Saves through /api/forms (kind "newsletter"). */
export default function Newsletter() {
  const n = useNewsletter("b");
  const id = useId();
  const errId = `${id}-err`;

  return (
    <div className="nl">
      <div>
        <h3 className="b-display text-[clamp(22px,1.8vw,32px)] leading-[1.1]">Stay connected</h3>
        <p className="mt-1.5 max-w-[46ch] text-[15px] text-white/75">The week&apos;s episode, notices and upcoming dates, once a week in your inbox.</p>
      </div>
      <div aria-live="polite">
        {n.state === "done" ? (
          <div className="nl-done">
            <span className="relative">
              <span className="nl-stamp" aria-hidden>
                <ICheck size={22} />
              </span>
              <span className="nl-confetti" aria-hidden>
                {BITS.map(([dx, dy, c], i) => (
                  <i key={i} style={{ background: c, "--dx": `${dx}px`, "--dy": `${dy}px`, animationDelay: `${i * 30}ms` } as React.CSSProperties} />
                ))}
              </span>
            </span>
            <span className="min-w-0">
              <span className="block font-medium">You&apos;re on the list. See you next episode!</span>
              <span className="b-mono block text-[12px] tracking-[0.08em] text-[var(--muted)]">Reference {n.ref}</span>
            </span>
          </div>
        ) : (
          <form onSubmit={n.submit} noValidate>
            <label htmlFor={id} className="b-mono mb-2 block text-[11px] uppercase tracking-[0.14em] text-[var(--sage)]">
              Your email
            </label>
            <div className="nl-field" data-invalid={n.state === "error"}>
              <input
                id={id}
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="parent@example.com"
                value={n.email}
                onChange={(e) => n.setEmail(e.target.value)}
                aria-invalid={n.state === "error"}
                aria-describedby={n.error ? errId : undefined}
              />
              <button type="submit" className="b-btn b-btn--orange b-btn--sm" data-still="" disabled={n.state === "sending"}>
                <span className="b-btn-in">
                  {n.state === "sending" ? "Joining…" : "Subscribe"} <IArrowR size={16} />
                </span>
              </button>
            </div>
            {n.error && (
              <p id={errId} className="mt-2 pl-4 text-[13.5px] text-[#ffb59f]">
                {n.error}
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
