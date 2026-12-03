"use client";

import SlotImage from "@/components/r2/SlotImage";
import { useId, useMemo, useRef, useState } from "react";
import { useCms } from "@/components/cms/CmsProvider";
import { houses, rewards, voiceCategories, voices, voicesNote, type VoiceCategory, type VoicePost } from "@/content/r2/voices";
import Tag from "./Tag";
import { Chevron, Clap, Crown, Pen, Check, Shield } from "./icons";
import { useReducedMotion, useStored } from "./hooks";
import "./r2.css";

const MAX_CLAPS = 10;
const catIndex = (c: VoiceCategory) => voiceCategories.findIndex((x) => x.id === c);
const houseColor = (name: string) => houses.find((h) => h.name === name)?.color;
type Writer = { month: string; author: string; house: string; reason: string; picked: string; postId?: string };
const fmt = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

function Clapper({ post }: { post: VoicePost }) {
  const reduced = useReducedMotion();
  const [mine, setMine] = useStored<Record<string, number>>("ghs-r2-claps", {});
  const [burst, setBurst] = useState(0);
  const n = mine[post.id] ?? 0;
  const total = post.claps + n;
  const full = n >= MAX_CLAPS;
  const sparks = useMemo(() => Array.from({ length: 10 }, (_, i) => ({ a: (i / 10) * 360 + (i % 2 ? 8 : -8), d: 26 + (i % 3) * 8, s: 0.6 + (i % 4) * 0.18 })), []);
  return (
    <button
      type="button"
      className="r2-clap"
      data-on={n > 0 ? "" : undefined}
      aria-label={`Clap for ${post.title}. ${total} claps${n ? `, ${n} from you` : ""}`}
      onClick={() => {
        if (full) return;
        setMine((m) => ({ ...m, [post.id]: (m[post.id] ?? 0) + 1 }));
        setBurst((b) => b + 1);
      }}
    >
      <span className="r2-clap-ico" key={`i${burst}`} data-pop={burst ? "" : undefined}><Clap size={20} /></span>
      {!reduced && burst > 0 && (
        <span className="r2-burst" key={`b${burst}`} aria-hidden>
          {sparks.map((p, i) => <i key={i} style={{ ["--a" as string]: `${p.a}deg`, ["--d" as string]: `${p.d}px`, ["--s" as string]: p.s }} />)}
        </span>
      )}
      <b>{total}</b>
    </button>
  );
}

function Card({ post, big }: { post: VoicePost; big?: boolean }) {
  const [open, setOpen] = useState(false);
  const idx = Math.max(0, catIndex(post.category));
  const cat = voiceCategories[idx]?.label;
  return (
    <article className={`r2-vc${big ? " r2-vc--big" : ""}`} style={{ ["--cat" as string]: `var(--r2-cat-${(idx % 5) + 1}, var(--r2-route-${(idx % 5) + 1}, #007046))` }}>
      <header className="r2-vc-top">
        <span className="r2-vc-cat">{cat}</span>
        <span className="r2-muted r2-vc-date">{fmt(post.date)} · {post.readingMinutes} min read</span>
      </header>
      <h4 className="r2-vc-title">{post.title}</h4>
      <p className="r2-vc-excerpt" data-open={open ? "" : undefined}>{post.excerpt}</p>
      <button type="button" className="r2-link r2-vc-more" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? "Show less" : "Read more"} <Chevron size={16} />
      </button>
      <footer className="r2-vc-foot">
        <span className="r2-vc-by">
          <i className="r2-vc-house" style={{ ["--hs" as string]: houseColor(post.house) }} aria-hidden />
          <span><b>{post.author}</b><span className="r2-muted"> · {post.house} house</span></span>
        </span>
        <Clapper post={post} />
      </footer>
      <p className="r2-vc-ok"><Check size={14} /> Approved by {post.approvedBy.role.toLowerCase()}</p>
    </article>
  );
}

