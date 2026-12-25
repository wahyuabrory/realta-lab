// One store: practice hotel, open programs, messages, and save to the cloud.
import { useSyncExternalStore } from "react";
import { Err, logAct, now, type DB } from "../engine/db";
import { seed } from "../engine/seed";
import { up } from "../engine/up";
import { keepGame, openDay, tick } from "../engine/game";
import { plan, ready, work } from "../engine/office";
import HOTEL, { ME, PICK, type Me } from "../hotel";
import type { Paper } from "./list";
import index from "../gen/index.json";

export interface Prog { id: string; name: string; mod: string; type: string; desc: string }
export const PROGS: Prog[] = (index as string[][]).map(([id, name, mod, type, desc]) => ({ id: id!, name: name!, mod: mod!, type: type!, desc: desc! }));
export const prog = (id: string) => BYID.get(id);
const BYID = new Map(PROGS.map((p) => [p.id, p]));
export const MODS: Record<string, string> = { HT: "Front Office", HS: "Hospitality", CS: "Cashier", HK: "Housekeeping", PS: "Point of Sales", BQ: "Banquet", SM: "Sales and Marketing", NA: "Night Audit", IA: "Income Audit", GL: "General Ledger", AP: "Accounts Payable", AR: "Accounts Receivable", CB: "Cash and Bank", FA: "Fixed Asset", PJ: "Purchasing", IC: "Inventory", RC: "Recipe Costing", GS: "General Setup", SA: "System Administrator", DF: "Daily Flash", DR: "Driving Range", GF: "Golf", MB: "Membership" };
export const TYPES: Record<string, string> = { M: "Maintenance", T: "Transaction", I: "Inquiry", B: "Batch", R: "Report" };

export type Sync = "saved" | "saving" | "offline" | "login" | "conflict";
export type Theme = "system" | "light" | "dark";
export interface Spare { at: string; from: "cloud" | "device"; text: string }
interface S { /** the account of Realta Lab. null = a visitor, who can look but not change */ me: Me | null; /** the login window. act = a button needs it, so the open form must stay */ login: "" | "open" | "act"; db: DB; v: number; dirty: boolean; sync: Sync; clash: { v: number; db: DB } | null; choose: boolean; keys: boolean; tabs: string[]; cur: string; arg: string; guide: boolean; menu: boolean; paper: Paper | null; find: boolean; who: boolean; settings: boolean; moving: boolean; theme: Theme; msg: { bad: boolean; text: string; news: string[]; n: number } | null }
/** each account has its own keys on this device. The admin and the sample hotel keep the first key, so older work stays. A visitor has the empty name */
const keyOf = (me: Me | null) => `realta-lab-1${me?.name === "admin" ? "" : `:${me?.name ?? ""}`}${HOTEL.id === "sample" ? "" : `@${HOTEL.id}`}`;
let LS = keyOf(ME);
const read = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) ?? "null") as T | null; } catch { return null; } };
const validDb = (x: unknown): x is DB => !!x && typeof x === "object" && Array.isArray((x as DB).rsv) && typeof (x as DB).sysDate === "string" && Array.isArray((x as DB).docs);
const validCache = (x: unknown): x is { v: number; dirty: boolean; db: DB } => !!x && typeof x === "object" && typeof (x as { v?: unknown }).v === "number" && validDb((x as { db?: unknown }).db);

