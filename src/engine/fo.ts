// Front office, cashier, outlet, housekeeping and night audit rules (from the Rhapsody guide).
import { addDays, by, fail, fmtDate, fromNett, me, need, nett, next, nights, now, sum, type Bill, type BillItem, type DB, type Deposit, type FolioLine, type Rsv } from "./db";

export const bal = (db: DB, f: string, split?: string) => sum(db.folio.filter((l) => l.folio === f && !l.void && (!split || l.split === split)), (l) => l.amt);
export const inHouse = (db: DB) => db.rsv.filter((r) => r.status === "In House");
export const occupant = (db: DB, room: string) => db.rsv.find((r) => r.status === "In House" && r.room === room);
export const maintOn = (db: DB, room: string, d: string) => db.maint.find((m) => m.room === room && !m.released && m.from <= d && d < addDays(m.to, 1));
export const getRsv = (db: DB, id: string) => by(db.rsv, "id", id) ?? fail(`Reservation ${id} not found`);
export const guestName = (r: Rsv) => `${r.last}, ${r.first} ${r.title}`;
const say = (db: DB, r: Rsv, t: string) => void r.log.push(`${now().slice(0, 16).replace("T", " ")} ${db.user}: ${t}`);
const live = (r: Rsv) => ["Definite", "Tentative", "In House"].includes(r.status);
export const freeRooms = (db: DB, type: string, arr: string, dep: string, self = "") =>
  db.rooms.filter((r) => (!type || r.type === type) && !db.maint.some((m) => m.room === r.no && !m.released && m.from < dep && m.to >= arr) && !db.rsv.some((x) => x.id !== self && x.room === r.no && live(x) && x.arr < dep && (x.dep > arr || (x.status === "In House" && x.dep >= arr && arr === db.sysDate && x.dep <= arr))));
export const available = (db: DB, type: string, d: string) => db.rooms.filter((r) => r.type === type && !maintOn(db, r.no, d)).length - db.rsv.filter((r) => live(r) && r.type === type && r.arr <= d && r.dep > d).length;
export const rateFor = (db: DB, type: string, rate: string) => Math.round(((by(db.roomTypes, "code", type)?.price ?? 0) * (by(db.rates, "code", rate)?.mul ?? 1)) / 1000) * 1000;

