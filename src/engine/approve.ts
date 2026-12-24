// Who must sign a transaction. Rules from GSM01000 (approval mode, limit, replacement), GSM05010 (positions) and GSM00900 (users of a position).
import { by, me, need, now, type DB, type Doc } from "./db";
import { tab } from "./tables";

/** transaction type of each program. The codes come from the guide, except the ones that start with 9: the guide shows no code for them */
export const TYPE: Record<string, string> = Object.fromEntries(Object.entries({
  400010: "PJT00110", 400050: "PJT00120", 400060: "PJT00140", 400065: "PJT00130", 400070: "PJT00150", 410010: "PJT01210", 410050: "PJT01220", 410060: "PJT01240", 410065: "PJT01230", 410070: "PJT01250", 420010: "PJT02100", 425010: "PJT03100",
  500020: "ICT01100", 500030: "ICT01200", 510010: "ICT02100", 520010: "ICT02200", 530010: "ICT03100", 540020: "ICT03200 ICT03300", 595010: "ICT04100 ICT04200", 110010: "PJT02200 PJT02300 APT00100", 120010: "PJT03200 PJT03300 PJT02400 APT00400 APT00500",
  180010: "CBT01400 APT00600 CBT00400 CBT02400", 190010: "CBT00200", 190020: "CBT02200", 190030: "CBT01200", 190040: "CBT03300", 200010: "FAT00100", 900010: "CBT00100 CBT01100 CBT02100", 900020: "CBT00300 CBT01300 CBT02300", 900030: "ART00100 ART00500 ART00800", 900040: "GLT00140 GLT00200", 900050: "RCT00100 RCT00200 ICT02300", 180020: "CBT01310 CBT01410 CBT02410",
}).flatMap(([t, ids]) => ids.split(" ").map((i) => [i, t])));
export interface Rule { id: string; type: string; seq: number; position: string; limit: number; repl: boolean; dept?: string }
/** default rules: positions in order, with the limit in million rupiah. 0 is no limit */
const DEF: Record<string, string> = {
  "400010 400050 400060 400065 400070": "DH 5|FC 25|GM 0", "410010 410050 410060 410065 410070": "PM 5|FC 25|GM 0", "500020 500030": "DH 0", "420010 425010 510010 520010 530010 540020 900050": "CC 0", 595010: "CC 1|FC 0", "110010 900010 900020 900030": "CA 0", "120010 900040": "FC 0",
  "180010 180020 190010 190020 190030 190040": "CA 5|FC 25|GM 0", 200010: "FC 25|GM 0",
};
export const RULES: Rule[] = Object.entries(DEF).flatMap(([ids, r]) => ids.split(" ").flatMap((type) => r.split("|").map((x, i) => { const [position, lim] = x.split(" "); return { id: `${type}-${i + 1}`, type, seq: i + 1, position: position!, limit: Number(lim) * 1e6, repl: position === "GM" || position === "FC" }; })));
export const rulesOf = (db: DB, type: string, dept?: string) => {
  const all = ((db.rec.APVRULE as unknown as Rule[] | undefined) ?? RULES).filter((r) => r.type === type);
  if (dept) { const own = all.filter((r) => r.dept === dept); if (own.length) return own.sort((a, b) => a.seq - b.seq); }
  return all.filter((r) => !r.dept).sort((a, b) => a.seq - b.seq);
};
export const ownRules = (db: DB) => (db.rec.APVRULE as unknown as Rule[] | undefined) ?? ((db.rec.APVRULE = structuredClone(RULES) as never) as unknown as Rule[]);
export const typeRow = (db: DB, code: string) => tab(db, "GSM01000").find((r) => String(r.code) === code);
export const posName = (db: DB, p: string) => String(tab(db, "GSM05010").find((r) => r.code === p)?.description ?? p);
/** users that hold a position for one department (GSM00900) */
export const holders = (db: DB, pos: string, dept: string) => tab(db, "GSM00900").filter((r) => r.position === pos && ["All", dept].includes(String(r.department))).map((r) => String(r.user_id)).filter((u) => { const x = by(db.users, "id", u); return x && !x.inactive && !x.locked; });
/** temporary replacements that are valid on the system date */
export const standIns = (db: DB, pos: string) => (db.rec.APVSUB ?? []).filter((r) => r.position === pos && (!r.from || String(r.from) <= db.sysDate) && (!r.to || String(r.to) >= db.sysDate)).map((r) => String(r.user_id)).filter((u) => { const x = by(db.users, "id", u); return x && !x.inactive && !x.locked; });
export const isSuper = (db: DB, u = db.user) => !!by(db.groups, "id", by(db.users, "id", u)?.group ?? "")?.mods.includes("*");

