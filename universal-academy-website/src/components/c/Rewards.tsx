"use client";

import { useRef, useState } from "react";
import clsx from "clsx";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { rewards, school } from "@/content/school";
import Placeholder from "@/components/shared/Placeholder";
import { Label, Photo, hasPhoto } from "./ui";
import Lightbox, { type LightboxItem } from "./Lightbox";

/** Salon hang: frame sizes/offsets per reward, in order. */
const HANG = [
  { cls: "is-tall", drop: 0 },
  { cls: "is-wide", drop: 40 },
  { cls: "is-doc", drop: 10 },
  { cls: "is-mid", drop: 70 },
  { cls: "is-plate", drop: 24 },
];

/** Rewards & Recognitions: certificates in gold frames on a gallery wall. */
export default function Rewards() {
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<LightboxItem | null>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from(gsap.utils.toArray(".c-rw__head > *", root.current), {
        y: 30,
        autoAlpha: 0,
        stagger: 0.08,
        duration: 1.2,
        ease: "expo.out",
        scrollTrigger: { trigger: root.current, start: "top 70%", once: true },
      });
      gsap.from(".c-rw__rail", { scaleX: 0, duration: 1.8, ease: "power3.inOut", scrollTrigger: { trigger: root.current, start: "top 60%", once: true } });
      gsap.from(gsap.utils.toArray(".c-frame-item", root.current), {
        y: -60,
        rotate: (i) => (i % 2 ? 4 : -4),
        autoAlpha: 0,
        duration: 1.8,
        stagger: 0.12,
        ease: "elastic.out(1, 0.6)",
        scrollTrigger: { trigger: ".c-rw__wall", start: "top 75%", once: true },
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="c-rw c-tone--ivory" aria-label="Rewards and recognitions">
      <div className="c-rw__head">
        <Label hi="सम्मान" en="Rewards & Recognitions" tone="ink" />
        <h2 className="c-h2">
          On the <em>wall of honour</em>
        </h2>
        <p className="c-rw__lede">Awards, tournaments and the affiliation that stands behind every certificate we issue. Select a frame to look closer.</p>
      </div>
      <div className="c-rw__wall">
        <span className="c-rw__rail" aria-hidden />
        {rewards.map((r, i) => {
          const h = HANG[i % HANG.length];
          const to = (r as { to?: string }).to || school.name;
          const image = (r as { image?: string }).image;
          const pic = hasPhoto(image) ? image : undefined;
          return (
            <div key={`${r.title}-${i}`} className={clsx("c-frame-item", h.cls)} style={{ ["--drop" as string]: `${h.drop}px` }}>
              <span className="c-frame-item__wire" aria-hidden />
              <button
                type="button"
                className="c-frame-item__btn"
                data-cursor="Open"
                onClick={() => setOpen({ image: pic, title: r.title, lines: [r.by, to], status: r.status, label: "Rewards & Recognitions" })}
                aria-label={`${r.title}. View`}
              >
                <span className="c-frame-item__frame">
                  <span className="c-frame-item__mat">
                    {pic ? (
                      <span className="c-frame-item__pic">
                        <Photo k={pic} sizes="(min-width:1024px) 22vw, 60vw" />
                      </span>
                    ) : (
                      <span className="c-frame-item__cert">
                        <small>Awarded to {to}</small>
                        <strong>{r.title}</strong>
                        <small>{r.by}</small>
                      </span>
                    )}
                  </span>
                </span>
              </button>
              <p className="c-frame-item__plaque">
                <strong>{r.title}</strong>
                <span>{r.by}</span>
                <Placeholder status={r.status} />
              </p>
            </div>
          );
        })}
      </div>
      {open && <Lightbox item={open} onClose={() => setOpen(null)} />}
    </section>
  );
}
