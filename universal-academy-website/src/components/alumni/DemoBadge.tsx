/** Persistent honesty badge on every alumni page. */
export default function DemoBadge() {
  return (
    <p className="al-demo-badge" role="note">
      <span aria-hidden className="al-demo-badge__dot" />
      <span>
        <b>Demo data.</b> Names and figures are fictional
      </span>
    </p>
  );
}
