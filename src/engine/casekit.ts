// Tools to put a clean, realistic fault into the practice hotel. The cases use them.
import { docAct, saveDoc, TX } from "./acct";
import { canSign, holders, sign, turn } from "./approve";
import { addDays, by, money, need, nett, now, sum, type DB, type Doc, type DocLine, type JLine } from "./db";
import * as fo from "./fo";
import { as, make, signUp } from "./office";
import { addGuest } from "./sim";

export type Ctx = Record<string, string | number>;
export interface Case { id: string; lv: 1 | 2 | 3 | 4 | 5; title: string; from: string; story: (c: Ctx, db: DB) => string; who: string[]; pid: string[]; make: (db: DB) => Ctx; todo: (db: DB, c: Ctx) => string[]; hints: string[]; lesson: string }

export const far = () => "2099-01-01T00:00:00.000Z", doc = (db: DB, c: Ctx, k: string) => by(db.docs, "no", String(c[k])), line = (db: DB, code: string, qty: number, price?: number): DocLine => { const p = by(db.products, "code", code)!, x = price ?? p.cost; return { code, name: p.name, qty, price: x, amt: Math.round(qty * x) }; };
export const acc = (db: DB, code: string, amt: number, side?: "D" | "C"): DocLine => ({ code, name: by(db.coa, "code", code)!.name, qty: 1, price: amt, amt, side });
/** the coworker does not answer by himself in this case */
export const hold = (d: Doc, u: string) => { d.wait = { u, at: far() }; return d; };
/** old papers of a case were signed before today, so a manager who is away today does not stop them */
export const all = (db: DB, d: Doc) => { for (signUp(db, d); d.status === "OPEN" || d.status === "SUBMITTED"; ) { const u = turn(db, d).flatMap((p) => holders(db, p, d.dept)).find((x) => canSign(db, d, x)); if (!u) break; as(db, u, () => sign(db, d)); } return d; }, end = (db: DB, d: Doc) => { all(db, d); as(db, d.by, () => docAct(db, d.no, "Commit")); return d; };
export const st = (d: Doc | undefined, ok: string[], t: string) => (d && ok.includes(d.status) ? [] : [`${t}${d ? `. ${d.no} is ${d.status}` : ""}`]), if1 = (bad: unknown, t: string) => (bad ? [t] : []);
export const freeR = (db: DB, n: number) => { const L = db.rooms.filter((r) => !r.hkf && !fo.maintOn(db, r.no, db.sysDate) && !db.rsv.some((x) => x.room === r.no && ["In House", "Definite", "Tentative"].includes(x.status))); need(L.length >= n, "The hotel is full. Run one day in the IT lab and start the case again"); return L.length >= n + 6 ? L.slice(-n - 6, -6) : L.slice(-n); };
export const net = (db: DB, code: string) => sum(db.docs.filter((d) => d.mod === "GL" && d.status === "COMMITTED"), (d) => sum(d.lines.filter((l) => l.code === code), (l) => (l.side === "D" ? l.amt : -l.amt)));
export const stay = (db: DB, room: string, inh: boolean) => { addGuest(db, inh ? addDays(db.sysDate, -1) : db.sysDate, inh ? 3 : 2); const r = db.rsv.at(-1)!; r.room = room; r.type = by(db.rooms, "no", room)!.type; if (inh) { r.status = "In House"; r.ciAt = now(); r.chargedTo = addDays(db.sysDate, -1); } return r; };
export const dirtyFix = (db: DB, r: string) => { by(db.rooms, "no", r)!.hk = "Clean"; };
/** a purchase chain until the chosen point, signed by the right people */
export function chain(db: DB, code: string, qty: number, to: "PR" | "PO" | "RR" | "INV", o: { got?: number; desc?: string; u?: string; dept?: string } = {}) {
  const dept = o.dept ?? "HK", u = o.u ?? "HK01", desc = o.desc ?? "Stock for next week", p = by(db.products, "code", code)!, party = p.cat === "Beverage" ? "S-0002" : p.cat === "Food" ? "S-0001" : "S-0004", out: Record<string, Doc> = {};
  out.PR = all(db, make(db, u, "PJT00110", { dept, desc, lines: [line(db, code, qty)] })); if (to === "PR") return out; const L = (from: Doc, q = qty) => [{ ...line(db, code, q), ref: from.no }];
  out.PO = all(db, make(db, "PUR01", "PJT01210", { party, dept, desc, src: out.PR.no, ref: out.PR.no, lines: L(out.PR) })); if (to === "PO") return out; const q = o.got ?? qty;
  out.RR = end(db, make(db, "STR01", "PJT02100", { party, dept, desc, wh: "MAIN", src: out.PO.no, ref: `DN-${out.PO.no.slice(-3)}${q}`, lines: L(out.PO, q) })); if (to === "RR") return out;
  out.INV = end(db, make(db, "ACC01", "PJT02200", { party, dept, src: out.RR.no, ref: `INV-${out.RR.no.slice(-4)}`, desc: `Invoice for ${out.RR.no}`, lines: [acc(db, "210-0002", out.RR.amount)] })); return out;
}
/** a journal that is already in GL, as if it came from a module */
export const toGL = (db: DB, d: Doc) => { const j = db.sj.find((x) => x.no === d.no)!; j.status = "TRANSFERRED"; const L: JLine[] = j.lines; j.status = "PROCESSED"; const g: Doc = { no: `CBJ-X${d.no.slice(-4)}`, pid: "GLT00100", mod: "GL", date: d.date, dept: "ANG", party: "", cash: "", ref: d.no, desc: d.desc, status: "COMMITTED", amount: d.amount, tax: 0, paid: 0, by: "CA01", at: now(), log: ["From CBJ-"], lines: L.map((l) => ({ ...acc(db, l.acc, l.d || l.c, l.d ? "D" : "C") })) }; db.docs.push(g); return g; };
export const since = (db: DB, c: Ctx) => db.docs.filter((d) => d.at >= String(c.at));
export const pr = (d: Doc) => TX[d.pid]?.kind === "pr", req = (d: Doc) => TX[d.pid]?.kind === "req";

