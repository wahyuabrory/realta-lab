// The coworkers. They sign, refuse, ask questions, continue your documents, and send you requests to judge.
// The checks are normal hotel control rules of this practice site. The guide describes the buttons, not these limits.
import { approvedQty, approveDoc, bookBal, buyerPrice, docAct, getDoc, onHand, pull, saveDoc, START, TX } from "./acct";
import { canSign, clearSign, holders, isSuper, mySign, posName, send, sign, standIns, turn, TYPE } from "./approve";
import { addDays, by, logAct, money, need, nights, now, type DB, type Doc, type DocLine } from "./db";
import { nameOf } from "./people";
import { one, rng } from "./quiz";
import { tab } from "./tables";

const WAIT = ["OPEN", "SUBMITTED"], due = (s: number) => new Date(Date.now() + s * 1000).toISOString(), kind = (d: Doc) => TX[d.pid]?.kind ?? "";
export const first = (db: DB, id: string) => nameOf(db, id).split(" ")[0]!;
/** do something as another person */
export function as<T>(db: DB, u: string, f: () => T): T { const k = db.user; db.user = u; try { return f(); } finally { db.user = k; } }
export const OFFICE = "office";
export const note = (db: DB, u: string, pid: string, act: string, key: string) => as(db, u, () => logAct(db, pid, act, key, OFFICE));
export function mail(db: DB, from: string, to: string, text: string, no?: string) { const L = (db.mail ??= []); L.push({ id: (db.seq.mail = (db.seq.mail ?? 0) + 1), at: now(), day: db.sysDate, from, to, text, no }); if (L.length > 80) L.splice(0, L.length - 80); }
export const working = (db: DB) => db.rec.OFFICE?.[0]?.on !== false;
/** a manager is away on some days. The same day gives the same answer on every device */
export const away = (db: DB, u: string, d = db.sysDate) => (db.rec.AWAY ?? []).some((r) => r.user_id === u && String(r.from) <= d && String(r.to) >= d) || (["GM01", "FC01"].includes(u) && rng(`away-${u}-${d}`)() < 0.14);

