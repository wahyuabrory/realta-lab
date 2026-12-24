// Accounting, purchasing, stock and asset documents. Every transaction program is one TxDef over the same Doc.
import { addDays, by, fail, fmtDate, fmtPeriod, need, next, nextPeriod, now, period, prevPeriod, sum, type DB, type Doc, type DocLine, type DocStatus, type JLine } from "./db";
import * as ap from "./approve";
import * as fo from "./fo";
import { param, see, tab } from "./tables";

/** Which buttons a program has. Taken from the button list of each program in the guide. */
export type Flow = "std" | "gl" | "gla" | "pay" | "check" | "log" | "req" | "fa" | "fab" | "cls";
export type LineKind = "account" | "journal" | "product" | "recipe" | "alloc" | "none";
export interface TxDef { pid: string; mod: string; pre: string; flow: Flow; party?: "supplier" | "customer"; cash?: "cash" | "bank"; cash2?: boolean; lines: LineKind; kind: string; approve?: string; from?: string[]; wh?: boolean; whTo?: boolean; tax?: boolean }
const FLOW_OF: Record<string, Flow> = Object.fromEntries((Object.entries({ gla: "GLT00140 GLT00200", pay: "CBT01400 CBT01310 CBT01410", check: "CBT02100 CBT02200 CBT02300 CBT02400 CBT02410", log: "ICT03300 RCT00100 RCT00200 APT00600 PJT02200 PJT02300 PJT02400 PJT03200 PJT03300 ICT02300", fa: "FAT00100", fab: "FAT00300 FAT00400 FAT00500 FAT00600 FAT00700 FAT00800", cls: "APT00800 APT00900" }) as [Flow, string][]).flatMap(([f, ids]) => ids.split(" ").map((i) => [i, f])));
const T = (pid: string, pre: string, flow: Flow, lines: LineKind, kind: string, x: Partial<TxDef> = {}): TxDef => ({ pid, mod: pid.slice(0, 2), pre, flow, lines, kind, ...x });
const S = { party: "supplier" as const }, C = { party: "customer" as const }, cash = { cash: "cash" as const }, bank = { cash: "bank" as const };
export const TX: Record<string, TxDef> = Object.fromEntries([
  T("GLT00100", "JE-", "gl", "journal", "je"), T("GLT00140", "ADJ-", "gl", "journal", "je"), T("GLT00110", "IMP-", "gl", "journal", "je"), T("GLT00200", "RCJ-", "gl", "journal", "recur"),
  T("CBT00100", "CRJ-", "std", "account", "in", cash), T("CBT00200", "CPJ-", "std", "account", "out", cash), T("CBT01100", "WRJ-", "std", "account", "in", bank), T("CBT01200", "WPJ-", "std", "account", "out", bank), T("CBT02100", "KRJ-", "std", "account", "in", bank), T("CBT02200", "KPJ-", "std", "account", "out", bank),
  T("CBT00300", "CRC-", "std", "alloc", "arpay", { ...C, ...cash }), T("CBT01300", "WRC-", "std", "alloc", "arpay", { ...C, ...bank }), T("CBT02300", "KRC-", "std", "alloc", "arpay", { ...C, ...bank }), T("CBT00400", "CPS-", "std", "alloc", "appay", { ...S, ...cash }), T("CBT01400", "WPS-", "std", "alloc", "appay", { ...S, ...bank }), T("CBT02400", "KPS-", "std", "alloc", "appay", { ...S, ...bank }), T("APT00600", "PAY-", "std", "alloc", "appay", { ...S, ...bank }),
  T("CBT01310", "WFC-", "std", "none", "arrefund", { ...C, ...bank }), T("CBT01410", "WFS-", "std", "none", "aprefund", { ...S, ...bank }), T("CBT02410", "KFS-", "std", "none", "aprefund", { ...S, ...bank }), T("CBT03300", "TRF-", "std", "none", "transfer", { ...bank, cash2: true }),
  T("APT00100", "API-", "std", "account", "apinv", { ...S, tax: true }), T("PJT02200", "API-", "std", "account", "apinv", { ...S, tax: true, from: ["PJT02100"] }), T("PJT02300", "APD-", "std", "account", "apinv", { ...S }),
  ...["APT00400", "PJT02400", "APT00900", "PJT03200"].map((p) => T(p, p === "APT00900" ? "APA-" : "ACN-", "std", "account", "apcn", S)), ...["APT00500", "PJT03300", "APT00800"].map((p) => T(p, "ADN-", "std", "account", "apinv", S)),
  T("ART00100", "ARI-", "std", "account", "arinv", C), T("ART00500", "ART-", "std", "account", "arinv", C), T("ART00800", "PRO-", "std", "account", "proforma", C),
  ...[["PJT00110", "PR-"], ["PJT00120", "ML-"], ["PJT00130", "BG-"], ["PJT00140", "DO-"], ["PJT00150", "SO-"]].map(([p, x]) => T(p!, x!, "req", "product", "pr", { approve: "PJT00190" })),
  ...[["PJT01210", "PO-", "PJT00110"], ["PJT01220", "POM-", "PJT00120"], ["PJT01230", "POB-", "PJT00130"], ["PJT01240", "POD-", "PJT00140"], ["PJT01250", "POS-", "PJT00150"]].map(([p, x, f]) => T(p!, x!, "req", "product", "po", { ...S, approve: "PJT01290", from: [f!] })),
  T("PJT02100", "RR-", "log", "product", "rr", { ...S, wh: true, from: ["PJT01210", "PJT01220", "PJT01230", "PJT01240", "PJT01250"] }), T("PJT03100", "RTV-", "log", "product", "rtv", { ...S, wh: true, from: ["PJT02100"] }),
  T("ICT01100", "SR-", "req", "product", "req", { wh: true, whTo: true, approve: "ICT01310" }), T("ICT01200", "IOR-", "req", "product", "req", { wh: true, whTo: true, approve: "ICT01310" }), T("ICT02100", "TO-", "log", "product", "move", { wh: true, whTo: true, from: ["ICT01100", "ICT01200"] }), T("ICT02200", "USE-", "log", "product", "use", { wh: true }), T("ICT03100", "IO-", "log", "product", "use", { wh: true }), T("ICT03200", "II-", "log", "product", "gain", { wh: true }), T("ICT04100", "ST-", "log", "product", "adjust", { wh: true }), T("ICT04200", "SA-", "log", "product", "value"), T("ICT02300", "EE-", "std", "journal", "je2"),
  T("FAT00100", "FAQ-", "std", "none", "acq"), T("FAT00700", "FAD-", "std", "none", "discard"), T("FAT00800", "FAS-", "std", "none", "sale", bank), T("FAT00400", "FAC-", "std", "none", "capex"), T("FAT00500", "FAR-", "std", "account", "apinv", S), T("FAT00300", "FAM-", "std", "none", "mandep"), T("FAT00600", "FAJ-", "std", "none", "depadj"),
  T("ICT03300", "WIP-", "log", "product", "gain", { wh: true }), T("RCT00100", "RT-", "log", "recipe", "rexp"), T("RCT00200", "RU-", "log", "recipe", "ruse", { wh: true }),
].map((t) => [t.pid, { ...t, flow: FLOW_OF[t.pid] ?? t.flow }]));

