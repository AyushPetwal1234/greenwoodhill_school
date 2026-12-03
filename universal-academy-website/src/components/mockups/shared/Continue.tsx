import Link from "next/link";

/** Stand-in for where the existing Final 2 page picks up below the hero. */
export default function Continue() {
  return (
    <div className="mk-continue">
      <p>The rest of the page continues as on Final 2.</p>
      <Link href="/mockups">All three concepts</Link>
    </div>
  );
}