export function saveRsv(db: DB, f: Partial<Rsv> & { qty?: number }, id?: string): Rsv {
  need(f.last?.trim(), 'Field "Last Name" is required'); need(f.arr && f.dep, 'Field "Arr / N / Dep" is required');
  need(f.dep! > f.arr!, "Departure must be after arrival"); need(f.type, 'Field "Room Type" is required'); need(f.rate, 'Field "Rate" is required');
  const t = by(db.roomTypes, "code", f.type!) ?? fail("Room Type is not in HTM01210"); need((f.adl ?? 1) + (f.chd ?? 0) <= t.max, `${t.name} allows maximum ${t.max} persons`);
  if (id) {
    const r = getRsv(db, id); need(!["Checked Out", "Cancel", "No Show"].includes(r.status), `Reservation is ${r.status}. It cannot be changed`);
    if (r.dnm && (f.rate !== r.rate || f.type !== r.type)) fail(`Do Not Move is active (${r.dnm}). Release it first`);
    if (r.status === "In House") need(f.arr === r.arr, "Arrival cannot change after check in");
    const { qty: _q, id: _i, no: _n, seq: _s, status, ...rest } = f; void _q; void _i; void _n; void _s;
    if (r.room && f.type !== r.type && r.status !== "In House") rest.room = "";
    Object.assign(r, rest); if (r.status !== "In House" && status) r.status = status; say(db, r, "Modify"); return r;
  }
  need(f.arr! >= db.sysDate, `Arrival cannot be before system date ${fmtDate(db.sysDate)}`);
  const qty = Math.max(1, Math.min(20, f.qty ?? 1)), st = f.status ?? "Definite";
  if (st !== "Waiting List" && st !== "Inquiry") for (let d = f.arr!; d < f.dep!; d = addDays(d, 1)) { const a = available(db, f.type!, d); need(a >= qty, `Only ${a} ${t.name} room(s) available on ${fmtDate(d)}. Use status "Waiting List"`); }
  let g = f.guest ? by(db.guests, "id", f.guest) : undefined;
  if (!g) { g = { id: next(db, "guest", "G"), title: f.title ?? "Mr", last: f.last!, first: f.first ?? "", sex: f.sex ?? "M", nat: "Indonesia", phone: f.phone ?? "", email: f.email ?? "", vip: f.vip ?? "", stays: 0, idno: "" }; db.guests.push(g); }
  const no = next(db, "rsv", "", 6); let first: Rsv | undefined;
  for (let i = 1; i <= qty; i++) {
    const r: Rsv = { title: "Mr", first: "", sex: "M", company: "", ta: "", adl: 1, chd: 0, inf: 0, rateType: "Rack", amt: rateFor(db, f.type!, f.rate!), seg: "FIT", gtd: "None", pay: "Cash", pov: "", src: "Direct", phone: "", email: "", contact: "", remark: "", room: "", group: "", vip: "", tel: true, outlet: true, ...(f as Partial<Rsv>), last: f.last!, arr: f.arr!, dep: f.dep!, type: f.type!, rate: f.rate!, id: `${no}-${i}`, no, seq: i, status: st, guest: g.id, notes: [], traces: [], msgs: [], addCharges: [], keys: 0, log: [] };
    if (by(db.rates, "code", r.rate)?.compl) { r.amt = 0; r.compl = true; }
    say(db, r, "Add New"); db.rsv.push(r); first ??= r;
  }
  return first!;
}
export function cancelRsv(db: DB, id: string, type: string, reason: string) { const r = getRsv(db, id); need(["Definite", "Tentative", "Waiting List", "Inquiry"].includes(r.status), `Reservation is ${r.status}. It cannot be cancelled`); need(reason, 'Field "Cancellation Reason" is required'); r.status = "Cancel"; r.cancelReason = `${type}: ${reason}`; r.room = ""; say(db, r, `Cancel Rsv ${r.cancelReason}`); }
export function noShow(db: DB, id: string) { const r = getRsv(db, id); need(r.status === "Definite" || r.status === "Tentative", `Reservation is ${r.status}`); need(r.arr <= db.sysDate, "Only today arrivals can be No Show"); r.status = "No Show"; r.room = ""; say(db, r, "No Show"); }
export function assignRoom(db: DB, id: string, room: string) { const r = getRsv(db, id); need(["Definite", "Tentative"].includes(r.status), `Reservation is ${r.status}`); need(!r.dnm, "Do Not Move is active. Release it first"); need(freeRooms(db, "", r.arr, r.dep, id).some((x) => x.no === room), `Room ${room} is not available for these dates`); r.room = room; say(db, r, `Assign Room ${room}`); }
export function checkIn(db: DB, id: string) {
  const r = getRsv(db, id); need(r.status === "Definite" || r.status === "Tentative", `Reservation is ${r.status}`); need(r.arr === db.sysDate, `Arrival date is ${fmtDate(r.arr)}. System date is ${fmtDate(db.sysDate)}`);
  need(r.room, "Assign a room first"); const o = occupant(db, r.room); if (o) fail(`Room ${r.room} is still occupied by ${guestName(o)}. Check out or move that guest first`);
  const rm = by(db.rooms, "no", r.room)!; need(!maintOn(db, r.room, db.sysDate), `Room ${r.room} is in maintenance`); need(rm.hk !== "Dirty", `Room ${r.room} is Vacant Dirty. Housekeeping must change it to Clean or Inspected (HKT00100)`);
  r.status = "In House"; r.ciAt = now(); say(db, r, `Check In room ${r.room}`); const g = by(db.guests, "id", r.guest); if (g) g.stays++;
  for (const d of db.deposits) for (const a of d.alloc) if (a.rsv === id && a.amt > 0 && !d.closed) { line(db, { folio: id, code: "DEPOSIT", desc: `Advance deposit ${d.no}`, amt: -a.amt, pay: "Advance Deposit", ref: d.no }); d.applied += a.amt; if (d.applied >= d.amt) d.closed = true; }
}
export function cancelCheckIn(db: DB, id: string) { const r = getRsv(db, id); need(r.status === "In House", "Guest is not in house"); need(r.arr === db.sysDate, "Only today check in can be cancelled"); need(!db.folio.some((l) => l.folio === id && !l.void && l.code !== "DEPOSIT"), "Folio has transactions. Void them first"); db.folio.filter((l) => l.folio === id).forEach((l) => { l.void = "Cancel check in"; const d = by(db.deposits, "no", l.ref); if (d) { d.applied += l.amt; d.closed = false; } }); r.status = "Definite"; r.ciAt = undefined; by(db.rooms, "no", r.room)!.hk = "Dirty"; say(db, r, "Cancel Check In"); }
export function printKey(db: DB, id: string) { const e = db.devices.find((d) => d.kind === "Encoder")!; need(e.ok, `Key encoder error: ${e.fault}. Report to IT`); const r = getRsv(db, id); need(r.room, "Assign a room first"); r.keys++; say(db, r, `Print Key ${r.keys} room ${r.room}`); }
export function extend(db: DB, id: string, dep: string) { const r = getRsv(db, id); need(r.status === "In House", "Guest is not in house"); need(dep > db.sysDate, "New departure must be after system date"); const clash = db.rsv.find((x) => x.id !== id && x.room === r.room && live(x) && x.arr < dep && x.dep > db.sysDate); if (clash) fail(`Room ${r.room} is reserved for ${clash.no} from ${fmtDate(clash.arr)}. Move one of them first`); r.dep = dep; say(db, r, `Extend to ${dep}`); }
export function moveRoom(db: DB, id: string, room: string, reason: string) { const r = getRsv(db, id); need(r.status === "In House", "Guest is not in house"); need(!r.dnm, "Do Not Move is active. Release it first"); need(reason, 'Field "Reason" is required'); need(room !== r.room, "Choose a different room"); need(!occupant(db, room), `Room ${room} is occupied`); need(freeRooms(db, "", db.sysDate, r.dep, id).some((x) => x.no === room), `Room ${room} is not available`); const n = by(db.rooms, "no", room)!; need(n.hk !== "Dirty", `Room ${room} is dirty`); by(db.rooms, "no", r.room)!.hk = "Dirty"; say(db, r, `Move Room ${r.room} to ${room}: ${reason}`); r.room = room; r.type = n.type; r.keys = 0; }
export function checkOut(db: DB, id: string) { const r = getRsv(db, id); need(r.status === "In House", "Guest is not in house"); const b = bal(db, id); need(b === 0, `Folio balance is ${b.toLocaleString("en-US")}. It must be zero before check out`); need(!db.bills.some((x) => x.room === r.room && (x.status === "Open" || x.status === "Billed")), "An outlet bill for this room is still open"); if (r.dep > db.sysDate) r.dep = db.sysDate; r.status = "Checked Out"; r.coAt = now(); by(db.rooms, "no", r.room)!.hk = "Dirty"; say(db, r, "Check Out"); }
export function cancelCheckOut(db: DB, id: string) { const r = getRsv(db, id); need(r.status === "Checked Out", "Guest is not checked out"); need(r.dep === db.sysDate, "Only today check out can be cancelled"); need(!occupant(db, r.room), `Room ${r.room} is already used`); r.status = "In House"; r.coAt = undefined; say(db, r, "Cancel Check Out"); }

