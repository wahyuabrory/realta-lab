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
