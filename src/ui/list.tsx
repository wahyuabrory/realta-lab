// One screen for many programs: a list, tabs, and buttons with rules. Also the paper view for printed documents.
import { useMemo, useState, type ReactNode } from "react";
import type { DB } from "../engine/db";
import { by, fmtDate, money, now, dt } from "../engine/db";
import { PV, type PVKey } from "../engine/practice";
import { askOn, Bar, Btn, cols, Facts, Fields, Grid, PracticeNote, Tabs, type F, type V } from "./kit";
import { go, run, say, set, useDb, useS } from "./store";

export interface Act { n: string; main?: boolean; bad?: boolean; f?: F[] | ((d: DB, r: V) => F[]); v?: (d: DB, r: V) => V; note?: ReactNode | ((d: DB, r: V) => ReactNode); need?: 0 | 1 | 2; when?: (r: V, d: DB) => boolean; wide?: boolean; ok?: string | ((r: unknown) => string); save?: string; run?: (d: DB, r: V, v: V, ids: string[]) => unknown; paper?: (d: DB, r: V) => Paper | null; go?: (r: V) => [string, string?]; on?: (d: DB, r: V, ids: string[]) => void; hide?: (r: V, d: DB) => boolean }
export interface Scr { id?: string; cols: string | ((tab: string) => string); rows: (d: DB, tab: string, p: V) => V[]; tabs?: string[] | ((d: DB) => [string, string][]); acts: Act[] | ((tab: string) => Act[]); filter?: F[]; init?: (d: DB) => V; note?: string; practice?: PVKey; empty?: string; total?: string[]; open?: (r: V) => void; many?: boolean; detail?: (d: DB, r: V) => ReactNode; facts?: (d: DB, p: V) => [string, ReactNode, string?][] }

/** acts: need 0 = no row, 1 = one row (default), 2 = one or more rows */
export function List({ s, pid }: { s: Scr; pid: string }) {
  const db = useDb(), { arg } = useS(), T = useMemo(() => (typeof s.tabs === "function" ? s.tabs(db) : (s.tabs ?? []).map((x) => [x, x] as [string, string])), [s, db]), [t0, setT] = useState(T[0]?.[0] ?? ""), t = T.some((x) => x[0] === t0) ? t0 : T[0]?.[0] ?? "", [sel, setSel] = useState<string[]>(arg ? [arg] : []), [p, setP] = useState<V>(() => s.init?.(db) ?? {}), k = s.id ?? "id", [more, setMore] = useState(false);
  const rows = s.rows(db, t, p), L = sel.filter((x) => rows.some((r) => String(r[k]) === x)), row = rows.find((r) => String(r[k]) === L[0]), A = typeof s.acts === "function" ? s.acts(t) : s.acts, many = s.many ?? A.some((a) => a.need === 2);
  const press = (a: Act) => {
    const r = row ?? {}; if (a.on) return a.on(db, r, L); if (a.go) { const [x, y] = a.go(r); return go(x, y); } if (a.paper) { const x = a.paper(db, r); return x && run(pid, a.n, () => 0, { key: L[0], ok: `${a.n} is ready` }) && paper(x); }
    const f = typeof a.f === "function" ? a.f(db, r) : a.f, note = typeof a.note === "function" ? a.note(db, r) : a.note, act = (v: V) => { const y = run(pid, a.n, (d) => a.run?.(d, rows.find((z) => String(z[k]) === L[0]) ? s.rows(d, t, p).find((z) => String(z[k]) === L[0]) ?? {} : {}, v, L), { key: L.join(" "), ok: a.ok }); if (y && a.need === 2) setSel([]); return y; };
    if (f || note || a.bad) askOn(`${t}|${a.need === 0 ? "" : [...L].sort().join()}`)(a.n, f ?? [], a.v?.(db, r) ?? {}, act, { ok: a.save ?? (a.bad ? a.n : f ? "Save" : a.run ? "Process" : "Close"), wide: a.wide ?? (f?.length ?? 0) > 8, note }); else act({});
  };
  const cut = A.length > 9 ? 7 : 9, btn = (a: Act) => { const n = a.need ?? 1, off = n === 1 ? L.length !== 1 || (a.when ? !a.when(row!, db) : false) : n === 2 ? !L.length : false; return <Btn key={a.n} kind={a.main ? "main" : a.bad ? "bad" : ""} disabled={off} onClick={() => press(a)}>{a.n}</Btn>; };
  return <>{s.note && <p className="note">{s.note}</p>}{s.filter && <Fields f={s.filter} v={p} on={setP} />}{s.facts && <Facts items={s.facts(db, p)} />}{T.length > 1 && <Tabs list={T} cur={t} on={(x) => { setT(x); setSel([]); }} />}
    {A.length > 0 && <Bar>{A.slice(0, cut).map(btn)}{many && rows.length > 1 && <Btn onClick={() => setSel(L.length === rows.length ? [] : rows.map((r) => String(r[k])))}>{L.length === rows.length ? "Clear" : "Select all"}</Btn>}{A.length > cut && <Btn aria-expanded={more} onClick={() => setMore(!more)}>{more ? "Less" : `More (${A.length - cut})`}</Btn>}{more && A.slice(cut).map(btn)}</Bar>}
    <Grid id={k} cols={cols(typeof s.cols === "function" ? s.cols(t) : s.cols)} rows={rows} sel={L} onSel={(x) => setSel(many ? (L.includes(x) ? L.filter((y) => y !== x) : [...L, x]) : [x])} onOpen={s.open} empty={s.empty ?? "No data yet"} total={s.total} />{L.length === 1 && row && s.detail?.(db, row)}{s.practice && <PracticeNote k={s.practice} />}</>;
}