function loadCached(): { v: number; dirty: boolean; db: DB } | null {
  const raw = read<unknown>(LS);
  if (!validCache(raw)) return null;
  if (HOTEL.id === "sample" && raw.db.layout && raw.db.layout !== "sample") {
    const dest = `${LS}@${raw.db.layout}`;
    try { if (!localStorage.getItem(dest)) localStorage.setItem(dest, JSON.stringify(raw)); localStorage.removeItem(LS); } catch { /* ignore */ }
    return null;
  }
  return raw;
}
const cached = loadCached();
const route = () => { const [cur = "home", arg = ""] = decodeURIComponent(location.hash.replace(/^#\/?/, "")).split("~"); return { cur: cur || "home", arg }; };
let s: S = { me: ME, login: "", db: cached ? up(cached.db) : seed(), v: cached?.v ?? 0, dirty: cached?.dirty ?? false, sync: "saved", clash: null, choose: false, keys: false, tabs: read<string[]>(LS + "-tabs") ?? [], ...route(), guide: false, menu: innerWidth >= 1100 && localStorage.getItem("realta-lab-1-menu") !== "0", paper: null, find: false, who: false, settings: false, moving: false, theme: (["light", "dark"] as const).find((t) => t === localStorage.getItem("theme")) ?? "system", msg: null };
const subs = new Set<() => void>();
export const get = () => s;
export function set(p: Partial<S>) { s = { ...s, ...p }; subs.forEach((f) => f()); }
export const useS = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), get);
export const useDb = () => useS().db;
let quotaWarned = false;
const local = () => {
  if (!s.me) return;
  try { localStorage.setItem(LS, JSON.stringify({ v: s.v, dirty: s.dirty, db: s.db })); }
  catch { if (!quotaWarned) { quotaWarned = true; say("This device has no local storage space left. Your work still saves to the cloud.", true); } }
};

/** text of open forms, kept on this device only. The key has the person, the case, the program and the record, so text never moves to another record */
type Draft = Record<string, any>;
const FORMS = () => LS + "-forms", WEEK = 7 * 864e5;
const drafts = () => Object.entries(read<Record<string, { at: number; v: Draft }>>(FORMS()) ?? {}).filter(([, x]) => x?.at > Date.now() - WEEK && !!x.v && typeof x.v === "object");
export const draftKey = (k: string) => [s.db.user, s.db.cas?.at ?? "", s.cur, s.arg, k].join("|");
export const draftOf = (key: string): Draft | undefined => drafts().find(([k]) => k === key)?.[1].v;
let formWarned = false;
/** a login changes the hotel person and the case in the key. An open form still has its old key */
const moved = new Map<string, string>();
/** an empty value removes the text */
export function keepDraft(key0: string, v: Draft = {}) {
  const key = moved.get(key0) ?? key0, L = drafts().filter(([k]) => k !== key); if (Object.keys(v).length) L.push([key, { at: Date.now(), v }]);
  try { localStorage.setItem(FORMS(), JSON.stringify(Object.fromEntries(L.slice(-40)))); }
  catch { if (!formWarned) { formWarned = true; say("This device has no local storage space left. Text in open forms is not kept", true); } }
}

/** colors of this device. CSS uses light-dark(), so color-scheme on the page is the only switch */
const DARK = matchMedia("(prefers-color-scheme: dark)"), BARS = { light: "#ffffff", dark: "#0c0c0d" };
export const isDark = () => (s.theme === "system" ? DARK.matches : s.theme === "dark");
const paint = () => { document.documentElement.style.colorScheme = s.theme === "system" ? "" : s.theme; for (const m of document.querySelectorAll<HTMLMetaElement>("meta[name=theme-color]")) m.content = BARS[isDark() ? "dark" : "light"]; };
export function setTheme(theme: Theme) { if (theme === "system") localStorage.removeItem("theme"); else localStorage.setItem("theme", theme); set({ theme }); paint(); }
DARK.addEventListener("change", () => { paint(); set({}); }); paint();
/** save this hotel, then load the page again with the other one. Work that cannot be sent now stays on this device and goes later */
export async function useHotel(id: string) {
  if (id === HOTEL.id || s.moving) return; set({ moving: true }); await flush();
  localStorage.setItem(PICK, id); history.replaceState(null, "", "#/home"); location.reload();
}
async function flush() {
  if (s.dirty && !s.clash && s.sync !== "login") await push();
  for (let i = 0; i < 20 && s.dirty && s.sync !== "offline" && s.sync !== "login" && s.sync !== "conflict"; i++) { await push(); if (s.dirty) await new Promise((r) => setTimeout(r, 250)); }
}

const post = (path: string, body: unknown, method = "POST") => fetch(path, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
/** one request about accounts. It gives the answer, or the text of the problem */
export async function call<T>(path: string, body: unknown, method?: string): Promise<{ ok: T } | { bad: string }> {
  try { const r = await post(path, body, method), j = (await r.json()) as T & { error?: string }; return r.ok ? { ok: j } : { bad: j.error ?? `Server error ${r.status}` }; } catch { return { bad: "No answer from the server. Check the internet connection" }; }
}
/** log in without a reload when the hotel stays the same, so an open form keeps its text. Gives the text of the problem */
export async function logIn(name: string, pass: string): Promise<string> {
  const x = await call<Me>("/api/login", { name, pass }); if ("bad" in x) return x.bad;
  const me = x.ok, act = s.login === "act", may = me.hotels.some((h) => h.id === HOTEL.id), pick = localStorage.getItem(PICK), to = me.hotels.find((h) => h.id === pick) ?? me.hotels[0];
  if (s.me) { if (s.me.name !== me.name || !may) location.reload(); else { set({ me, login: "", sync: s.dirty ? "saving" : "saved" }); if (s.dirty) later(); else void pull(); } return ""; }
  if (!may || (!act && to?.id !== HOTEL.id)) { location.reload(); return ""; }
  let cloud: { v: number; data?: string | null }, db: DB | null;
  try { const r = await fetch(`/api/state?h=${HOTEL.id}&v=-1`); if (!r.ok) throw 0; cloud = (await r.json()) as typeof cloud; db = cloud.data ? up(await unpack(cloud.data)) : null; } catch { location.reload(); return ""; }
  localStorage.setItem(PICK, HOTEL.id);
  const text = drafts().filter(([k]) => k.split("|")[2] === s.cur), mine = `${LS}-forms`; LS = keyOf(me);
  // work of this person that this device could not send before comes first
  const c = loadCached(), n = c?.dirty ? { db: up(c.db), v: c.v, dirty: true } : db ? { db, v: cloud.v, dirty: false } : { db: c ? up(c.db) : seed(), v: 0, dirty: true };
  s = { ...s, ...n, me, login: "", sync: n.dirty ? "saving" : "saved" };
  for (const [k, d] of text) { const to = [s.db.user, s.db.cas?.at ?? "", ...k.split("|").slice(2)].join("|"); keepDraft(to, d.v); moved.set(k, to); }
  localStorage.removeItem(mine); set({}); local(); if (s.dirty) later();
  say(`Logged in as ${me.name}${act ? ". Press the button again to save" : ""}`); return "";
}
/** saved work goes away from this device. Work that is not in the cloud yet stays for the next login of this person */
export async function logOut() {
  set({ moving: true }); await flush(); const x = await call("/api/logout", {}); if ("bad" in x) { set({ moving: false }); return say(x.bad, true); }
  if (!s.dirty) localStorage.removeItem(LS); set({ dirty: false }); history.replaceState(null, "", "#/home"); location.reload();
}

export const go = (id: string, arg = "") => { location.hash = `/${id}${arg ? `~${encodeURIComponent(arg)}` : ""}`; };
const open = () => { const r = route(); const tabs = BYID.has(r.cur) && !s.tabs.includes(r.cur) ? [...s.tabs, r.cur].slice(-12) : s.tabs; try { localStorage.setItem(LS + "-tabs", JSON.stringify(tabs)); } catch { /* ignore */ } set({ ...r, tabs, ...(innerWidth < 1100 ? { menu: false } : {}), paper: null, find: false }); };
addEventListener("hashchange", open); open();
export function closeTab(id: string) { const i = s.tabs.indexOf(id), tabs = s.tabs.filter((t) => t !== id); try { localStorage.setItem(LS + "-tabs", JSON.stringify(tabs)); } catch { /* ignore */ } set({ tabs }); if (s.cur === id) go(tabs[Math.max(0, i - 1)] ?? "home"); }

let mt = 0, mn = 0;
export function say(text: string, bad = false, news: string[] = []) { set({ msg: { text, bad, news, n: ++mn } }); clearTimeout(mt); mt = window.setTimeout(() => set({ msg: null }), bad ? 9000 : news.length ? 6500 : 3500); }
/** IT can remove one button of a program from a menu (SAM01100) */
export const barred = (db: DB, pid: string, act: string) => !!db.groups.find((x) => x.id === db.users.find((u) => u.id === db.user)?.group)?.noBtn?.includes(`${pid} ${act}`.toLowerCase());
/** A visitor can run a rule, for example to print. If the rule changes the hotel, the change is not kept and the login window opens. Only the practice login (pid login) works for a visitor. */
/** Every change goes through here: it works on a copy, writes the log that missions read, and keeps the old data if a rule fails. */
/** called after each saved action, inside the same change */
export const after: ((db: DB) => string[])[] = [(db) => { plan(db); return tick(db); }];
export function run<T>(pid: string, act: string, f: (db: DB) => T, o: { key?: string; ok?: string | ((r: T) => string); quiet?: boolean } = {}): boolean {
  const db = structuredClone(s.db);
  try { const k = db.locks.find((x) => x.pid === pid && x.user !== db.user); if (k && !/^(Print|Refresh)/.test(act)) throw new Err(`Data ${k.key} is locked by user ${k.user}. Close the program there, or End Task in SAM01300 - User Locking`); const srv = db.devices.find((x) => x.id === "RHAP-SRV"); if (srv && !srv.ok && !["lab", "mission", "login", "office", "desk", "loyalty"].includes(pid)) throw new Err(`Cannot connect to the Rhapsody server: ${srv.fault}. Report to IT`); const g = db.groups.find((x) => x.id === db.users.find((u) => u.id === db.user)?.group); if (barred(db, pid, act)) throw new Err(`Menu ${g!.id} has no access to button ${act}. IT gives it in SAM01100, Button access`); openDay(db); const was = s.me || pid === "login" ? "" : JSON.stringify(db), r = f(db); if (was) { if (JSON.stringify(db) !== was) { if (!o.quiet) set({ login: "act" }); return false; } say(typeof o.ok === "function" ? o.ok(r) : o.ok ?? `${act} is complete`); return true; } if (pid !== "office") logAct(db, pid, act, o.key ?? ""); const news = after.flatMap((x) => x(db)); s = { ...s, db, dirty: true }; local(); later(); if (!o.quiet) say(typeof o.ok === "function" ? o.ok(r) : o.ok ?? `${act} is complete`, false, news); else if (news.length) say(news[0]!, false, news.slice(1)); else set({}); return true; }
  catch (e) { if (!(e instanceof Err)) console.error(e); say(e instanceof Err ? e.message : `Unexpected error: ${String(e)}`, true); return false; }
}
/** change the person without a password. The real login is the button Log in with password */
export const actAs = (id: string) => run("login", "Switch User", (db) => { const u = db.users.find((x) => x.id === id); if (!u) throw new Err("User not found"); if (u.locked || u.inactive || !u.group) throw new Err(`${id} is ${u.locked ? "locked" : u.inactive ? "inactive" : "without a menu"}. IT must correct it in SAM01200`); db.user = id; return u; }, { ok: (u) => `You work as ${u.name.split(" ")[0]}, ${u.pos || "no position"}` });
/** coworkers answer while this page has the focus, so two devices do not answer at the same time */
setInterval(() => { if (!s.me || document.visibilityState !== "visible" || !document.hasFocus() || !ready(s.db)) return; let T: string[] = []; run("office", "Answer", (db) => { T = work(db); }, { ok: () => T.join(". ") || "Your coworkers are busy" }); }, 5000);
export const toggleMenu = () => { if (innerWidth >= 1100) localStorage.setItem("realta-lab-1-menu", s.menu ? "0" : "1"); set({ menu: !s.menu }); };
export function reset() { if (!s.me) return set({ login: "act" }); localStorage.removeItem(FORMS()); s = { ...s, db: keepGame(s.db, up(seed())), dirty: true }; local(); later(); say(`${HOTEL.name} is back to day one`); }

/** a big hotel is packed before it goes to the cloud, about ten times smaller */
async function pack(db: DB) { const text = JSON.stringify(db); if (typeof CompressionStream === "undefined" || text.length < 200_000) return text; const b = new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()); let x = ""; for (let i = 0; i < b.length; i += 8192) x += String.fromCharCode(...b.subarray(i, i + 8192)); return JSON.stringify({ sysDate: db.sysDate, rsv: [], gz: btoa(x) }); }
async function unpack(text: string): Promise<DB> {
  const j = JSON.parse(text) as DB & { gz?: string };
  if (!j.gz) return j;
  if (typeof DecompressionStream === "undefined") throw new Err("This browser cannot read compressed cloud saves. Update your browser.");
  const b = Uint8Array.from(atob(j.gz), (c) => c.charCodeAt(0));
  return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).text()) as DB;
}
/** actions that only copy a has */
export const onlyIn = (a: DB, b: DB) => {
  const K = new Map(b.log.map((x) => [x.n, x.at])); let i = a.log.length;
  while (i && K.get(a.log[i - 1]!.n) !== a.log[i - 1]!.at) i--;
  return a.log.slice(i);
};
export const spareInfo = () => read<Spare>(`${LS}-spare`);
export async function decide(keep: "mine" | "cloud") {
  const c = s.clash; if (!c) return;
  let mine: DB, text: string;
  do { mine = s.db; text = await pack(keep === "mine" ? c.db : mine); } while (s.db !== mine);
  try { localStorage.setItem(`${LS}-spare`, JSON.stringify({ at: now(), from: keep === "mine" ? "cloud" : "device", text } satisfies Spare)); }
  catch { return say("This device has no space for a spare copy. Nothing changed", true); }
  if (keep === "cloud") set({ db: c.db, v: c.v, dirty: false, sync: "saved", clash: null, choose: false });
  else set({ v: c.v, dirty: true, sync: "saving", clash: null, choose: false });
  local(); if (keep === "mine") void push();
  say(keep === "mine" ? "Your copy goes to the cloud. The server copy is a spare in Settings" : "The server copy is open. Your copy is a spare in Settings");
}
export async function useSpare() {
  const sp = spareInfo(); if (!sp) return;
  let alt: DB;
  try { alt = up(await unpack(sp.text)); } catch (e) { return say(e instanceof Err ? e.message : "Spare copy could not be opened", true); }
  let cur: DB, text: string;
  do { cur = s.db; text = await pack(cur); } while (s.db !== cur);
  try { localStorage.setItem(`${LS}-spare`, JSON.stringify({ at: now(), from: "device", text } satisfies Spare)); }
  catch { return say("This device has no space for a spare copy. Nothing changed", true); }
  set({ db: alt, dirty: true, sync: "saving", clash: null, choose: false });
  local(); later();
  say("The spare copy is open. Your previous copy is saved as the new spare");
}

