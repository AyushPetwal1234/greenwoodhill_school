"use client";

import Link from "next/link";
import { useState } from "react";
import clsx from "clsx";
import Avatar from "../Avatar";
import Icon from "../icons";

export type TickerItem = { id: string; kind: string; date: string; text: string; person: { id: string; name: string; yy: string } };

/**
 * Achievements as a slow vertical ticker. The list is rendered twice for a seamless loop; the copy is
 * hidden from assistive tech and the keyboard. Pauses on hover, on focus inside, and with the button;
 * reduced motion turns it into a plain scrollable list.
 */
export default function Ticker({ items }: { items: TickerItem[] }) {
  const [paused, setPaused] = useState(false);
  const row = (x: TickerItem, copy: boolean) => (
    <li key={`${copy ? "c-" : ""}${x.id}`} className="ob-tick__item" aria-hidden={copy || undefined}>
      <Link href={`/alumni/portal/people/${x.person.id}`} tabIndex={copy ? -1 : undefined} className="ob-tick__a">
        <Avatar id={x.person.id} name={x.person.name} size={34} />
        <span>
          <span className="ob-tick__kind" data-kind={x.kind}>
            {x.kind} · {x.date}
          </span>
          <span className="ob-tick__text">
            <b>{x.person.name}</b> <span className="al-dim">{x.person.yy}</span> {x.text}
          </span>
        </span>
      </Link>
    </li>
  );
  return (
    <div className={clsx("ob-tick", paused && "is-paused")}>
      <div className="ob-tick__win">
        <ul className="ob-tick__list" style={{ ["--n" as string]: items.length }}>
          {items.map((x) => row(x, false))}
          {items.map((x) => row(x, true))}
        </ul>
      </div>
      <button type="button" className="ob-iconbtn ob-tick__pause" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
        <Icon name={paused ? "play" : "pause"} size={13} />
        <span>{paused ? "Play" : "Pause"}</span>
      </button>
    </div>
  );
}
