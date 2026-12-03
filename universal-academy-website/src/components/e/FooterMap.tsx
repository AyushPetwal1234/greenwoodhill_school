import { SchoolMap } from "@/components/r2";

/** A drawn-style map of the school's neighbourhood (a still image made from the real map; no network calls). */
export default function FooterMap() {
  return (
    <div className="e-map e-map--drawn" data-img-slot="e-map">
      <SchoolMap variant="footer" />
    </div>
  );
}
