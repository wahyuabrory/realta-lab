// Practice helper: normal hotel business for one day. It uses the same rules as the screens, so reports and journals stay correct.
import { autoDay } from "./acct";
import { addDays, by, Err, type DB, type Rsv } from "./db";
import * as fo from "./fo";
import { rng } from "./quiz";

import { FIRST, LAST } from "./names";
/** one definite reservation with random practice data */
export function addGuest(db: DB, arr: string, n: number, r: () => number = Math.random) {
  const at = <T,>(L: T[]) => L[Math.floor(r() * L.length)]!, [title, first] = at(FIRST), type = at(db.rooms).type, seg = at(["FIT", "FIT", "CORP", "OTA"]); db.seq.rsv = (db.seq.rsv ?? 0) + 1;
  db.rsv.push({ ...structuredClone(db.rsv[0]!), id: `${db.seq.rsv}-1`, no: String(db.seq.rsv), seq: 1, status: "Definite", title, last: at(LAST), first, guest: "", company: "", ta: "", loy: undefined, arr, dep: addDays(arr, n), type, rate: "RACKBF", rateType: "Rack", amt: Math.round((by(db.roomTypes, "code", type)!.price * 1.15) / 1000) * 1000, room: "", gtd: "None", pay: "Cash", ciAt: undefined, coAt: undefined, chargedTo: undefined, keys: 0, notes: [], traces: [], msgs: [], addCharges: [], log: ["Made by IT lab"], seg, vip: "", remark: "" } as Rsv);
}
/** a rule can stop one step, for example no clean room. The day continues */
const go = (f: () => unknown) => { try { f(); } catch (e) { if (!(e instanceof Err)) throw e; } };
const BIG = 2_600_000; // characters. The cloud copy is compressed, but a phone must still copy all data for each action
function business(db: DB) {
  const d = db.sysDate, r = rng(`day-${d}`), wk = [5, 6].includes(new Date(d + "T00:00:00Z").getUTCDay()), used = () => fo.stats(db, d).occ, goal = Math.round(db.rooms.length * (wk ? 0.55 : 0.35) + r() * 5);
  if (!fo.myShift(db)) { const last = Math.max(0, ...db.shifts.filter((s) => s.user === db.user && s.date === d).map((s) => s.shift)); db.shifts.push({ user: db.user, date: d, shift: last + 1, beg: 0, status: "Open", openAt: new Date().toISOString() }); }
  for (const x of db.rooms) if (x.hk === "Dirty" && !fo.occupant(db, x.no)) x.hk = "Clean";
  const wait = () => db.rsv.filter((x) => !x.group && !x.shareOf && x.status === "Definite" && x.arr <= d);
  for (let i = used() + wait().length; i < goal; i++) addGuest(db, d, 1 + Math.floor(r() * 3), r);
  for (const x of wait()) if (r() < 0.95) go(() => { if (!x.room) { const f = fo.freeRooms(db, x.type, x.arr, x.dep, x.id).find((y) => y.hk !== "Dirty"); if (!f) return; fo.assignRoom(db, x.id, f.no); } fo.checkIn(db, x.id); });
  const menu = db.menu.filter((m) => m.outlet === "REST" && !m.soldOut), house = fo.inHouse(db).filter((x) => x.room);
  for (let i = 0; menu.length && i < 2 + Math.floor(r() * 3); i++) go(() => {
    const g = i % 2 ? undefined : house[Math.floor(r() * house.length)], pax = 1 + Math.floor(r() * 3), b = fo.newBill(db, { outlet: "REST", table: String(9 + i), pax, room: g?.room ?? "", zone: i % 2 ? "Lunch" : "Dinner", waiter: "" });
    for (let k = 0; k < pax * 2; k++) fo.addItem(db, b.no, menu[Math.floor(r() * menu.length)]!.code); for (const y of b.items) y.sent = y.qty;
    b.billNo = `BL-A${b.no.slice(-5)}`; b.status = "Billed"; fo.settle(db, b.no, g ? "Room Folio" : "Cash", fo.billTotal(b).amt, g ? { room: g.room } : {});
  });
  for (const x of house) if (r() < 0.12) go(() => fo.postCharge(db, x.id, "LNDR", 30000 + Math.floor(r() * 12) * 5000, "Laundry"));
}
/** guests of this helper that left more than 35 days ago go away with their paid folio lines. Your own reservations always stay */
function trim(db: DB) {
  const cut = addDays(db.sysDate, -35), old = new Set(db.rsv.filter((x) => x.log[0] === "Made by IT lab" && x.dep < cut && ["Checked Out", "No Show"].includes(x.status) && fo.bal(db, x.id) === 0).map((x) => x.id));
  db.rsv = db.rsv.filter((x) => !old.has(x.id)); db.folio = db.folio.filter((l) => !old.has(l.folio)); db.bills = db.bills.filter((b) => !(b.billNo?.startsWith("BL-A") && b.date < cut));
}
/** finish one hotel day. With business: guests arrive, eat and pay before the night audit */
export function runDay(db: DB, busy: boolean) {
  if (JSON.stringify(db).length > BIG) trim(db);
  if (busy && !db.auditDate && JSON.stringify(db).length < BIG) { const keep = db.user; db.user = "NAUDIT"; try { business(db); } finally { db.user = keep; } }
  autoDay(db);
}
