// The whole practice hotel is one JSON value. Every module reads and writes this same value,
// so a dinner charged to a room really reaches the folio, night audit, income audit and GL.
export type Row = Record<string, unknown> & { id?: string };
export interface JLine { acc: string; d: number; c: number; memo?: string }
export interface Room { no: string; type: string; bed: string; tower: string; floor: string; hk: "Clean" | "Dirty" | "Inspected"; section: string; boy?: string; dnd?: boolean; hkf?: "Vacant" | "Occupied"; noLug?: boolean; sleep?: boolean }
export interface Maint { id: string; room: string; from: string; to: string; status: string; type: string; reason: string; remark: string; released?: boolean }
export type RsvStatus = "Definite" | "Tentative" | "Waiting List" | "Inquiry" | "Cancel" | "No Show" | "In House" | "Checked Out";
export interface Note { type: string; text: string; by: string; at: string; dept?: string; done?: boolean }
export interface Rsv {
  id: string; no: string; seq: number; status: RsvStatus; title: string; last: string; first: string; sex: string; guest: string;
  company: string; ta: string; arr: string; dep: string; adl: number; chd: number; inf: number; type: string; rateType: string; rate: string; amt: number;
  seg: string; gtd: string; pay: string; pov: string; src: string; phone: string; email: string; contact: string; remark: string;
  room: string; group: string; vip: string; walkIn?: boolean; houseUse?: boolean; compl?: boolean; tel: boolean; outlet: boolean; reconf?: boolean; dnm?: string;
  notes: Note[]; traces: Note[]; msgs: Note[]; addCharges: { code: string; amt: number; desc: string; every: boolean }[];
  ciAt?: string; coAt?: string; keys: number; chargedTo?: string; log: string[]; cancelReason?: string; feeCharged?: boolean;
  /** share: the main guest and the sharers use one room; pct is the part of the room charge */
  shareOf?: string; pct?: number; dayUse?: boolean; dayDone?: boolean; daily?: Record<string, number>; depReq?: { amt: number; due: string }; req?: string[]; att?: string[]; limit?: number; cashOnly?: boolean; arch?: boolean;
  /** member number of the loyalty programme (outside Realta) */ loy?: string;
}
export interface FolioLine { id: number; folio: string; split: string; date: string; at: string; code: string; desc: string; base: number; sc: number; tax: number; amt: number; pay?: string; ref: string; by: string; src?: string; void?: string; ar?: string; rev?: Record<string, number> }
export interface EvLine { code: string; name: string; qty: number; price: number }
export interface Grp { code: string; name: string; arr: string; dep: string; company: string; status?: "Definite" | "Tentative" | "Registered" | "Check Out" | "Cancel"; type?: string; rate?: string; block?: Record<string, number>; pay?: string; log?: string[] }
export interface Shift { user: string; date: string; shift: number; beg: number; status: "Open" | "Closed"; openAt: string; closeAt?: string; secondary?: string }
export interface Deposit { no: string; date: string; from: string; paid: string; amt: number; ref: string; remark: string; by: string; alloc: { rsv: string; amt: number }[]; closed?: boolean; applied: number; info?: string }
export interface BillItem { code: string; name: string; cat: string; qty: number; price: number; disc: number; sent: number; req: string; split: string; seat: number }
export interface Bill { no: string; outlet: string; table: string; pax: number; date: string; at: string; room: string; zone: string; items: BillItem[]; billNo?: string; status: "Open" | "Billed" | "Settled" | "Void"; settle: { method: string; amt: number; ref: string; tips: number }[]; by: string; waiter: string; reason?: string; changes: string[]; disc?: string; card?: string; officer?: string; dept?: string; food?: number; bev?: number }
export interface KOrder { id: number; bill: string; outlet: string; table: string; kitchen: string; at: string; items: string[]; status: "New" | "Cooking" | "Served" }
export type DocStatus = "DRAFT" | "OPEN" | "SUBMITTED" | "APPROVED" | "COMMITTED" | "CLOSED" | "REJECTED" | "DELETED" | "VOID" | "HOLD" | "CANCEL";
export interface DocLine { code: string; name: string; qty: number; price: number; amt: number; fc?: number; side?: "D" | "C"; memo?: string; ref?: string; done?: number; wh?: string }
export interface Doc {
  no: string; pid: string; mod: string; date: string; dept: string; party: string; cash: string; ref: string; desc: string; status: DocStatus;
  amount: number; tax: number; lines: DocLine[]; due?: string; paid: number; src?: string; wh?: string; whTo?: string; urgent?: boolean; reason?: string; cur?: string; fx?: number;
  every?: number; times?: number; applied?: number; recon?: boolean; by: string; at: string; log: string[]; chk?: "Bank In" | "Clear" | "Hold" | "Bounce";
  /** approval: need = positions that must sign, apv = signatures, wait = when a coworker answers, ask = question of the approver */
  need?: string[]; apv?: { pos: string; user: string; at: string; as?: string }[]; wait?: { u: string; at: string; n?: number }; ask?: { by: string; q: string }; note?: string;
  /** sim = made by a coworker of the lab. judge = your decision was right (1) or wrong (0). back = returned value */
  sim?: boolean; judge?: 0 | 1; paid1?: boolean; back?: number;
}
export interface SubJ { no: string; mod: string; date: string; ref: string; desc: string; lines: JLine[]; status: "NEW" | "TRANSFERRED" | "PROCESSED" }
export interface IA { date: string; lines: (JLine & { group: string })[]; status: "AUDIT" | "TRANSFERRED" }
export interface User { id: string; name: string; pos: string; pw: string; email: string; group: string; locked?: boolean; inactive?: boolean; tries: number; cashier: boolean; pwAt: string; mustChange?: boolean; noExpire?: boolean; delMenu?: string; dept?: string }
export interface Asset { no: string; name: string; cat: string; dept: string; date: string; cost: number; life: number; accum: number; status: "Active" | "Discarded" | "Sold"; loc: string }
export interface Product { code: string; name: string; cat: string; unit: string; cost: number; min: number; acc: string; stock: Record<string, number> }
export interface Move { date: string; code: string; wh: string; qty: number; cost: number; ref: string; pid: string }
export interface LogRow { n: number; at: string; user: string; pid: string; act: string; key: string; note: string }
export interface Device { id: string; name: string; kind: "Printer" | "Encoder" | "Workstation" | "Service"; loc: string; ok: boolean; fault: string; fix: string }
export interface Ticket { id: number; title: string; from: string; body: string; kind: string; target: string; open: boolean; at: string; closedAt?: string; hint?: boolean }
/** daily work of the learning game: kept when the practice hotel is reset */
export interface GameDay { date: string; from: number; at: string; base: Record<string, number>; tasks: { id: string; p: Record<string, string | number>; done?: boolean }[]; quiz: { id: string; pick?: number }[]; bonus?: boolean; swap?: boolean }
export interface Game { xp: number; seen: number; streak: number; best: number; last: string; days: number; perfect: number; hist: string[]; got: Record<string, string>; done: Record<string, string>; cnt: Record<string, number>; quiz: Record<string, { ok: number; miss: number; due: string; fixed?: boolean }>; kinds: string[]; clean: number; solved: number; week?: { key: string; id: string; done?: boolean }; speed: { best: number; day: string; xp: number }; day?: GameDay;
  /** cases: solved cases. judge: decisions as an approver. shifts: last system date with a full shift for each user, n = all shifts */
  cases?: Record<string, { at: string; hints: number; tries: number }>; judge?: { ok: number; n: number }; shifts?: Record<string, string>; shiftN?: number }