// ---- what a careful person checks before a signature
/** no = refuse, qty = give less, ask = a question first */
export interface Problem { id: string; k: "no" | "qty" | "ask"; t: string; code?: string; qty?: number }
const live = (d: Doc) => !["DRAFT", "REJECTED", "DELETED", "VOID", "CANCEL"].includes(d.status);
const prod = (db: DB, c: string) => by(db.products, "code", c)!, itemCat = (p: DB["products"][number]) => (p.cat === "Food" || p.cat === "Beverage" ? "FB" : /RJ45|cable|cord|connector|TV/i.test(p.name) ? "IT" : "GEN");
/** normal quantity of one internal request: three times the stock of that store, or half of the minimum stock */
export const usual = (db: DB, code: string, wh = "") => Math.max(3 * (prod(db, code).stock[wh] ?? 0), Math.ceil(prod(db, code).min / 2));
export const PETTY = 500_000;
export function problems(db: DB, d: Doc): Problem[] {
  const P: Problem[] = [], add = (id: string, k: Problem["k"], t: string, x: Partial<Problem> = {}) => void P.push({ id, k, t, ...x }), K = kind(d), before = (x: Doc) => x !== d && x.at <= d.at && x.no !== d.no && live(x);
  if (["pr", "req"].includes(K)) {
    const twin = db.docs.find((x) => before(x) && kind(x) === K && x.dept === d.dept && x.status !== "HOLD" && Math.abs(nights(x.date, d.date)) <= 3 && x.lines.some((l) => d.lines.some((m) => m.code === l.code && m.qty === l.qty))); if (twin) add("twin", "no", `${twin.no} already asks for the same goods and the same quantity`);
    for (const l of d.lines) { const p = prod(db, l.code), h = onHand(p);
      if (K === "req") { const have = p.stock[d.wh ?? ""] ?? 0, u = usual(db, l.code, d.whTo); if (l.qty > u) add("much", "qty", `${l.qty} ${p.unit} ${p.name} is too much. The normal request is ${u} or less`, { code: l.code, qty: Math.min(u, Math.floor(have)) }); else if (l.qty > have) add("stock", have > 0 ? "qty" : "no", `The store has only ${have} ${p.unit} ${p.name}`, { code: l.code, qty: Math.floor(have) }); }
      else { if (h + l.qty > p.min * 5 && d.pid === "PJT00110") add("much", "qty", `${l.qty} ${p.unit} ${p.name} is too much. The hotel has ${h}, and the minimum is ${p.min}`, { code: l.code, qty: Math.max(1, Math.floor(p.min * 5 - h)) }); if (l.price > p.cost * 1.3) add("price", "no", `The price of ${p.name} is ${money(l.price)}. The average cost is ${money(p.cost)}`); } }
  }
  if (K === "po") {
    if (d.lines.some((l) => !l.ref)) add("nopr", "no", "The order has no approved request behind it"); const s = by(db.suppliers, "code", d.party); for (const l of d.lines) { const p = prod(db, l.code); if (l.price > p.cost * 1.2) add("price", "no", `The price of ${p.name} is ${money(l.price)}. The average cost is ${money(p.cost)}. Ask for another quotation`); if (s && s.cat !== itemCat(p)) add("supplier", "no", `${s.name} does not sell ${p.name}`); }
  }
  if (K === "rr") { if (d.lines.some((l) => !l.ref)) add("nopo", "no", "The goods came without a purchase order"); else if (!d.ref || d.ref === d.src) add("noref", "ask", "Which delivery note number does the supplier give?"); }
  if (K === "move" && d.src) { const q = by(db.docs, "no", d.src); if (q && q.whTo !== d.whTo) add("store", "no", `${q.no} is for ${q.whTo}, but this transfer goes to ${d.whTo}`); }
  if (K === "apinv" && ["PJT02200", "APT00100", "PJT02300"].includes(d.pid)) {
    const rr = d.src ? by(db.docs, "no", d.src) : undefined, base = d.amount - (d.tax || 0), twin = db.docs.find((x) => before(x) && kind(x) === "apinv" && x.party === d.party && ((!!d.ref && x.ref === d.ref) || (!rr && x.amount === d.amount && nights(x.date, d.date) <= 40))); if (twin) add("twin", "no", `${twin.no} is the same invoice of this supplier`); if (rr && base !== rr.amount - (rr.back ?? 0)) add("match", "no", `The invoice is ${money(base)}, but ${rr.no} received goods for ${money(rr.amount - (rr.back ?? 0))}`); if (!d.ref || d.ref === d.src) add("noref", "ask", "What is the invoice number of the supplier?");
  }
  if (K === "appay" || K === "out") { if (d.cash && bookBal(db, by(db.cashbanks, "code", d.cash)!.acc) < d.amount) add("cash", "no", `${by(db.cashbanks, "code", d.cash)!.name} has only ${money(bookBal(db, by(db.cashbanks, "code", d.cash)!.acc))}`); }
  if (d.pid === "CBT00200") { if (d.cash === "C0002" && d.amount > PETTY) add("petty", "no", `Petty cash is for costs up to ${money(PETTY)}. Pay this from the bank`); if (d.lines.some((l) => l.code.startsWith("400-"))) add("acc", "no", "A cost cannot go to a revenue account"); }
  if (d.amount >= 25e6 && ["pr", "acq"].includes(K) && !d.note) add("quote", "ask", "An amount of 25,000,000 or more needs three quotations. Where are they?");
  if (!["rr", "move", "appay", "arpay", "in"].includes(K) && !d.desc.trim()) add("why", "ask", "The description is empty. What is this for?");
  return P;
}
/** one answer of the requester closes the open questions */
export const openProblems = (db: DB, d: Doc) => problems(db, d).filter((p) => p.k !== "ask" || !d.note);
/** PR, PO and store requisitions become REJECTED. Other documents go back to DRAFT, so the maker can correct them */
export function refuse(db: DB, no: string, why: string): string { const d = getDoc(db, no); if (TX[d.pid]!.approve) return approveDoc(db, no, false, why); const m = mySign(db, d); need(!m.why, m.why); need(why, 'Field "Reason" is required'); d.status = START(TX[d.pid]!.flow); clearSign(d); d.reason = why; d.log.push(`${db.user} Return: ${why}`); return `${no} goes back to ${first(db, d.by)}`; }
export const signPid = (d: Doc) => TX[d.pid]?.approve ?? d.pid;

