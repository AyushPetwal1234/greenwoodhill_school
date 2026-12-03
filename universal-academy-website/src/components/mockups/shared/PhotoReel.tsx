import Image from "next/image";
import { img } from "@/content/media";
import "./photoreel.css";

/**
 * The school's own sharp photographs, crossfading with a slow push-in. Stands where the campus film stood:
 * the film is a soft 720p phone clip and looked poor at full screen. Fills its parent; CSS only.
 * With reduced motion the first photograph simply stays.
 */
const DEFAULT = ["campus-main", "class-seniors", "campus-sprint", "library"];

export default function PhotoReel({ keys = DEFAULT, sizes = "100vw", priority = true }: { keys?: string[]; sizes?: string; priority?: boolean }) {
  return (
    <div className="mk-reel" style={{ ["--n" as string]: keys.length }}>
      {keys.map((k, i) => {
        const m = img(k);
        return (
          <div key={k} className="mk-reel__s" style={{ ["--i" as string]: i }}>
            <Image src={m.src} alt={i === 0 ? m.alt : ""} fill sizes={sizes} priority={priority && i === 0} loading={i === 0 ? undefined : "lazy"} />
          </div>
        );
      })}
    </div>
  );
}
