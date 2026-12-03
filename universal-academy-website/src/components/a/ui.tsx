"use client";

import clsx from "clsx";
import { Fragment, useRef, type ReactNode, type RefObject } from "react";
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import Icon from "./Icons";

/** Mono section label: "03 — This week at school" with a hairline. */
export function Label({ n, children, tone = "dark", className }: { n?: string; children: ReactNode; tone?: "dark" | "light"; className?: string }) {
  return (
    <p className={clsx("a-label", tone === "light" && "a-label--light", className)} data-rise>
      {n && <span className="a-label__n">{n}</span>}
      <span className="a-label__rule" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

type BtnProps = {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "glass" | "light" | "line";
  icon?: string;
  className?: string;
  ariaLabel?: string;
};

export function Btn({ children, href, onClick, variant = "ghost", icon = "arrow", className, ariaLabel }: BtnProps) {
  const cls = clsx("a-btn", `a-btn--${variant}`, className);
  const inner = (
    <>
      <span className="a-btn__t">{children}</span>
      {icon && (
        <span className="a-btn__i" aria-hidden>
          <Icon name={icon} size={16} />
        </span>
      )}
    </>
  );
  if (href)
    return (
      <a className={cls} href={href} aria-label={ariaLabel}>
        {inner}
      </a>
    );
  return (
    <button type="button" className={cls} onClick={onClick} aria-label={ariaLabel}>
      {inner}
    </button>
  );
}

/** Fades and lifts every [data-rise] element inside `scope` as it scrolls in. */
export function useRise(scope: RefObject<HTMLElement | null>, deps: unknown[] = []) {
  useGSAP(
    () => {
      if (prefersReducedMotion() || !scope.current) return;
      const els = gsap.utils.toArray<HTMLElement>("[data-rise]", scope.current);
      if (!els.length) return;
      gsap.set(els, { autoAlpha: 0, y: 34 });
      ScrollTrigger.batch(els, {
        start: "top 88%",
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, { autoAlpha: 1, y: 0, duration: 1.1, ease: "expo.out", stagger: 0.07, overwrite: true }),
      });
    },
    { scope, dependencies: deps },
  );
}

/**
 * Westbourne statement: big serif line whose words un-blur and rise one by one as it scrolls in.
 * Emphasis words are wrapped in <em> by passing `em` (indexes of words to italicise).
 */
export function Statement({
  text,
  em = [],
  className,
  as: Tag = "p",
  tone = "dark",
}: {
  text: string;
  em?: number[];
  className?: string;
  as?: "p" | "h2" | "h3";
  tone?: "dark" | "light";
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  useGSAP(
    () => {
      if (prefersReducedMotion() || !ref.current) return;
      const words = ref.current.querySelectorAll(".a-st-w");
      gsap.fromTo(
        words,
        { autoAlpha: 0.06, yPercent: 38, filter: "blur(6px)" },
        {
          autoAlpha: 1,
          yPercent: 0,
          filter: "blur(0px)",
          ease: "power3.out",
          stagger: 0.12,
          scrollTrigger: { trigger: ref.current, start: "top 85%", end: "bottom 55%", scrub: 0.8 },
        },
      );
    },
    { scope: ref },
  );
  const words = text.split(" ");
  return (
    <Tag ref={ref} className={clsx("a-statement", tone === "light" && "a-statement--light", className)}>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="a-st-w">{em.includes(i) ? <em>{w}</em> : w}</span>
          {i < words.length - 1 ? " " : ""}
        </Fragment>
      ))}
    </Tag>
  );
}

/** Faint vertical grid lines over a photo (Likova). */
export function GridLines({ cols = 4 }: { cols?: number }) {
  return <span className="a-gridlines" style={{ ["--cols" as string]: cols }} aria-hidden />;
}
