"use client";

import Image from "next/image";
import Creds from "../shared/Creds";
import Ctas from "../shared/Ctas";
import Headline from "../shared/Headline";
import { useHero } from "../shared/useHero";
import "./e3.css";

type Shot = { src: string; alt: string };
const LEFT: Shot[] = [
  { src: "/media/campus-grounds.jpg", alt: "A cricket match on the 60,000 sq ft school ground" },
  { src: "/media/class-writing.jpg", alt: "Students at work in a bright classroom" },
  { src: "/media/stage-wide.jpg", alt: "Students in costume on the Greenwood Hills School stage" },
  { src: "/media/sport-basketball.jpg", alt: "Basketball practice on the school court beside the classroom blocks" },
];
const RIGHT: Shot[] = [
  { src: "/media/library.jpg", alt: "The school library: shelves of books and long reading tables" },
  { src: "/media/students-assembly.jpg", alt: "The whole school in red at morning assembly on the field" },
  { src: "/media/smartclass.jpg", alt: "Students build circuits with their teacher in the physics lab" },
  { src: "/media/kg-room.jpg", alt: "The colourful activity room for the youngest learners" },
];

function Rail({ shots, side }: { shots: Shot[]; side: "l" | "r" }) {
  return (
    <div className={`e3__rail e3__rail--${side}`} data-in>
      <div className="e3__track">
        {[...shots, ...shots].map((s, i) => (
          <div className="e3__shot" key={i} aria-hidden={i >= shots.length ? true : undefined}>
            <Image src={s.src} alt={i >= shots.length ? "" : s.alt} fill sizes="(max-width: 860px) 60vw, 24vw" priority={i < 2} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** E3 · Drift. Deep green, centred headline, two rails of school photographs drifting in opposite directions. */
export default function Hero() {
  const root = useHero<HTMLElement>();
  return (
    <section ref={root} className="mk e3" aria-label="Greenwood Hills School, Dehradun">
      <Rail shots={LEFT} side="l" />
      <div className="e3__core">
        <p className="mk-eyebrow e3__eyebrow" data-in>
          <span>CISCE · Playgroup to Class XII</span> <span>Since 2013</span>
        </p>
        <div className="e3__mid">
          <Headline />
          <i className="e3__rule" data-in aria-hidden="true" />
        </div>
        <div className="e3__low">
          <Ctas tone="dark" className="e3__ctas" />
          <Creds className="e3__creds" />
        </div>
      </div>
      <Rail shots={RIGHT} side="r" />
    </section>
  );
}
