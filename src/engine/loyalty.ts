// A loyalty programme of a hotel chain, for learning. It is outside Realta.
// Levels, points per euro and exclusions follow the public terms of Accor ALL, read on 24 December 2026. Items marked "practice" are rules of this lab.
import { addDays, by, need, nights, now, sum, type DB, type FolioLine, type Row, type Rsv } from "./db";
import * as fo from "./fo";
import { rec, see, tab } from "./tables";

/** pts = reward points for each 10 euro at a standard brand. nights or sp in one calendar year give the level */
export const TIERS = [{ n: "Classic", nights: 0, sp: 0, pts: 25 }, { n: "Silver", nights: 10, sp: 2000, pts: 31 }, { n: "Gold", nights: 30, sp: 7000, pts: 37 }, { n: "Platinum", nights: 60, sp: 14000, pts: 44 }, { n: "Diamond", nights: Infinity, sp: 26000, pts: 50 }] as const;
export const AR = "C-0005", SP10 = 25, BLOCK = 2000, BLOCK_EUR = 40, EUR = 18000;
export interface Loy extends Row { id: string; guest: string; name: string; join: string; year: string; nights: number; sp: number; points: number; keep: number; last: string }
/** taxi, damage, no show and money moves are not a stay. Service charge and tax are never in the base amount */
const SKIP = ["TRSP", "DMG", "NOSHOW", "PAIDOUT", "TRFIN", "TRFOUT"];

export const eurRate = (db: DB) => Number([...tab(db, "GSM01200")].reverse().find((x) => x.code === "EUR")?.local_currency_rate) || EUR;
export const reached = (m: { nights: number; sp: number }) => TIERS.reduce((a, t, i) => (m.nights >= t.nights || m.sp >= t.sp ? i : a), 0);
export const level = (m: Loy) => TIERS[Math.max(m.keep, reached(m))]!;
/** a guest without a profile is known by name */
const who = (r: Rsv) => r.guest || fo.guestName(r);
/** the member as of the system date: a new year starts the counters again, and points end after 365 days without a stay */
export function current(db: DB, m: Loy): Loy {
  const y = db.sysDate.slice(0, 4), x = { ...m };
  if (x.year < y) { x.keep = Number(y) - Number(x.year) === 1 ? reached(m) : 0; x.year = y; x.nights = 0; x.sp = 0; }
  if (x.points && nights(x.last, db.sysDate) > 365) x.points = 0;
  return x;
}
export const loyals = (db: DB) => (see(db, "LOYAL") as Loy[]).map((m) => current(db, m));
export const loyal = (db: DB, id = "") => loyals(db).find((m) => m.id === id);
const put = (db: DB, m: Loy, text: string, d: { points?: number; sp?: number; nights?: number }, rsv = "") => {
  Object.assign(m, { points: m.points + (d.points ?? 0), sp: m.sp + (d.sp ?? 0), nights: m.nights + (d.nights ?? 0) }); if ((d.points ?? 0) > 0) m.last = db.sysDate;
  Object.assign(rec(db, "LOYAL").find((x) => x.id === m.id)!, m);
  rec(db, "LOYTX").push({ id: `LT${(db.seq.loytx = (db.seq.loytx ?? 0) + 1)}`, date: db.sysDate, member: m.id, name: m.name, rsv, text, points: d.points ?? 0, sp: d.sp ?? 0, nights: d.nights ?? 0, at: now(), by: db.user });
};
const get = (db: DB, id = "") => { const m = loyal(db, id); need(m, "Link a member to this reservation first"); return m!; };

