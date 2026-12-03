import { cookies } from "next/headers";
import { CONCEPT_COOKIE, isConcept, type Concept } from "./concept";

/** The concept the visitor came from (set by src/proxy.ts), or null if they opened the alumni area directly. */
export async function getConcept(): Promise<Concept | null> {
  const v = (await cookies()).get(CONCEPT_COOKIE)?.value;
  return isConcept(v) ? v : null;
}
