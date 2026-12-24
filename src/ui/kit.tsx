import { useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, CreditCard, Eye, KeyRound, ListFilter, LogIn, LogOut, MoreHorizontal, Pencil, Plus, Printer, RefreshCw, Search, Trash2, X, type LucideIcon } from "lucide-react";
import { fmtDate, money, type DB } from "../engine/db";
import { lookup } from "../engine/masters";
import { PV, type PVKey } from "../engine/practice";
import type { Col } from "../engine/reports2";
import { barred, draftKey, draftOf, get, keepDraft, say, set, useDb, useS } from "./store";

export type V = Record<string, any>; // form values: each engine function validates its own input
export interface F { k: string; n: string; t?: "text" | "num" | "date" | "time" | "check" | "opts" | "area" | "look" | "password" | "period"; o?: (string | [string, string])[]; src?: string; list?: (db: DB, v: V) => { v: string; n: string }[]; ro?: boolean; h?: string; wide?: boolean; max?: number; show?: (v: V) => boolean }

// the most used actions have an icon, so the eye finds them faster in a long row of buttons
const ICONS: [RegExp, LucideIcon][] = [[/^(add|new|create)\b/i, Plus], [/^print key$/i, KeyRound], [/^(re)?print\b/i, Printer], [/^(edit|modify)\b/i, Pencil], [/^delete\b/i, Trash2], [/^(approve|commit)$/i, Check], [/^(group |member )?check in\b/i, LogIn], [/^(group |member )?check out\b/i, LogOut], [/^(payment|settle)$/i, CreditCard], [/^refresh$/i, RefreshCw], [/^(preview|view)\b/i, Eye], [/^filter$/i, ListFilter]];
export const Btn = ({ kind = "", children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: "" | "main" | "bad" | "bare" }) => { const t = typeof children === "string" ? children : "", V = ICONS.find((x) => x[0].test(t))?.[1]; return <button type="button" {...p} onClick={(e) => { const n = e.currentTarget.textContent!.trim(); if (barred(get().db, get().cur, n) && !e.currentTarget.closest("dialog")) return say(`Your menu has no access to button ${n}. IT gives it in SAM01100, Button access`, true); p.onClick?.(e); }} className={`btn ${kind} ${p.className ?? ""}`}>{V && <V size={16} strokeWidth={1.5} aria-hidden="true" />}{children}</button>; };

function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const r = useRef<HTMLDialogElement>(null), id = useId();
  /* layout effect: the dialog closes while it is still in the page, so the focus goes back to the button */ useLayoutEffect(() => { const d = r.current!; if (!d.open) d.showModal(); if (matchMedia("(hover: hover)").matches) (d.querySelector<HTMLElement>("[data-first], .field input:not(:disabled), .field select:not(:disabled), .field textarea:not(:disabled), .check input:not(:disabled), .quiz li button:not(:disabled), .find input") ?? d).focus(); return () => d.close(); }, []);
  return <dialog ref={r} tabIndex={-1} aria-labelledby={id} className={wide ? "wide" : ""} onCancel={(e) => { e.preventDefault(); e.stopPropagation(); onClose(); }}>
    <header><h2 id={id}>{title}</h2><Btn kind="bare" aria-label="Close" onClick={onClose}><X size={18} strokeWidth={1.5} /></Btn></header>{children}</dialog>;
}
export { Modal };

