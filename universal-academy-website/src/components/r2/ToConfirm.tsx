import Placeholder from "@/components/shared/Placeholder";
import type { Status } from "@/content/school";

/** The "to confirm" badge for anything the school has not yet supplied. Renders nothing for status "real". */
export default function ToConfirm({ status = "to-confirm", label, className }: { status?: Status; label?: string; className?: string }) {
  return <Placeholder status={status} label={label} className={className} />;
}
