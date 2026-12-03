import clsx from "clsx";

const KEYS = ["sci", "math", "eng", "sst", "it", "hin"];

export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/** A monogram tile for a (fictional) pupil: initials on a subject-token colour. Never a photo. */
export default function Mono({ id, name, className }: { id: string; name: string; className?: string }) {
  return (
    <span className={clsx("tp-mono", className)} style={{ "--c": `var(--s-${KEYS[hash(id) % KEYS.length]})` } as React.CSSProperties} aria-hidden>
      {initialsOf(name)}
    </span>
  );
}
