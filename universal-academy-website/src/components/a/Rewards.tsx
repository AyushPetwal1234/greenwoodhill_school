"use client";

import Image from "next/image";
import clsx from "clsx";
import { useCallback, useRef, useState } from "react";
import { rewards } from "@/content/school";
import { img } from "@/content/media";
import Placeholder from "@/components/shared/Placeholder";
import { gsap, useGSAP } from "@/lib/gsap";
import Modal from "./Modal";
import { Label } from "./ui";

type Reward = (typeof rewards)[number];

/**
 * The front-office wall. On desktop the wall starts turned away in perspective, swings to face you as you
 * scroll, then you walk along it past each framed honour under its picture light.
 */
export default function Rewards() {
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<Reward | null>(null);
  const close = useCallback(() => setOpen(null), []);

  useGSAP(
    () => {
      const root = ref.current!;
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const wall = root.querySelector<HTMLElement>(".a-wall__wall")!;
        const room = root.querySelector<HTMLElement>(".a-wall__room")!;
        root.classList.add("is-pinned");
        const pan = () => Math.max(0, wall.scrollWidth - room.clientWidth + 80);
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: root, start: "top top", end: () => "+=" + (pan() + window.innerHeight * 0.9), pin: true, scrub: 0.9, invalidateOnRefresh: true },
        });
        tl.fromTo(wall, { rotateY: -32, x: () => room.clientWidth * 0.18, z: -260 }, { rotateY: 0, x: 0, z: 0, duration: 0.9 })
          .fromTo(".a-wall__floor", { rotateX: 80, opacity: 0.35 }, { rotateX: 74, opacity: 1, duration: 0.9 }, 0)
          .to(wall, { x: () => -pan(), duration: 2.4 })
          .to(".a-wall__floor-lines", { backgroundPositionX: () => -pan() * 0.6, duration: 2.4 }, "<");
        // lamps switch on, one after another, with a tiny flicker
        gsap.utils.toArray<HTMLElement>(".a-frame__beam", root).forEach((b, i) => {
          gsap.fromTo(b, { opacity: 0 }, { keyframes: [{ opacity: 0.6, duration: 0.05 }, { opacity: 0.15, duration: 0.06 }, { opacity: 1, duration: 0.35 }], delay: 0.25 + i * 0.18, scrollTrigger: { trigger: root, start: "top 40%" } });
        });
        return () => root.classList.remove("is-pinned");
      });
      mm.add("(max-width: 1023px), (prefers-reduced-motion: reduce)", () => {
        gsap.set(".a-frame__beam", { opacity: 1 });
      });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className="a-wall" data-a-theme="light" aria-labelledby="a-wall-h">
      <div className="a-wall__room">
        <div className="a-wall__floor" aria-hidden>
          <div className="a-wall__floor-lines" />
        </div>
        <div className="a-wall__wall">
          <div className="a-wall__sign">
            <Label n="08">Rewards &amp; recognitions</Label>
            <h2 id="a-wall-h" className="a-h2">
              On the wall of the <em>front office.</em>
            </h2>
            <p className="a-wall__lede">Honours for the school, its leaders and its students. Select a frame to look closer.</p>
            <p className="a-mono a-wall__hint" aria-hidden>
              <span>→</span> Walk along the wall
            </p>
          </div>

          {rewards.map((r, i) => {
            const m = r.image ? img(r.image) : null;
            const tall = m ? m.height > m.width : true;
            return (
              <figure key={r.title} className={clsx("a-frame", tall ? "is-tall" : "is-wide", i % 2 && "is-low")}>
                <span className="a-frame__lamp" aria-hidden />
                <span className="a-frame__beam" aria-hidden />
                <button type="button" className="a-frame__body" onClick={() => setOpen(r)} aria-label={`Look closer: ${r.title}`}>
                  <span className="a-frame__mat">
                    {m ? (
                      <span className="a-frame__img">
                        <Image src={m.src} alt={m.alt} fill sizes="(max-width: 1023px) 70vw, 26vw" loading="eager" />
                      </span>
                    ) : (
                      <span className="a-frame__type">
                        <span className="a-mono">Award</span>
                        <b>{r.title}</b>
                        <i>Photo of the certificate to come</i>
                      </span>
                    )}
                    <span className="a-frame__glass" aria-hidden />
                  </span>
                </button>
                <figcaption className="a-frame__plaque">
                  <b>{r.title}</b>
                  <span>{r.by}</span>
                  <span className="a-frame__to">{r.to}</span>
                  <Placeholder status={r.status} className="a-frame__badge" />
                </figcaption>
              </figure>
            );
          })}

          <div className="a-wall__end">
            <p className="a-wall__end-t">
              Space on the wall <em>for what comes next.</em>
            </p>
          </div>
        </div>
      </div>

      <Modal open={!!open} onClose={close} label={open?.title ?? "Award"} className="a-lightbox">
        {open && (
          <figure className="a-lightbox__fig">
            {open.image ? (
              <div className="a-lightbox__img">
                <Image src={img(open.image).src} alt={img(open.image).alt} fill sizes="90vw" />
              </div>
            ) : (
              <div className="a-lightbox__img a-frame__type is-big">
                <b>{open.title}</b>
              </div>
            )}
            <figcaption>
              <span className="a-mono">{open.by}</span> {open.title} · {open.to}
            </figcaption>
          </figure>
        )}
      </Modal>
    </section>
  );
}
