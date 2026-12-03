import clsx from "clsx";
import type { Status } from "@/content/school";

const LABEL: Record<Exclude<Status, "real">, string> = {
  placeholder: "Placeholder",
  sample: "Sample",
  "to-confirm": "To confirm",
};

/**
 * Small badge that marks content the school still has to supply or confirm.
 * Every non-"real" item in the demo must carry one, so nothing invented reaches the school as fact.
 */
export default function Placeholder({ status, className, label }: { status: Status; className?: string; label?: string }) {
  if (status === "real") return null;
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-full px-2 py-[3px] font-[family-name:var(--font-plex-mono)] text-[10px] uppercase leading-none tracking-[0.08em]",
        "bg-black/55 text-white/90 ring-1 ring-white/20 backdrop-blur-sm",
        className,
      )}
      title="Demo content: to be replaced or confirmed by the school"
    >
      <span aria-hidden className="size-1.5 rounded-full bg-[#EF6136]" />
      {label ?? LABEL[status]}
    </span>
  );
}
