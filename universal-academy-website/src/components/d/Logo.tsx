import clsx from "clsx";
import { brandV2 } from "@/content/brand";
import { school } from "@/content/school";

/** The full lock-up (crest and wordmark), always. Only very narrow spaces use the short GHS lock-up (the `uad` files). */
export function Logo({ light, className, short }: { light?: boolean; className?: string; short?: boolean }) {
  if (short)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={light ? brandV2.logo.uadLight : brandV2.logo.uad} width={brandV2.size.uad.width} height={brandV2.size.uad.height} alt={school.fullName} className={clsx("d-logo d-logo--uad", className)} />
    );
  const src = light ? brandV2.logo.horizontalLight : brandV2.logo.horizontal;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} width={brandV2.size.horizontal.width} height={brandV2.size.horizontal.height} alt={school.fullName} className={clsx("d-logo", className)} />
  );
}
