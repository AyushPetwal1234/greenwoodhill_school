"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useCms } from "@/components/cms/CmsProvider";
import { credentials as staticCredentials, stripIds, type Credential } from "@/content/r2/credentials";
import { TagDot } from "./Tag";
import "./r2.css";

/** Short wording for a one-line strip. */
function line(c: Credential): ReactNode {
  switch (c.id) {
    case "board": return <>{c.value} · <b>ICSE &amp; ISC</b></>;
    case "affiliation": return <>CISCE code <b>{c.value}</b></>;
    case "code": return <>School code <b>{c.value}</b></>;
    case "founded": return <>Since <b>{c.value.replace(/^\w+ /, "")}</b></>;
    case "ratio": return <>Student–teacher <b>{c.value}</b></>;
    case "teachers": return <><b>{c.value}</b> teachers</>;
    case "campus": return <>Campus <b>{c.value}</b></>;
    default: return <><b>{c.value}</b></>;
  }
}

function Item({ c, href }: { c: Credential; href?: string }) {
  const tip = c.status === "real" ? undefined : `${c.label}: to be confirmed by the school`;
  const body = (
    <>
      {line(c)}
      {c.status !== "real" && <TagDot status={c.status} tip={tip} />}
    </>
  );
  return (
    <li className="r2-cs-item" data-tip={tip} tabIndex={tip ? 0 : undefined}>
      {href && c.id === "affiliation" ? <a href={href}>{body}</a> : body}
    </li>
  );
}

export default function CredentialStrip({ variant = "bar", ids, href, credentials }: { variant?: "bar" | "chips"; ids?: string[]; href?: string; credentials?: Credential[] }) {
  const live = useCms()?.credentials;
  const source = credentials ?? live ?? staticCredentials;
  const wrap = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLUListElement>(null);
  const [scroll, setScroll] = useState(false);
  const list = (ids ?? (variant === "bar" ? [...stripIds] : ["board", "affiliation", "classes", "founded", "teachers", "ratio"])).map((i) => source.find((c) => c.id === i)).filter(Boolean) as Credential[];

  useEffect(() => {
    if (variant !== "bar") return;
    const w = wrap.current;
    const i = inner.current;
    if (!w || !i) return;
    const measure = () => {
      // the first copy only (the marquee duplicates it)
      const one = i.querySelector<HTMLElement>("[data-copy='1']");
      if (!one) return;
      setScroll(one.scrollWidth > w.clientWidth + 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(w);
    return () => ro.disconnect();
  }, [variant, ids]);

  if (variant === "chips")
    return (
      <ul className="r2 r2-cs-chips" data-r2="CredentialStrip" aria-label="School credentials">
        {list.map((c) => (
          <li key={c.id} className="r2-cs-chip" data-tip={c.status === "real" ? undefined : `${c.label}: to be confirmed by the school`} tabIndex={c.status === "real" ? undefined : 0}>
            <span className="r2-cs-lab">{c.label}</span>
            <b>{c.value}</b>
            {c.status !== "real" && <TagDot status={c.status} />}
          </li>
        ))}
      </ul>
    );

  return (
    <div className="r2 r2-cs" data-r2="CredentialStrip" ref={wrap} data-scroll={scroll ? "" : undefined}>
      <ul className="r2-cs-row" ref={inner} aria-label="School credentials">
        <li className="r2-cs-copy" data-copy="1" aria-hidden={false}>
          <ul>
            {list.map((c) => <Item key={c.id} c={c} href={href} />)}
          </ul>
        </li>
        {scroll && (
          <li className="r2-cs-copy" aria-hidden>
            <ul>
              {list.map((c) => <li key={c.id} className="r2-cs-item">{line(c)}{c.status !== "real" && <i className="r2-dot" />}</li>)}
            </ul>
          </li>
        )}
      </ul>
    </div>
  );
}
