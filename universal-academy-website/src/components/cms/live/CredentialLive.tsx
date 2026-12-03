import { CredentialStrip } from "@/components/r2";
import { getPublicCms } from "@/lib/cms/public";

export default async function CredentialLive(props: { variant?: "bar" | "chips"; ids?: string[]; href?: string }) {
  const { credentials } = await getPublicCms();
  return <CredentialStrip {...props} credentials={credentials} />;
}