export interface DB {
  v: number; hotel: string; /** id of the hotel profile that made the rooms */ layout?: string; sysDate: string; auditDate: string | null; backup: string | null; roomCharge: string | null; lastAudit: string;
  periods: Record<string, { cur: string; soft: string | null }>;
  user: string; seq: Record<string, number>;
  users: User[]; groups: { id: string; name: string; mods: string[]; deny: string[]; noBtn?: string[]; allow?: string[] }[]; security: { minLen: number; maxTries: number; expDays: number; policy: string };
  logins: { at: string; user: string; ok: boolean; note: string }[];
  rooms: Room[]; maint: Maint[]; roomTypes: { code: string; name: string; cat: string; max: number; price: number }[];
  rates: { code: string; name: string; type: string; cls: string; bf: boolean; mul: number; compl?: boolean }[];
  guests: { id: string; title: string; last: string; first: string; sex: string; nat: string; phone: string; email: string; vip: string; stays: number; idno: string }[];
  companies: { code: string; name: string; kind: "Company" | "Travel Agent"; ar: string; city: string; contact: string }[];
  rsv: Rsv[]; groupsM: Grp[]; folio: FolioLine[]; deposits: Deposit[]; shifts: Shift[];
  outlets: { code: string; name: string; kind: "FB" | "Retail"; tables: number }[]; kitchens: { code: string; name: string; printer: string }[];
  menu: { code: string; name: string; cat: string; outlet: string; price: number; kitchen: string; soldOut?: boolean; recipe?: { p: string; q: number }[] }[];
  bills: Bill[]; korders: KOrder[];
  coa: { code: string; name: string; type: "A" | "L" | "E" | "R" | "X"; group: string }[]; depts: { code: string; name: string }[];
  cashbanks: { code: string; name: string; kind: "cash" | "bank"; acc: string }[];
  suppliers: { code: string; name: string; cat: string; term: number; phone: string; status: string }[];
  customers: { code: string; name: string; type: string; term: number; limit: number; status: string }[];
  products: Product[]; warehouses: { code: string; name: string; dept: string }[]; moves: Move[];
  docs: Doc[]; sj: SubJ[]; ia: IA[]; assets: Asset[]; budget: Record<string, number>; budgets?: Record<string, Record<string, number>>;
  events: { no: string; name: string; customer: string; venue: string; date: string; from: string; to: string; pax: number; layout: string; status: string; amt: number; charged?: boolean; menu?: EvLine[]; equip?: EvLine[]; labor?: EvLine[]; sub?: Row[]; instr?: Row[]; notes?: Row[]; type?: string; dep?: string; reason?: string; closedAt?: string }[];
  lostFound: Row[]; rec: Record<string, Row[]>; log: LogRow[]; devices: Device[]; tickets: Ticket[];
  /** record locks (SAM01300) and logins that did not close (SAM01500) */
  locks: { user: string; pid: string; at: string; key: string; table: string }[]; stuck: { user: string; pc: string; at: string }[];
  missions: Record<string, { from: number; done?: string; n?: number; at?: number }>;
  game?: Game;
  /** messages between people of the hotel, newest last */
  mail?: Mail[]; cas?: { id: string; ctx: Record<string, string | number>; hints: number; tries: number; at: string };
}
export interface Mail { id: number; at: string; day: string; from: string; to: string; text: string; no?: string; read?: boolean }

