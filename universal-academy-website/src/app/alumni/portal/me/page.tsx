import Link from "next/link";
import type { Metadata } from "next";
import Avatar from "@/components/alumni/Avatar";
import Icon from "@/components/alumni/icons";
import ProfileForm from "@/components/alumni/portal/ProfileForm";
import { PageHead } from "@/components/alumni/portal/ui";
import { requireUser } from "@/lib/alumni/auth";
import { completeness } from "@/lib/alumni/util";

export const metadata: Metadata = { title: "My profile" };

export default async function MePage() {
  const me = await requireUser();
  const { pct, missing } = completeness(me);
  return (
    <div className="al-page">
      <PageHead eyebrow="My profile" title={<>Profile & <em>privacy</em></>} lede="Update your details and choose what other alumni can see. Changes save to the demo store and survive a reload.">
        <div className="al-mehead">
          <Avatar id={me.id} name={me.name} size={56} ring />
          <div>
            <b>{me.name}</b>
            <p className="al-mono al-dim">
              Profile {pct}% complete{missing.length ? ` · add ${missing.slice(0, 2).join(", ")}` : ""}
            </p>
            <div className="al-progress" role="img" aria-label={`Profile ${pct}% complete`}>
              <span style={{ width: `${pct}%` }} />
            </div>
          </div>
          <Link href={`/alumni/portal/people/${me.id}`} className="al-link">
            View public card <Icon name="arrow" size={14} />
          </Link>
        </div>
      </PageHead>
      <ProfileForm me={me} />
    </div>
  );
}
