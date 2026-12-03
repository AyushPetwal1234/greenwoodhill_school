"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import Placeholder from "@/components/shared/Placeholder";
import type { Leader } from "@/content/school";
import { img } from "@/content/media";
import { IArrowR } from "./icons";

/** "From the …'s desk" cards; each opens the full message in a native modal dialog. */
export default function DeskCards({ desks }: { desks: Leader[] }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<Leader | null>(null);

  const show = (d: Leader) => {
    setOpen(d);
    dlg.current?.showModal();
    document.documentElement.classList.add("b-desk-open");
  };
  const hide = () => dlg.current?.close();

  return (
    <>
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {desks.map((d) => {
          const m = img(d.image);
          return (
            <button key={d.id} type="button" className="b-desk text-left" data-reveal="pop" aria-haspopup="dialog" onClick={() => show(d)}>
              <span className="relative size-[68px] flex-none overflow-hidden rounded-[18px] border-2 border-[var(--ink)]">
                <Image src={m.src} alt={m.alt} fill sizes="68px" className="object-cover object-top" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="b-mono block text-[11px] uppercase tracking-[0.12em] opacity-70">From the {d.role}&apos;s desk</span>
                <span className="b-display mt-1 block text-[20px] leading-[1.05]">{d.name}</span>
                <Placeholder status={d.status} className="mt-2" />
              </span>
              <IArrowR size={20} className="flex-none" />
            </button>
          );
        })}
      </div>

      <dialog
        ref={dlg}
        className="b-deskdlg"
        aria-labelledby="b-deskdlg-title"
        data-lenis-prevent
        onClose={() => document.documentElement.classList.remove("b-desk-open")}
        onClick={(e) => e.target === e.currentTarget && hide()}
      >
        {open && (
          <div className="b-deskdlg__in">
            <div className="b-deskdlg__img">
              <Image src={img(open.image).src} alt={img(open.image).alt} fill sizes="(max-width: 760px) 40vw, 260px" className="object-cover object-top" />
            </div>
            <div className="b-deskdlg__txt">
              <p className="b-mono text-[12px] uppercase tracking-[0.12em] opacity-70">From the {open.role}&apos;s desk</p>
              <h3 id="b-deskdlg-title" className="b-display mt-2 text-[clamp(26px,3vw,36px)] leading-[1.05]">
                {open.name}
              </h3>
              <Placeholder status={open.status} label="Portrait to confirm" className="mt-3" />
              {open.message.length > 0 ? (
                <blockquote className="b-deskdlg__q">&ldquo;{open.quote}&rdquo;</blockquote>
              ) : (
                <p className="b-deskdlg__p opacity-70">{open.quote}</p>
              )}
              {open.message.map((p, i) => (
                <p key={i} className="b-deskdlg__p">
                  {p}
                </p>
              ))}
            </div>
            <button type="button" className="b-deskdlg__x" onClick={hide} aria-label="Close message">
              ×
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