function Look({ f, v, all, on, id }: { f: F; v: string; all: V; on: (x: string) => void; id: string }) {
  const db = useDb(), [open, setOpen] = useState(false), [q, setQ] = useState("");
  const L = useMemo(() => (f.list ? f.list(db, all) : lookup(db, f.src ?? f.n)) ?? [], [db, f, all]);
  const name = L.find((x) => x.v === v)?.n ?? "";
  const hit = L.filter((x) => `${x.v} ${x.n}`.toLowerCase().includes(q.toLowerCase())).slice(0, 200);
  return <div className="look"><input id={id} value={v} disabled={f.ro} onChange={(e) => on(e.target.value)} autoComplete="off" /><Btn aria-label={`Find ${f.n}`} disabled={f.ro} onClick={() => { setQ(""); setOpen(true); }}><MoreHorizontal size={16} strokeWidth={1.5} /></Btn><span className="lname" title={name}>{name}</span>
    {open && <Modal title={f.n} onClose={() => setOpen(false)}><div className="find"><Search size={16} strokeWidth={1.5} /><input autoFocus placeholder="Find code or name" aria-label="Find code or name" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key !== "Enter") return; e.preventDefault(); if (hit[0]) { on(hit[0].v); setOpen(false); } }} /></div>
      <ul className="pick">{hit.map((x) => <li key={x.v}><button type="button" onClick={() => { on(x.v); setOpen(false); }}><b>{x.v}</b><span>{x.n}</span></button></li>)}{!hit.length && <li className="mute pad">{L.length ? "No match" : "No data for this field yet. You can type a value."}</li>}</ul></Modal>}</div>;
}
export function Fields({ f, v, on }: { f: F[]; v: V; on: (v: V) => void }) {
  const base = useId();
  return <div className="fields">{f.filter((x) => !x.show || x.show(v)).map((x) => {
    const id = `${base}-${x.k}`, val = v[x.k], up = (y: unknown) => on({ ...v, [x.k]: y });
    if (x.t === "check") return <label key={x.k} className="check"><input type="checkbox" checked={!!val} disabled={x.ro} onChange={(e) => up(e.target.checked)} />{x.n}</label>;
    return <div key={x.k} className={`field ${x.wide || x.t === "area" ? "full" : ""}`}><label htmlFor={id} title={x.h}>{x.n}</label>
      {x.t === "look" ? <Look id={id} f={x} v={String(val ?? "")} all={v} on={up} />
        : x.t === "opts" ? <select id={id} value={String(val ?? "")} disabled={x.ro} onChange={(e) => up(e.target.value)}>{!x.o?.some((o) => (Array.isArray(o) ? o[0] : o) === (val ?? "")) && <option value={String(val ?? "")}>{String(val ?? "") || "Choose"}</option>}{x.o?.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>))}</select>
        : x.t === "area" ? <textarea id={id} rows={3} value={String(val ?? "")} disabled={x.ro} onChange={(e) => up(e.target.value)} />
        : x.t === "num" ? <input id={id} type="number" inputMode="decimal" step="any" value={val ?? ""} disabled={x.ro} onChange={(e) => up(e.target.value === "" ? "" : Number(e.target.value))} />
        : <input id={id} type={x.t === "period" ? "month" : x.t ?? "text"} value={String(val ?? "")} disabled={x.ro} maxLength={x.max} autoComplete={x.t === "password" ? "new-password" : "off"} onChange={(e) => up(e.target.value)} />}</div>;
  })}</div>;
}

