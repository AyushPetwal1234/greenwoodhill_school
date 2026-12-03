import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { SlotStyleVisit } from "@/components/r2/SlotImage";
import { SPORT_ICONS } from "@/components/r2/icons";
import variants from "@/content/slots.json";
import type { SlotId } from "@/content/slots";
import "./lab.css";

export const metadata: Metadata = {
  title: "Image lab",
  robots: { index: false, follow: false },
};

type Preview = {
  location: string;
  description: string;
  path: string;
  anchor?: string;
  desktop: number;
  phone: number;
};

// Ratios of the live Final 1 (A day at Greenwood) boxes at 1440 × 900 and 390 × 844.
// The shared modules also appear in Final 2 (Pop-up book), sometimes in a narrower column.
const previews = {
  "d-hero-bg": {
    location: "Final 1 (A day at Greenwood) · Home hero", description: "Doon foothills at dawn",
    path: "/d", desktop: 1440 / 791, phone: 390 / 651,
  },
  "d-sports-band-bg": {
    location: "Final 1 (A day at Greenwood) · Home sports band", description: "Curved running-track lanes",
    path: "/d", anchor: "sports", desktop: 1440 / 890, phone: 390 / 1354,
  },
  "r2-writer-art": {
    location: "Both home pages · Writer of the month", description: "Open notebook and pen at dawn",
    path: "/d", anchor: "voices", desktop: 397 / 713, phone: 324 / 337,
  },
  "r2-age-empty": {
    location: "Both home and admissions pages · Class finder", description: "Green school bag and cream book",
    path: "/d/admissions", anchor: "class", desktop: 1, phone: 1,
  },
  "r2-sport-nophoto": {
    location: "Both sports pages · Chess tab", description: "Green and orange chess pieces on a wooden board",
    path: "/d/sports", anchor: "hub", desktop: 16 / 10, phone: 16 / 10,
  },
  "r2-sport-card-plain": {
    location: "Both home pages · Compact chess card", description: "Chessboard in warm window light",
    path: "/d", anchor: "sports", desktop: 4 / 5, phone: 4 / 5,
  },
} satisfies Record<SlotId, Preview>;

function StandIn({ id }: { id: SlotId }) {
  if (id === "r2-age-empty") return <span className="il-question">?</span>;
  if (id === "r2-writer-art") return <span className="il-quote">“</span>;
  if (id === "r2-sport-nophoto") {
    const Chess = SPORT_ICONS.chess;
    return <><Chess size={42} /><small>Photo to come from the school</small></>;
  }
  return null;
}

export default function ImageLab() {
  return (
    <main className="il-lab">
      <SlotStyleVisit />
      <header className="il-header">
        <h1>Image lab</h1>
        <p>Compare the six artwork slots in Final 1 (A day at Greenwood) and Final 2 (Pop-up book). Open either artwork style to preview it across both concepts for this visit.</p>
      </header>
      {(Object.keys(previews) as SlotId[]).map((id) => {
        const row: Preview = previews[id];
        const subject = row.description;
        return (
          <section key={id} data-slot={id} className="il-row" aria-labelledby={id}
            style={{ "--desktop-ratio": row.desktop, "--phone-ratio": row.phone } as CSSProperties}>
            <h2 id={id}>{subject}</h2>
            <p className="il-location">{row.location} <code>{id}</code></p>
            <div className="il-samples">
              <figure>
                <figcaption>Current stand-in</figcaption>
                <div className="il-mat">
                  <div className="il-standin" aria-hidden="true"><StandIn id={id} /></div>
                </div>
              </figure>
              {(["illustrated", "realistic"] as const).map((style) => {
                const asset = variants[id][style];
                const label = style === "illustrated" ? "Illustrated" : "Realistic";
                return (
                  <figure key={style}>
                    <figcaption>{label}
                      <Link href={row.path + "?img=" + style + (row.anchor ? "#" + row.anchor : "")}
                        aria-label={`Preview ${label.toLowerCase()} ${subject.toLowerCase()} on the site`}>Preview ↗</Link>
                    </figcaption>
                    <div className="il-mat">
                      <div className="il-frame">
                        <Image src={asset.src} alt={`${label} · ${subject}`} fill
                          sizes={id === "r2-age-empty" ? "56px" : "(max-width: 640px) 90vw, (max-width: 1280px) 32vw, 400px"}
                          loading={id === "d-hero-bg" ? "eager" : "lazy"} data-generated="true" />
                      </div>
                    </div>
                  </figure>
                );
              })}
            </div>
          </section>
        );
      })}
    </main>
  );
}