// cloud: optimistic version number; conflicts keep both copies until the user chooses
let st = 0, busy = false, lastPullAt = 0;
const later = () => { clearTimeout(st); st = window.setTimeout(push, 2500); };
async function push() {
  if (!s.me || s.clash) return;
  if (busy) return later(); if (!s.dirty) return; busy = true; set({ sync: "saving" }); const sent = s.db;
  try {
    const r = await post(`/api/state?h=${HOTEL.id}&u=${s.me.name}`, { base: s.v, data: await pack(sent) }, "PUT");
    if (r.status === 401) set({ sync: "login" });
    else if (r.status === 403) { set({ sync: "offline" }); say("Your account cannot open this hotel now. Ask the admin", true); }
    else if (r.status === 409) {
      const r2 = await fetch(`/api/state?h=${HOTEL.id}&v=-1`);
      if (r2.status === 401) set({ sync: "login" });
      else if (!r2.ok) set({ sync: "offline" });
      else {
        const j = (await r2.json()) as { v: number; data?: string | null };
        if (j.data) { const db = up(await unpack(j.data)); set({ sync: "conflict", clash: { v: j.v, db } }); say("This hotel has two copies. Choose which copy to keep.", true); }
        else set({ sync: "offline" });
      }
    }
    else if (r.status === 413) { set({ sync: "offline" }); say("The practice hotel is too big to save. Use HTB03100 to archive, or reset it in IT lab", true); }
    else if (!r.ok) throw new Error(String(r.status));
    else { const { v } = (await r.json()) as { v: number }; const same = s.db === sent; set({ v, dirty: !same, sync: "saved" }); local(); if (!same) later(); }
  } catch { set({ sync: "offline" }); window.setTimeout(later, 8000); } finally { busy = false; }
}
export { push as saveNow };
export async function pull(force = false) {
  if (!s.me || s.clash || busy || (s.dirty && !force)) return;
  const nowMs = Date.now();
  if (!force && nowMs - lastPullAt < 3000) return;
  lastPullAt = nowMs;
  try {
    const r = await fetch(`/api/state?h=${HOTEL.id}&v=${force ? -1 : s.v}`); if (r.status === 401) return set({ sync: "login" }); if (!r.ok) throw 0;
    const j = (await r.json()) as { v: number; data?: string | null };
    if (s.clash || (s.dirty && !force)) return;
    if (j.data) { const db = up(await unpack(j.data)); if (s.clash || (s.dirty && !force)) return; set({ db, v: j.v, dirty: false, sync: "saved" }); local(); } else if (j.v === 0) { set({ v: 0, dirty: true }); later(); } else set({ sync: "saved" });
  } catch { set({ sync: "offline" }); }
}
addEventListener("storage", (e) => {
  if (!s.me || e.key !== LS || !e.newValue || s.clash) return;
  try {
    const next = JSON.parse(e.newValue) as unknown;
    if (!validCache(next)) return;
    if (!s.dirty || next.v > s.v) set({ db: up(next.db), v: next.v, dirty: next.dirty, sync: next.dirty ? "saving" : "saved" });
  } catch { /* ignore */ }
});
addEventListener("focus", () => void pull()); addEventListener("online", () => (s.dirty ? later() : void pull()));
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && s.dirty) void push(); else if (document.visibilityState === "visible") void pull(); });
if (s.dirty) later(); else void pull();

export const allowed = (db: DB, id: string) => { const p = BYID.get(id); if (!p) return true; const g = db.groups.find((x) => x.id === db.users.find((u) => u.id === db.user)?.group); return !!g && (g.mods.includes("*") || g.mods.includes(p.mod) || !!g.allow?.includes(id)) && !g.deny.includes(id); };
