import type { Status } from "@/content/school";

const WORDS: Record<Exclude<Status, "real">, string> = { "to-confirm": "To confirm", sample: "Sample", placeholder: "Placeholder" };

/** Quiet, skinnable "to confirm" pill used inside the r2 modules. Renders nothing for status "real". */
export default function Tag({ status = "to-confirm", label }: { status?: Status; label?: string }) {
  if (status === "real") return null;
  return (
    <span className="r2-tag" title="Demo content: to be confirmed by the school">
      <i aria-hidden />
      {label ?? WORDS[status]}
    </span>
  );
}

/** A dot only, with a tooltip, for dense places such as the header strip. */
export function TagDot({ status = "to-confirm", tip }: { status?: Status; tip?: string }) {
  if (status === "real") return null;
  return <i className="r2-dot" role="img" aria-label={tip ?? "To be confirmed by the school"} />;
}
