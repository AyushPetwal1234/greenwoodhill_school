import Image from "next/image";
import { brand } from "@/content/media";
import { school } from "@/content/school";
import { contour } from "@/components/student/geo";
import type { Theme } from "@/components/student/themes";
import { TTHEMES } from "./themes";

const FEATURES = ["Register in one tap", "Homework straight to pupils", "Marks with live class charts", "Materials and assignments", "Quizzes, auto-marked", "Gradebook and insights"];

/** The welcome panel beside the staff sign-in (same classes as the student portal's). */
export default function TeacherAside({ theme }: { theme: Theme }) {
  const c = TTHEMES[theme];
  return (
    <section className="sp-aside" aria-labelledby="sp-aside-title">
      {theme === "a" && (
        <svg className="sp-aside__topo" viewBox="0 0 600 600" aria-hidden preserveAspectRatio="xMidYMid slice">
          {Array.from({ length: 11 }, (_, i) => (
            <path key={i} pathLength={100} d={contour(150, 480, 40 + i * 34, 6 + i * 1.6, i * 0.7 + 1)} />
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
              शिक्षक पोर्टल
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
            <b>31 of 32</b> here today
          </span>
          <span className="sp-sticker sp-sticker--mint">
            Next up <b>X-B · 10:55</b>
          </span>
          <span className="sp-sticker sp-sticker--round">{school.short}</span>
          <span className="sp-sticker sp-sticker--peach">
            <b>6</b> to mark
          </span>
        </div>
      )}
      <p className="sp-aside__foot">
        {school.fullName} · {school.boardExams} ({school.board})
      </p>
    </section>
  );
}
