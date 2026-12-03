"use client";

import clsx from "clsx";
import { useForms } from "@/components/shared/forms/FormsProvider";
import type { FormKind } from "@/components/shared/forms/config";

/** Chunky pill button/link with the squash-on-hover inner. */
export function Btn({
  href,
  form,
  onClick,
  variant = "chalk",
  size,
  children,
  className,
  magnetic = true,
  ...rest
}: {
  href?: string;
  /** Opens the shared form modal instead of navigating. */
  form?: FormKind;
  onClick?: () => void;
  variant?: "chalk" | "orange" | "sun" | "green" | "ink";
  size?: "sm";
  children: React.ReactNode;
  className?: string;
  magnetic?: boolean;
} & Record<`data-${string}` | `aria-${string}`, string | undefined>) {
  const forms = useForms();
  const cls = clsx("b-btn", variant !== "chalk" && `b-btn--${variant}`, size === "sm" && "b-btn--sm", className);
  const inner = <span className="b-btn-in">{children}</span>;
  const still = magnetic ? undefined : "";
  const el = form ? (
    <button type="button" onClick={() => forms.open(form)} className={cls} aria-haspopup="dialog" data-still={still} {...rest}>
      {inner}
    </button>
  ) : href ? (
    <a href={href} className={cls} data-still={still} {...rest}>
      {inner}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={cls} data-still={still} {...rest}>
      {inner}
    </button>
  );
  // Magnetism comes from the shared cursor engine (see MAGNETIC in page.tsx); data-still opts out.
  return el;
}