// ---- who answers
/** the person who can sign now, or the reason why nobody can */
export function signer(db: DB, d: Doc): { u?: string; why?: string } {
  const T = turn(db, d); if (!T.length) return {}; let gone = "";
  for (const p of T) { const H = holders(db, p, d.dept), L = [...H, ...standIns(db, p)].filter((u) => u !== d.by && !d.apv?.some((a) => a.user === u)); for (const u of L) if (!away(db, u) && !by(db.users, "id", u)?.locked) return { u }; gone ||= L[0] ?? ""; }
  return { why: gone ? `${nameOf(db, gone)} is away today. Set a replacement in GSM01000, or wait for the next day` : `Nobody has the position ${T.map((p) => posName(db, p)).join(" or ")}. IT sets it in GSM00900` };
}
const YES = ["Approved. Thank you.", "It is complete. Approved.", "Approved. Please keep the paper copy.", "I checked it. Approved.", "Approved. Next time please send it earlier in the day."];
function decide(db: DB, d: Doc, u: string): string {
  const Q = openProblems(db, d), p = Q.find((x) => x.k === "no") ?? Q.find((x) => x.k === "ask") ?? Q[0], pid = signPid(d), me1 = first(db, u), tell = (t: string) => mail(db, u, d.by, t, d.no); d.wait = undefined;
  return as(db, u, () => {
    if (p?.k === "ask") { d.ask = { by: u, q: p.t }; d.log.push(`${u} Note: ${p.t}`); tell(`${d.no}: ${p.t}`); return `${me1} has a question about ${d.no}`; }
    if (p?.k === "no") { const t = refuse(db, d.no, p.t); note(db, u, pid, "Reject", d.no); tell(`${d.no}: ${p.t}. ${d.status === "DRAFT" ? "I send it back. Please correct it" : "I cannot approve it. Make a new one"}.`); return `${me1}: ${t}. ${p.t}`; }
    if (p) { approvedQty(db, d.no, p.code!, p.qty!); tell(`${d.no}: ${p.t}. I approve ${p.qty}.`); }
    const t = sign(db, d); note(db, u, pid, "Approve", d.no); if (!p) tell(`${d.no}: ${YES[Math.floor(Math.random() * YES.length)]}${d.status === "APPROVED" ? "" : ` ${t.split(". ").slice(1).join(". ")}.`}`); return `${me1}: ${t}`;
  });
}

