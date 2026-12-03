import Image from "next/image";
import { redirect } from "next/navigation";
import { adminUser } from "@/lib/cms/auth";
import LoginForm from "@/components/admin/LoginForm";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function Page() {
  if (await adminUser()) redirect("/admin");
  return (
    <div className="adm-login">
      <section className="adm-login__art" aria-hidden>
        <Image src="/brand/v2/lockup-horizontal-light.svg" alt="" width={190} height={62} unoptimized />
        <div>
          <h2>The school website, in your hands.</h2>
          <ul>
            <li>Upload the school documents once</li>
            <li>Post notices and events yourself</li>
            <li>Review what students write</li>
          </ul>
        </div>
      </section>
      <section className="adm-login__form">
        <LoginForm />
      </section>
    </div>
  );
}
