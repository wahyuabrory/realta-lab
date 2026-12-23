// One store: practice hotel, open programs, messages, and save to the cloud.
import { useSyncExternalStore } from "react";
import { Err, logAct, type DB } from "../engine/db";
import { seed } from "../engine/seed";
import index from "../gen/index.json";

export interface Prog { id: string; name: string; mod: string; type: string; desc: string }
export const PROGS: Prog[] = (index as string[][]).map(([id, name, mod, type, desc]) => ({ id: id!, name: name!, mod: mod!, type: type!, desc: desc! }));
export const prog = (id: string) => BYID.get(id);
const BYID = new Map(PROGS.map((p) => [p.id, p]));
export const MODS: Record<string, string> = { HT: "Front Office", HS: "Hospitality", CS: "Cashier", HK: "Housekeeping", PS: "Point of Sales", BQ: "Banquet", SM: "Sales and Marketing", NA: "Night Audit", IA: "Income Audit", GL: "General Ledger", AP: "Accounts Payable", AR: "Accounts Receivable", CB: "Cash and Bank", FA: "Fixed Asset", PJ: "Purchasing", IC: "Inventory", RC: "Recipe Costing", GS: "General Setup", SA: "System Administrator", DF: "Daily Flash", DR: "Drill Report", GF: "Golf", MB: "Membership" };
export const TYPES: Record<string, string> = { M: "Maintenance", T: "Transaction", I: "Inquiry", B: "Batch", R: "Report" };

export type Sync = "saved" | "saving" | "offline" | "login";
interface S { db: DB; v: number; dirty: boolean; sync: Sync; tabs: string[]; cur: string; arg: string; guide: boolean; menu: boolean; msg: { bad: boolean; text: string; n: number } | null }
const LS = "realta-lab-1", read = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) ?? "null") as T | null; } catch { return null; } };
const cached = read<{ v: number; dirty: boolean; db: DB }>(LS);
const route = () => { const [cur = "home", arg = ""] = decodeURIComponent(location.hash.replace(/^#\/?/, "")).split("~"); return { cur: cur || "home", arg }; };
let s: S = { db: cached?.db ?? seed(), v: cached?.v ?? 0, dirty: cached?.dirty ?? false, sync: "saved", tabs: read<string[]>(LS + "-tabs") ?? [], ...route(), guide: false, menu: false, msg: null };
const subs = new Set<() => void>();
export const get = () => s;
export function set(p: Partial<S>) { s = { ...s, ...p }; subs.forEach((f) => f()); }
export const useS = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), get);
export const useDb = () => useS().db;
const local = () => { try { localStorage.setItem(LS, JSON.stringify({ v: s.v, dirty: s.dirty, db: s.db })); } catch { /* cloud copy still exists */ } };

export const go = (id: string, arg = "") => { location.hash = `/${id}${arg ? `~${encodeURIComponent(arg)}` : ""}`; };
const open = () => { const r = route(); const tabs = BYID.has(r.cur) && !s.tabs.includes(r.cur) ? [...s.tabs, r.cur].slice(-12) : s.tabs; localStorage.setItem(LS + "-tabs", JSON.stringify(tabs)); set({ ...r, tabs, menu: false, msg: null }); };
addEventListener("hashchange", open); open();
export function closeTab(id: string) { const i = s.tabs.indexOf(id), tabs = s.tabs.filter((t) => t !== id); localStorage.setItem(LS + "-tabs", JSON.stringify(tabs)); set({ tabs }); if (s.cur === id) go(tabs[Math.max(0, i - 1)] ?? "home"); }

let mt = 0, mn = 0;
export function say(text: string, bad = false) { set({ msg: { text, bad, n: ++mn } }); clearTimeout(mt); mt = window.setTimeout(() => set({ msg: null }), bad ? 9000 : 3500); }
/** Every change goes through here: it works on a copy, writes the log that missions read, and keeps the old data if a rule fails. */
export function run<T>(pid: string, act: string, f: (db: DB) => T, o: { key?: string; ok?: string | ((r: T) => string) } = {}): boolean {
  const db = structuredClone(s.db);
  try { const k = db.locks.find((x) => x.pid === pid && x.user !== db.user); if (k && !/^(Print|Refresh)/.test(act)) throw new Err(`Data ${k.key} is locked by user ${k.user}. Close the program there, or End Task in SAM01300 - User Locking`); const r = f(db); logAct(db, pid, act, o.key ?? ""); s = { ...s, db, dirty: true }; local(); later(); say(typeof o.ok === "function" ? o.ok(r) : o.ok ?? `${act} is complete`); return true; }
  catch (e) { if (!(e instanceof Err)) console.error(e); say(e instanceof Err ? e.message : `Unexpected error: ${String(e)}`, true); return false; }
}
export function reset() { s = { ...s, db: seed(), dirty: true }; local(); later(); say("Practice hotel is back to day one"); }

// cloud: optimistic version number; the newest saved copy wins when two devices edit at the same time
let st = 0, busy = false;
const later = () => { clearTimeout(st); st = window.setTimeout(push, 1200); };
async function push() {
  if (busy) return later(); if (!s.dirty) return; busy = true; set({ sync: "saving" }); const sent = s.db;
  try {
    const r = await fetch("/api/state", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ base: s.v, data: JSON.stringify(sent) }) });
    if (r.status === 401) set({ sync: "login" });
    else if (r.status === 409) { busy = false; await pull(true); say("Another device saved newer data. This screen now shows that data.", true); }
    else if (!r.ok) throw new Error(String(r.status));
    else { const { v } = (await r.json()) as { v: number }; const same = s.db === sent; set({ v, dirty: !same, sync: "saved" }); local(); if (!same) later(); }
  } catch { set({ sync: "offline" }); window.setTimeout(later, 8000); } finally { busy = false; }
}
export async function pull(force = false) {
  if (busy || (s.dirty && !force)) return;
  try {
    const r = await fetch(`/api/state?v=${force ? -1 : s.v}`); if (r.status === 401) return set({ sync: "login" }); if (!r.ok) throw 0;
    const j = (await r.json()) as { v: number; data?: string | null };
    if (s.dirty && !force) return;
    if (j.data) { set({ db: JSON.parse(j.data) as DB, v: j.v, dirty: false, sync: "saved" }); local(); } else if (j.v === 0) { set({ v: 0, dirty: true }); later(); } else set({ sync: "saved" });
  } catch { set({ sync: "offline" }); }
}
addEventListener("focus", () => void pull()); addEventListener("online", () => (s.dirty ? later() : void pull()));
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && s.dirty) void push(); else if (document.visibilityState === "visible") void pull(); });
if (s.dirty) later(); else void pull();

export const allowed = (db: DB, id: string) => { const p = BYID.get(id); if (!p) return true; const g = db.groups.find((x) => x.id === db.users.find((u) => u.id === db.user)?.group); return !!g && (g.mods.includes("*") || g.mods.includes(p.mod)) && !g.deny.includes(id); };
