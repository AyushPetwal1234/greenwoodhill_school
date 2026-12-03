"use client";

import clsx from "clsx";
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { useLenis } from "@/components/shared/SmoothScroll";
import Icon from "./Icons";

const EASE = [0.16, 1, 0.3, 1] as const;
const noop = () => () => {};

/** Accessible overlay used by the leaders' desks, the film player, the 60-second week and the gallery. */
export default function Modal({
  open,
  onClose,
  label,
  children,
  className,
  tone = "dark",
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  className?: string;
  tone?: "dark" | "light";
}) {
  const lenis = useLenis();
  const closeRef = useRef<HTMLButtonElement>(null);
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    const prev = document.activeElement as HTMLElement | null;
    const id = window.setTimeout(() => closeRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      lenis?.start();
      prev?.focus?.();
    };
  }, [open, onClose, lenis]);

  if (!mounted) return null;
  const host = document.querySelector(".dir-a") ?? document.body;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className={clsx("a-modal", `a-modal--${tone}`, className)}
          role="dialog"
          aria-modal="true"
          aria-label={label}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: EASE }}
          data-lenis-prevent
        >
          <button type="button" className="a-modal__scrim" aria-label="Close" tabIndex={-1} onClick={onClose} />
          <motion.div
            className="a-modal__body"
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.8, ease: EASE }}
          >
            {children}
          </motion.div>
          <button ref={closeRef} type="button" className="a-modal__close" onClick={onClose} aria-label="Close">
            <Icon name="close" size={20} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>,
    host,
  );
}