/** `posts` and `writer` are optional: they default to the live school content when a CmsProvider is above, else the static samples. */
export default function VoicesFeed({ limit, posts, writer }: { limit?: number; posts?: VoicePost[]; writer?: Writer }) {
  const live = useCms()?.voices;
  const source = posts ?? live?.posts ?? voices;
  const uid = useId();
  const [cat, setCat] = useState<VoiceCategory | "all">("all");
  const [more, setMore] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const w: Writer = writer ?? live?.writer ?? rewards.writerOfTheMonth;
  const featured = source.find((v) => v.id === w.postId) ?? source.find((v) => v.title === w.reason) ?? source[0];
  const list = useMemo(() => {
    const all = [...source].sort((a, b) => b.date.localeCompare(a.date)).filter((p) => cat === "all" || p.category === cat);
    return all.slice(0, limit ?? all.length);
  }, [cat, limit, source]);
  const shown = more || limit ? list : list.slice(0, 4);

  return (
    <section className="r2 r2-mod r2-vf" data-r2="VoicesFeed" aria-labelledby={`${uid}-t`}>
      <div className="r2-vf-in">
        <header className="r2-head">
          <div className="r2-head-row">
            <p className="r2-eyebrow">Student voices</p>
            {source.some((p) => p.status !== "real") && <Tag status="sample" label="Sample posts" />}
          </div>
          <h3 className="r2-h3" id={`${uid}-t`}>Written by students. Read by everyone.</h3>
          <p className="r2-muted">Every post is checked by a teacher before it goes live. We show first name and class only.</p>
        </header>

        <div className="r2-vf-body">
        {featured && <article className="r2-wotm" data-img-slot="r2-writer-art" data-generated="true">
          <SlotImage slot="r2-writer-art" fill sizes="(max-width: 767px) 1600px, 2200px" loading="lazy" className="slot-art" />
          <div className="r2-wotm-badge"><Star2 /> <span>Writer of the month · {w.month}</span></div>
          <h4 className="r2-wotm-title">{featured.title}</h4>
          <p className="r2-wotm-by"><b>{w.author}</b> · {w.house} house · {w.picked}</p>
          <p className="r2-wotm-ex">{featured.excerpt.split(". ").slice(0, 2).join(". ").replace(/\.?$/, ".")}</p>
        </article>}

        <div className="r2-vf-main">
        <div className="r2-chips r2-vf-filter" role="group" aria-label="Filter posts by topic">
          <button type="button" className="r2-pill" aria-pressed={cat === "all"} onClick={() => { setCat("all"); }}>All</button>
          {voiceCategories.map((c) => (
            <button key={c.id} type="button" className="r2-pill" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</button>
          ))}
        </div>

        <div className="r2-vf-grid" ref={ref} key={cat} aria-live="polite">
          {list.length ? shown.map((p) => <Card key={p.id} post={p} />) : <p className="r2-muted">No posts here yet. Be the first to write one.</p>}
        </div>

        {shown.length < list.length && <button type="button" className="r2-btn r2-btn--ghost r2-vf-more" onClick={() => setMore(true)}>Show {list.length - shown.length} more posts</button>}
        </div>
        </div>

        <div className="r2-how">
          <h4 className="r2-h4">How to get published</h4>
          <ol className="r2-how-steps">
            <li><span className="r2-how-ico"><Pen size={22} /></span><b>Write</b><span className="r2-muted">Write your piece in the student portal.</span></li>
            <li><span className="r2-how-ico"><Shield size={22} /></span><b>Teacher approves</b><span className="r2-muted">Your class teacher reads it and approves.</span></li>
            <li><span className="r2-how-ico"><Crown size={22} /></span><b>Published</b><span className="r2-muted">It goes live, and your house earns {rewards.points.published} points.</span></li>
          </ol>
          <p className="r2-muted r2-how-note">{rewards.points.note} <Tag status={rewards.status} /></p>
        </div>
        <p className="r2-fine r2-muted">{voicesNote}</p>
      </div>
    </section>
  );
}

function Star2() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="m12 2.8 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 2.8Z" />
    </svg>
  );
}