/** the positions that must sign this document, fixed when it is sent. The requester never signs the own document: the next level does it */
export function chainOf(db: DB, d: Doc): string[] {
  const t = TYPE[d.pid], row = t ? typeRow(db, t) : undefined; if (!t || row?.using_approval === "No") return [];
  const R = rulesOf(db, t, d.dept).filter((r) => holders(db, r.position, d.dept).length), mode = String(row?.approval_mode ?? "Hierarchy"); let L = R.map((r) => r.position);
  if (mode === "Hierarchy") { const i = R.findIndex((r) => !r.limit || d.amount < r.limit); if (i >= 0) L = L.slice(0, i + 1); }
  const rest = L.filter((p) => !holders(db, p, d.dept).includes(d.by)); if (rest.length || !L.length) return rest;
  const up = ["FC", "GM"].find((p) => holders(db, p, d.dept).length && !holders(db, p, d.dept).includes(d.by)); return up ? [up] : L;
}
export const modeOf = (db: DB, d: Doc) => String(typeRow(db, TYPE[d.pid] ?? "")?.approval_mode ?? "Hierarchy");
const WAIT = ["OPEN", "SUBMITTED"];
export const signed = (d: Doc) => d.apv?.length ?? 0;
/** positions that can sign now */
export function turn(db: DB, d: Doc): string[] { if (!WAIT.includes(d.status)) return []; const L = (d.need ?? chainOf(db, d)).filter((p) => !d.apv?.some((a) => a.pos === p)); return modeOf(db, d) === "Hierarchy" ? L.slice(0, 1) : L; }
/** the position that this user signs for, or the reason why not */
export function mySign(db: DB, d: Doc, u = db.user): { pos?: string; as?: string; why: string } {
  if (!WAIT.includes(d.status)) return { why: `Only OPEN can be approved. This is ${d.status}` }; const T = turn(db, d); if (isSuper(db, u)) return { pos: T[0] ?? "ADMIN", why: "" };
  if (d.by === u) return { why: `You made ${d.no}. Another person must approve it` }; if (d.apv?.some((a) => a.user === u)) return { why: `You already approved ${d.no}. The next level must be another person` };
  for (const p of T) if (holders(db, p, d.dept).includes(u)) return { pos: p, why: "" }; for (const p of T) if (standIns(db, p).includes(u)) return { pos: p, as: holders(db, p, d.dept)[0], why: "" };
  const L = d.need ?? [], mine = L.find((p) => holders(db, p, d.dept).includes(u)); return { why: !T.length ? `${d.no} needs no approval` : mine ? `${posName(db, T[0]!)} must approve ${d.no} first` : `${d.no} waits for ${T.map((p) => posName(db, p)).join(" or ")}. Your position cannot approve it` };
}
export const canSign = (db: DB, d: Doc, u = db.user) => !mySign(db, d, u).why;
/** start the approval when a document is sent. Returns true when nobody has to sign: the guide then sets it to APPROVED at once */
export function send(db: DB, d: Doc): boolean { d.need = chainOf(db, d); d.apv = []; d.reason = ""; d.ask = undefined; d.wait = undefined; return !d.need.length; }
export const clearSign = (d: Doc) => { d.need = undefined; d.apv = undefined; d.ask = undefined; d.wait = undefined; };
/** one signature. ADMIN has every position, so ADMIN signs all levels at once */
export function sign(db: DB, d: Doc): string {
  const m = mySign(db, d); need(!m.why, m.why); d.need ??= chainOf(db, d); d.apv ??= []; const all = isSuper(db), at = now(), left = d.need.filter((p) => !d.apv!.some((a) => a.pos === p));
  for (const p of all ? left : [m.pos!]) d.apv.push({ pos: p, user: db.user, at, as: m.as }); d.ask = undefined; d.wait = undefined;
  const n = d.need.length, k = d.apv.length, done = all || k >= n || modeOf(db, d) === "Flat Or"; if (done) d.status = "APPROVED"; d.log.push(`${db.user} Approve${all ? "" : ` as ${posName(db, m.pos!)}${m.as ? `, for ${m.as}` : ""}`} ${Math.min(k, n)}/${n}`);
  if (done) return `${d.no} is APPROVED`; const p = turn(db, d)[0]!; return `${k}/${n} approved. Next: ${holders(db, p, d.dept).map((u) => by(db.users, "id", u)?.name).join(" or ")}, ${posName(db, p)}`;
}
export const chainText = (d: Doc) => (d.need ? `${signed(d)}/${d.need.length}` : "");
/** approval status of one document, one row for each position */
export const steps = (db: DB, d: Doc) => (d.need ?? (WAIT.includes(d.status) ? chainOf(db, d) : [])).map((p, i) => { const a = d.apv?.find((x) => x.pos === p), T = turn(db, d); return { id: i, lvl: i + 1, pos: posName(db, p), user: a?.user ?? holders(db, p, d.dept).join(", "), name: by(db.users, "id", a?.user ?? holders(db, p, d.dept)[0] ?? "")?.name ?? "", st: a ? "Approved" : d.status === "REJECTED" ? (T.length ? "" : "Rejected") : T.includes(p) ? "Waiting" : "Not yet", at: a?.at, as: a?.as }; });
export const deptOf = (db: DB) => me(db).dept ?? "ANG";
