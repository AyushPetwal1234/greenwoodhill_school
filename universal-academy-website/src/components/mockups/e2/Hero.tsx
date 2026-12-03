"use client";

import Image from "next/image";
import Creds from "../shared/Creds";
import Ctas from "../shared/Ctas";
import Headline from "../shared/Headline";
import { useHero } from "../shared/useHero";
import "./e2.css";

/** Three real photographs, each named for what it shows. */
const PANELS = [
  { src: "/media/campus-main.jpg", alt: "The Greenwood Hills School buildings and lawn below the forested Shivalik hills", label: "The campus", pos: "22% 50%" },
  { src: "/media/class-writing.jpg", alt: "Students at work in a bright classroom", label: "The classroom", pos: "14% 50%" },
  { src: "/media/library.jpg", alt: "The school library: shelves of books and long reading tables", label: "The library", pos: "68% 50%" },
];

/** E2 · Triptych. Paper page, centred headline, and a full-width strip of three photographs that rise into place. */
export default function Hero() {
  const root = useHero<HTMLElement>();
  return (
    <section ref={root} className="mk e2" aria-label="Greenwood Hills School, Dehradun">
      <div className="e2__top">
        <p className="mk-eyebrow e2__eyebrow" data-in>
          <span>Greenwood Hills School</span> <span>Mothrowala, Dehradun</span>
        </p>
        <Headline />
        <Ctas tone="light" className="e2__ctas" />
      </div>

      <ul className="e2__strip">
        {PANELS.map((p, i) => (
          <li key={p.src} className="e2__panel" style={{ ["--i" as string]: i }}>
            <div className="e2__clip" data-in>
              <div className="e2__img">
                <Image src={p.src} alt={p.alt} fill priority sizes="(max-width: 860px) 100vw, 50vw" style={{ objectPosition: p.pos }} />
              </div>
              <span className="e2__cap">{p.label}</span>
            </div>
          </li>
        ))}
      </ul>

      <Creds className="e2__creds" />
    </section>
  );
}