export const lineAmt = (d: Doc) => (TX[d.pid]?.lines === "journal" ? sum(d.lines.filter((l) => l.side === "D"), (l) => l.amt) : sum(d.lines, (l) => l.amt));
const cbAcc = (db: DB, c: string) => by(db.cashbanks, "code", c)?.acc ?? fail('Field "Cash / Bank Code" is required');
export const AP_KINDS = ["apinv", "apcn"], AR_KINDS = ["arinv"];
export const openItems = (db: DB, side: "AP" | "AR", party = "") => db.docs.filter((d) => d.status === "CLOSED" && (side === "AP" ? AP_KINDS : AR_KINDS).includes(TX[d.pid]?.kind ?? "") && (!party || d.party === party) && d.amount - d.paid !== 0);
export const partyBal = (db: DB, side: "AP" | "AR", party = "") => sum(openItems(db, side, party), (d) => (TX[d.pid]!.kind === "apcn" ? -1 : 1) * (d.amount - d.paid));
export const buyerPrice = (db: DB, prod: string, sup = "") => { const L = tab(db, "PJM01200").filter((x) => x.product === prod && (!sup || x.supplier === sup)); return L.length ? Number(L[0]!.unit_price) || 0 : 0; };
const fxRateOf = (db: DB, cur?: string, fx?: number) => { if (!cur || cur === "IDR") return 1; const r = Number(fx) || Number([...tab(db, "GSM01200")].reverse().find((x) => x.code === cur)?.local_currency_rate ?? 0); need(r > 0, `${cur} has no rate. Add it in GSM01200`); return r; };
export const getDoc = (db: DB, no: string) => by(db.docs, "no", no) ?? fail("Select a transaction");
export const START = (f: Flow): DocStatus => "DRAFT";

