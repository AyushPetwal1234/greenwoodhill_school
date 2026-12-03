"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Creds from "../shared/Creds";
import Ctas from "../shared/Ctas";
import Headline from "../shared/Headline";
import { useHero } from "../shared/useHero";
import { brandV2 } from "@/content/brand";
import { video } from "@/content/media";
import "./e1.css";

/** E1 · Campus Film. The school's own film runs full bleed; a green curtain with the logo splits open on arrival. */
export default function Hero() {
  const root = useHero<HTMLElement>();
  const vid = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = vid.current;
    if (!v) return;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || nav.connection?.saveData) return;
    // Only the title-free stretch of the film (8 s to 15.6 s: the buildings), faded out and back in on each loop.
    const A = 8;
    const B = 15.6;
    const onMeta = () => {
      v.currentTime = A;
    };
    const onTime = () => {
      if (v.currentTime >= B - 0.6) setPlaying(false);
      if (v.currentTime >= B) v.currentTime = A;
    };
    v.addEventListener("loadedmetadata", onMeta);
    v.addEventListener("timeupdate", onTime);
    v.src = video.campus;
    v.play().catch(() => {});
    return () => {
      v.removeEventListener("loadedmetadata", onMeta);
      v.removeEventListener("timeupdate", onTime);
    };
  }, []);

  const s = brandV2.size.stacked;
  return (
    <section ref={root} className="mk e1" aria-label="Greenwood Hills School, Dehradun">
      <div className="e1__media">
        <Image src="/media/film-campus.jpg" alt="The Greenwood Hills School buildings and lawn below the forested Shivalik hills" fill priority sizes="100vw" className="e1__poster" />
        <video ref={vid} className="e1__video" data-on={playing ? "" : undefined} muted playsInline preload="none" aria-hidden="true" onPlaying={() => setPlaying(true)} />
      </div>
      <div className="e1__shade" />

      <div className="e1__body">
        <p className="mk-eyebrow e1__eyebrow" data-in>
          <span>CISCE · Playgroup to Class XII</span> <span>Mothrowala, Dehradun</span>
        </p>
        <div className="e1__lower">
          <Headline />
          <Ctas tone="dark" className="e1__ctas" />
          <Creds className="e1__creds" />
        </div>
      </div>

      <div className="mk-curtain e1__curtain" aria-hidden="true">
        <i className="e1__half e1__half--t" />
        <i className="e1__half e1__half--b" />
        <Image className="e1__logo" src={brandV2.logo.stackedLight} alt="" width={s.width} height={s.height} unoptimized priority />
      </div>
    </section>
  );
}