// folio
export const myShift = (db: DB) => db.shifts.find((s) => s.user === db.user && s.date === db.sysDate && s.status === "Open");
export const needCashier = (db: DB) => need(myShift(db), `User ${db.user} has no open cashier for ${fmtDate(db.sysDate)}. Run CST00100 - Open Cashier first`);
export function folioOpen(db: DB, f: string) { const r = by(db.rsv, "id", f); if (r) return r.status === "In House"; if (f.startsWith("BQ")) return by(db.events, "no", f)?.status === "Definite"; return (db.rec.PFOLIO ?? []).some((x) => x.id === f); }
export function line(db: DB, p: Partial<FolioLine> & { folio: string; code: string; desc: string; amt: number }): FolioLine { const l: FolioLine = { split: "A", date: db.sysDate, at: now(), base: 0, sc: 0, tax: 0, ref: "", by: db.user, ...p, id: (db.seq.line = (db.seq.line ?? 0) + 1) }; db.folio.push(l); return l; }
export const CHARGES: Record<string, [string, string]> = { LNDR: ["Laundry", "400-0004"], MINI: ["Minibar", "400-0003"], XBED: ["Extra Bed", "400-0001"], TRSP: ["Transport", "400-0009"], DMG: ["Damage / Lost Item", "400-0009"], TEL: ["Telephone", "400-0009"], EARL: ["Early Check In", "400-0001"], LATE: ["Late Check Out", "400-0001"] };
export function postCharge(db: DB, folio: string, code: string, base: number, desc: string, split = "A", ref = "") { needCashier(db); need(folioOpen(db, folio), "Folio is not open"); need(base > 0, "Amount must be more than 0"); const c = CHARGES[code] ?? fail("Unknown service code"); const r = by(db.rsv, "id", folio); if (code === "TEL") need(r?.tel ?? true, "Telephone facility is off for this guest"); return line(db, { folio, split, code, desc: desc || c[0], ...nett(base), ref, rev: { [c[1]]: base } }); }
export function rebate(db: DB, id: number, amt: number, reason: string) { needCashier(db); const l = by(db.folio, "id", id) ?? fail("Select a transaction"); need(!l.pay && !l.void && l.amt > 0, "Rebate works only for a charge"); need(reason, 'Field "Reason" is required'); need(amt > 0 && amt <= l.amt, "Rebate cannot be more than the charge"); const n = fromNett(-amt), k = Object.keys(l.rev ?? { "400-0009": 0 })[0]!; line(db, { folio: l.folio, split: l.split, code: "REBATE", desc: `Rebate ${l.desc}: ${reason}`, ...n, rev: { [k]: n.base } }); }
export function voidLine(db: DB, id: number, reason: string) { needCashier(db); const l = by(db.folio, "id", id) ?? fail("Select a transaction"); need(l.date === db.sysDate, "Only today transactions can be corrected. Use Rebate for an old date"); need(l.code !== "DEPOSIT" && l.src !== "POS", "Correct this from its own program"); need(!l.void, "Already void"); need(reason, 'Field "Correction Reason" is required'); l.void = reason; }
export function moveLines(db: DB, ids: number[], folio: string, split: string) { needCashier(db); need(ids.length, "Select a transaction"); need(folioOpen(db, folio), "Destination folio is not open"); for (const l of db.folio) if (ids.includes(l.id)) { l.folio = folio; l.split = split; l.ref ||= "Moved"; } }
export const PAY = ["Cash", "Credit Card", "Debit Card", "City Ledger", "Bank Transfer"];
export function payFolio(db: DB, folio: string, method: string, amt: number, x: { ref?: string; ar?: string; split?: string; desc?: string }) {
  needCashier(db); need(folioOpen(db, folio), "Folio is not open"); need(amt !== 0, "Amount cannot be 0"); need(PAY.includes(method), 'Field "Paid By" is required');
  if (method === "City Ledger") { const c = by(db.customers, "code", x.ar ?? "") ?? fail('Field "AR Account" is required for City Ledger'); need(c.status !== "Credit Blocked", `${c.name} is Credit Blocked`); }
  if (method.endsWith("Card")) need(x.ref, 'Field "Card No" is required'); const refund = amt < 0;
  return line(db, { folio, split: x.split ?? "A", code: refund ? "REFUND" : "PAYMENT", desc: x.desc || `${refund ? "Refund" : "Payment"} ${method}`, amt: -amt, pay: method, ref: x.ref ?? "", ar: x.ar });
}