export function checkDate(db: DB, mod: string, d: string) { need(d, 'Field "Transaction Date" is required'); need(d <= db.sysDate, `Date is after system date ${fmtDate(db.sysDate)}`); const p = db.periods[mod]; if (!p) return; need(period(d) >= p.cur, `${mod} period ${fmtPeriod(period(d))} is closed`); need(!p.soft || period(d) > p.soft, `${mod} period ${fmtPeriod(p.soft)} is soft closed. Cancel Last Soft Close first`); }
const freshNo = (db: DB, k: string, pre: string) => { let n = next(db, k, pre); while (by(db.docs, "no", n)) n = next(db, k, pre); return n; };
export function saveDoc(db: DB, pid: string, f: Partial<Doc>, no?: string): Doc {
  const t = TX[pid]!; const date = f.date ?? db.sysDate; checkDate(db, t.mod, date);
  if (t.party) need(f.party, `Field "${t.party === "supplier" ? "Supplier" : "Customer"}" is required`); if (t.cash) need(f.cash, 'Field "Cash / Bank Code" is required'); if (t.whTo) need(f.wh && f.whTo && f.wh !== f.whTo, "Choose two different warehouses"); else if (t.wh) need(f.wh, 'Field "Warehouse" is required'); if (t.cash2) need(f.whTo && f.whTo !== f.cash, "Choose a different destination account");
  need((f.tax ?? 0) >= 0, "Tax cannot be negative");
  if (t.kind === "acq") need((f.times ?? 48) > 0, "Life (months) must be more than 0");
  if (!no && t.kind === "appay" && param(db, "CBM00100", "AP Payment Schedule Status") === "Mandatory" && !f.src?.startsWith("PS")) fail("Payment Schedule is mandatory. Start in CBT03400");
  const cur = f.cur && f.cur !== "IDR" ? f.cur : undefined;
  const fx = cur ? fxRateOf(db, cur, f.fx) : undefined;
  const lines = (f.lines ?? []).filter((l) => l.code || l.ref).map((l) => ({ ...l }));
  if (t.party === "supplier" && t.kind === "po" && by(db.suppliers, "code", f.party!)?.status.startsWith("No Purchase")) fail("Supplier status is No Purchase");
  if (t.party === "supplier" && ["appay", "aprefund"].includes(t.kind) && by(db.suppliers, "code", f.party!)?.status.includes("No Payment")) fail("Supplier status is No Payment");
  for (const l of lines) {
    if (t.lines === "product") { need(by(db.products, "code", l.code), `Product ${l.code} is not in GSM04300`); need(l.qty !== 0 && (l.qty > 0 || t.kind === "adjust"), "Quantity must be more than 0"); need(l.price >= 0, "Price cannot be negative"); l.amt = Math.round(l.qty * l.price); }
    if (t.lines === "recipe") { need(by(db.menu, "code", l.code)?.recipe?.length, `${l.code} has no recipe in RCM00600`); need(l.qty > 0, "Quantity must be more than 0"); need(l.price >= 0, "Price cannot be negative"); l.amt = Math.round(l.qty * l.price); }
    if (t.lines === "account" || t.lines === "journal") { need(by(db.coa, "code", l.code), `Account ${l.code} is not in GSM01400`); need(l.amt > 0, "Amount must be more than 0"); }
  }
  let d: Doc;
  if (no) { d = getDoc(db, no); need(d.status === "DRAFT", `Only DRAFT can be changed. This is ${d.status}`); Object.assign(d, { ...f, no, pid, lines, date, cur, fx }); d.log.push(`${db.user} Edit`); }
  else { const seqKey = t.pre; d = { dept: ap.deptOf(db), party: "", cash: "", ref: "", desc: "", tax: 0, paid: 0, amount: 0, ...f, no: freshNo(db, seqKey, t.pre), pid, mod: t.mod, date, cur, fx, lines, status: "DRAFT", by: db.user, at: now(), log: [`${db.user} New`] }; db.docs.push(d); }
  if (t.lines !== "none") d.amount = lineAmt(d) + (d.tax || 0);
  else need((d.amount ?? 0) > 0 || t.kind === "discard" || (t.kind === "depadj" && d.amount), "Amount must be more than 0");
  if (t.kind === "apinv" || t.kind === "arinv") d.due ??= addDays(date, (t.party === "supplier" ? by(db.suppliers, "code", d.party)?.term : by(db.customers, "code", d.party)?.term) ?? 30);
  return d;
}
/** which status each button moves to: [from, to] */
export const FLOWS: Record<Flow, { act: string; from: DocStatus[]; to: DocStatus }[]> = (() => {
  const A = (act: string, from: DocStatus, to: DocStatus) => ({ act, from: [from], to }), del = A("Delete", "DRAFT", "DELETED"), sub = [A("Submit", "DRAFT", "OPEN"), A("Undo Submit", "OPEN", "DRAFT")], app = A("Approve", "OPEN", "APPROVED"), und = [A("Undraft", "DRAFT", "OPEN"), A("Draft", "OPEN", "DRAFT")], vo = A("Void", "CLOSED", "VOID"), gs = [A("Submit", "DRAFT", "SUBMITTED"), A("Undo Submit", "SUBMITTED", "DRAFT")];
  return {
    std: [...sub, app, A("Commit", "APPROVED", "CLOSED"), A("Undo Commit", "CLOSED", "APPROVED"), vo, del], pay: [...sub, app, { act: "Commit", from: ["OPEN", "APPROVED"], to: "CLOSED" }, A("Undo Commit", "CLOSED", "OPEN"), vo, del], check: [...sub, app, del],
    gl: [...gs, A("Commit", "SUBMITTED", "COMMITTED"), A("Undo Commit", "COMMITTED", "SUBMITTED"), del], gla: [...gs, A("Approve", "SUBMITTED", "APPROVED"), A("Commit", "APPROVED", "COMMITTED"), A("Undo Commit", "COMMITTED", "APPROVED"), del],
    log: [...und, app, A("Commit", "APPROVED", "CLOSED"), del], req: [...und, del], cls: [...und, A("Close", "OPEN", "CLOSED"), del],
    fa: [A("Submit", "DRAFT", "OPEN"), A("Draft", "OPEN", "DRAFT"), app, A("Close", "APPROVED", "CLOSED"), del], fab: [A("Submit", "DRAFT", "OPEN"), A("Draft", "OPEN", "DRAFT"), A("Close", "OPEN", "CLOSED"), del],
  };
})();
export function docAct(db: DB, no: string, act: string, reason = ""): string {
  const d = getDoc(db, no), t = TX[d.pid]!; const s = FLOWS[t.flow].find((x) => x.act === act) ?? fail(`Unknown action ${act}`); need(s.from.includes(d.status), `${act} needs status ${s.from.join(" or ")}. This is ${d.status}`); need(d.no !== "OPENING", "Opening balance cannot be changed");
  const sysGl = d.mod === "GL" && (d.log[0]?.startsWith("From ") || !/^(JE|ADJ|IMP|RCJ)-/.test(d.no));
  if (act === "Undo Commit" || act === "Undo Submit") need(!sysGl, "System journal from a sub-module cannot be undone here. Make a reversal or adjustment journal");
  if (act !== "Delete") checkDate(db, t.mod, d.date);
  if (["Submit", "Undraft"].includes(act)) { need(t.lines === "none" || d.lines.length, "Input the detail first"); if (t.lines === "journal") { need(d.lines.every((l) => l.side === "D" || l.side === "C"), "Every journal line must be Debit or Credit"); const dr = sum(d.lines.filter((l) => l.side === "D"), (l) => l.amt), cr = sum(d.lines.filter((l) => l.side === "C"), (l) => l.amt); need(dr > 0 && dr === cr, `Journal is not balanced. Debit ${dr.toLocaleString("en-US")}, Credit ${cr.toLocaleString("en-US")}`); } }
  if (act === "Approve") return ap.sign(db, d);
  if (act === "Commit" && t.flow === "pay" && d.status === "OPEN") need(ap.isSuper(db) || !ap.turn(db, d).length, `${d.no} is not approved yet. It waits for ${ap.turn(db, d).map((p) => ap.posName(db, p)).join(" or ")}`);
  const to = s.to;
  if (to === "CLOSED") post(db, d, t); if (act === "Undo Commit" && d.mod !== "GL") unpost(db, d, t); if (to === "VOID") { need(reason, 'Field "Reason" is required'); unpost(db, d, t); d.reason = reason; }
  if (t.kind === "recur" && act === "Undo Commit") need(!d.applied, "Recurring journal is already processed");
  if (t.kind === "po" && act === "Undraft") takePR(db, d, 1); if (t.kind === "po" && act === "Draft") takePR(db, d, -1);
  d.status = to; d.log.push(`${db.user} ${act}${reason ? `: ${reason}` : ""}`); if (to === "DRAFT") ap.clearSign(d);
  if (["Submit", "Undraft"].includes(act) && (t.approve || FLOWS[t.flow].some((x) => x.act === "Approve"))) { if (ap.send(db, d)) { d.status = "APPROVED"; d.log.push("No approval is maintained for this transaction"); return `${no} is APPROVED. Nobody has to sign it`; } return `${no} is sent. It waits for ${ap.posName(db, d.need![0]!)}, 0/${d.need!.length}`; }
  return `${act} is complete`;
}
/** CBT02900: Bank In sends the check to the bank, Clear closes the journal, Bounce makes it void. */
export function checkStep(db: DB, no: string, act: "Bank In" | "Undo" | "Clear" | "Hold" | "Bounce" | "Undo Clear", why = "") {
  const d = getDoc(db, no), t = TX[d.pid]!; need(t.flow === "check", "Choose a check journal"); const st = d.chk ?? (d.status === "CLOSED" ? "Clear" : ""), F: Record<string, string[]> = { "Bank In": ["", "Hold"], Undo: ["Bank In"], Clear: ["Bank In"], Hold: ["", "Bank In"], Bounce: ["Bank In"], "Undo Clear": ["Clear"] }; need(["APPROVED", "CLOSED"].includes(d.status) && F[act]!.includes(st), `${act} is not possible. This check is ${st || d.status}`); if (["Hold", "Bounce", "Undo Clear"].includes(act)) need(why, 'Field "Reason" is required');
  if (act === "Bank In") need(!d.due || d.due <= db.sysDate, `This check is due on ${fmtDate(d.due)}. Bank it in on that date or later`);
  if (act === "Clear") { need(!d.due || d.due <= db.sysDate, `This check is due on ${fmtDate(d.due)}. Clear it on that date or later`); checkDate(db, t.mod, d.date); post(db, d, t); d.status = "CLOSED"; } if (act === "Undo Clear") { unpost(db, d, t); d.status = "APPROVED"; } if (act === "Bounce") { d.status = "VOID"; d.reason = why; } d.chk = act === "Undo" ? undefined : act === "Undo Clear" ? "Bank In" : act; d.log.push(`${db.user} ${act}${why ? `: ${why}` : ""}`);
}
/** a purchase order takes quantity from its request; a cancelled order gives it back */
function takePR(db: DB, d: Doc, g: 1 | -1) { if (TX[d.pid]?.kind !== "po") return; for (const l of d.lines) { const pr = l.ref ? by(db.docs, "no", l.ref) : undefined, x = pr && TX[pr.pid]?.kind === "pr" ? pr.lines.find((y) => y.code === l.code) : undefined; if (!pr || !x) continue; const n = (x.done ?? 0) + g * l.qty; need(g < 0 || n <= x.qty * 1.0001, `${pr.no}: ${x.name} has only ${x.qty - (x.done ?? 0)} left to order`); x.done = Math.max(0, n); if (pr.lines.every((y) => (y.done ?? 0) >= y.qty)) pr.status = "CLOSED"; else if (g < 0 && pr.status === "CLOSED") pr.status = "APPROVED"; } }
/** PJT00180, PJT01280 change status and PJT01300 close. */
export function setStatus(db: DB, no: string, to: "HOLD" | "OPEN" | "CANCEL" | "CLOSED") { const d = getDoc(db, no); const ok: Record<string, DocStatus[]> = { HOLD: ["OPEN", "APPROVED"], OPEN: ["HOLD"], CANCEL: ["DRAFT", "OPEN", "HOLD"], CLOSED: ["APPROVED", "OPEN"] }; need(ok[to]!.includes(d.status), `${to} needs status ${ok[to]!.join(" or ")}. This is ${d.status}`); if (to === "CANCEL") { need(!d.lines.some((l) => (l.done ?? 0) > 0), `${d.no} already has received or fulfilled quantity. Use Close instead`); need(!db.docs.some((x) => x.src === d.no && !["DELETED", "CANCEL", "REJECTED", "VOID"].includes(x.status)), `${d.no} is already linked to another document and cannot be cancelled`); if (d.status !== "DRAFT") takePR(db, d, -1); } d.status = to; d.log.push(`${db.user} Change Status ${to}`); }
export function approveDoc(db: DB, no: string, ok: boolean, reason = ""): string { const d = getDoc(db, no); if (ok) return ap.sign(db, d); const m = ap.mySign(db, d); need(!m.why, m.why); need(reason, 'Field "Reject Reason" is required'); if (d.pid.startsWith("PJT01")) takePR(db, d, -1); d.status = "REJECTED"; d.reason = reason; d.wait = d.ask = undefined; d.log.push(`${db.user} Reject: ${reason}`); return `${no} is REJECTED`; }
/** the approver gives less than the request (field Approved Qty of PJT00190 and ICT01310) */
export function approvedQty(db: DB, no: string, code: string, qty: number) { const d = getDoc(db, no), l = d.lines.find((x) => x.code === code) ?? fail('Field "Product" is required'), m = ap.mySign(db, d); need(!m.why, m.why); need(["pr", "req"].includes(TX[d.pid]?.kind ?? ""), "Only a request has an approved quantity"); need(qty > 0 && qty <= l.qty, `Approved Qty must be 1 to ${l.qty}`); d.log.push(`${db.user} Approved Qty ${l.name}: ${l.qty} to ${qty}`); l.qty = qty; l.amt = Math.round(qty * l.price); d.amount = lineAmt(d) + (d.tax || 0); const nextNeed = ap.chainOf(db, d); d.need = nextNeed; if (d.apv) d.apv = d.apv.filter((a) => nextNeed.includes(a.pos)); if (!nextNeed.length || nextNeed.every((p) => d.apv?.some((a) => a.pos === p))) { d.status = "APPROVED"; d.log.push(`${db.user} Auto-approved after quantity reduction`); } }

