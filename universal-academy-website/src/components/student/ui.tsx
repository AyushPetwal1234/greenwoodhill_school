import clsx from "clsx";
import type { SectionKey, Theme } from "./themes";
import { THEMES } from "./themes";

/**
 * A number that counts up on load with CSS only (a registered `--n` integer drawn by a counter), so the
 * server HTML already carries the value and there is no hydration flash. Screen readers get plain text.
 * `frac` is a static tail such as ".2" or "%".
 */
export function Num({ n, frac, className }: { n: number; frac?: string; className?: string }) {
  return (
    <span className={clsx("sx-num", className)}>
      <span className="sx-num__v" style={{ "--n": n } as React.CSSProperties} data-n={n} aria-hidden />
      {frac && (
        <span className="sx-num__f" aria-hidden>
          {frac}
        </span>
      )}
      <span className="sp-sr">
        {n}
        {frac}
      </span>
    </span>
  );
}

/** A bento tile frame with an explicit heading. `area` places it in the grid; `i` staggers the entrance. */
export function TileFrame({
  id,
  title,
  kicker,
  hi,
  area,
  i,
  className,
  aside,
  children,
  bare,
}: {
  id: string;
  title: string;
  kicker: string;
  hi?: string;
  area?: string;
  i: number;
  className?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  bare?: boolean;
}) {
  return (
    <section
      id={`sx-${id}`}
      className={clsx("sx-tile", `sx-tile--${id}`, className)}
      style={{ gridArea: area, "--i": i } as React.CSSProperties}
      aria-labelledby={`sx-h-${id}`}
      tabIndex={-1}
    >
      <header className={clsx("sx-tile__head", bare && "sx-tile__head--bare")}>
        <h2 id={`sx-h-${id}`} className="sx-tile__title">
          {hi && (
            <span className="sx-tile__hi" lang="hi">
              {hi}
            </span>
          )}
          <span className="sx-tile__k">{kicker}</span>
          <span className="sx-tile__t">{title}</span>
        </h2>
        {aside}
      </header>
      {children}
    </section>
  );
}

/** A student-dashboard tile: heading copy comes from the direction's theme. */
export function Tile({
  theme,
  k,
  area,
  i,
  className,
  aside,
  children,
  bare,
}: {
  theme: Theme;
  k: SectionKey;
  area: string;
  i: number;
  className?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  bare?: boolean;
}) {
  const s = THEMES[theme].sections[k];
  return (
    <TileFrame id={k} title={s.title} kicker={s.kicker} hi={s.hi} area={area} i={i} className={className} aside={aside} bare={bare}>
      {children}
    </TileFrame>
  );
}

/** Digits that spin into place (DashMotion animates them; the CSS already shows the final value). */
export function Rolling({ value }: { value: number }) {
  const digits = String(value).split("").map(Number);
  return (
    <span className="sx-roll" aria-hidden>
      {digits.map((d, i) => (
        <span key={i} className="sx-roll__col" style={{ "--d": d, "--k": i } as React.CSSProperties}>
          <span className="sx-roll__strip">
            {Array.from({ length: 10 }, (_, n) => (
              <span key={n}>{n}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

export const Ext = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden className="sx-ext">
    <path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