export function enroll(db: DB, rsv: string) {
  const r = fo.getRsv(db, rsv), name = fo.guestName(r); need(!r.loy, `This reservation already has member ${r.loy}`); need(!["Cancel", "No Show", "Checked Out"].includes(r.status), `Reservation is ${r.status}. Enroll the guest before check out`);
  const old = loyals(db).find((m) => m.guest === who(r)); need(!old, `${name} is already member ${old?.id}. Use Link Member`);
  const m: Loy = { id: `LY${String((db.seq.loyal = (db.seq.loyal ?? 0) + 1)).padStart(5, "0")}`, guest: who(r), name, join: db.sysDate, year: db.sysDate.slice(0, 4), nights: 0, sp: 0, points: 0, keep: 0, last: db.sysDate };
  rec(db, "LOYAL").push(m); r.loy = m.id; return m;
}
export function link(db: DB, rsv: string, id: string) { const r = fo.getRsv(db, rsv), m = get(db, id); need(!["Cancel", "No Show", "Checked Out"].includes(r.status), `Reservation is ${r.status}`); need(m.guest === who(r), `${m.name} does not stay in this room. Only the guest who stays can earn points`); r.loy = m.id; }
export const credited = (db: DB, rsv: string) => see(db, "LOYTX").find((x) => x.rsv === rsv && x.text === "Stay");
const usedPts = (db: DB, r: Rsv) => -sum(db.folio.filter((l) => l.folio === r.id && !l.void && l.pay && l.ar === AR), (l) => l.amt);
/** why a stay earns nothing */
export function blocks(db: DB, r: Rsv): string[] {
  const L: string[] = []; if (r.ta || r.src === "OTA" || r.seg === "OTA") L.push("The booking came through a travel agent or an online agent"); if (r.houseUse || r.compl || !r.amt) L.push("The room is free or house use"); if (r.group && r.pay === "City Ledger") L.push("The organiser of the group pays the room");
  if (r.status !== "Checked Out") L.push("The guest is not checked out"); else if (fo.bal(db, r.id)) L.push("The folio is not paid in full"); if (credited(db, r.id)) L.push("The points of this stay are already credited"); return L;
}
export function calc(db: DB, r: Rsv, m = loyal(db, r.loy)) {
  const L = db.folio.filter((l: FolioLine) => l.folio === r.id && !l.void && !l.pay), gross = sum(L, (l) => l.amt), base = sum(L.filter((l) => !SKIP.includes(l.code)), (l) => l.base), out = gross - base;
  // practice: the part that is paid with points earns nothing
  const part = gross > 0 ? Math.max(0, 1 - usedPts(db, r) / gross) : 0, eur = (base * part) / eurRate(db), t = m ? level(m) : TIERS[0];
  const stayed = r.dayUse ? 0 : Math.max(0, nights(r.arr, r.dep < db.sysDate ? r.dep : db.sysDate));
  return { gross, base, out, eur, tier: t.n, rate: t.pts, points: Math.round((eur / 10) * t.pts), sp: Math.round((eur / 10) * SP10), nights: stayed };
}
export function credit(db: DB, rsv: string) { const r = fo.getRsv(db, rsv), m = get(db, r.loy), L = blocks(db, r); need(!L.length, `No points. ${L[0]}`); const c = calc(db, r, m); need(c.points > 0, "This folio has no amount that earns points"); put(db, m, "Stay", c, r.id); return c; }
export function payPoints(db: DB, rsv: string, pts: number) {
  const r = fo.getRsv(db, rsv), m = get(db, r.loy); need(r.status === "In House", "The guest must be in house"); need(pts > 0 && pts % BLOCK === 0, `Use steps of ${BLOCK} points`); need(m.points >= pts, `${m.name} has ${m.points} points`);
  const amt = Math.round((pts / BLOCK) * BLOCK_EUR * eurRate(db)); fo.payFolio(db, r.id, "City Ledger", amt, { ar: AR, desc: `Loyalty ${pts} points` }); put(db, m, "Payment with points", { points: -pts }, r.id); return amt;
}
export function practice(db: DB, id: string, v: { points: number; sp: number; nights: number }) { const m = get(db, id); need([v.points, v.sp, v.nights].every((x) => Number.isInteger(x) && x >= 0) && v.points + v.sp + v.nights > 0, "Input a number of points or nights"); put(db, m, "Practice points", v); }
export const expires = (m: Loy) => addDays(m.last, 365);
export const loyCustomer = (db: DB) => { if (!by(db.customers, "code", AR)) db.customers.push({ code: AR, name: "Loyalty Programme", type: "Company", term: 30, limit: 500_000_000, status: "Open without Approval" }); };
