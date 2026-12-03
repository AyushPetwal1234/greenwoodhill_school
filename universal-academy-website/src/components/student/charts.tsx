import clsx from "clsx";
import { attendance, examYear, fees, register, type Mark } from "@/content/student-demo";
import { DAYS3, MONTHS3, dayNum } from "./dates";
import { Num } from "./ui";

/* ───────── Attendance: the whole session as a contribution grid ───────── */

const MARK: Record<Mark, string> = { P: "Present", A: "Absent", L: "Leave", H: "Holiday" };

export function SessionHeatmap() {
  // Monday-first weeks; Sundays are left out (no school).
  const first = register[0];
  const lead = (first.dow + 6) % 7; // days since Monday
  const weeks: (typeof register[number] | null)[][] = [];
  let col: (typeof register[number] | null)[] = Array(lead).fill(null);
  for (const r of register) {
    if (r.dow === 0) continue;
    col.push(r);
    if (col.length === 6) {
      weeks.push(col);
      col = [];
    }
  }
  if (col.length) weeks.push([...col, ...Array(6 - col.length).fill(null)]);
  let lastMonth = -1;
  const months = weeks.map((w) => {
    const top = w.find(Boolean);
    if (!top || top.m === lastMonth) return "";
    lastMonth = top.m;
    return MONTHS3[top.m];
  });
  const off = register.filter((r) => r.mark === "A" || r.mark === "L");

  return (
    <figure className="sx-heat">
      <div className="sx-heat__scroll">
        <div className="sx-heat__grid" style={{ "--weeks": weeks.length } as React.CSSProperties} aria-hidden>
          <span className="sx-heat__corner" />
          {months.map((m, i) => (
            <span key={`m${i}`} className="sx-heat__month" style={{ gridColumn: i + 2 }}>
              {m}
            </span>
          ))}
          {["M", "", "W", "", "F", ""].map((d, r) => (
            <span key={`d${r}`} className="sx-heat__dow" style={{ gridRow: r + 2 }}>
              {d}
            </span>
          ))}
          {weeks.map((w, c) =>
            w.map((x, r) =>
              x ? (
                <span
                  key={x.iso}
                  className={clsx("sx-cell", `is-${x.mark}`)}
                  style={{ gridColumn: c + 2, gridRow: r + 2, "--c": c } as React.CSSProperties}
                  data-tip={`${DAYS3[x.dow]} ${x.d} ${MONTHS3[x.m]} · ${x.note ?? MARK[x.mark]}`}
                />
              ) : null,
            ),
          )}
        </div>
      </div>
      <figcaption className="sx-heat__key">
        {(["P", "A", "L", "H"] as Mark[]).map((m) => (
          <span key={m}>
            <i className={clsx("sx-cell", `is-${m}`)} aria-hidden /> {MARK[m]}
          </span>
        ))}
        <span className="sx-heat__range">{attendance.range}</span>
      </figcaption>
      <p className="sp-sr">
        Days away this session: {off.map((r) => `${r.d} ${MONTHS3[r.m]} (${MARK[r.mark].toLowerCase()})`).join(", ")}.
      </p>
    </figure>
  );
}

export function AttendanceSummary() {
  const pct = (attendance.present / attendance.working) * 100;
  const [whole, dec] = pct.toFixed(1).split(".");
  return (
    <div className="sx-att__sum">
      <div className="sx-att__ring">
        <svg viewBox="0 0 80 80" aria-hidden>
          <circle cx="40" cy="40" r="34" className="sx-att__track" />
          <circle cx="40" cy="40" r="34" className="sx-att__arc sx-draw" pathLength={100} strokeDasharray={`${pct.toFixed(1)} 100`} data-len={pct.toFixed(1)} transform="rotate(-90 40 40)" />
        </svg>
        <span className="sx-att__pct">
          <Num n={Number(whole)} frac={`.${dec}%`} />
        </span>
      </div>
      <dl className="sx-att__dl">
        <div>
          <dt>Present</dt>
          <dd>
            {attendance.present} <span>of {attendance.working} days</span>
          </dd>
        </div>
        <div className="sx-att__streak">
          <dt>Current streak</dt>
          <dd>
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
              <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5Z" fill="currentColor" />
            </svg>
            {attendance.streak.current} days <span>· best {attendance.streak.best}</span>
          </dd>
        </div>
        <div>
          <dt>Away</dt>
          <dd>
            {attendance.absent} absent <span>· {attendance.leave} leave</span>
          </dd>
        </div>
      </dl>
    </div>
  );
}

/* ───────── Exams: the exam year ───────── */

export function ExamYear({ today, sheets }: { today: number; sheets: Record<string, string | undefined> }) {
  const status = examYear.map((e) => {
    const [y, m, d] = e.end.split("-").map(Number);
    return dayNum(y, m - 1, d) < today;
  });
  const nextIdx = status.findIndex((s) => !s);
  return (
    <ol className="sx-year" style={{ "--n": examYear.length, "--at": nextIdx } as React.CSSProperties}>
      {examYear.map((e, i) => {
        const href = e.dateSheet ? sheets[e.dateSheet] : undefined;
        return (
          <li key={e.short} className={clsx("sx-year__i", status[i] && "is-done", i === nextIdx && "is-next")} aria-current={i === nextIdx ? "step" : undefined}>
            {i === nextIdx && <span className="sx-year__here">You are here</span>}
            <span className="sx-year__node" aria-hidden />
            <span className="sx-year__name">
              {href ? (
                <a href={href} target="_blank" rel="noopener noreferrer" className="sx-year__a">
                  {e.short}
                  <span className="sp-sr"> date sheet (PDF, opens in a new tab)</span>
                </a>
              ) : (
                e.short
              )}
            </span>
            <span className="sx-year__when">
              {e.approx && <span title="Demo estimate">~</span>}
              {e.when}
              {status[i] && <span className="sp-sr"> (done)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/* ───────── Fees ───────── */

export function FeesBar() {
  const paid = fees.instalments.filter((i) => i.status === "paid").length;
  const per = Number(fees.perQuarter.replace(/[^\d]/g, ""));
  const due = fees.instalments.find((i) => i.status === "due");
  const inr = (n: number) => `₹ ${n.toLocaleString("en-IN")}`;
  return (
    <div className="sx-fees">
      <p className="sx-fees__big">
        {inr(per * paid)} <span>of {inr(per * fees.instalments.length)} paid</span>
      </p>
      <ol className="sx-fees__bar">
        {fees.instalments.map((i) => (
          <li key={i.label} className={clsx("sx-fees__seg", `is-${i.status}`)}>
            <span className="sx-fees__q">{i.label.split(" · ")[0]}</span>
            <span className="sx-fees__m">{i.label.split(" · ")[1]}</span>
            <span className="sx-fees__s">{i.status === "paid" ? "Paid" : "Due"}</span>
            <span className="sp-sr">. {i.note}</span>
          </li>
        ))}
      </ol>
      {due && (
        <p className="sx-fees__due">
          <span className="sx-chip sx-chip--due">{due.note}</span>
        </p>
      )}
      <p className="sx-fees__per">{fees.perQuarter} a quarter</p>
    </div>
  );
}