/** AR and FA have no journal transfer program in the guide, so their journals go to GLB01100 directly. */
const DIRECT = ["AR", "FA"];
const subj = (db: DB, d: Doc, lines: JLine[], mod = d.mod) => { const L = lines.filter((l) => l.d || l.c); const dr = sum(L, (l) => l.d), cr = sum(L, (l) => l.c); need(dr === cr, `Journal not balanced ${dr} / ${cr}`); if (L.length) db.sj.push({ no: d.no, mod, date: d.date, ref: d.ref, desc: d.desc || d.party, lines: L, status: DIRECT.includes(mod) ? "TRANSFERRED" : "NEW" }); };
export function stockMove(db: DB, code: string, wh: string, qty: number, cost: number, ref: string, pid: string, date = db.sysDate) { const p = by(db.products, "code", code) ?? fail(`Product ${code} not found`); const have = p.stock[wh] ?? 0; need(have + qty >= -1e-6, `Stock of ${p.name} in ${wh} is ${have} ${p.unit}. You need ${-qty}`); p.stock[wh] = Math.round((have + qty) * 1000) / 1000; db.moves.push({ date, code, wh, qty, cost, ref, pid }); }
export const onHand = (p: { stock: Record<string, number> }) => sum(Object.values(p.stock), (x) => x);
const expOf = (acc: string, dept: string) => (acc === "130-0001" ? "500-0001" : acc === "130-0002" ? "500-0002" : dept === "IT" ? "600-0003" : dept === "HK" || dept === "FO" ? "600-0002" : "600-0009");
function post(db: DB, d: Doc, t: TxDef) {
  const cr = (acc: string, c: number): JLine => ({ acc, d: 0, c }), dr = (acc: string, x: number): JLine => ({ acc, d: x, c: 0 }); const A = d.amount;
  switch (t.kind) {
    case "in": subj(db, d, [dr(cbAcc(db, d.cash), A), ...d.lines.map((l) => cr(l.code, l.amt))]); break;
    case "out": subj(db, d, [...d.lines.map((l) => dr(l.code, l.amt)), cr(cbAcc(db, d.cash), A)]); break;
    case "transfer": subj(db, d, [dr(cbAcc(db, d.whTo!), A), cr(cbAcc(db, d.cash), A)]); break;
    case "arrefund": subj(db, d, [dr("120-0002", A), cr(cbAcc(db, d.cash), A)]); break;
    case "aprefund": subj(db, d, [dr(cbAcc(db, d.cash), A), cr("210-0001", A)]); break;
    case "appay": case "arpay": {
      const want = t.kind === "appay" ? "apinv" : "arinv", byInv = new Map<string, number>();
      for (const l of d.lines) { const i = getDoc(db, l.ref!); need(i.status === "CLOSED", `${i.no} is ${i.status}. Only CLOSED invoices can be paid`); need(TX[i.pid]?.kind === want, `${i.no} is not a payable invoice`); need(i.party === d.party, `${i.no} is for another party`); need(l.amt > 0, `${i.no}: allocation must be more than 0`); byInv.set(i.no, (byInv.get(i.no) ?? 0) + l.amt); }
      for (const [refNo, tot] of byInv) { const i = getDoc(db, refNo); need(tot <= i.amount - i.paid, `${i.no}: allocation ${tot.toLocaleString("en-US")} is more than outstanding ${(i.amount - i.paid).toLocaleString("en-US")}`); }
      let fxDiff = 0;
      for (const l of d.lines) { const i = getDoc(db, l.ref!); i.paid += l.amt; if (d.cur && d.cur !== "IDR" && i.cur === d.cur && d.fx && i.fx && d.fx !== i.fx) fxDiff += Math.round(l.amt * (d.fx / i.fx - 1)); }
      const c = cbAcc(db, d.cash), cashAmt = A + fxDiff;
      if (t.kind === "appay") subj(db, d, [dr("210-0001", A), ...(fxDiff > 0 ? [dr("600-0013", fxDiff)] : fxDiff < 0 ? [cr("600-0013", -fxDiff)] : []), cr(c, cashAmt)]);
      else subj(db, d, [dr(c, cashAmt), cr("120-0002", A), ...(fxDiff > 0 ? [cr("600-0013", fxDiff)] : fxDiff < 0 ? [dr("600-0013", -fxDiff)] : [])]);
      break;
    }
    case "apinv": { const rr = d.src ? by(db.docs, "no", d.src) : undefined; if (rr) { need(!rr.applied, `${rr.no} is already invoiced`); rr.applied = 1; } subj(db, d, [...d.lines.map((l) => dr(l.code, l.amt)), dr("220-0003", d.tax || 0), cr("210-0001", A)]); break; }
    case "apcn": subj(db, d, [dr("210-0001", A), ...d.lines.map((l) => cr(l.code, l.amt))]); break;
    case "arinv": if (d.src !== "NA") subj(db, d, [dr("120-0002", A), ...d.lines.map((l) => cr(l.code, l.amt))]); break;
    case "je2": subj(db, d, d.lines.map((l) => (l.side === "D" ? dr(l.code, l.amt) : cr(l.code, l.amt)))); break;
    case "rr": case "rtv": {
      const m = new Map<string, number>(), g = t.kind === "rr" ? 1 : -1; let varAmt = 0;
      const rrSrc = g < 0 && d.src ? by(db.docs, "no", d.src) : undefined;
      if (g > 0) for (const l of d.lines) if (l.ref) { const po = getDoc(db, l.ref), pl = po.lines.find((x) => x.code === l.code) ?? fail(`${l.name} is not in ${po.no}`); need((pl.done ?? 0) + l.qty <= pl.qty * 1.0001, `${pl.name}: PO quantity ${pl.qty}, already received ${pl.done ?? 0}`); }
      if (rrSrc) for (const l of d.lines) { const rl = rrSrc.lines.find((x) => x.code === l.code) ?? fail(`${l.name} is not in ${rrSrc.no}`); need((rl.done ?? 0) + l.qty <= rl.qty * 1.0001, `${rl.name}: received ${rl.qty}, already returned ${rl.done ?? 0}`); }
      for (const l of d.lines) {
        const p = by(db.products, "code", l.code)!;
        if (g > 0) {
          const q = onHand(p), oldVal = Math.round(q * p.cost);
          p.cost = Math.round((q * p.cost + l.qty * l.price) / (q + l.qty));
          stockMove(db, l.code, d.wh!, l.qty, l.price, d.no, d.pid, d.date);
          const invDelta = Math.round(onHand(p) * p.cost) - oldVal;
          m.set(p.acc, (m.get(p.acc) ?? 0) + invDelta);
          varAmt += l.amt - invDelta;
          if (l.ref) { const po = getDoc(db, l.ref), pl = po.lines.find((x) => x.code === l.code)!; pl.done = (pl.done ?? 0) + l.qty; if (po.lines.every((x) => (x.done ?? 0) >= x.qty)) po.status = "CLOSED"; }
        } else {
          const q = onHand(p), oldVal = Math.round(q * p.cost);
          stockMove(db, l.code, d.wh!, -l.qty, p.cost, d.no, d.pid, d.date);
          const invOut = oldVal - Math.round(onHand(p) * p.cost);
          m.set(p.acc, (m.get(p.acc) ?? 0) + invOut);
          varAmt += l.amt - invOut;
          if (rrSrc) { const rl = rrSrc.lines.find((x) => x.code === l.code)!; rl.done = (rl.done ?? 0) + l.qty; }
        }
      }
      const noInv = rrSrc && !rrSrc.applied;
      if (rrSrc) { need((rrSrc.back ?? 0) + A <= rrSrc.amount, `${rrSrc.no}: only ${(rrSrc.amount - (rrSrc.back ?? 0)).toLocaleString("en-US")} is left to return`); rrSrc.back = (rrSrc.back ?? 0) + A; if (noInv && rrSrc.back >= rrSrc.amount) rrSrc.applied = 1; }
      if (g > 0) subj(db, d, [...[...m].map(([a, v]) => dr(a, v)), ...(varAmt > 0 ? [dr("600-0010", varAmt)] : varAmt < 0 ? [cr("600-0010", -varAmt)] : []), cr("210-0002", A)]);
      else {
        subj(db, d, [dr(noInv ? "210-0002" : "210-0001", A), ...[...m].map(([a, v]) => cr(a, v)), ...(varAmt > 0 ? [cr("600-0010", varAmt)] : varAmt < 0 ? [dr("600-0010", -varAmt)] : [])]);
        if (!noInv && A > 0) db.docs.push({ no: freshNo(db, "ACN-", "ACN-"), pid: "PJT03200", mod: "PJ", date: d.date, dept: d.dept, party: d.party, cash: "", ref: d.no, desc: `Return credit note from ${d.no}`, status: "CLOSED", amount: A, tax: 0, paid: 0, src: d.no, by: db.user, at: now(), log: [`Auto credit note from ${d.no}`], lines: [] });
      }
      break;
    }
    case "move": for (const l of d.lines) if (l.ref) { const q = getDoc(db, l.ref), x = q.lines.find((y) => y.code === l.code) ?? fail(`${l.name} is not in ${q.no}`); need((x.done ?? 0) + l.qty <= x.qty * 1.0001, `${x.name}: requested ${x.qty}, already sent ${x.done ?? 0}`); x.done = (x.done ?? 0) + l.qty; if (q.lines.every((y) => (y.done ?? 0) >= y.qty)) q.status = "CLOSED"; } for (const l of d.lines) need((by(db.products, "code", l.code)!.stock[d.wh!] ?? 0) >= l.qty, `Stock of ${l.name} in ${d.wh} is not enough`); for (const l of d.lines) { const c = by(db.products, "code", l.code)!.cost; stockMove(db, l.code, d.wh!, -l.qty, c, d.no, d.pid, d.date); stockMove(db, l.code, d.whTo!, l.qty, c, d.no, d.pid, d.date); } break;
    case "use": case "gain": case "adjust": { const j: JLine[] = []; for (const l of d.lines) { const p = by(db.products, "code", l.code)!; const q = t.kind === "use" ? -l.qty : l.qty; const v = Math.round(Math.abs(q) * p.cost); stockMove(db, l.code, d.wh!, q, p.cost, d.no, d.pid, d.date); const e = t.kind === "adjust" ? "600-0010" : expOf(p.acc, d.dept); j.push(...(q < 0 ? [dr(e, v), cr(p.acc, v)] : [dr(p.acc, v), cr(e, v)])); } subj(db, d, j); break; }
    case "value": { const j: JLine[] = []; for (const l of d.lines) { const p = by(db.products, "code", l.code)!, v = Math.round(onHand(p) * (l.price - p.cost)); p.cost = l.price; if (v) j.push(...(v > 0 ? [dr(p.acc, v), cr("600-0010", v)] : [dr("600-0010", -v), cr(p.acc, -v)])); } subj(db, d, j); break; }
    case "acq": { let no = next(db, "asset", "FA-", 4); while (by(db.assets, "no", no)) no = next(db, "asset", "FA-", 4); db.assets.push({ no, name: d.desc, cat: d.ref || "IT", dept: d.dept, date: d.date, cost: A, life: d.times || 48, accum: 0, status: "Active", loc: "" }); subj(db, d, [dr(d.ref === "KIT" ? "150-0001" : "150-0002", A), cr("210-0002", A)]); break; }
    case "capex": { const a = by(db.assets, "no", d.party) ?? fail('Field "Asset No" is required'); need(a.status === "Active", `Asset is ${a.status}`); a.cost += A; subj(db, d, [dr(a.cat === "KIT" ? "150-0001" : "150-0002", A), cr("210-0002", A)]); break; }
    case "mandep": case "depadj": { const a = by(db.assets, "no", d.party) ?? fail('Field "Asset No" is required'); need(a.status === "Active", `Asset is ${a.status}`); need(a.accum + A <= a.cost && a.accum + A >= 0, `Accumulated depreciation must stay between 0 and ${a.cost.toLocaleString("en-US")}`); a.accum += A; subj(db, d, A > 0 ? [dr("600-0007", A), cr("159-0001", A)] : [dr("159-0001", -A), cr("600-0007", -A)]); break; }
    case "rexp": subj(db, d, [dr("600-0009", A), cr("500-0001", A)]); break;
    case "ruse": { const j: JLine[] = []; for (const l of d.lines) for (const x of by(db.menu, "code", l.code)?.recipe ?? []) { const p = by(db.products, "code", x.p)!, q = Math.round(x.q * l.qty * 1000) / 1000, v = Math.round(q * p.cost); stockMove(db, x.p, d.wh!, -q, p.cost, d.no, d.pid, d.date); j.push(dr(expOf(p.acc, d.dept), v), cr(p.acc, v)); } subj(db, d, j); break; }
    case "discard": case "sale": { const a = by(db.assets, "no", d.party) ?? fail('Field "Asset No" is required'); need(a.status === "Active", `Asset is ${a.status}`); const nb = a.cost - a.accum, s = t.kind === "sale" ? A : 0; a.status = t.kind === "sale" ? "Sold" : "Discarded"; subj(db, d, [dr("159-0001", a.accum), ...(s ? [dr(cbAcc(db, d.cash), s)] : []), ...(nb - s > 0 ? [dr("600-0011", nb - s)] : [cr("600-0011", s - nb)]), cr(a.cat === "KIT" ? "150-0001" : "150-0002", a.cost)]); break; }
  }
}
function unpost(db: DB, d: Doc, t: TxDef) {
  const j = db.sj.find((x) => x.no === d.no && (x.status === "NEW" || (x.status === "TRANSFERRED" && DIRECT.includes(x.mod)))); need(j || !db.sj.some((x) => x.no === d.no), "Journal is already transferred to GL. Make a correction journal"); need(["in", "out", "transfer", "appay", "arpay", "apinv", "apcn", "arinv", "arrefund", "aprefund", "je2"].includes(t.kind), "This transaction moved stock or assets. Make the opposite transaction"); need(d.src !== "NA", "Created by night audit. It cannot be undone here"); need(t.kind === "appay" || t.kind === "arpay" || !d.paid, "This invoice has a payment");
  if (t.kind === "appay" || t.kind === "arpay") for (const l of d.lines) getDoc(db, l.ref!).paid -= l.amt; if (t.kind === "apinv" && d.src) { const rr = by(db.docs, "no", d.src); if (rr) rr.applied = 0; } if (j) db.sj.splice(db.sj.indexOf(j), 1);
}
export function pull(db: DB, no: string, kind: string): { party: string; lines: DocLine[]; src: string; desc: string; wh?: string; whTo?: string } { const s = getDoc(db, no); const fin = kind === "apinv" || kind === "rtv"; need(s.status === (fin ? "CLOSED" : "APPROVED"), `${no} must be ${fin ? "CLOSED" : "APPROVED"}. This is ${s.status}`); if (kind === "rtv") { const left = s.lines.map((l) => ({ ...l, qty: l.qty - (l.done ?? 0), done: 0, ref: undefined })).filter((l) => l.qty > 0).map((l) => ({ ...l, amt: Math.round(l.qty * l.price) })); need(left.length, `${no} has no quantity left to return`); return { party: s.party, src: no, desc: `Return of ${no}`, lines: left, wh: s.wh }; } if (kind === "apinv") { need(!s.applied, `${no} is already invoiced`); return { party: s.party, src: no, desc: `Invoice for ${no}`, lines: [{ code: "210-0002", name: "Received Not Invoiced", qty: 1, price: s.amount - (s.back ?? 0), amt: s.amount - (s.back ?? 0) }] }; } const left = s.lines.map((l) => ({ ...l, qty: l.qty - (l.done ?? 0), done: 0, ref: no })).filter((l) => l.qty > 0).map((l) => ({ ...l, amt: Math.round(l.qty * l.price) })); need(left.length, `${no} has no quantity left`); return { party: s.party, src: no, desc: s.desc, lines: left, wh: s.wh, whTo: s.whTo }; }
export function allocateNote(db: DB, note: string, inv: string, amt: number) { const n = getDoc(db, note), i = getDoc(db, inv); need(n.status === "CLOSED" && i.status === "CLOSED", "Both credit note and invoice must be CLOSED"); need(TX[n.pid]?.kind === "apcn", "Choose a credit note"); need(TX[i.pid]?.kind === "apinv" && n.party === i.party, "Choose an invoice of the same supplier"); need(amt > 0 && amt <= n.amount - n.paid && amt <= i.amount - i.paid, "Amount is more than outstanding"); n.paid += amt; i.paid += amt; }

