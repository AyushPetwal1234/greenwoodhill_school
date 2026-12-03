"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { video } from "@/content/media";
import Icon from "./icons";

const Ctx = createContext<{ open: () => void }>({ open: () => {} });
/** Open the school film from anywhere inside the Green Days layout. */
export const useFilm = () => useContext(Ctx);

/** The campus film in a native dialog: sound on, real controls, Escape to close. The file loads only when opened. */
export default function FilmProvider({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(false);
  const dlg = useRef<HTMLDialogElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const open = useCallback(() => setOn(true), []);
  const value = useMemo(() => ({ open }), [open]);

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (on && !d.open) {
      d.showModal();
      document.documentElement.style.overflow = "hidden";
      const v = vid.current;
      if (v) {
        v.src = video.campus;
        v.play().catch(() => {
          v.muted = true;
          v.play().catch(() => {});
        });
      }
    }
    if (!on && d.open) d.close();
  }, [on]);

  const close = () => {
    vid.current?.pause();
    document.documentElement.style.overflow = "";
    setOn(false);
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      <dialog ref={dlg} className="d-film" aria-label="Campus film" onClose={close} onClick={(e) => e.target === dlg.current && close()}>
        <div className="d-film__in">
          <video ref={vid} controls playsInline preload="none" className="d-film__v" />
          <button type="button" className="d-film__x" onClick={close} aria-label="Close the film">
            <Icon name="close" size={20} />
          </button>
        </div>
      </dialog>
    </Ctx.Provider>
  );
}