// ---- the small faults: a hard case can use them again
export const F = {
  draft: { make: (db: DB): Ctx => ({ sr: as(db, "FB01", () => saveDoc(db, "ICT01100", { dept: "FBS", desc: "Water for the bar", wh: "MAIN", whTo: "BAR", lines: [line(db, "B001", 24)] })).no }), todo: (db: DB, c: Ctx) => st(doc(db, c, "sr"), ["CLOSED"], "The water is not in the bar yet") },
  room: {
    make: (db: DB): Ctx => { const L = fo.inHouse(db).filter((r) => !r.shareOf && !r.group); if (L.length < 2) for (const rm of freeR(db, 2 - L.length)) { dirtyFix(db, rm.no); L.push(stay(db, rm.no, true)); } const a = L[0]!, b = L[1]!, l = fo.line(db, { folio: a.id, code: "LNDR", desc: `Laundry ${b.last}`, ...nett(95000), ref: "LND-4471", by: "FO02", rev: { "400-0004": 95000 } }); return { a: a.id, b: b.id, ra: a.room, rb: b.room, nb: b.last, id: l.id, amt: l.amt }; },
    todo: (db: DB, c: Ctx) => { const on = (f: unknown) => sum(db.folio.filter((l) => l.folio === f && !l.void && ((l.ref === "LND-4471" && l.id >= Number(c.id)) || l.id === c.id || (l.code === "LNDR" && l.id > Number(c.id)) || (l.code === "REBATE" && l.id > Number(c.id)))), (l) => l.amt); return [...if1(Math.abs(on(c.a)) > 1, `The laundry is still on the folio of room ${c.ra}`), ...if1(Math.abs(on(c.b) - Number(c.amt)) > 1, `The folio of room ${c.rb} must have the laundry of ${money(Number(c.amt))} one time`)]; },
  },
  twin: {
    make: (db: DB): Ctx => { const x = chain(db, "G004", 60, "INV"), a = x.INV!, b = end(db, make(db, "ACC01", "APT00100", { party: a.party, dept: "ANG", ref: a.ref, desc: "Hotel supplies", lines: [acc(db, "600-0002", a.amount)] })); return { a: a.no, b: b.no, ref: a.ref, rr: x.RR!.no, amt: a.amount }; },
    todo: (db: DB, c: Ctx) => [...st(doc(db, c, "b"), ["VOID"], "The invoice without a receiving record is still in the books"), ...if1(doc(db, c, "a")?.status !== "CLOSED", `${c.a} has the receiving record behind it. It must stay`)],
  },
  gl: {
    make: (db: DB): Ctx => { const d = end(db, make(db, "ACC01", "CBT00200", { cash: "C0002", dept: "ANG", ref: "KW-771", desc: "Repair of the kitchen door", lines: [acc(db, "600-0003", 450000)] })), g = toGL(db, d); return { cb: d.no, glj: g.no, a3: net(db, "600-0003"), a5: net(db, "600-0005") }; },
    todo: (db: DB, c: Ctx) => { const x = Number(c.a3) - net(db, "600-0003"), y = net(db, "600-0005") - Number(c.a5); return [...if1(y !== 450000, `Repair and Maintenance (600-0005) must go up by 450,000. Now it is ${money(y)}`), ...if1(x !== 450000, `IT Expense (600-0003) must go down by 450,000. Now it is ${money(x)}`), ...if1(doc(db, c, "cb")?.status !== "CLOSED", "The payment itself was correct. Do not change it"), ...if1(c.glj && doc(db, c, "glj")?.status !== "COMMITTED", `${c.glj} is a system journal and must stay COMMITTED`)]; },
  },
};
