import { PageHead } from "@/components/admin/Shell";
import SettingsAdmin from "@/components/admin/SettingsAdmin";
import { requireAdmin } from "@/lib/cms/auth";
import { settingRows } from "@/lib/cms/settings";

export const metadata = { title: "Settings" };

export default async function Page() {
  await requireAdmin();
  return (
    <>
      <PageHead title="Settings" lead="School facts shown on the website. Tick “Confirmed” once the school has checked a value; the to-confirm mark then disappears." />
      <SettingsAdmin rows={await settingRows()} />
    </>
  );
}
