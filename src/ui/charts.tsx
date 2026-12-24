// Charts for Home and reports. Every number comes from the practice hotel, and each chart links to the program with the same data.
import { useId, useState, type ReactNode } from "react";

export interface Ser { k: string; n: string; c: 1 | 2 | 3 }
export const short = (n: number) => n.toLocaleString("en-US", { notation: Math.abs(n) > 9999 ? "compact" : "standard", maximumFractionDigits: 1 });
const nice = (m: number) => { const p = 10 ** Math.floor(Math.log10(m || 1)); return [1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => x >= m) ?? m; };

/** columns, stacked when there is more than one series. Pointer and arrow keys read each column */
export function Columns({ data, ser, label, fmt = short, max, soft, mark }: { data: { x: string; v: Record<string, number> }[]; ser: Ser[]; label: string; fmt?: (n: number) => string; max?: number; soft?: (i: number) => boolean; mark?: number }) {
  const [at, setAt] = useState<number | null>(null), id = useId(), tot = data.map((d) => ser.reduce((a, s) => a + Math.max(0, d.v[s.k] ?? 0), 0)), top = max ?? nice(Math.max(1, ...tot)), every = Math.ceil(data.length / (innerWidth < 700 ? 5 : 7)), d = at === null ? null : data[at];
  const key = (e: React.KeyboardEvent) => { const n = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (n) { e.preventDefault(); e.stopPropagation(); setAt((x) => Math.max(0, Math.min(data.length - 1, (x ?? (n > 0 ? -1 : data.length)) + n))); } };
  return <figure className="cols" tabIndex={0} aria-label={`${label}. Use the left and right arrow keys to read the values`} aria-describedby={id} onKeyDown={key} onBlur={() => setAt(null)} onPointerLeave={() => setAt(null)}>
    <div className="plot">{[1, 0.5, 0].map((g) => <span key={g} className="gridl" style={{ bottom: `${g * 100}%` }}><i>{fmt(top * g)}</i></span>)}
      <div className="colset">{data.map((x, i) => <div key={i} className={`col ${at === i ? "at" : ""} ${soft?.(i) ? "soft" : ""}`} onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)}><span>{ser.map((s) => (x.v[s.k] ?? 0) > 0 && <b key={s.k} className={`s${s.c}`} style={{ height: `${Math.min(100, ((x.v[s.k] ?? 0) / top) * 100)}%` }} />)}</span></div>)}</div>
      {d && at !== null && <div className="tip" style={at > data.length / 2 ? { right: `${(1 - at / data.length) * 100}%` } : { left: `${((at + 1) / data.length) * 100}%` }}><p>{d.x}</p>{ser.map((s) => <p key={s.k}>{ser.length > 1 && <i className={`s${s.c}`} />}<b>{fmt(d.v[s.k] ?? 0)}</b> {s.n}</p>)}{ser.length > 1 && <p><b>{fmt(tot[at]!)}</b> total</p>}</div>}</div>
    <div className="axis">{data.map((x, i) => <span key={i} className={i === mark ? "ink" : ""}>{i % every === 0 || i === mark ? x.x : ""}</span>)}</div>
    <p id={id} className="sr" aria-live="polite">{d ? `${d.x}: ${ser.map((s) => `${s.n} ${fmt(d.v[s.k] ?? 0)}`).join(", ")}` : ""}</p></figure>;
}
export const Legend = ({ ser, children }: { ser: Ser[]; children?: ReactNode }) => <p className="legend">{ser.map((s) => <span key={s.k}><i className={`s${s.c}`} />{s.n}</span>)}{children}</p>;
/** horizontal bars with a direct label */
export function Bars({ rows, on }: { rows: { n: string; v: number; pid: string }[]; on: (pid: string) => void }) { const m = Math.max(1, ...rows.map((r) => Math.abs(r.v))); return <ul className="hbars">{rows.map((r) => <li key={r.n}><button type="button" onClick={() => on(r.pid)}><span>{r.n}</span><b>{r.v.toLocaleString("en-US")}</b><i><i className="s1" style={{ width: `${(Math.abs(r.v) / m) * 100}%` }} /></i></button></li>)}</ul>; }
/** lines on one axis. The first series has a soft area below it */
export function Lines({ data, ser, label, fmt = short }: { data: { x: string; v: Record<string, number> }[]; ser: Ser[]; label: string; fmt?: (n: number) => string }) {
  const [at, setAt] = useState<number | null>(null), n = data.length, top = nice(Math.max(1, ...data.flatMap((d) => ser.map((s) => d.v[s.k] ?? 0)))), X = (i: number) => ((i + 0.5) / n) * 100, Y = (v: number) => 100 - (v / top) * 100, every = Math.ceil(n / (innerWidth < 700 ? 5 : 7)), d = at === null ? null : data[at], path = (k: string) => data.map((x, i) => `${i ? "L" : "M"}${X(i)} ${Y(x.v[k] ?? 0)}`).join("");
  const key = (e: React.KeyboardEvent) => { const m = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (m) { e.preventDefault(); e.stopPropagation(); setAt((x) => Math.max(0, Math.min(n - 1, (x ?? (m > 0 ? -1 : n)) + m))); } };
  return <figure className="cols lines" tabIndex={0} aria-label={`${label}. Use the left and right arrow keys to read the values`} onKeyDown={key} onBlur={() => setAt(null)} onPointerLeave={() => setAt(null)}>
    <div className="plot">{[1, 0.5, 0].map((g) => <span key={g} className="gridl" style={{ bottom: `${g * 100}%` }}><i>{fmt(top * g)}</i></span>)}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path className="a1" d={`${path(ser[0]!.k)}L${X(n - 1)} 100L${X(0)} 100Z`} />{ser.map((s) => <path key={s.k} className={`l${s.c}`} d={path(s.k)} />)}</svg>
      <div className="colset">{data.map((_, i) => <div key={i} className="col" onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)} />)}</div>
      {d && at !== null && <>{ser.map((s) => <i key={s.k} className={`dot s${s.c}`} style={{ left: `${X(at)}%`, bottom: `${100 - Y(d.v[s.k] ?? 0)}%` }} />)}<div className="tip" style={at > n / 2 ? { right: `${100 - X(at)}%` } : { left: `${X(at)}%` }}><p>{d.x}</p>{ser.map((s) => <p key={s.k}><i className={`s${s.c}`} /><b>{fmt(d.v[s.k] ?? 0)}</b> {s.n}</p>)}</div></>}</div>
    <div className="axis">{data.map((x, i) => <span key={i}>{i % every === 0 ? x.x : ""}</span>)}</div><p className="sr" aria-live="polite">{d ? `${d.x}: ${ser.map((s) => `${s.n} ${fmt(d.v[s.k] ?? 0)}`).join(", ")}` : ""}</p></figure>;
}
/** two counts for each day: one up, one down */
export function UpDown({ data, label }: { data: { x: string; up: number; dn: number }[]; label: string }) { const m = Math.max(1, ...data.flatMap((d) => [d.up, d.dn])); return <ul className="div" aria-label={label}>{data.map((d) => <li key={d.x} aria-label={`${d.x}: ${d.up} arrive, ${d.dn} leave`}><span className="up">{d.up || ""}<i className="s1" style={{ height: (d.up / m) * 60 }} /></span><em>{d.x}</em><span className="dn"><i className="s2" style={{ height: (d.dn / m) * 60 }} />{d.dn || ""}</span></li>)}</ul>; }
/** weeks from Monday to Sunday: more yellow is more full */
export const Heat = ({ days, label }: { days: { d: string; n: string; pct: number; now: boolean }[]; label: string }) => <div className="heat" role="list" aria-label={label}>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((x) => <span key={x} aria-hidden="true">{x}</span>)}{days.map((x) => <div key={x.d} role="listitem" className={x.now ? "today" : ""} title={`${x.d}: ${Math.round(x.pct)}%`} style={{ background: `color-mix(in srgb, var(--s1) ${Math.round(Math.min(100, x.pct * 1.3))}%, var(--soft))`, color: x.pct > 30 ? "#18181b" : undefined }}><small>{x.n}</small>{Math.round(x.pct)}%</div>)}</div>;
/** one whole in parts */
export const Split = ({ parts }: { parts: { n: string; v: number; c: 1 | 2 | 3 | 4 }[] }) => { const t = parts.reduce((a, x) => a + x.v, 0) || 1; return <><div className="split1" aria-hidden="true">{parts.filter((x) => x.v).map((x) => <b key={x.n} className={`s${x.c}`} style={{ flex: `${x.v} 1 0` }}>{x.v / t > 0.09 ? `${Math.round((x.v / t) * 100)}%` : ""}</b>)}</div><p className="legend">{parts.map((x) => <span key={x.n}><i className={`s${x.c}`} />{x.n} {x.v}</span>)}</p></>; };
/** documents that wait at each step, in the order of the work */
export const Pipe = ({ steps, on }: { steps: { n: string; v: number; pid: string }[]; on: (pid: string) => void }) => <ol className="pipe">{steps.map((s) => <li key={s.n} className={s.v ? "on" : ""}><button type="button" onClick={() => on(s.pid)}><b>{s.v}</b>{s.n}</button></li>)}</ol>;
