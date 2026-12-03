import Image from "next/image";
import { brand } from "@/content/media";
import { school } from "@/content/school";
import { THEMES, type Theme } from "./themes";
import { contour } from "./geo";

const FEATURES = ["Today's timetable", "Homework and due dates", "Attendance register", "Exam date sheets", "Marks and report card", "Circulars and downloads"];

/** The welcome panel beside the sign-in form. Same words, a different picture per direction. */
export default function Aside({ theme }: { theme: Theme }) {
  const c = THEMES[theme];
  return (
    <section className="sp-aside" aria-labelledby="sp-aside-title">
      {theme === "a" && (
        <svg className="sp-aside__topo" viewBox="0 0 600 600" aria-hidden preserveAspectRatio="xMidYMid slice">
          {Array.from({ length: 11 }, (_, i) => (
            <path key={i} pathLength={100} d={contour(430, 470, 40 + i * 34, 6 + i * 1.6, i * 0.9)} />
          ))}
          {Array.from({ length: 5 }, (_, i) => (
            <path key={`b${i}`} pathLength={100} d={contour(80, 90, 30 + i * 30, 5 + i, i * 1.3 + 2)} />
          ))}
        </svg>
      )}
      {theme === "c" && (
        <div className="sp-aside__seal" aria-hidden>
          <Image src={brand.crest.src} width={brand.crest.width} height={brand.crest.height} alt="" sizes="120px" />
        </div>
      )}
      <div className="sp-aside__text">
        <p className="sp-kicker sp-aside__kicker">
          {theme === "c" && (
            <span className="sp-kicker__hi" lang="hi">
              विद्यार्थी पोर्टल
            </span>
          )}
          {c.signInKicker}
        </p>
        <h1 id="sp-aside-title" className="sp-aside__title">
          {c.signInTitle[0]} <em>{c.signInTitle[1]}</em>
        </h1>
        <p className="sp-aside__lede">{c.signInLede}</p>
        <ul className="sp-aside__list">
          {FEATURES.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </div>
      {theme === "b" && (
        <div className="sp-stickers" aria-hidden>
          <span className="sp-sticker sp-sticker--sun">
            <b>3 of 6</b> homework done
          </span>
          <span className="sp-sticker sp-sticker--mint">
            Next up <b>Maths · 10:55</b>
          </span>
          <span className="sp-sticker sp-sticker--round">{school.short}</span>
          <span className="sp-sticker sp-sticker--peach">
            <b>94%</b> attendance
          </span>
        </div>
      )}
      <p className="sp-aside__foot">
        {school.fullName} · {school.boardExams} ({school.board})
      </p>
    </section>
  );
}