// ---- the next step of a document: also used for the job list and the document chain
export interface Next { u: string[]; pid: string; act: string; t: string; run?: (db: DB, u: string) => string; later?: string }
const PO_OF: Record<string, string> = { PJT00110: "PJT01210", PJT00120: "PJT01220", PJT00130: "PJT01230", PJT00140: "PJT01240", PJT00150: "PJT01250" };
const supplierFor = (db: DB, l: DocLine) => { const p = prod(db, l.code), want = p.cat === "Beverage" ? "S-0002" : p.cat === "Food" ? "S-0001" : /RJ45|cable|cord|connector|TV/i.test(p.name) ? "S-0003" : "S-0004"; return by(db.suppliers, "code", want)?.code ?? db.suppliers[0]!.code; };
export const make = (db: DB, u: string, pid: string, f: Partial<Doc>) => as(db, u, () => { const d = saveDoc(db, pid, f); note(db, u, pid, "Add New", d.no); const act = ["std", "pay", "check", "gl", "gla", "fa", "fab"].includes(TX[pid]!.flow) ? "Submit" : "Undraft"; docAct(db, d.no, act); note(db, u, pid, act, d.no); return d; });
const commit = (d: Doc, t: string): Next => ({ u: [d.by], pid: d.pid, act: "Commit", t, run: (db, u) => as(db, u, () => { docAct(db, d.no, "Commit"); note(db, u, d.pid, "Commit", d.no); return `${first(db, u)} finished ${d.no}`; }) });
export function nextStep(db: DB, d: Doc): Next | undefined {
  const K = kind(d), left = d.lines.some((l) => (l.done ?? 0) < l.qty) && !db.docs.some((x) => x.src === d.no && ["DRAFT", "OPEN", "APPROVED"].includes(x.status) && !(K === "pr" && kind(x) === "po" && x.status !== "DRAFT"));
  if (d.status === "DRAFT") return { u: [d.by], pid: d.pid, act: "Send", t: d.reason ? `Correct it and send it again: ${d.reason}` : "Send it for approval" };
  if (WAIT.includes(d.status) && d.ask) return { u: [d.by], pid: "desk", act: "Answer", t: `Answer the question of ${first(db, d.ask.by)}: ${d.ask.q}` };
  if (WAIT.includes(d.status) && turn(db, d).length) { const s = signer(db, d); return { u: s.u ? [s.u] : [], pid: signPid(d), act: "Approve", t: s.why ?? `${posName(db, turn(db, d)[0]!)} must approve it` }; }
  if (K === "pr" && d.status === "APPROVED" && left) return { u: ["PUR01", "PM01"], pid: PO_OF[d.pid] ?? "PJT01210", act: "Add New", t: "Purchasing makes the purchase order", run: (db, u) => { const x = pull(db, d.no, "po"), party = supplierFor(db, x.lines[0]!), lines = x.lines.filter((l) => supplierFor(db, l) === party).map((l) => { const price = buyerPrice(db, l.code, party) || l.price || prod(db, l.code).cost; return { ...l, price, amt: Math.round(l.qty * price) }; }), n = make(db, u, PO_OF[d.pid] ?? "PJT01210", { party, lines, dept: d.dept, src: d.no, ref: d.no, desc: d.desc }); mail(db, u, d.by, `${d.no} is now order ${n.no} to ${by(db.suppliers, "code", party)!.name}. It waits for approval.`, n.no); return `${first(db, u)} made ${n.no} from ${d.no}`; } };
  if (K === "po" && d.status === "APPROVED" && left) return { u: ["STR01", "PUR01"], pid: "PJT02100", act: "Add New", t: "The store receives the goods", later: db.sysDate > d.date ? undefined : "The supplier delivers on the next day", run: (db, u) => { const x = pull(db, d.no, "rr"), n = make(db, u, "PJT02100", { party: d.party, lines: x.lines, dept: d.dept, src: d.no, ref: `DN-${7000 + (db.seq["RR-"] ?? 0)}`, desc: d.desc, wh: "MAIN" }), pr = by(db.docs, "no", d.src ?? ""); if (pr) mail(db, u, pr.by, `Your goods from ${pr.no} are at the receiving area. I made ${n.no}.`, n.no); return `${first(db, u)} received goods for ${d.no}. ${n.no}`; } };
  if (K === "rr" && d.status === "CLOSED" && !d.applied && !db.docs.some((x) => x.src === d.no && ["DRAFT", "OPEN", "APPROVED"].includes(x.status))) return { u: ["ACC01", "CA01"], pid: "PJT02200", act: "Add New", t: "Accounting records the supplier invoice", run: (db, u) => { const x = pull(db, d.no, "apinv"), n = make(db, u, "PJT02200", { party: d.party, lines: x.lines, dept: d.dept, src: d.no, ref: `INV-${8800 + (db.seq["API-"] ?? 0)}`, desc: x.desc }); return `${first(db, u)} recorded ${n.no} for ${d.no}`; } };
  if (K === "req" && d.status === "APPROVED" && left) return { u: ["STR01"], pid: "ICT02100", act: "Add New", t: "The store sends the goods", run: (db, u) => { const x = pull(db, d.no, "move"), lines = x.lines.map((l) => { const q = Math.min(l.qty, Math.floor(prod(db, l.code).stock[d.wh!] ?? 0)); return { ...l, qty: q, amt: Math.round(q * l.price) }; }).filter((l) => l.qty > 0); if (!lines.length) { d.log.push(`${u} Note: no stock in ${d.wh}`); d.wait = { u, at: due(86400) }; mail(db, u, d.by, `${d.no}: the store has no stock now. Please make a purchase request.`, d.no); return `${first(db, u)}: no stock for ${d.no}`; } const n = make(db, u, "ICT02100", { wh: d.wh, whTo: d.whTo, lines, dept: d.dept, src: d.no, ref: d.no, desc: d.desc }); return `${first(db, u)} prepares the goods of ${d.no}. ${n.no}`; } };
  if (K === "apinv" && d.status === "CLOSED" && d.amount - d.paid > 0) return { u: ["ACC01", "CA01"], pid: "CBT01400", act: "Add New", t: `Pay it before ${d.due}` };
  if (TX[d.pid]?.flow === "check" && d.status === "APPROVED") return { u: ["ACC01", "CA01"], pid: "CBT02900", act: "Bank In", t: "Send the check to the bank" };
  if (d.status === "APPROVED" && ["rr", "move", "rtv", "use", "gain", "adjust", "value", "apinv", "apcn", "appay", "out", "arinv", "arpay", "in", "transfer", "je2", "rexp", "ruse"].includes(K)) return commit(d, K === "move" ? "Commit it. The goods move" : K === "rr" ? "Commit it. The stock goes up" : "Commit it. The journal is made");
  if (d.status === "APPROVED" && TX[d.pid]?.flow === "gla") return commit(d, "Commit it to the ledger");
  if (d.status === "APPROVED" && d.pid === "FAT00100") return { u: [d.by, "ACC01"], pid: d.pid, act: "Close", t: "Close it. The asset is in the register", run: (db, u) => as(db, u, () => { docAct(db, d.no, "Close"); note(db, u, d.pid, "Close", d.no); return `${first(db, u)} finished ${d.no}`; }) };
  if (d.pid === "GLT00100" && d.status === "SUBMITTED") return { u: ["CA01", "FC01", d.by], pid: d.pid, act: "Commit", t: "Commit it to the ledger" };
  return undefined;
}
/** the chain of one document, first request on top */
export function trail(db: DB, no: string): Doc[] {
  let a = by(db.docs, "no", no); if (!a) return []; const up1 = (d: Doc) => by(db.docs, "no", d.src ?? "") ?? by(db.docs, "no", d.lines.find((l) => l.ref)?.ref ?? ""); for (let i = 0; i < 5; i++) { const p = up1(a); if (!p || p === a) break; a = p; }
  const L = [a]; for (let i = 0; i < L.length && L.length < 20; i++) for (const d of db.docs) if (!L.includes(d) && (d.src === L[i]!.no || d.lines.some((l) => l.ref === L[i]!.no))) L.push(d); return L;
}

