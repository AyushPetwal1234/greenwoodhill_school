import Image from "next/image";
import { FORMS, type FormKind } from "@/components/shared/forms/config";
import { EnquiryForm } from "@/components/r2";
import { img } from "@/content/media";
import { school } from "@/content/school";
import { IPhone, IWhats } from "./icons";
import { SectionHead } from "./Sections";

const digits = school.phones[0].replace(/\D/g, "");

/**
 * A form beside what happens next. Two balanced columns: the side panel stretches to the form's height, and its
 * photo takes whatever room the steps leave, so neither column is mostly empty.
 */
export default function FormSplit({ id, kicker, title, lede, kind, photo }: { id: string; kicker: string; title: string; lede: string; kind: "admission" | "visit" | "sports" | "transport"; photo: string }) {
  const next = FORMS[kind as FormKind].next;
  const m = img(photo);
  return (
    <section id={id} className="e-wrap" aria-labelledby={`${id}-h`}>
      <SectionHead kicker={kicker} title={title} id={`${id}-h`} lede={lede} />
      <div className="fsplit">
        <aside className="fsplit__side" data-r>
          <h3>What happens next</h3>
          <ol>
            {next.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ol>
          <div className="fsplit__call">
            <a className="e-btn e-btn--soft" href={`tel:+${digits}`}><IPhone size={18} /> Call</a>
            <a className="e-btn e-btn--soft" href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer"><IWhats size={18} /> WhatsApp</a>
          </div>
          <div className="fsplit__photo">
            <Image src={m.src} alt={m.alt} fill sizes="(max-width: 1023px) 92vw, 40vw" />
          </div>
        </aside>
        <div className="fsplit__form" data-r>
          <EnquiryForm kind={kind} />
        </div>
      </div>
    </section>
  );
}
