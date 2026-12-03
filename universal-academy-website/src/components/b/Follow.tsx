"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import Placeholder from "@/components/shared/Placeholder";
import { school } from "@/content/school";
import { img, video } from "@/content/media";
import { prefersReducedMotion } from "@/lib/gsap";
import { useReveal } from "./Reveal";
import { IFacebook, IInstagram, ILinkedIn, IYouTube, IArrowUR } from "./icons";

const LOOK: Record<string, { c: string; fg?: string; Icon: typeof IFacebook; verb: string }> = {
  Facebook: { c: "var(--mist)", fg: "#1f5fae", Icon: IFacebook, verb: "Like" },
  Instagram: { c: "var(--sand)", fg: "#b4472a", Icon: IInstagram, verb: "Follow" },
  YouTube: { c: "#fde7e2", fg: "#d0342c", Icon: IYouTube, verb: "Subscribe" },
  LinkedIn: { c: "var(--sage)", fg: "var(--green-d)", Icon: ILinkedIn, verb: "Connect" },
};

export default function Follow() {
  const root = useRef<HTMLElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  useReveal(root);

  useEffect(() => {
    const v = vid.current;
    if (!v || prefersReducedMotion()) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (!v.src) v.src = video.vertical;
          v.play().catch(() => {});
        } else v.pause();
      },
      { rootMargin: "150px 0px" },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  const poster = img("stage-orange");
  /** The phone shows the first live video channel (Instagram once it is up, else YouTube). */
  const reel = school.social.find((s) => s.name === "Instagram" && s.href) ?? school.social.find((s) => s.name === "YouTube" && s.href) ?? school.social[0];

  return (
    <section ref={root} id="follow" className="b-section b-section--panel" aria-labelledby="b-follow-title">
      <div className="b-panel b-grain g-sun py-[clamp(56px,7vw,150px)]">
        <div className="b-mesh" data-drift aria-hidden style={{ "--m1": "rgba(255,255,255,.7)", "--m2": "rgba(223,233,226,.6)" } as React.CSSProperties} />
        <div className="b-wrap grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-[clamp(40px,5vw,96px)]">
          <div className="@container min-w-0">
            <p className="b-eyebrow" data-reveal="up">
              Follow us · stay connected
            </p>
            <h2 id="b-follow-title" className="b-h2 mt-4" data-split>
              Catch every episode.
            </h2>
            <p className="b-lead mt-4 max-w-[44ch]" data-reveal="up">
              The weekly film, sports day in real time, stage nights and notices. Pick your channel.
            </p>
            <ul className="mt-8 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 @3xl:grid-cols-4">
              {school.social.map((s) => {
                const l = LOOK[s.name];
                const placeholder = "status" in s && s.status;
                const inner = (
                  <>
                    <span className="soc-ico">
                      <l.Icon size={22} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="b-display block text-[17px] leading-tight">{l.verb}</span>
                      {placeholder ? (
                        <Placeholder status={placeholder} label="Soon" className="mt-1" />
                      ) : (
                        <>
                          <span className="mt-0.5 block text-[13px] font-medium text-[var(--ink)]">{s.name}</span>
                          <span className="block break-all text-[12px] leading-snug text-[var(--muted)]">{s.handle}</span>
                        </>
                      )}
                    </span>
                    {!placeholder && <IArrowUR size={18} className="flex-none text-[var(--green)]" />}
                  </>
                );
                return (
                  <li key={s.name} data-reveal="pop">
                    {s.href ? (
                      <a
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="soc"
                        style={{ "--c": l.c, "--fg": l.fg } as React.CSSProperties}
                        aria-label={`${s.name}: ${s.handle} (opens in a new tab)`}
                      >
                        {inner}
                      </a>
                    ) : (
                      <span className="soc" style={{ "--c": l.c, "--fg": l.fg } as React.CSSProperties} aria-label={`${s.name}: link to come from the school`}>
                        {inner}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="flex justify-center" data-reveal="pop">
            <div className="relative">
              <div className="phone">
                <Image src={poster.src} alt="" fill sizes="300px" className="object-cover" />
                <video ref={vid} muted loop playsInline preload="none" aria-label="A clip from the school's achievements reel" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-5 text-white">
                  <p className="b-mono break-all text-[11px] uppercase leading-snug tracking-[0.12em]">{reel.handle}</p>
                  <p className="b-display mt-1.5 text-[19px] leading-tight">Reels from the week</p>
                </div>
              </div>
              <span className="b-mono absolute -left-6 top-8 rounded-full bg-white px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] text-[var(--green-d)] shadow-[0_10px_24px_-12px_rgba(19,38,29,.4)]">
                New every week
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