// ---- time
type Job = { d: Doc; do: "wait" | "sign" | "step" | "reply" | "clear"; u: string };
const busyDoc = (db: DB, d: Doc) => !!d.wait || !isSuper(db, d.by);
/** a story or a case is active: coworkers sign, but they do not take the next step from the player */
export const story = (db: DB) => !!db.cas || Object.entries(db.missions).some(([k, m]) => k.startsWith("f_") && !m.done);
function scan(db: DB, t = now()): Job[] {
  const L: Job[] = [], quiet = story(db), cut = addDays(db.sysDate, -10);
  for (const d of db.docs) {
    if (d.no === "OPENING" || !["OPEN", "SUBMITTED", "APPROVED", "CLOSED"].includes(d.status) || d.date < cut || !busyDoc(db, d)) continue;
    if (d.ask) { if (d.wait && d.by !== db.user && d.wait.at <= t) L.push({ d, do: "reply", u: d.by }); continue; }
    let u: string | undefined, step = false;
    if (WAIT.includes(d.status)) { if (!d.need?.length) continue; u = signer(db, d).u; if (u && canSign(db, d) && !isSuper(db)) { if (d.wait) L.push({ d, do: "clear", u }); continue; } }
    else { if (quiet || (d.status === "CLOSED" && kind(d) !== "rr")) continue; const n = nextStep(db, d); if (!n?.run || n.later || n.u.includes(db.user)) continue; u = n.u.find((x) => !by(db.users, "id", x)?.locked); step = true; }
    if (!u) continue; if (!d.wait || d.wait.u !== u) L.push({ d, do: "wait", u }); else if (d.wait.at <= t) L.push({ d, do: step ? "step" : "sign", u });
  }
  return L;
}
const secs = (u: string, step: boolean) => (step ? 70 : ["GM01", "FC01"].includes(u) ? 50 : 25) + Math.random() * 40;
/** something is ready now. The timer calls this on the current data, without a copy */
export const ready = (db: DB) => working(db) && (scan(db).some((j) => ["sign", "step", "reply"].includes(j.do)) || wantsMore(db));
/** start the clocks. It runs after every action */
export function plan(db: DB) { if (working(db)) for (const j of scan(db)) if (j.do === "wait") j.d.wait = { u: j.u, at: due(secs(j.u, !WAIT.includes(j.d.status))) }; else if (j.do === "clear") j.d.wait = undefined; }
export function work(db: DB): string[] {
  const out: string[] = []; for (const j of scan(db).slice(0, 4)) { try { if (j.do === "sign") out.push(decide(db, j.d, j.u)); else if (j.do === "step") { j.d.wait = undefined; out.push(nextStep(db, j.d)!.run!(db, j.u)); } else if (j.do === "reply") out.push(reply(db, j.d)); } catch (e) { j.d.wait = { u: j.u, at: due(600) }; j.d.log.push(`${j.u} Note: ${(e as Error).message}`); } }
  if (wantsMore(db)) { const x = feed(db); if (x) out.push(x); } return out;
}
/** ask a coworker to do the step now, or remind the person who must sign */
export function doNow(db: DB, no: string): string { const d = getDoc(db, no), n = nextStep(db, d); need(n, `${no} has no next step`); need(!n!.later, n!.later ?? ""); const u = n!.u.find((x) => x !== db.user); if (n!.act === "Approve") { need(u, n!.t); return decide(db, d, u!); } need(u && n!.run, "This step is yours"); d.wait = undefined; return n!.run!(db, u!); }
export function follow(db: DB, no: string): string { const d = getDoc(db, no), s = signer(db, d); need(WAIT.includes(d.status), `${no} is ${d.status}`); need(!d.ask, "Answer the question first"); need(s.u, s.why ?? "Nobody can sign it now"); const n = (d.wait?.n ?? 0) + 1; d.wait = { u: s.u!, at: due(n > 1 ? 14 : 5), n }; d.log.push(`${db.user} Follow up`); mail(db, db.user, s.u!, `Please check ${no}.`, no); if (n > 1) mail(db, s.u!, db.user, n > 3 ? "Please stop. I have other work too. I will do it now." : "I saw your message. I am in a meeting. Give me a moment.", no); return `${first(db, s.u!)} got your message`; }
/** the maker answers the question in Additional Notes */
export function answerAsk(db: DB, no: string, text: string): string { const d = getDoc(db, no); need(d.ask, `${no} has no open question`); need(d.by === db.user || isSuper(db), `${nameOf(db, d.by)} must answer this`); need(text.trim().length >= 6, "Write a complete answer"); d.note = text.trim(); if (!d.desc) d.desc = d.note.slice(0, 60); d.log.push(`${db.user} Note: ${text}`); mail(db, db.user, d.ask!.by, text, no); const u = d.ask!.by; d.ask = undefined; d.wait = u === db.user ? undefined : { u, at: due(8) }; return `${first(db, u)} got your answer`; }
/** the approver asks the maker */
export function askMaker(db: DB, no: string, q: string): string { const d = getDoc(db, no), m = mySign(db, d); need(!m.why, m.why); need(q.trim(), 'Field "Question" is required'); d.ask = { by: db.user, q }; d.wait = { u: d.by, at: due(7) }; d.log.push(`${db.user} Note: ${q}`); mail(db, db.user, d.by, `${no}: ${q}`, no); return `${first(db, d.by)} will answer soon`; }
function reply(db: DB, d: Doc): string { const p = problems(db, d), a = p.find((x) => x.k !== "ask"), q = p[0], t = a ? `You are right. ${a.t}. Sorry, please reject it.` : q?.id === "why" ? "Sorry, I forgot it. It is for the normal work of this week." : q?.id === "noref" ? `The number is ${9000 + d.lines.length * 17}. I add it now.` : q?.id === "quote" ? "The three quotations are in the shared folder. The lowest one is used." : "Yes, it is correct. We need it for tomorrow."; if (q?.id === "why") d.desc = "Normal work of this week"; if (q?.id === "noref") d.ref = String(9000 + d.lines.length * 17); if (!a) d.note = t; d.log.push(`${d.by} Note: ${t}`); mail(db, d.by, d.ask!.by, `${d.no}: ${t}`, d.no); d.ask = undefined; d.wait = undefined; return `${first(db, d.by)} answered about ${d.no}`; }
/** give a document of ADMIN to the coworkers */
export function handOver(db: DB, no: string): string { const d = getDoc(db, no), s = signer(db, d); need(WAIT.includes(d.status), `${no} is ${d.status}`); d.need?.length || send(db, d); need(s.u, s.why ?? "Nobody has to sign it"); d.wait = { u: s.u!, at: due(12) }; return `${nameOf(db, s.u!)} has it now`; }