// cashier
export function openCashier(db: DB, u: string, pw: string, shift: number, beg: number, secondary = "") { const x = by(db.users, "id", u) ?? fail("User not found"); need(x.cashier, `${u} has no cashier right (CSM00100)`); need(!x.locked, `${u} is locked. Reset the password in SAM01200`); need(x.pw === pw, "Password is not correct"); const mine = db.shifts.filter((s) => s.user === u && s.date === db.sysDate); need(!mine.some((s) => s.status === "Open"), "This cashier is already open"); need(!mine.some((s) => s.shift >= shift), `Shift ${shift} is already used. Use a higher shift, or Cancel Close`); need(shift >= 1 && shift <= 5, "Shift must be 1 to 5"); db.shifts.push({ user: u, date: db.sysDate, shift, beg, status: "Open", openAt: now(), secondary: secondary || undefined }); }
export function closeCashier(db: DB, u: string, pw: string) { need(by(db.users, "id", u)?.pw === pw, "Password is not correct"); const s = db.shifts.find((x) => x.user === u && x.status === "Open") ?? fail("This cashier is not open"); s.status = "Closed"; s.closeAt = now(); }
export function cancelClose(db: DB, u: string, pw: string) { need(by(db.users, "id", u)?.pw === pw, "Password is not correct"); const s = [...db.shifts].reverse().find((x) => x.user === u && x.date === db.sysDate) ?? fail("No cashier shift today"); need(s.status === "Closed", "Cashier is not closed"); s.status = "Open"; s.closeAt = undefined; }
export function cashSummary(db: DB, u: string, date: string) { const m: Record<string, number> = {}; const add = (k: string, v: number) => (m[k] = (m[k] ?? 0) + v); db.folio.filter((l) => l.pay && l.pay !== "Advance Deposit" && !l.void && l.by === u && l.date === date).forEach((l) => add(l.pay!, -l.amt)); db.bills.filter((b) => b.status === "Settled" && b.by === u && b.date === date).forEach((b) => b.settle.forEach((s) => add(s.method, s.amt + s.tips))); db.deposits.filter((d) => d.by === u && d.date === date).forEach((d) => add(d.paid, d.amt)); return m; }
export function receiveDeposit(db: DB, p: { from: string; paid: string; amt: number; ref: string; remark: string }): Deposit { needCashier(db); need(p.from, 'Field "Receive From" is required'); need(p.amt > 0, "Amount must be more than 0"); const d: Deposit = { ...p, no: next(db, "dep", "DP"), date: db.sysDate, by: db.user, alloc: [], applied: 0 }; db.deposits.push(d); return d; }
export function allocDeposit(db: DB, no: string, rsv: string, amt: number) { needCashier(db); const d = by(db.deposits, "no", no) ?? fail("Select a deposit"); const r = getRsv(db, rsv); need(["Definite", "Tentative"].includes(r.status), "Deposit is allocated to a future reservation only"); need(amt > 0 && sum(d.alloc, (a) => a.amt) + amt <= d.amt, "Allocation is more than the deposit"); d.alloc.push({ rsv, amt }); }