// ---- printed documents
export interface Paper { title: string; no?: string; head?: [string, ReactNode][]; cols?: string; rows?: V[]; sums?: [string, string][]; text?: string[]; sign?: string[]; small?: boolean; practice?: PVKey }
export const paper = (p: Paper) => set({ paper: p });
export function PaperHost() {
  const { paper: p, db } = useS(); if (!p) return null; const C = p.cols ? cols(p.cols) : [];
  const show = (v: unknown, t?: string) => (v === undefined || v === null || v === "" ? "" : t === "m" ? money(Number(v)) : t === "d" ? fmtDate(String(v)) : String(v));
  return <div className="sheet" role="dialog" aria-modal="true" aria-label={p.title}><div className="sheetbar"><Btn kind="main" onClick={() => { if (!by(db.devices, "id", "FO-LASER")?.ok) return say(`Printer FO-LASER error: ${by(db.devices, "id", "FO-LASER")?.fault}. Repair it in IT lab, Devices`, true); window.print(); }}>Print</Btn><Btn autoFocus data-close="" onClick={() => set({ paper: null })}>Close</Btn></div>
    <article className={p.small ? "slip" : ""}><header><div><b>{db.hotel}</b><span>Practice document, not valid for payment</span></div><div><h2>{p.title}</h2>{p.no && <span>{p.no}</span>}</div></header>{p.head && <dl>{p.head.map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}</dl>}
      {C.length > 0 && <table><thead><tr>{C.map((c) => <th key={c.k} className={c.t === "m" || c.t === "n" ? "num" : ""}>{c.n}</th>)}</tr></thead><tbody>{(p.rows ?? []).map((r, i) => <tr key={i}>{C.map((c) => <td key={c.k} className={c.t === "m" || c.t === "n" ? "num" : ""}>{show(r[c.k], c.t)}</td>)}</tr>)}</tbody></table>}
      {p.sums && <div className="sums">{p.sums.map(([n, v], i) => <div key={i}><span>{n}</span><b>{v}</b></div>)}</div>}{p.text?.map((x, i) => <p key={i}>{x}</p>)}{p.sign && <div className="sign">{p.sign.map((x) => <span key={x}>{x}</span>)}</div>}{p.practice && <p className="note practice">{PV[p.practice]}</p>}<footer>Printed by {db.user}, {dt(now())}. System date {fmtDate(db.sysDate)}</footer></article></div>;
}
export const csv = (name: string, head: string[], rows: unknown[][]) => { const q = (x: unknown) => { let t = String(x ?? ""); if (typeof x === "string" && /^[=+\-@]/.test(t)) t = `'${t}`; return `"${t.replaceAll('"', '""')}"`; }; const u = URL.createObjectURL(new Blob([[head, ...rows].map((y) => y.map(q).join(",")).join("\r\n")], { type: "text/csv" })), a = document.createElement("a"); a.href = u; a.download = `${name}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); };
