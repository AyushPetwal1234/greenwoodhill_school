"use client";

import { useId, useRef } from "react";
import { useCms } from "@/components/cms/CmsProvider";
import { houses as staticHouses, rewards, type House } from "@/content/r2/voices";
import Tag from "./Tag";
import { Crown } from "./icons";
import { useCountUp, useInView } from "./hooks";
import "./r2.css";

const R = 44;
const C = 2 * Math.PI * R;

function Ring({ name, color, points, max, rank, seen, compact }: { name: string; color: string; points: number; max: number; rank: number; seen: boolean; compact?: boolean }) {
  const n = useCountUp(points, seen, { duration: 1500 + rank * 150 });
  const share = points / max;
  return (
    <li className="r2-hb-card" data-leader={rank === 0 ? "" : undefined} style={{ ["--hc-solid" as string]: `var(--r2-house-${rank + 1}, ${color})` }}>
      {rank === 0 && !compact && <span className="r2-hb-crown"><Crown size={20} /> Leading</span>}
      <div className="r2-hb-ring">
        <svg viewBox="0 0 100 100" aria-hidden>
          <circle cx="50" cy="50" r={R} className="r2-hb-track" />
          <circle cx="50" cy="50" r={R} className="r2-hb-arc" strokeDasharray={C} strokeDashoffset={seen ? C * (1 - share) : C} style={{ transitionDelay: `${rank * 120}ms` }} />
        </svg>
        <span className="r2-hb-num"><b>{n}</b><small>points</small></span>
      </div>
      <p className="r2-hb-name"><span className="r2-hb-rank">{rank + 1}</span>{name}{compact ? "" : " House"}{rank === 0 && compact ? <Crown size={16} className="r2-hb-mini-crown" /> : null}</p>
    </li>
  );
}

export default function HouseBoard({ houses, compact }: { houses?: House[]; compact?: boolean }) {
  const live = useCms()?.voices.houses;
  const uid = useId();
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref);
  const sorted = [...(houses ?? live ?? staticHouses)].sort((a, b) => b.points - a.points);
  const max = sorted[0].points;
  const p = rewards.points;
  if (compact)
    return (
      <section className="r2 r2-mod r2-hb r2-hb--compact" data-r2="HouseBoard" aria-labelledby={`${uid}-t`}>
        <div className="r2-hb-in" ref={ref}>
          <div className="r2-head-row">
            <p className="r2-eyebrow" id={`${uid}-t`}>House cup</p>
            <Tag status={rewards.status} label="Sample points" />
          </div>
          <ol className="r2-hb-grid">
            {sorted.map((h, i) => <Ring key={h.id} name={h.name} color={h.color} points={h.points} max={max} rank={i} seen={seen} compact />)}
          </ol>
          <p className="r2-muted r2-hb-line">
            <b>+{p.published}</b> published · <b>+{p.featured}</b> featured · <b>+{p.editorsPick}</b> editor&apos;s pick. {p.note}
          </p>
        </div>
      </section>
    );
  return (
    <section className="r2 r2-mod r2-hb" data-r2="HouseBoard" aria-labelledby={`${uid}-t`}>
      <div className="r2-hb-in" ref={ref}>
        <header className="r2-head">
          <div className="r2-head-row">
            <p className="r2-eyebrow">House points</p>
            <Tag status={rewards.status} label="Sample points" />
          </div>
          <h3 className="r2-h3" id={`${uid}-t`}>The house cup</h3>
          <p className="r2-muted">Every published post earns points for the writer&apos;s house.</p>
        </header>
        <ol className="r2-hb-grid">
          {sorted.map((h, i) => <Ring key={h.id} name={h.name} color={h.color} points={h.points} max={max} rank={i} seen={seen} />)}
        </ol>
        <div className="r2-hb-how">
          <h4 className="r2-h4">How points are earned</h4>
          <ul className="r2-hb-list">
            <li><b>+{p.published}</b><span>A post is approved and published</span></li>
            <li><b>+{p.featured}</b><span>Your post is featured on the home page</span></li>
            <li><b>+{p.editorsPick}</b><span>The teacher-editor picks it</span></li>
          </ul>
          <p className="r2-muted r2-hb-note">{p.note}</p>
        </div>
      </div>
    </section>
  );
}