// outlets
export const itemNet = (i: BillItem) => Math.round(i.qty * i.price * (1 - i.disc / 100));
export const billTotal = (b: Bill, split?: string) => nett(sum(b.items.filter((i) => !split || i.split === split), itemNet));
export const billPaid = (b: Bill) => sum(b.settle, (s) => s.amt);
export const getBill = (db: DB, no: string) => by(db.bills, "no", no) ?? fail("Select a table first");
export function newBill(db: DB, p: { outlet: string; table: string; pax: number; room: string; zone: string; waiter: string }): Bill { needCashier(db); need(p.pax > 0, 'Field "Pax" is required'); if (p.room) { const o = occupant(db, p.room) ?? fail(`Room ${p.room} has no guest in house`); need(o.outlet, `Outlet charge is off for room ${p.room}`); } const b: Bill = { ...p, no: next(db, "bill", "OR"), date: db.sysDate, at: now(), items: [], status: "Open", settle: [], by: db.user, changes: [] }; db.bills.push(b); return b; }
const editable = (b: Bill) => need(b.status === "Open", b.status === "Billed" ? "Bill is printed. Use Cxl Bill before changes" : `Bill is ${b.status}`);
export function addItem(db: DB, no: string, code: string) { const b = getBill(db, no); editable(b); const m = by(db.menu, "code", code) ?? fail("Unknown service"); need(!m.soldOut, `${m.name} is sold out`); const e = b.items.find((i) => i.code === code && !i.sent && !i.req && i.split === "A"); if (e) e.qty++; else b.items.push({ code, name: m.name, cat: m.cat, qty: 1, price: m.price, disc: 0, sent: 0, req: "", split: "A", seat: 1 }); }
export function setQty(db: DB, no: string, i: number, q: number) { const b = getBill(db, no); editable(b); const it = b.items[i] ?? fail("Select an item"); need(q >= 1, "Use Delete Item to remove it"); need(q >= it.sent, `${it.sent} already sent to kitchen. Use Delete Item with a reason`); it.qty = q; }
export function delItem(db: DB, no: string, i: number, reason: string) { const b = getBill(db, no); editable(b); const it = b.items[i] ?? fail("Select an item"); need(reason, 'Field "Reason" is required'); b.changes.push(`${now().slice(11, 16)} ${db.user} deleted ${it.qty} ${it.name}: ${reason}`); b.items.splice(i, 1); }
export function printKitchen(db: DB, no: string, again = false) {
  const b = getBill(db, no); need(b.items.length, "No item to print"); const groups = new Map<string, BillItem[]>();
  for (const it of b.items) { const k = by(db.menu, "code", it.code)?.kitchen; if (k && (again || it.sent < it.qty)) groups.set(k, [...(groups.get(k) ?? []), it]); } need(groups.size, "All items are already sent. Use Reprint Kitchen");
  for (const k of groups.keys()) { const kt = by(db.kitchens, "code", k) ?? fail(`Kitchen ${k} is not in PSM01000`); const p = by(db.devices, "id", kt.printer); if (!p) fail(`Printer "${kt.printer}" not found for ${kt.name}. Check the printer name in PSM01000 - Kitchen`); else need(p.ok, `Printer ${p.id} error: ${p.fault}`); }
  for (const [k, its] of groups) db.korders.push({ id: (db.seq.ko = (db.seq.ko ?? 0) + 1), bill: no, outlet: b.outlet, table: b.table, kitchen: k, at: now(), status: "New", items: its.map((i) => `${again ? i.qty : i.qty - i.sent} x ${i.name}${i.req ? ` (${i.req})` : ""}${again ? " REPRINT" : ""}`) });
  for (const its of groups.values()) its.forEach((i) => (i.sent = i.qty));
}
export function printBill(db: DB, no: string) { const b = getBill(db, no); need(b.items.length, "Bill has no item"); need(b.status === "Open", `Bill is ${b.status}`); const p = by(db.devices, "id", "REST-BILL"); need(p?.ok ?? true, `Bill printer error: ${p?.fault}`); b.billNo = next(db, "billno", "BL"); b.status = "Billed"; }
export function cancelBill(db: DB, no: string, reason: string) { const b = getBill(db, no); need(b.status === "Billed", "Bill is not printed"); need(!b.settle.length, "Bill has a payment"); need(reason, 'Field "Reason" is required'); b.changes.push(`${now().slice(11, 16)} ${db.user} cancelled ${b.billNo}: ${reason}`); b.billNo = undefined; b.status = "Open"; }
export function voidBill(db: DB, no: string, reason: string) { const b = getBill(db, no); need(b.status === "Open", "Use Cxl Bill first"); need(reason, 'Field "Reason" is required'); b.status = "Void"; b.reason = reason; }
export function moveTable(db: DB, no: string, table: string) { const b = getBill(db, no); need(!db.bills.some((x) => x.outlet === b.outlet && x.table === table && (x.status === "Open" || x.status === "Billed")), `Table ${table} is in use`); b.changes.push(`Move table ${b.table} to ${table}`); b.table = table; }
const REVACC: Record<string, string> = { Food: "400-0002", Beverage: "400-0003", Laundry: "400-0004" };
export const billRev = (b: Bill) => { const m: Record<string, number> = {}; for (const i of b.items) { const a = REVACC[i.cat] ?? "400-0009"; m[a] = (m[a] ?? 0) + itemNet(i); } return m; };
export function settle(db: DB, no: string, method: string, pay: number, x: { ref?: string; tips?: number; ar?: string; room?: string }) {
  needCashier(db); const b = getBill(db, no); need(b.status === "Billed", "Print Bill first, then Settle"); const t = billTotal(b), left = t.amt - billPaid(b); let change = 0;
  if (method === "Room Folio") { const room = x.room || b.room; const o = occupant(db, room) ?? fail("Choose a room that is in house"); need(o.outlet, `Outlet charge is off for room ${room}`); need(!b.settle.length, "Room Folio settles the full bill only"); line(db, { folio: o.id, code: b.outlet, desc: `${by(db.outlets, "code", b.outlet)?.name} ${b.billNo}`, ...t, ref: b.billNo!, src: "POS", rev: billRev(b) }); b.room = room; b.settle.push({ method, amt: left, ref: o.id, tips: 0 }); }
  else { need(pay > 0, "Payment must be more than 0"); if (method.endsWith("Card")) need(x.ref, 'Field "Card No" is required'); if (method === "City Ledger") need(by(db.customers, "code", x.ar ?? ""), 'Field "AR Account" is required'); if (method !== "Cash") need(pay <= left, "Payment is more than the bill"); change = Math.max(0, pay - left); b.settle.push({ method, amt: Math.min(pay, left), ref: x.ref || x.ar || "", tips: x.tips ?? 0 }); }
  if (billPaid(b) >= t.amt) { b.status = "Settled"; b.by = db.user; } return change;
}