// ---- requests that you judge
export const forMe = (db: DB, u = db.user) => db.docs.filter((d) => WAIT.includes(d.status) && !!TYPE[d.pid] && (d.need?.length ?? 0) > 0 && canSign(db, d, u));
const myPos = (db: DB, u = db.user) => { const L = tab(db, "GSM00900").filter((r) => r.user_id === u), S = (db.rec.APVSUB ?? []).filter((r) => r.user_id === u && standIns(db, String(r.position)).includes(u)); return [...L.map((r) => ({ p: String(r.position), dept: String(r.department) })), ...S.map((r) => ({ p: String(r.position), dept: "All" }))]; };
const DAILY = 6;
const wantsMore = (db: DB) => { if (story(db) || isSuper(db) || !myPos(db).length || forMe(db).length > 1) return false; const f = db.rec.FEED?.[0], day = `${db.sysDate}${db.user}`; return f?.day !== day || (Number(f.n) < DAILY && Date.now() - Date.parse(String(f.at)) > 60_000); };
const staffOf = (db: DB, dept: string) => db.users.find((u) => u.dept === dept && !isSuper(db, u.id) && !tab(db, "GSM00900").some((r) => r.user_id === u.id) && !u.locked && !u.inactive)?.id ?? "PUR01";
const GOODS: Record<string, string[]> = { FO: ["G002", "G001"], HK: ["G003", "G004", "G010"], FBS: ["B001", "B002", "B003", "B004"], FBP: ["F003", "F004", "F002", "F006", "F010"], ENG: ["G008", "G007", "G005"], IT: ["G006", "G005", "G001"], SM: ["G001"], PUR: ["G001", "G005"] }, STORE: Record<string, string> = { FBS: "BAR", FBP: "KIT", HK: "HK" };
const WHY = ["Stock for this week", "For the group on Friday", "Our stock is almost empty", "Replacement of broken items", "Normal use of the month"], pickOne = <T,>(L: T[]) => one(Math.random, L);
/** signatures below the position that must judge now */
export const signUp = (db: DB, d: Doc, stop?: string) => { for (let i = 0; i < 4 && WAIT.includes(d.status); i++) { const u = signer(db, d).u; if (!u || u === stop) return d; as(db, u, () => sign(db, d)); } return d; };
export function request(db: DB, type: "SR" | "PR", dept: string, bad = "", all = false): Doc {
  const u = staffOf(db, dept), have = (GOODS[dept] ?? GOODS.PUR!).map((c) => by(db.products, "code", c)).filter((p) => !!p), low = [...have].sort((a, b) => onHand(a) / a.min - onHand(b) / b.min), p = type === "PR" ? low[0]! : pickOne(have.filter((x) => (x.stock.MAIN ?? 0) >= 2)) ?? have[0]!, whTo = STORE[dept] ?? "HK";
  let qty = type === "PR" ? Math.max(1, Math.floor((p.min * 5 - onHand(p)) * (0.2 + Math.random() * 0.4))) : Math.max(1, Math.min(Math.floor((p.stock.MAIN ?? 0) / 2), Math.floor(usual(db, p.code, whTo) * (0.3 + Math.random() * 0.5)))); if (type === "PR" && onHand(p) >= p.min * 5) qty = 1; if (bad === "much") qty = type === "PR" ? p.min * 6 : usual(db, p.code, whTo) * 8;
  const price = bad === "price" ? Math.round((p.cost * 1.6) / 100) * 100 : p.cost, mk = () => make(db, u, type === "PR" ? "PJT00110" : "ICT01100", { dept, desc: bad === "why" ? "" : pickOne(WHY), lines: [{ code: p.code, name: p.name, qty, price, amt: Math.round(qty * price) }], ...(type === "SR" ? { wh: "MAIN", whTo } : {}) }); if (bad === "twin") signUp(db, mk()); const d = mk(); return all ? signUp(db, d) : d;
}
function order(db: DB, bad = "") { const pr = request(db, "PR", pickOne(["FO", "HK", "FBP", "IT"]), "", true), x = pull(db, pr.no, "po"); let party = supplierFor(db, x.lines[0]!), lines = x.lines; if (bad === "price") lines = lines.map((l) => { const price = Math.round((l.price * 1.45) / 100) * 100; return { ...l, price, amt: Math.round(price * l.qty) }; }); if (bad === "nopr") lines = lines.map((l) => ({ ...l, ref: undefined })); if (bad === "supplier") party = by(db.suppliers, "code", party)!.cat === "FB" ? "S-0003" : "S-0001"; return make(db, "PUR01", "PJT01210", { party, lines, dept: pr.dept, src: bad === "nopr" ? undefined : pr.no, ref: pr.no, desc: pr.desc }); }
function received(db: DB, bad = "") { const po = signUp(db, order(db)), x = pull(db, po.no, "rr"); return make(db, "STR01", "PJT02100", { party: po.party, wh: "MAIN", src: bad === "nopo" ? undefined : po.no, ref: bad === "noref" ? "" : `DN-${7000 + (db.seq["RR-"] ?? 0)}`, desc: po.desc, dept: po.dept, lines: bad === "nopo" ? x.lines.map((l) => ({ ...l, ref: undefined })) : x.lines }); }
function transfer(db: DB, bad = "") { const sr = request(db, "SR", pickOne(["HK", "FBP", "FBS"]), "", true), x = pull(db, sr.no, "move"); return make(db, "STR01", "ICT02100", { wh: sr.wh, whTo: bad === "store" ? (sr.whTo === "KIT" ? "BAR" : "KIT") : sr.whTo, src: sr.no, ref: sr.no, desc: sr.desc, dept: sr.dept, lines: x.lines }); }
const cash1 = (db: DB, bad = "") => { const [code, desc] = bad === "acc" ? ["400-0009", "Taxi for a guest"] : pickOne([["600-0005", "Key copy for the pantry door"], ["600-0009", "Parking and stamps"], ["600-0002", "Flowers for the lobby"], ["600-0003", "Mouse and keyboard"]]), amt = bad === "petty" ? 850000 + Math.floor(Math.random() * 9) * 50000 : 75000 + Math.floor(Math.random() * 12) * 25000; return make(db, "ACC01", "CBT00200", { cash: "C0002", dept: "ANG", ref: `KW-${100 + (db.seq["CPJ-"] ?? 0)}`, desc: bad === "why" ? "" : desc!, lines: [{ code: code!, name: by(db.coa, "code", code!)?.name ?? "", qty: 1, price: amt, amt }] }); };
function invoice(db: DB, bad = "") { const rr = signUp(db, received(db)); if (rr.status === "APPROVED") as(db, "STR01", () => docAct(db, rr.no, "Commit")); const x = pull(db, rr.no, "apinv"), old = db.docs.find((d) => kind(d) === "apinv" && d.status === "CLOSED" && d.party && d.ref), l = x.lines[0]!, amt = bad === "match" ? Math.round(l.amt * 1.1) : l.amt; return bad === "twin" && old ? make(db, "ACC01", "PJT02300", { party: old.party, dept: "ANG", ref: old.ref, desc: old.desc, lines: [{ code: "600-0009", name: "Office Supplies", qty: 1, price: old.amount, amt: old.amount }] }) : make(db, "ACC01", "PJT02200", { party: rr.party, dept: rr.dept, src: rr.no, ref: bad === "noref" ? "" : `INV-${8800 + (db.seq["API-"] ?? 0)}`, desc: x.desc, lines: [{ ...l, price: amt, amt }] }); }
const adjust = (db: DB, bad = "") => { const a = 500000 + Math.floor(Math.random() * 40) * 50000; return make(db, "ACC01", "GLT00140", { dept: "ANG", ref: "MEMO", desc: bad === "why" ? "" : "Move cost to the correct account", lines: [{ code: "600-0003", name: "", qty: 1, price: 0, amt: a, side: "D" }, { code: "600-0009", name: "", qty: 1, price: 0, amt: a, side: "C" }] }); };
const asset = (db: DB, bad = "") => { const [desc, ref, u, dept, amt] = pickOne([["Smart TV 43 inch, 9 units", "IT", "ITM01", "IT", 31500000], ["Food warmer for the buffet", "KIT", "CHEF01", "FBP", 28000000], ["CCTV recorder 32 channel", "IT", "ITM01", "IT", 26500000]] as [string, string, string, string, number][]), d = make(db, u, "FAT00100", { desc, ref, dept, amount: amt, times: 60 }); if (bad !== "quote") d.note = "Three quotations are attached. The lowest one is used"; return d; };
export const FEED: Record<string, [string[], (db: DB, dept: string, bad: string) => Doc][]> = {
  DH: [[["", "", "much", "twin", "why"], (db, dept, b) => request(db, "SR", dept, b)], [["", "", "much", "price", "why"], (db, dept, b) => request(db, "PR", dept, b)]], PM: [[["", "", "price", "nopr", "supplier"], (db, _d, b) => order(db, b)]],
  CC: [[["", "", "noref", "nopo"], (db, _d, b) => received(db, b)], [["", "store"], (db, _d, b) => transfer(db, b)]], CA: [[["", "", "petty", "acc", "why"], (db, _d, b) => cash1(db, b)], [["", "match", "noref", "twin"], (db, _d, b) => invoice(db, b)]],
  FC: [[["", "why"], (db, _d, b) => adjust(db, b)], [["", "quote"], (db, _d, b) => asset(db, b)]], GM: [[["", "quote"], (db, _d, b) => asset(db, b)]],
};
/** a colleague sends you one document. About half of them have a problem that you must find */
export function feed(db: DB): string { const me1 = db.user, L = myPos(db).filter((x) => FEED[x.p]), day = `${db.sysDate}${me1}`, f = db.rec.FEED?.[0]; db.rec.FEED = [{ id: "1", day, n: f?.day === day ? Number(f.n) + 1 : 1, at: now() }]; if (!L.length) return ""; const x = pickOne(L), [bads, mk] = pickOne(FEED[x.p]!), dept = x.dept === "All" ? "ANG" : x.dept, d = signUp(db, mk(db, dept, pickOne(bads)), me1); d.sim = true; d.wait = undefined; if (!canSign(db, d)) return ""; mail(db, d.by, me1, `Please check ${d.no}: ${d.desc || "no description"}, ${money(d.amount)}.`, d.no); return `${first(db, d.by)} sent you ${d.no}`; }
/** compares your decision with the checks. It runs after every action */
export function judge(db: DB): { ok: boolean; t: string }[] {
  const out: { ok: boolean; t: string }[] = [];
  for (const d of db.docs) { if (!d.sim || d.judge !== undefined) continue; const yes = !!d.apv?.some((a) => a.user === db.user), no = (d.status === "REJECTED" || (d.status === "DRAFT" && !!d.reason)) && (d.log.at(-1) ?? "").startsWith(`${db.user} `); if (!yes && !no) continue;
    const p = openProblems(db, d)[0], ok = yes ? !p : !!p; d.judge = ok ? 1 : 0; const g = db.game; if (g) { g.judge ??= { ok: 0, n: 0 }; g.judge.n++; if (ok) g.judge.ok++; } out.push({ ok, t: ok ? (yes ? `Good decision on ${d.no}` : `Good decision: ${p!.t}`) : yes ? `Look again at ${d.no}: ${p!.t}` : `${d.no} had no problem. ${first(db, d.by)} asks why you refused it` }); if (!ok && yes) mail(db, "CC01", db.user, `I checked ${d.no} after your approval. ${p!.t}. Please be careful.`, d.no); }
  return out;
}
export const totals = (db: DB) => ({ me: forMe(db).length, mine: db.docs.filter((d) => d.by === db.user && (d.ask || (d.status === "DRAFT" && !!d.reason))).length, mail: (db.mail ?? []).filter((m) => m.to === db.user && !m.read).length });