// general ledger
export const glDocs = (db: DB) => db.docs.filter((d) => d.mod === "GL" && d.status === "COMMITTED" && TX[d.pid]?.kind !== "recur");
export const ledgerOf = (db: DB, acc: string, from: string, to: string) => { let beg = 0; const rows: { date: string; no: string; desc: string; d: number; c: number }[] = []; for (const x of glDocs(db)) for (const l of x.lines) if (l.code === acc) { const v = l.side === "D" ? l.amt : -l.amt; if (x.date < from) beg += v; else if (x.date <= to) rows.push({ date: x.date, no: x.no, desc: l.memo || x.desc, d: v > 0 ? v : 0, c: v < 0 ? -v : 0 }); } rows.sort((a, b) => a.date.localeCompare(b.date)); return { beg, rows, end: beg + sum(rows, (r) => r.d - r.c) }; };
export const trial = (db: DB, from: string, to: string) => { const m = new Map<string, { beg: number; d: number; c: number }>(); for (const x of glDocs(db)) for (const l of x.lines) { const e = m.get(l.code) ?? { beg: 0, d: 0, c: 0 }; const v = l.side === "D" ? l.amt : -l.amt; if (x.date < from) e.beg += v; else if (x.date <= to) { if (v > 0) e.d += v; else e.c -= v; } m.set(l.code, e); } return db.coa.filter((a) => m.has(a.code)).map((a) => { const e = m.get(a.code)!; return { ...a, ...e, end: e.beg + e.d - e.c }; }); };
export const bookBal = (db: DB, acc: string) => ledgerOf(db, acc, "0000", "9999").end + sum(db.sj.filter((s) => s.status !== "PROCESSED"), (s) => sum(s.lines.filter((l) => l.acc === acc), (l) => l.d - l.c)) + sum(db.ia.filter((i) => i.status === "AUDIT"), (i) => sum(i.lines.filter((l) => l.acc === acc), (l) => l.d - l.c));
const glPost = (db: DB, pre: string, date: string, ref: string, desc: string, L: JLine[]) => { const d: Doc = { no: next(db, pre, pre), pid: "GLT00100", mod: "GL", date, dept: "ANG", party: "", cash: "", ref, desc, status: "COMMITTED", amount: sum(L, (l) => l.d), tax: 0, paid: 0, by: db.user, at: now(), log: [`From ${pre}`], lines: L.map((l) => ({ code: l.acc, name: "", qty: 1, price: 0, amt: l.d || l.c, side: l.d ? "D" : "C", memo: l.memo })) }; db.docs.push(d); return d; };
export function transferSJ(db: DB, mod: string, nos: string[]) { need(nos.length, "Select a transaction first"); let n = 0; for (const s of db.sj) if (s.mod === mod && s.status === "NEW" && nos.includes(s.no)) { s.status = "TRANSFERRED"; n++; } return n; }
export function processSJ(db: DB, nos: string[]) { need(nos.length, "Select a journal first"); for (const s of db.sj) if (s.status === "TRANSFERRED" && nos.includes(s.no)) { checkDate(db, "GL", s.date); glPost(db, `${s.mod}J-`, s.date, s.no, s.desc, s.lines); s.status = "PROCESSED"; } }
export function transferIA(db: DB, date: string) { checkDate(db, "GL", date); const i = db.ia.find((x) => x.date === date && x.status === "AUDIT") ?? fail("Select a date"); const d = sum(i.lines, (l) => l.d), c = sum(i.lines, (l) => l.c); need(d === c, `Not balanced. Debit ${d.toLocaleString("en-US")}, Credit ${c.toLocaleString("en-US")}. Correct it in IAT00100`); if (i.lines.length) glPost(db, "IA-", date, `IA ${date}`, `Income audit ${fmtDate(date)}`, i.lines); i.status = "TRANSFERRED"; }
export function runRecurring(db: DB) { checkDate(db, "GL", db.sysDate); let n = 0; for (const d of db.docs) if (d.pid === "GLT00200" && d.status === "COMMITTED" && (d.applied ?? 0) < (d.times ?? 1)) { const p = db.periods.GL!.cur; if (d.log.includes(`Processed ${p}`)) continue; glPost(db, "RC-", db.sysDate, d.no, d.desc, d.lines.map((l) => ({ acc: l.code, d: l.side === "D" ? l.amt : 0, c: l.side === "C" ? l.amt : 0 }))); d.applied = (d.applied ?? 0) + 1; d.log.push(`Processed ${p}`); n++; } need(n, "No recurring journal to process in this period"); return n; }
export function depreciate(db: DB) { const p = db.periods.FA!.cur, key = `DEP ${p}`; need(!db.sj.some((s) => s.ref === key), `Depreciation ${fmtPeriod(p)} is already processed`); let t = 0; for (const a of db.assets) if (a.status === "Active" && a.life > 0 && period(a.date) < p) { const v = Math.min(Math.round(a.cost / a.life), a.cost - a.accum); a.accum += v; t += v; } need(t, "Nothing to depreciate"); db.sj.push({ no: next(db, "FADEP", "DEP-"), mod: "FA", date: db.sysDate, ref: key, desc: `Depreciation ${fmtPeriod(p)}`, status: "TRANSFERRED", lines: [{ acc: "600-0007", d: t, c: 0 }, { acc: "159-0001", d: 0, c: t }] }); return t; }
export function stockTake(db: DB, wh: string, counts: Record<string, number>) { const L: DocLine[] = []; for (const [code, q] of Object.entries(counts)) { const p = by(db.products, "code", code)!; const diff = Math.round((q - (p.stock[wh] ?? 0)) * 1000) / 1000; if (diff) L.push({ code, name: p.name, qty: diff, price: p.cost, amt: Math.round(diff * p.cost) }); } need(L.length, "Physical count is the same as system stock"); const d = saveDoc(db, "ICT04100", { wh, dept: "ANG", ref: "STOCK TAKE", desc: `Stock take ${wh}`, lines: L }); return d; }
/** Sales use recipe ingredients. Runs with night audit. */
export function useRecipe(db: DB, d: string) { const m = new Map<string, number>(); for (const b of db.bills) if (b.date === d && b.status === "Settled") for (const i of b.items) { const wh = i.cat === "Beverage" ? "BAR" : "KIT"; for (const r of by(db.menu, "code", i.code)?.recipe ?? []) { const p = by(db.products, "code", r.p)!, w = p.acc === "130-0002" ? "BAR" : wh === "BAR" && p.acc === "130-0001" ? "KIT" : wh, want = Math.round(r.q * i.qty * 1000) / 1000, have = p.stock[w] ?? 0, q = Math.min(want, have); if (want > have + 1e-6) (db.rec.RCSHORT ??= []).push({ id: `RS${(db.seq.rs = (db.seq.rs ?? 0) + 1)}`, date: d, bill: b.no, code: r.p, name: p.name, wh: w, need: want, have, short: Math.round((want - have) * 1000) / 1000 }); if (q <= 0) continue; stockMove(db, r.p, w, -q, p.cost, b.no, "RCT00200", d); m.set(p.acc, (m.get(p.acc) ?? 0) + Math.round(q * p.cost)); } } if (m.size) db.sj.push({ no: next(db, "RCU", "RCU-"), mod: "IC", date: d, ref: `RECIPE ${d}`, desc: "Recipe inventory usage", status: "NEW", lines: [...m].flatMap(([a, v]) => [{ acc: expOf(a, ""), d: v, c: 0 }, { acc: a, d: 0, c: v }]) }); }