// night audit
export interface Issue { no: number; text: string; items: string[]; pid: string }
export function closeDayIssues(db: DB): Issue[] {
  const d = db.sysDate, L: [string, string[], string][] = [
    ["Please resolve for FIT Reservation with expected arrival of today", db.rsv.filter((r) => !r.group && r.arr <= d && ["Definite", "Tentative"].includes(r.status)).map((r) => `${r.id} ${guestName(r)}`), "HTT01102"],
    ["Please resolve for group reservation with expected arrival of today", db.rsv.filter((r) => r.group && r.arr <= d && ["Definite", "Tentative"].includes(r.status)).map((r) => `${r.id} ${guestName(r)}`), "HTT11102"],
    ["Please resolve for FIT Reservation with expected departure of today", db.rsv.filter((r) => r.status === "In House" && r.dep <= d).map((r) => `Room ${r.room} ${guestName(r)}`), "HTT01102"],
    ["Please release maintenance rooms that end today", db.maint.filter((m) => !m.released && m.to <= d).map((m) => `Room ${m.room} ${m.reason}`), "HKT00200"],
    ["Please resolve the pending folio", db.rsv.filter((r) => r.status === "Checked Out" && bal(db, r.id) !== 0).map((r) => r.id), "HST00420"],
    ["Please complete banquet event charge", db.events.filter((e) => e.date <= d && e.status === "Definite" && !e.charged).map((e) => `${e.no} ${e.name}`), "BQT01200"],
    ["Please complete the outlet transaction without detail", db.bills.filter((b) => b.status === "Open" && !b.items.length).map((b) => `${b.no} ${b.outlet} table ${b.table}`), "PST00200"],
    ["Please complete the outlet bill settlement", db.bills.filter((b) => ["Open", "Billed"].includes(b.status) && b.items.length).map((b) => `${b.no} ${b.outlet} table ${b.table}`), "PST00200"],
    ["Please settle banquet folio of finished event", db.events.filter((e) => e.date <= d && e.charged && bal(db, e.no) !== 0).map((e) => `${e.no} ${e.name}`), "BQT12100"],
    ["Please close all cashiers except the night auditor", db.shifts.filter((s) => s.status === "Open" && by(db.users, "id", s.user)?.group !== "NA").map((s) => `${s.user} shift ${s.shift}`), "CST00100"]];
  return L.map(([text, items, pid], i) => ({ no: i + 1, text, items, pid }));
}
export function closeDay(db: DB) { need(!db.auditDate, `Night audit for ${fmtDate(db.auditDate)} is not finished`); const bad = closeDayIssues(db).filter((i) => i.items.length); need(!bad.length, `Close day blocked: ${bad.map((b) => `No ${b.no}`).join(", ")}`); db.auditDate = db.sysDate; db.sysDate = addDays(db.sysDate, 1); db.backup = null; db.roomCharge = null; for (const s of db.shifts) if (s.status === "Open") { s.status = "Closed"; s.closeAt = now(); } }
export function cancelCloseDay(db: DB) { const d = db.auditDate ?? fail("No close day to cancel"); need(db.roomCharge !== d, "Room charge is already posted. Close day cannot be cancelled"); need(!db.folio.some((l) => l.date === db.sysDate) && !db.bills.some((b) => b.date === db.sysDate) && !db.shifts.some((s) => s.date === db.sysDate) && !db.rsv.some((r) => r.status === "In House" && r.arr === db.sysDate), "There are transactions on the new date"); db.sysDate = d; db.auditDate = null; db.backup = null; }
export function backup(db: DB) { const s = by(db.devices, "id", "BACKUP"); need(s?.ok ?? true, `Backup failed: ${s?.fault}`); if (db.auditDate) db.backup = db.auditDate; return `BU${(db.auditDate ?? db.sysDate).slice(2).replaceAll("-", "")}.zip`; }
export function chargeRoom(db: DB, r: Rsv, date: string) {
  if (r.chargedTo && r.chargedTo >= date) return false; const rc = by(db.rates, "code", r.rate); let base = r.amt; const rev: Record<string, number> = {};
  if (rc?.bf && base > 0) { const bf = Math.min(75000 * (r.adl || 1), Math.round(base * 0.3)); rev["400-0002"] = bf; base -= bf; } if (base > 0) rev["400-0001"] = base;
  line(db, { folio: r.id, date, code: "ROOM", desc: `Room charge ${r.room}`, ...nett(r.amt), rev });
  for (const a of r.addCharges) if (a.every || r.arr === date) line(db, { folio: r.id, date, code: a.code, desc: a.desc, ...nett(a.amt), rev: { [CHARGES[a.code]?.[1] ?? "400-0009"]: a.amt } });
  r.chargedTo = date; return true;
}
export function roomChargeUpdate(db: DB) { const d = db.auditDate ?? fail("Run NAB00100 - Close Day first"); need(db.backup === d, "Run NAB01100 - Rhapsody Backup first"); need(db.roomCharge !== d, "Room charge update is already done"); let n = 0; for (const r of db.rsv) if (r.status === "In House" && r.arr <= d && r.dep > d && chargeRoom(db, r, d)) n++; db.roomCharge = d; return n; }
export function advanceRoom(db: DB, ids: string[]) { needCashier(db); need(ids.length, "Tag a room first"); for (const id of ids) { const r = getRsv(db, id); need(chargeRoom(db, r, db.sysDate), `Room ${r.room} is already charged`); } }
export function chargeNoShow(db: DB, id: string, pct: number, method: string, ref: string) { needCashier(db); const r = getRsv(db, id); need(r.status === "No Show" || r.status === "Cancel", "Only for No Show or Cancel"); need(!r.feeCharged, "Already charged"); need(pct > 0 && pct <= 100, "Percentage must be 1 to 100"); const base = Math.round((r.amt * pct) / 100); need(base > 0, "Rate is 0"); const l = line(db, { folio: id, code: "NOSHOW", desc: `${r.status} charge ${pct}%`, ...nett(base), rev: { "400-0001": base } }); if (method === "City Ledger") need(by(db.customers, "code", ref), 'Field "AR Account" is required'); line(db, { folio: id, code: "PAYMENT", desc: `Payment ${method}`, amt: -l.amt, pay: method, ref, ar: method === "City Ledger" ? ref : undefined }); r.feeCharged = true; }
export const PAYACC: Record<string, string> = { Cash: "110-0001", "Credit Card": "120-0003", "Debit Card": "120-0003", "City Ledger": "120-0002", "Bank Transfer": "111-0001", "Advance Deposit": "250-0001" };
export function buildIA(db: DB, d: string) {
  const m = new Map<string, { group: string; acc: string; v: number }>(); const add = (group: string, acc: string, v: number) => { const k = group + acc; const e = m.get(k) ?? { group, acc, v: 0 }; e.v += v; m.set(k, e); };
  for (const l of db.folio) if (l.date === d && !l.void) { if (l.pay) { add("Guest payment", PAYACC[l.pay]!, -l.amt); add("Guest payment", "120-0001", l.amt); } else { const g = l.src === "POS" ? "Outlet to folio" : "Guest charge"; add(g, "120-0001", l.amt); for (const [a, v] of Object.entries(l.rev ?? {})) add(g, a, -v); add(g, "220-0002", -l.sc); add(g, "220-0001", -l.tax); } }
  for (const b of db.bills) if (b.date === d && b.status === "Settled" && b.settle[0]?.method !== "Room Folio") { const t = billTotal(b); for (const s of b.settle) { add("Outlet sales", PAYACC[s.method]!, s.amt + s.tips); if (s.tips) add("Outlet sales", "230-0001", -s.tips); } for (const [a, v] of Object.entries(billRev(b))) add("Outlet sales", a, -v); add("Outlet sales", "220-0002", -t.sc); add("Outlet sales", "220-0001", -t.tax); }
  for (const x of db.deposits) if (x.date === d) { add("Advance deposit", PAYACC[x.paid] ?? "110-0001", x.amt); add("Advance deposit", "250-0001", -x.amt); }
  return [...m.values()].filter((x) => x.v).map((x) => ({ group: x.group, acc: x.acc, d: x.v > 0 ? x.v : 0, c: x.v < 0 ? -x.v : 0 }));
}
const ariNo = (db: DB) => { let n = next(db, "ARI-", "ARI-"); while (by(db.docs, "no", n)) n = next(db, "ARI-", "ARI-"); return n; };
export function nightAudit(db: DB, useRecipe: (db: DB, d: string) => void) {
  const d = db.auditDate ?? fail("Run NAB00100 - Close Day first"); need(db.backup === d, "Run NAB01100 - Rhapsody Backup first"); need(db.roomCharge === d, "Run HTB00100 - Room Charge Update first");
  db.ia.push({ date: d, lines: buildIA(db, d), status: "AUDIT" });
  const cl: [string, number, string][] = [...db.folio.filter((l) => l.date === d && !l.void && l.pay === "City Ledger").map((l) => [l.ar!, -l.amt, l.folio] as [string, number, string]), ...db.bills.filter((b) => b.date === d && b.status === "Settled").flatMap((b) => b.settle.filter((s) => s.method === "City Ledger").map((s) => [s.ref, s.amt, b.billNo!] as [string, number, string]))];
  for (const [party, amount, ref] of cl) db.docs.push({ no: ariNo(db), pid: "ART00100", mod: "AR", date: d, dept: "FO", party, cash: "", ref, desc: "City ledger transfer", status: "CLOSED", amount, tax: 0, lines: [], due: addDays(d, by(db.customers, "code", party)?.term ?? 30), paid: 0, src: "NA", by: "NAUDIT", at: now(), log: ["Created by night audit"] });
  useRecipe(db, d); db.rooms.forEach((r) => { if (occupant(db, r.no)) r.hk = "Dirty"; }); db.lastAudit = d; db.auditDate = null;
}
export const ledger = (db: DB, d: string) => { const L = db.folio.filter((l) => !l.void); const beg = sum(L.filter((l) => l.date < d), (l) => l.amt), ch = sum(L.filter((l) => l.date === d && !l.pay), (l) => l.amt), py = sum(L.filter((l) => l.date === d && l.pay), (l) => l.amt); return { beg, ch, py, end: beg + ch + py }; };
export const stats = (db: DB, d: string) => { const occ = db.rsv.filter((r) => ["In House", "Checked Out"].includes(r.status) && r.arr <= d && r.dep > d), out = db.rooms.filter((r) => maintOn(db, r.no, d)).length, rev = sum(db.folio.filter((l) => l.date === d && !l.void), (l) => l.rev?.["400-0001"] ?? 0), sale = db.rooms.length - out, paid = occ.filter((r) => !r.compl).length; return { total: db.rooms.length, out, sale, occ: occ.length, pax: sum(occ, (r) => r.adl + r.chd), pct: sale ? (occ.length / sale) * 100 : 0, rev, adr: paid ? rev / paid : 0, revpar: sale ? rev / sale : 0 }; };
export { nights };