export class Err extends Error {}
export const fail = (m: string): never => { throw new Err(m); };
export const need = (ok: unknown, m: string): void => { if (!ok) throw new Err(m); };
export const addDays = (d: string, n: number) => { const t = new Date(d + "T00:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
export const nights = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const period = (d: string) => d.slice(0, 7);
export const nextPeriod = (p: string) => { const [y, m] = p.split("-").map(Number) as [number, number]; return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`; };
export const prevPeriod = (p: string) => { const [y, m] = p.split("-").map(Number) as [number, number]; return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`; };
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const fmtDate = (d?: string | null) => (d && /^\d{4}-\d\d-\d\d/.test(d) ? `${Number(d.slice(8, 10))}-${MON[Number(d.slice(5, 7)) - 1]}-${d.slice(0, 4)}` : d ?? "");
export const fmtPeriod = (p?: string | null) => !p ? "" : `${MON[Number(p.slice(5, 7)) - 1]} ${p.slice(0, 4)}`;
export const money = (n: number) => (Math.round(n) || 0).toLocaleString("en-US");
export const sum = <T,>(a: T[], f: (x: T) => number) => a.reduce((s, x) => s + f(x), 0);
export const now = () => new Date().toISOString();
/** local clock time and date of a saved time */
export const hm = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "");
export const dt = (iso?: string) => { if (!iso) return ""; const d = new Date(iso); return isNaN(+d) ? iso : `${d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })} ${hm(iso)}`; };
export const next = (db: DB, k: string, pre: string, w = 5) => { const n = (db.seq[k] ?? 0) + 1; db.seq[k] = n; return pre + String(n).padStart(w, "0"); };
export const SC = 0.1, TAX = 0.1; // 10% service, then 10% regional hotel tax on base + service
export const nett = (base: number) => { const sc = Math.round(base * SC), tax = Math.round((base + sc) * TAX); return { base, sc, tax, amt: base + sc + tax }; };
export const fromNett = (n: number) => { const s = n < 0 ? -1 : 1, a = Math.abs(n); let base = Math.round(a / ((1 + SC) * (1 + TAX))); for (const c of [base, base - 1, base + 1]) if (c >= 0 && nett(c).amt === a) { base = c; break; } const sc = Math.round(base * SC); return { base: s * base, sc: s * sc, tax: s * (a - base - sc), amt: n }; };
export const me = (db: DB) => db.users.find((u) => u.id === db.user) ?? db.users[0]!;
export const by = <T, K extends keyof T>(a: T[], k: K, v: T[K]) => a.find((x) => x[k] === v);
export function logAct(db: DB, pid: string, act: string, key = "", note = "") {
  const n = (db.seq.log ?? 0) + 1; db.seq.log = n;
  db.log.push({ n, at: now(), user: db.user, pid, act, key, note });
  if (db.log.length > 2500) db.log.splice(0, db.log.length - 2500);
}