// period close
export function periodTodo(db: DB, mod: string): string[] { const p = db.periods[mod]!; const per = p.cur; const L = db.docs.filter((d) => d.mod === mod && period(d.date) <= per && !["CLOSED", "COMMITTED", "DELETED", "VOID", "REJECTED", "CANCEL"].includes(d.status) && !["pr", "po", "req"].includes(TX[d.pid]?.kind ?? "")).map((d) => `${d.no} is ${d.status}`); L.push(...db.sj.filter((s) => s.mod === mod && s.status === "NEW" && period(s.date) <= per).map((s) => `${s.no} is not transferred to GL`)); if (mod === "GL") { L.push(...db.sj.filter((s) => s.status === "TRANSFERRED" && period(s.date) <= per).map((s) => `${s.no} is not processed (GLB01100)`), ...db.ia.filter((i) => i.status === "AUDIT" && period(i.date) <= per).map((i) => `Income audit ${fmtDate(i.date)} is not transferred (IAB00100)`), ...Object.entries(db.periods).filter(([m, x]) => m !== "GL" && x.cur <= per && !(m === "PJ" && x.soft === per)).map(([m]) => `Module ${m} period ${fmtPeriod(per)} is not closed`)); } return L; }
export function softClose(db: DB, mod: string) { const p = db.periods[mod]!; need(!p.soft, `${fmtPeriod(p.soft ?? p.cur)} is already soft closed`); const t = periodTodo(db, mod); need(!t.length, `To Do List has ${t.length} item(s). First: ${t[0]}`); p.soft = p.cur; }
export function cancelSoft(db: DB, mod: string) { const p = db.periods[mod]!; need(p.soft, "No soft close to cancel"); need(mod === "PJ" || param(db, `${mod}M00100`, "Allow Cancel Soft Close") !== "No", `System parameter ${mod}M00100 does not allow cancel soft close`); p.soft = null; }
export function closePeriod(db: DB, mod: string) {
  const p = db.periods[mod]!; need(p.soft === p.cur, "Run Soft Close first"); need(period(db.sysDate) > p.cur, `System date is ${fmtDate(db.sysDate)}. ${fmtPeriod(p.cur)} is not finished`); const t = periodTodo(db, mod); need(!t.length, `To Do List: ${t[0]}`);
  if (mod === "GL" && p.cur.endsWith("-12")) {
    const yr = p.cur.slice(0, 4), re = param(db, "GLM00100", "Retained Earning Account") || "310-0001";
    const T = trial(db, `${yr}-01-01`, `${yr}-12-31`).filter((a) => "RX".includes(a.type) && a.end !== 0);
    if (T.length) {
      const L: JLine[] = T.map((a) => (a.end < 0 ? { acc: a.code, d: -a.end, c: 0 } : { acc: a.code, d: 0, c: a.end }));
      const net = sum(L, (l) => l.d - l.c);
      if (net > 0) L.push({ acc: re, d: 0, c: net }); else if (net < 0) L.push({ acc: re, d: -net, c: 0 });
      glPost(db, "YE-", `${yr}-12-31`, `YE ${yr}`, `Year end closing ${yr}`, L);
    }
  }
  if (mod === "GL" && db.periods.PJ!.cur === p.cur) db.periods.PJ = { cur: nextPeriod(p.cur), soft: null }; p.cur = nextPeriod(p.cur); p.soft = null;
} // PJ has only a soft close program
export { prevPeriod };

