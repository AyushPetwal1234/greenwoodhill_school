import Link from "next/link";

const BOLD = [
  { href: "/mockups/e4", tag: "E4", name: "Split Wordmark", idea: "A dark screen with GREENWOOD and HILLS set huge. The school's photographs grow out of the gap between them and the two words move to opposite corners." },
  { href: "/mockups/e5", tag: "E5", name: "Inline Statement", idea: "The school's line set very large on paper, with real photographs sitting inside the sentence. On scroll one of them grows from its place in the line to fill the screen." },
  { href: "/mockups/e6", tag: "E6", name: "Through the Letters", idea: "Deep school green. The school is seen through giant letters; scrolling carries you through the letters into the photograph." },
];

const CONCEPTS = [
  { href: "/mockups/e1", tag: "E1", name: "Campus Film", idea: "The school's own film runs edge to edge; a green curtain with the logo splits open, then the headline rises over the campus." },
  { href: "/mockups/e2", tag: "E2", name: "Triptych", idea: "A calm paper page with a centred headline and three full-width photographs that rise into place: the campus, the classroom, the library." },
  { href: "/mockups/e3", tag: "E3", name: "Drift", idea: "Deep school green with the headline in the middle and two rails of real school photographs drifting slowly in opposite directions." },
];

export default function Page() {
  return (
    <div className="mk-index">
      <h1>Final 2 hero mockups</h1>
      <p>First screens to replace the pop-up book. Same header, fonts and colours as Final 2; the page below the hero stays as it is. Open each on a phone and a laptop.</p>
      <h2 className="mk-round">Round 2: bolder</h2>
      <ul className="mk-cards">
        {BOLD.map((c) => (
          <li key={c.href}>
            <Link href={c.href} className="mk-card">
              <b>{c.tag}</b>
              <h2>{c.name}</h2>
              <p>{c.idea}</p>
              <span>Open the mockup</span>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="mk-round">Round 1: simple</h2>
      <ul className="mk-cards">
        {CONCEPTS.map((c) => (
          <li key={c.href}>
            <Link href={c.href} className="mk-card">
              <b>{c.tag}</b>
              <h2>{c.name}</h2>
              <p>{c.idea}</p>
              <span>Open the mockup</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