const NUM = new Set(["m", "n"]);
const show = (v: unknown, t?: string): string => (v === undefined || v === null || v === "" ? "" : t === "m" ? money(Number(v)) : t === "d" ? fmtDate(String(v)) : typeof v === "boolean" ? (v ? "Yes" : "") : typeof v === "number" ? v.toLocaleString("en-US") : String(v));
const TONE: Record<string, string> = { DRAFT: "dim", OPEN: "blue", SUBMITTED: "blue", APPROVED: "good", CLOSED: "", COMMITTED: "", REJECTED: "red", DELETED: "dim", VOID: "red", "In House": "good", Definite: "blue", Tentative: "amber", Cancel: "dim", "No Show": "red", Dirty: "red", Clean: "good", Inspected: "blue", Occupied: "amber", Open: "good", Reorder: "red", Registered: "good", "Check Out": "dim", Maintenance: "amber", Discrepancy: "red", Outstanding: "amber", Active: "good", Suspended: "red", Terminated: "dim", "Checked In": "good", "On Course": "blue", Due: "amber", "Receipt made": "blue", Paid: "good", Higher: "amber", Lower: "good", Matched: "good", Choose: "amber", "Not in book": "red", Free: "dim" };
export interface GridP { cols: Col[]; rows: V[]; id?: string; sel?: string | string[]; onSel?: (id: string, row: V) => void; onOpen?: (row: V) => void; empty?: string; total?: string[] }
export function Grid({ cols, rows, id = "id", sel, onSel, onOpen, empty = "No data", total }: GridP) {
  const [q, setQ] = useState<Record<string, string>>({}), [sort, setSort] = useState<[string, number] | null>(null), [n, setN] = useState(100), [fil, setFil] = useState(false), [any, setAny] = useState("");
  const L = useMemo(() => { let a = rows; const w = any.trim().toLowerCase(); if (w) a = a.filter((r) => cols.some((c) => show(r[c.k], c.t).toLowerCase().includes(w))); for (const [k, x] of Object.entries(q)) if (x) { const t = cols.find((c) => c.k === k)?.t; a = a.filter((r) => show(r[k], t).toLowerCase().includes(x.toLowerCase())); } if (sort) a = [...a].sort((x, y) => { const p = x[sort[0]] ?? "", z = y[sort[0]] ?? ""; return (typeof p === "number" && typeof z === "number" ? p - z : String(p).localeCompare(String(z))) * sort[1]; }); return a; }, [rows, q, sort, cols, any]);
  const known = useRef<{ c: Col[]["length"]; s: Set<string> } | null>(null), fresh = useMemo(() => { const now = new Set(rows.map((r) => String(r[id]))), old = known.current; known.current = { c: cols.length, s: now }; if (!old || !old.s.size) return new Set<string>(); const add = [...now].filter((x) => !old.s.has(x)); return new Set(add.length <= 3 ? add : []); }, [rows, id, cols.length]);
  const on = (r: V) => (Array.isArray(sel) ? sel.includes(String(r[id])) : sel !== undefined && sel === String(r[id]));
  return <div className="gridw">{(rows.length > 6 || any || fil) && <div className="gridbar"><label className="find"><Search size={16} strokeWidth={1.5} aria-hidden="true" /><input type="search" placeholder="Search in this table" aria-label="Search in this table" value={any} onChange={(e) => setAny(e.target.value)} /></label><Btn aria-pressed={fil} onClick={() => { setFil(!fil); setQ({}); }}>Filter</Btn></div>}
    <div className="scroll"><table><thead><tr>{cols.map((c) => <th key={c.k} className={NUM.has(c.t ?? "") ? "num" : ""} aria-sort={sort?.[0] === c.k ? (sort[1] > 0 ? "ascending" : "descending") : undefined}><button type="button" onClick={() => setSort(sort?.[0] === c.k ? (sort[1] > 0 ? [c.k, -1] : null) : [c.k, 1])}>{c.n}</button></th>)}</tr>
      {fil && <tr className="filter">{cols.map((c) => <th key={c.k}><input aria-label={`Filter ${c.n}`} value={q[c.k] ?? ""} onChange={(e) => setQ({ ...q, [c.k]: e.target.value })} /></th>)}</tr>}</thead>
      <tbody>{L.slice(0, n).map((r, i) => <tr key={String(r[id] ?? i) + i} className={`${on(r) ? "on" : ""} ${r.h === 1 ? "head" : ""} ${onSel ? "tap" : ""} ${fresh.has(String(r[id])) ? "new" : ""}`} aria-selected={onSel ? on(r) : undefined} tabIndex={onSel ? 0 : undefined} onClick={() => onSel?.(String(r[id]), r)} onDoubleClick={() => onOpen?.(r)} onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); if (e.key === "Enter" && onOpen && on(r)) onOpen(r); else onSel?.(String(r[id]), r); } }}>
        {cols.map((c) => <td key={c.k} className={`${NUM.has(c.t ?? "") ? "num" : ""} ${TONE[String(r[c.k])] ?? ""}`}>{show(r[c.k], c.t)}</td>)}</tr>)}</tbody>
      {total && L.length > 0 && <tfoot><tr>{cols.map((c, i) => <td key={c.k} className={NUM.has(c.t ?? "") ? "num" : ""}>{total.includes(c.k) ? money(L.reduce((a, r) => a + (Number(r[c.k]) || 0), 0)) : i === 0 ? "Total" : ""}</td>)}</tr></tfoot>}</table>
      {!L.length && <p className="mute pad">{rows.length ? "No row matches the search" : empty}</p>}</div>{L.length > 0 && <div className="gridfoot"><span>{L.length > n ? `Showing ${n} of ${L.length} rows` : `${L.length} row${L.length === 1 ? "" : "s"}`}{L.length < rows.length ? `, from ${rows.length}` : ""}{Array.isArray(sel) && sel.length > 0 ? `. ${sel.length} selected` : ""}</span>{L.length > n && <Btn kind="bare" onClick={() => setN(n + 200)}>Show more</Btn>}</div>}</div>;
}
export const cols = (x: string): Col[] => x.split("|").map((y) => { const [k, n, t] = y.split(":"); return { k: k!, n: n!, t: t as Col["t"] }; });

