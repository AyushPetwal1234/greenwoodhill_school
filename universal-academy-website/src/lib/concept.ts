/**
 * The homepage concepts as one connected site each: the finals D (Green Days, a blend of A and B) and E (Open Book,
 * built around the 2026 logo), plus the earlier directions A, B and C. Pages under /a, /b and /c know
 * their concept from the URL. The alumni area (/alumni) is shared, so it reads the concept from the
 * `ghs-concept` cookie that src/proxy.ts sets on every visit to a concept page (or from `?from=a|b|c`
 * on a link into alumni). Safe to import from client and server code.
 */
export type Concept = "a" | "b" | "c" | "d" | "e";

export const CONCEPTS: Concept[] = ["d", "e", "a", "b", "c"];
export const CONCEPT_COOKIE = "ghs-concept";

export const CONCEPT_META: Record<Concept, { key: "A" | "B" | "C" | "D" | "E"; name: string; label: string; blurb: string }> = {
  a: { key: "A", name: "Rooted in the Doon", label: "A · Rooted in the Doon", blurb: "Earlier direction" },
  b: { key: "B", name: "Every Week Is a Story", label: "B · Every Week Is a Story", blurb: "Earlier direction" },
  c: { key: "C", name: "The Greenwood Standard", label: "C · The Greenwood Standard", blurb: "Earlier direction (dropped)" },
  d: { key: "D", name: "Green Days", label: "Final 1 · Green Days", blurb: "A blend of A and B" },
  e: { key: "E", name: "Open Book", label: "Final 2 · Open Book", blurb: "New, an open book of school life" },
};

/** Concepts that have no sign-in portals of their own yet: they send visitors to another concept's portals. */
export const PORTAL_FROM: Partial<Record<Concept, Concept>> = { d: "a", e: "b" };

export const isConcept = (v: unknown): v is Concept => v === "a" || v === "b" || v === "c" || v === "d" || v === "e";

/** Concept from a path like /b/student/classes → "b"; null for /, /alumni, /submissions … */
export function conceptFromPath(path: string): Concept | null {
  const seg = path.split("/")[1];
  return isConcept(seg) ? seg : null;
}

/** Where "home" is: the concept's homepage, or the overview when no concept is known. */
export const conceptHome = (c: Concept | null) => (c ? `/${c}` : "/");

/** Links into the shared alumni area carry the concept, so the right one is remembered even across tabs. */
export function alumniHref(c: Concept, path = "/alumni") {
  const [base, hash = ""] = path.split("#");
  return `${base}${base.includes("?") ? "&" : "?"}from=${c}${hash ? `#${hash}` : ""}`;
}

/** A nav list with its alumni links tagged for one concept. */
export const withConcept = <T extends { href: string }>(list: T[], c: Concept): T[] =>
  list.map((l) => (l.href.startsWith("/alumni") ? { ...l, href: alumniHref(c, l.href) } : l));
