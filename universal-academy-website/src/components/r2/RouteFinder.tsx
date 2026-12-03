"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { localities, localityById, routes, routesForLocality, transportFacts, type BusRoute } from "@/content/r2/transport";
import { phoneDisplay, telHref, waHref } from "@/content/r2/contact";
import EnquiryForm from "./EnquiryForm";
import Tag from "./Tag";
import RouteMap, { type GotoReq } from "./RouteMap";
import { Arrow, Chat, Pause, Phone, Pin, Play, Search, Check } from "./icons";
import { radioKeys, useInView, useReducedMotion, useWidth } from "./hooks";
import { windowAt } from "./routeGeo";
import "./r2.css";
import "./routefinder.css";

const colorOf = (i: number, r: BusRoute) => `var(--r2-route-${i + 1}, ${r.color})`;
const shortName = (r: BusRoute) => r.name.split(" · ")[1] ?? r.name;
const code = (r: BusRoute) => r.name.split(" · ")[0];

export default function RouteFinder({ compact, seeAllHref, linkSlot }: { compact?: boolean; seeAllHref?: string; linkSlot?: ReactNode }) {
  const uid = useId().replace(/:/g, "");
  const reduced = useReducedMotion();
  const [routeId, setRouteId] = useState(routes[0].id);
  const [focusStop, setFocusStop] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [listOpen, setListOpen] = useState(false);
  const [hot, setHot] = useState(0);
  const [asking, setAsking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [view, setView] = useState<"route" | "all">("route");
  const [activeStop, setActiveStop] = useState(0);
    const [live, setLive] = useState(false);
  const [allStops, setAllStops] = useState(false);
  const [goto, setGoto] = useState<GotoReq>(null);
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const rootRef = useRef<HTMLElement>(null);
  const inView = useInView(rootRef, { once: false, margin: "100px" });
  const gotoSeq = useRef(0);
  const [colors, setColors] = useState<string[]>(() => routes.map((r) => r.color));

  const idx = routes.findIndex((r) => r.id === routeId);
  const route = routes[idx];
  const narrow = width > 0 && width < 520;

  /* resolve the route colours (the skin may set --r2-route-1..5) so the map can use plain colours */
  useEffect(() => {
    const host = rootRef.current;
    if (!host) return;
    const probe = document.createElement("span");
    probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none";
    host.appendChild(probe);
    const next = routes.map((r, i) => {
      probe.style.color = colorOf(i, r);
      return getComputedStyle(probe).color || r.color;
    });
    host.removeChild(probe);
    setColors((prev) => (prev.join() === next.join() ? prev : next));
  }, []);

  /* ----- search ----- */
  const q = query.trim().toLowerCase();
  const options = useMemo(() => {
    if (!q) return [];
    const hits = localities.filter((l) => l.name.toLowerCase().includes(q));
    hits.sort((a, b) => Number(b.name.toLowerCase().startsWith(q)) - Number(a.name.toLowerCase().startsWith(q)) || a.name.localeCompare(b.name));
    return hits.slice(0, 6);
  }, [q]);

  function focusOn(id: string, fromSearch = false) {
    const l = localityById(id)!;
    const here = routesForLocality(id);
    const next = here.find((r) => r.id === routeId) ?? here[0];
    if (next) {
      setRouteId(next.id);
      const si = next.stops.findIndex((s) => s.locality === id);
      setGoto({ n: ++gotoSeq.current, si });
    }
    setFocusStop(id);
    if (fromSearch) {
      setQuery(l.name);
      setListOpen(false);
    }
  }
  const pick = (id: string) => focusOn(id, true);
  function chooseRoute(id: string) {
    setRouteId(id);
    if (focusStop && !routes.find((r) => r.id === id)!.stops.some((s) => s.locality === focusStop)) setFocusStop(null);
    else if (focusStop) {
      const r = routes.find((x) => x.id === id)!;
      setGoto({ n: ++gotoSeq.current, si: r.stops.findIndex((s) => s.locality === focusStop) });
    }
  }
  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setListOpen(true);
      setHot((h) => Math.min(options.length - 1, h + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHot((h) => Math.max(0, h - 1));
    } else if (e.key === "Enter") {
      if (options[hot]) {
        e.preventDefault();
        pick(options[hot].id);
      }
    } else if (e.key === "Escape") setListOpen(false);
  };

  const showAll = allStops || !narrow;
  const stopHere = focusStop ? localityById(focusStop) : null;
  const stopRoutes = focusStop ? routesForLocality(focusStop) : [];
  const stopLoc = focusStop ? localities.find((l) => l.id === focusStop) : undefined;
  const unmatched = !focusStop && q.length >= 2 && options.length === 0;
  const area = stopHere?.name ?? query.trim();
  const routeColor = colorOf(idx, route);
  const nStops = route.stops.length - 1;

  /* ----- chips: scroll the active one into view on phones ----- */
  const chipsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const wrap = chipsRef.current;
    if (!wrap || wrap.scrollWidth <= wrap.clientWidth + 2) return;
    const btn = wrap.querySelectorAll<HTMLElement>("[role=radio]")[idx];
    if (btn) wrap.scrollTo({ left: btn.offsetLeft - (wrap.clientWidth - btn.offsetWidth) / 2, behavior: reduced ? "auto" : "smooth" });
  }, [idx, reduced, width]);

  return (
    <section ref={rootRef} className={`r2 r2-mod r2-rf rfx${compact ? " r2-rf--compact" : ""}`} data-r2="RouteFinder" aria-labelledby={`${uid}-t`}>
      <div className="r2-rf-in" ref={wrapRef}>
        <header className="r2-head">
          <div className="r2-head-row">
            <p className="r2-eyebrow">School transport</p>
            <Tag status="sample" label="Sample routes, to be confirmed by the school" />
          </div>
          <h3 className="r2-h3" id={`${uid}-t`}>Find my bus</h3>
          {!compact && <p className="r2-muted">Type your area, or pick a route. Watch the bus go from the first stop to the school gate.</p>}
        </header>

        <div className="r2-rf-search">
          <label htmlFor={`${uid}-q`} className="r2-sr">Type your area</label>
          <div className="r2-input-wrap">
            <Search size={20} />
            <input
              id={`${uid}-q`}
              type="search"
              role="combobox"
              aria-expanded={listOpen && options.length > 0}
              aria-controls={`${uid}-list`}
              aria-autocomplete="list"
              aria-activedescendant={listOpen && options[hot] ? `${uid}-o${hot}` : undefined}
              autoComplete="off"
              spellCheck={false}
              placeholder="Type your area, e.g. Jogiwala"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setListOpen(true);
                setHot(0);
                if (focusStop) setFocusStop(null);
              }}
              onFocus={() => setListOpen(true)}
              onBlur={() => window.setTimeout(() => setListOpen(false), 120)}
              onKeyDown={onSearchKey}
            />
          </div>
          {listOpen && options.length > 0 && (
            <ul className="r2-listbox" id={`${uid}-list`} role="listbox" aria-label="Matching stops">
              {options.map((l, i) => (
                <li key={l.id} id={`${uid}-o${i}`} role="option" aria-selected={i === hot} data-hot={i === hot ? "" : undefined} onMouseDown={(e) => { e.preventDefault(); pick(l.id); }} onMouseEnter={() => setHot(i)}>
                  <Pin size={16} />
                  <span>{l.name}</span>
                  <span className="r2-lb-routes">
                    {routesForLocality(l.id).map((r) => <i key={r.id} style={{ background: colorOf(routes.indexOf(r), r) }} title={code(r)} />)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {stopHere && stopLoc && (
          <div className="r2-rf-result" key={focusStop} role="status">
            <p className="r2-eyebrow">Nearest stop</p>
            <p className="r2-rf-stopname"><Pin size={20} /> {stopHere.name}</p>
            <ul className="r2-rf-rows">
              {stopRoutes.map((r) => {
                const st = r.stops.find((s) => s.locality === focusStop)!;
                const ri = routes.indexOf(r);
                return (
                  <li key={r.id}>
                    <button type="button" className="r2-rf-rowbtn" aria-pressed={r.id === routeId} onClick={() => chooseRoute(r.id)}>
                      <i className="r2-swatch" style={{ background: colorOf(ri, r) }} />
                      <span><b>{code(r)}</b>{compact ? "" : ` · ${shortName(r)}`}</span>
                      <span className="r2-rf-when">pickup about {windowAt(r, st.minFromFirst)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {!compact && <p className="r2-muted r2-rf-sub">About {stopLoc.approxKm} km from school. Times are samples until the school confirms the routes.</p>}
          </div>
        )}
        {unmatched && (
          <div className="r2-rf-result" role="status">
            <p className="r2-rf-stopname">No stop named “{query.trim()}” yet</p>
            <p className="r2-muted r2-rf-sub">These are sample routes. Tell us your area and the school will check the nearest stop.</p>
          </div>
        )}

        <div className="rfx-chips" ref={chipsRef}>
          <div className="rfx-chips-track" role="radiogroup" aria-label="Bus routes" style={{ ["--i" as string]: idx, ["--c" as string]: routeColor } as CSSProperties}>
            <span className="rfx-chip-ind" aria-hidden />
            {routes.map((r, i) => (
              <button key={r.id} type="button" role="radio" aria-checked={r.id === routeId} tabIndex={r.id === routeId ? 0 : -1} onKeyDown={radioKeys} className="rfx-chip" style={{ ["--c" as string]: colorOf(i, r) } as CSSProperties} onClick={() => chooseRoute(r.id)}>
                <i aria-hidden />
                <span className="rfx-chip-code">{code(r)}</span>
                <span className="rfx-chip-name">{shortName(r)}</span>
                <span className="rfx-chip-n">{r.stops.length - 1} stops · {r.totalMinutes} min</span>
              </button>
            ))}
          </div>
        </div>

        <div className="r2-rf-grid">
          <div className="r2-rf-mapcol">
            <RouteMap
              route={route}
              routeIdx={idx}
              colors={colors}
              focusStop={focusStop}
              paused={paused}
              reduced={reduced}
              inView={inView}
              view={view}
              compact={compact}
              goto={goto}
              onPickStop={(id) => focusOn(id)}
              onActiveStop={setActiveStop}
              onNearStop={() => {}}
              onLive={setLive}
              label={`Map of route ${code(route)}: ${nStops} stops to the school`}
            >
              <p className="rfx-morning" aria-hidden><span className="rfx-sun" />{route.pickup.from} pickup</p>
              <div className="rfx-ctrl">
                {live && (
                  <button type="button" className="rfx-pill" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
                    {paused ? <Play size={16} /> : <Pause size={16} />} {paused ? "Play the bus" : "Pause the bus"}
                  </button>
                )}
                <button type="button" className="rfx-pill" onClick={() => setView(view === "all" ? "route" : "all")}>
                  {view === "all" ? "Zoom to route" : "Whole map"}
                </button>
              </div>
            </RouteMap>
            {compact && (
              <div className="rfx-sum" style={{ ["--c" as string]: routeColor } as CSSProperties}>
                <span className="rfx-sum-code">{code(route)}</span>
                <span className="rfx-sum-main"><b>{shortName(route)}</b><span>{nStops} stops · about {route.totalMinutes} min · first pickup {route.pickup.from}</span></span>
              </div>
            )}
          </div>

          {!compact && (
            <aside className="rfx-ticket" style={{ ["--c" as string]: routeColor } as CSSProperties} aria-label={`Boarding pass for ${code(route)}`}>
              <div className="rfx-ticket-main">
                <span className="rfx-grab" aria-hidden />
                <div className="rfx-ticket-head">
                  <div>
                    <p className="r2-eyebrow">Boarding pass · admit one</p>
                    <h4 className="rfx-ticket-title">{shortName(route)}</h4>
                    <p className="r2-muted rfx-ticket-sub">{route.corridor}</p>
                  </div>
                  <span className="rfx-ticket-code">{code(route)}</span>
                </div>
                <dl className="rfx-ticket-stats">
                  <div><dt>First pickup</dt><dd>{route.pickup.from} – {route.pickup.to}</dd></div>
                  <div><dt>Ride</dt><dd>about {route.totalMinutes} min</dd></div>
                  <div><dt>Stops</dt><dd>{route.stops.length - 1} + school</dd></div>
                </dl>
                <ol className="rfx-stops" aria-label={`Stops on ${code(route)}, in order`}>
                  {route.stops.map((s, i) => {
                    if (!showAll && i >= 4) return null;
                    const loc = localityById(s.locality)!;
                    const last = i === route.stops.length - 1;
                    return (
                      <li key={s.locality} data-here={i === activeStop ? "" : undefined} data-focus={s.locality === focusStop ? "" : undefined} data-end={last ? "" : undefined}>
                        <button type="button" onClick={() => !last && focusOn(s.locality)} disabled={last}>
                          <span className="rfx-stop-dot" aria-hidden>{last ? <Check size={12} /> : i + 1}</span>
                          <span className="rfx-stop-name">{loc.name}{i === 0 ? <em> · first pickup</em> : null}{i === activeStop && live && !paused && !reduced && inView ? <em className="rfx-here"> · bus here</em> : null}</span>
                          <span className="rfx-stop-time">{last ? "arrive" : windowAt(route, s.minFromFirst)}</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
                {narrow && route.stops.length > 4 && (
                  <button type="button" className="r2-btn r2-btn--ghost r2-btn--sm" aria-expanded={allStops} onClick={() => setAllStops((a) => !a)}>
                    {allStops ? "Show fewer stops" : `Show all ${route.stops.length} stops`}
                  </button>
                )}
              </div>
                            <div className="rfx-ticket-stub r2-rf-cta">
                <button type="button" className="r2-btn" aria-expanded={asking} onClick={() => setAsking((a) => !a)}>
                  Ask about your stop <Arrow size={18} />
                </button>
                <a className="r2-btn r2-btn--ghost" href={telHref}><Phone size={18} /> Call {phoneDisplay}</a>
                <a className="r2-btn r2-btn--ghost" href={waHref(`Hello, I would like to know about the school bus${area ? ` near ${area}` : ""}.`)} target="_blank" rel="noopener noreferrer"><Chat size={18} /> WhatsApp</a>
                <span className="rfx-barcode" aria-hidden />
              </div>
            </aside>
          )}
        </div>

        {compact && (seeAllHref || linkSlot) && (
          <div className="r2-rf-cta r2-rf-cta--compact">
            {linkSlot}
            {seeAllHref && <Link className="r2-link" href={seeAllHref}>See all routes <Arrow size={16} /></Link>}
          </div>
        )}

        {!compact && asking && (
          <div className="r2-reveal">
            <EnquiryForm kind="transport" prefill={{ area }} autoFocus />
          </div>
        )}

        {!compact && (
          <p className="r2-rule r2-muted">
            12 school buses run designated routes up to 50 km, with live GPS tracking on every bus. The routes and times shown are samples. Transport fee: {transportFacts.fee.value}. <Tag status={transportFacts.fee.status} />
          </p>
        )}
      </div>
    </section>
  );
}
