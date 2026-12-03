/**
 * The setting for the book: a warm craft-paper desk (the surface), and quiet cut-paper things on it (the deco):
 * Doon hills and a paper sun behind, card scraps, a ruler, a pencil and a sprig at the edges.
 * Layers move a few pixels with the pointer (--px/--py set on the hero) and the surface takes a tint from the open spread.
 * Pure CSS and inline SVG, no images.
 */
export function Surface() {
  return (
    <div className="hb__bg" aria-hidden>
      <div className="hb__tint" />
      <div className="hb__veil" />
    </div>
  );
}

const Hills = () => (
  <svg viewBox="0 0 1200 400" preserveAspectRatio="none" className="hb__hills">
    <path d="M0 250C120 180 220 160 330 205C430 245 520 140 650 130C780 120 860 200 980 190C1080 180 1140 140 1200 160V400H0Z" fill="#c9dfc1" />
    <path d="M0 292C140 232 240 242 360 272C480 302 560 222 700 217C840 212 920 282 1040 277C1120 272 1170 242 1200 232V400H0Z" fill="#a9cd9e" />
    <path d="M0 340C150 296 280 316 420 331C560 346 680 296 820 301C960 306 1080 341 1200 326V400H0Z" fill="#86b890" />
  </svg>
);

const Pencil = () => (
  <svg viewBox="0 0 400 44" className="hb__pencil">
    <rect x="58" y="4" width="290" height="36" rx="3" fill="#f2c14e" />
    <rect x="58" y="4" width="290" height="9" fill="#f8d77c" />
    <rect x="58" y="31" width="290" height="9" fill="#d9a62f" />
    <rect x="348" y="2" width="22" height="40" fill="#b9bcc0" />
    <rect x="354" y="2" width="3" height="40" fill="#dfe1e3" />
    <rect x="362" y="2" width="3" height="40" fill="#dfe1e3" />
    <path d="M370 5h20a8 8 0 0 1 8 8v18a8 8 0 0 1-8 8h-20z" fill="#f0a39a" />
    <path d="M58 4L4 22l54 18z" fill="#e9c791" />
    <path d="M24 15.5L4 22l20 6.5z" fill="#3a3a3a" />
    <rect x="130" y="4" width="3" height="36" fill="#007046" opacity=".55" />
    <rect x="140" y="4" width="3" height="36" fill="#fd4c0e" opacity=".6" />
  </svg>
);

const Sprig = () => (
  <svg viewBox="0 0 180 120" className="hb__sprig">
    <path d="M6 100C50 90 100 70 168 24" stroke="#4f7a4a" strokeWidth="3.5" strokeLinecap="round" fill="none" />
    {[
      [30, 92, -55, "#3da05d"],
      [52, 86, 40, "#2f8a4e"],
      [74, 77, -60, "#4ba569"],
      [96, 66, 38, "#3da05d"],
      [120, 52, -62, "#2f8a4e"],
      [144, 38, 36, "#4ba569"],
      [166, 24, -30, "#3da05d"],
    ].map(([x, y, r, c], i) => (
      <path key={i} transform={`translate(${x} ${y}) rotate(${r})`} d="M0 0C10 -18 30 -22 40 -16C34 2 14 8 0 0Z" fill={c as string} />
    ))}
  </svg>
);

const Clip = () => (
  <svg viewBox="0 0 40 90" className="hb__clip-i">
    <path d="M12 70V24a9 9 0 0 1 18 0v46a14 14 0 0 1-28 0V30" stroke="#b8bcc2" strokeWidth="3.2" strokeLinecap="round" fill="none" />
    <path d="M12 70V24a9 9 0 0 1 18 0v46a14 14 0 0 1-28 0V30" stroke="#eef0f2" strokeWidth="1" strokeLinecap="round" fill="none" opacity=".8" />
  </svg>
);

export function Deco() {
  return (
    <div className="hb__deco" aria-hidden>
      <div className="hb__d hb__sun" style={{ "--k": 10 } as React.CSSProperties} />
      <div className="hb__d hb__hillwrap" style={{ "--k": 6 } as React.CSSProperties}>
        <Hills />
      </div>
      <div className="hb__d hb__scrap hb__scrap--g" style={{ "--k": 22, "--r": "-13deg" } as React.CSSProperties} />
      <div className="hb__d hb__scrap hb__scrap--o" style={{ "--k": 26, "--r": "9deg" } as React.CSSProperties} />
      <div className="hb__d hb__clipw hb__clipw--1" style={{ "--k": 24, "--r": "28deg" } as React.CSSProperties}>
        <Clip />
      </div>
      <div className="hb__d hb__clipw hb__clipw--2" style={{ "--k": 20, "--r": "-18deg" } as React.CSSProperties}>
        <Clip />
      </div>
      <div className="hb__d hb__ruler" style={{ "--k": 16, "--r": "-1.4deg" } as React.CSSProperties} />
      <div className="hb__d hb__pencilw" style={{ "--k": 30, "--r": "-21deg" } as React.CSSProperties}>
        <Pencil />
      </div>
      <div className="hb__d hb__sprigw" style={{ "--k": 24, "--r": "14deg" } as React.CSSProperties}>
        <Sprig />
      </div>
    </div>
  );
}
