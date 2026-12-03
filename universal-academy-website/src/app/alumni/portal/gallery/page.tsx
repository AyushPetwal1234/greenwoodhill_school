import Image from "next/image";
import type { Metadata } from "next";
import { SCHOOL_MEMORIES } from "@/content/alumni";
import { img, video } from "@/content/media";
import Icon from "@/components/alumni/icons";
import { PageHead } from "@/components/alumni/portal/ui";
import { requireUser } from "@/lib/alumni/auth";
import { getData } from "@/lib/alumni/store";
import { fmtDate, spanStyle } from "@/lib/alumni/util";

export const metadata: Metadata = { title: "Gallery" };

export default async function GalleryPage() {
  const [, { events }] = await Promise.all([requireUser(), getData()]);
  const past = events.filter((e) => e.past).reverse();

  return (
    <div className="al-page">
      <PageHead eyebrow="Gallery" title={<>Reunions & <em>memories</em></>} lede="Reunion photos and videos are added after each event. School memories are real photographs from the school’s own collection, with their real captions." />

      <section className="al-psec" aria-labelledby="g-reunions">
        <h2 id="g-reunions" className="al-h2s">
          Reunion photos & videos
        </h2>
        <div className="al-gridwrap">
          <div className="al-grid">
            {past.map((e, i) => (
              <article key={e.id} className="al-galev al-glass" style={spanStyle(i, past.length, [1, 2, 2, 2])}>
                <div className="al-galev__grid" aria-hidden>
                  {Array.from({ length: 6 }, (_, k) => (
                    <span key={k}>{k === 0 ? "Photos after the event" : k === 4 ? <Icon name="play" size={22} /> : null}</span>
                  ))}
                </div>
                <h3>{e.title}</h3>
                <p className="al-mono al-dim">
                  {fmtDate(e.date)} · {e.venue}
                </p>
                <p className="al-note">The school’s photographer uploads the album and a highlights film here after each gathering. Placeholders shown in the demo.</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="al-psec" aria-labelledby="g-film">
        <h2 id="g-film" className="al-h2s">
          School memories · film
        </h2>
        <figure className="al-film al-glass">
          <video src={video.campus} controls preload="none" poster={img("film-campus").src} playsInline>
            The school’s campus film.
          </video>
          <figcaption className="al-dim">The school’s own campus film, from its current website.</figcaption>
        </figure>
      </section>

      <section className="al-psec" aria-labelledby="g-mem">
        <h2 id="g-mem" className="al-h2s">
          School memories · photographs
        </h2>
        <ul className="al-mem al-mem--full">
          {SCHOOL_MEMORIES.map((k, i) => {
            const m = img(k);
            return (
              <li key={k} className="al-mem__item">
                <Image src={m.src} alt={m.alt} width={m.width} height={m.height} loading={i < 2 ? "eager" : "lazy"} sizes="(min-width: 1280px) 25vw, (min-width: 560px) 50vw, 100vw" />
                <span className="al-mem__cap">{m.alt}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
