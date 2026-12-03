import { redirect } from "next/navigation";

/** E has no student portal yet: send visitors to B's (/b/student). */
export default async function Page({ params }: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await params;
  redirect(["/b/student", ...path].join("/"));
}