export const Tabs = ({ list, cur, on }: { list: (string | [string, string])[]; cur: string; on: (x: string) => void }) => <div className="tabs" role="tablist">{list.map((x) => { const [k, n] = Array.isArray(x) ? x : [x, x]; return <button key={k} type="button" role="tab" tabIndex={k === cur ? 0 : -1} aria-selected={k === cur} onClick={() => on(k)}>{n}</button>; })}</div>;
export const Bar = ({ children }: { children: ReactNode }) => <div className="bar">{children}</div>;
export const Facts = ({ items }: { items: [string, ReactNode, string?][] }) => <dl className="facts">{items.map(([n, v, tone]) => <div key={n}><dt>{n}</dt><dd className={tone}>{v}</dd></div>)}</dl>;
export const PracticeNote = ({ k }: { k: PVKey }) => <p className="note practice">{PV[k]}</p>;

// one dialog for every program button: ask("Move Room", fields, start values, action)
interface Ask { key?: string; title: string; f: F[]; v: V; ok: string; note?: ReactNode; wide?: boolean; go: (v: V) => boolean | void }
let show1: (a: Ask | null) => void = () => {};
export const ask = (title: string, f: F[], v: V, go: (v: V) => boolean | void, o: { ok?: string; note?: ReactNode; wide?: boolean; key?: string } = {}) => { set({ msg: null }); show1({ key: o.key === undefined || !f.length ? undefined : draftKey(`${title}|${o.key}`), title, f, v, go, ok: o.ok ?? "Process", note: o.note, wide: o.wide }); };
/** ask for one record. The key names the record, and the typed text comes back only for the same key. Without a key, nothing is kept */
export const askOn = (key: string): typeof ask => (title, f, v, go, o) => ask(title, f, v, go, { key, ...o });
/** the values that are different from the start values */
export const changed = (a: V, b: V): V => Object.fromEntries(Object.entries(b).filter(([k, x]) => JSON.stringify(x ?? "") !== JSON.stringify(a[k] ?? "")));
export const Restored = ({ on }: { on: () => void }) => <p className="note">Your earlier text is back. <button type="button" className="link" onClick={on}>Start again</button></p>;
/** values of a form on the page itself. A new name loads the text of that name */
export function useDraft(name: string): [V, (v: V) => void, boolean] {
  const key = draftKey(name), load = () => { const v = draftOf(key); return { key, v: v ?? {}, back: !!v }; }, [x, setX] = useState(load); let cur = x; if (x.key !== key) { cur = load(); setX(cur); }
  return [cur.v, (v) => { setX({ key, v, back: cur.back && Object.keys(v).length > 0 }); keepDraft(key, v); }, cur.back];
}
export function AskHost() {
  const [a, setA] = useState<Ask | null>(null), [v, setV] = useState<V>({}), [back, setBack] = useState(false), { msg } = useS(); show1 = (x) => { const d = x?.key ? draftOf(x.key) : undefined; setA(x); setV({ ...x?.v, ...d }); setBack(!!d); };
  const drop = (x: Ask) => { if (x.key) keepDraft(x.key); }, type = (x: V) => { setV(x); if (a?.key) keepDraft(a.key, changed(a.v, Object.fromEntries(Object.entries(x).filter(([k]) => !a.f.some((f) => f.k === k && f.t === "password"))))); };
  if (!a) return null;
  return <Modal key={a.title} title={a.title} wide={a.wide} onClose={() => setA(null)}><form onSubmit={(e) => { e.preventDefault(); const cur = a; if (a.go(v) !== false) { drop(cur); setA((x) => (x === cur ? null : x)); } }}>{back && <Restored on={() => { drop(a); setV(a.v); setBack(false); }} />}{a.note && <div className="note">{a.note}</div>}<Fields f={a.f} v={v} on={type} />
    {msg?.bad && <p className="red shake" key={msg.n} role="alert">{msg.text}</p>}<footer><Btn onClick={() => { drop(a); setA(null); }}>Cancel</Btn><button className="btn main">{a.ok}</button></footer></form></Modal>;
}