/** the easy way to an empty to do list of the day: pay, check out, no show, release. Then close the day */
export function clearDay(db: DB) {
  if (!fo.myShift(db)) { const last = Math.max(0, ...db.shifts.filter((s) => s.user === "NAUDIT" && s.date === db.sysDate).map((s) => s.shift)); db.shifts.push({ user: "NAUDIT", date: db.sysDate, shift: last + 1, beg: 0, status: "Open", openAt: now() }); }
  for (const b of db.bills) if (b.status === "Open" || b.status === "Billed") { if (!b.items.length) { b.status = "Void"; b.reason = "Auto"; continue; } b.billNo ??= next(db, "billno", "BL"); b.status = "Billed"; fo.settle(db, b.no, "Cash", fo.billTotal(b).amt - fo.billPaid(b), {}); }
  for (const m of db.maint) if (!m.released && m.to <= db.sysDate) m.released = true;
  for (const e of db.events) if (e.date <= db.sysDate && ["Definite", "Registered"].includes(e.status)) { if (!e.charged) chargeEvent(db, e.no); const b = fo.bal(db, e.no); if (b) fo.payFolio(db, e.no, "Bank Transfer", b, { ref: "AUTO" }); if (e.status === "Registered") { e.status = "Check Out"; e.closedAt = db.sysDate; } }
  for (const l of see(db, "HKT00500")) if (l.status === "Outstanding" && !fo.inHouse(db).some((r) => r.room === l.room_number && r.dep > db.sysDate)) { l.status = "Returned"; l.returned = db.sysDate; }
  for (const r of db.rsv) { if (["Definite", "Tentative"].includes(r.status) && r.arr <= db.sysDate) fo.noShow(db, r.id); else if (r.status === "In House" && r.dep <= db.sysDate) { const b = fo.bal(db, r.id); if (b) fo.payFolio(db, r.id, "Cash", b, { ref: "AUTO" }); fo.checkOut(db, r.id); } }
  for (const g of db.groupsM) { if (g.status === "Registered" && g.dep <= db.sysDate) { const f = `GM-${g.code}`, b = fo.bal(db, f); if (b) fo.payFolio(db, f, "Bank Transfer", b, { ref: "AUTO" }); if (!db.rsv.some((r) => r.group === g.code && r.status === "In House")) g.status = "Check Out"; else g.dep = addDays(db.sysDate, 1); } }
  for (const x of see(db, "GFPLAY")) if (String(x.date) <= db.sysDate && ["Definite", "Tentative", "Bag Drop"].includes(String(x.status))) x.status = "No Show"; else if (["Checked In", "On Course", "Finish"].includes(String(x.status))) { const b = fo.bal(db, String(x.id)); if (b) fo.line(db, { folio: String(x.id), code: "PAYMENT", desc: "Payment Cash", amt: -b, pay: "Cash", ref: "AUTO" }); x.status = "Check Out"; }
  for (const s of db.shifts) if (s.status === "Open") { s.status = "Closed"; s.closeAt = now(); } fo.closeDay(db);
}
/** Lab helper: finish one hotel day with simple choices, so month end can be practised. */
export function autoDay(db: DB) {
  const keep = db.user; db.user = "NAUDIT"; try {
    if (!db.auditDate) clearDay(db);
    if (db.backup !== db.auditDate) db.backup = db.auditDate; if (db.roomCharge !== db.auditDate) fo.roomChargeUpdate(db); fo.nightAudit(db, useRecipe);
  } finally { db.user = keep; }
}
export function chargeEvent(db: DB, no: string) { fo.needCashier(db); const e = by(db.events, "no", no) ?? fail("Select an event"); need(["Definite", "Registered"].includes(e.status), `Event is ${e.status}`); need(!e.charged, "Already charged"); need(e.date <= db.sysDate, "Event date is in the future"); const food = sum(e.menu ?? [], (x) => x.qty * x.price), other = e.amt + sum(e.equip ?? [], (x) => x.qty * x.price), base = food + other; if (base) { const sc = Math.round(base * 0.1), tax = Math.round((base + sc) * 0.1); fo.line(db, { folio: no, code: "BANQ", desc: `Event charge ${e.name}`, base, sc, tax, amt: base + sc + tax, rev: { "400-0005": other, ...(food ? { "400-0002": food } : {}) } }); } e.charged = true; }
