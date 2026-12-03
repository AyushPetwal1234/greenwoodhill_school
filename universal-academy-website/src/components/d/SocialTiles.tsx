import Image from "next/image";
import { school } from "@/content/school";
import { img } from "@/content/media";
import Placeholder from "@/components/shared/Placeholder";
import Reveal from "./Reveal";
import Icon from "./icons";

const META = {
  Facebook: { icon: "fb", photo: "kg-class-wide", c: "#1877f2" },
  Instagram: { icon: "ig", photo: "dance-solo", c: "#dd2a7b" },
  YouTube: { icon: "yt", photo: "students-assembly", c: "#e62117" },
  LinkedIn: { icon: "ln", photo: "class-primary", c: "#0a66c2" },
} as const;

/** Four equal tiles: a school photo, the platform's colour as a wash, the handle on top. */
export default function SocialTiles() {
  return (
    <ul className="d-social-tiles">
      {school.social.map((s, i) => {
        const m = META[s.name as keyof typeof META];
        const photo = img(m.photo);
        const inner = (
          <>
            <Image src={photo.src} alt="" fill sizes="(max-width: 639px) 46vw, 25vw" />
            <span className="d-st__wash" aria-hidden />
            <span className="d-st__ic"><Icon name={m.icon} size={26} /></span>
            <span className="d-st__t">
              <b>{s.name}</b>
              <small>{s.href ? s.handle : <>Link to come <Placeholder status="placeholder" className="d-tag" /></>}</small>
            </span>
            {s.href && <Icon name="arrowUR" size={20} className="d-st__go" />}
          </>
        );
        return (
          <Reveal as="li" key={s.name} delay={i * 70} style={{ ["--c" as string]: m.c }}>
            {s.href ? (
              <a href={s.href} target="_blank" rel="noopener noreferrer" className="d-st">{inner}</a>
            ) : (
              <div className="d-st is-off">{inner}</div>
            )}
          </Reveal>
        );
      })}
    </ul>
  );
}
