// Adds data that newer versions need to a hotel that was saved earlier. It never removes or changes practice work.
import { roomsOf, setupOf } from "../hotel/profile";
import HOTEL from "../hotel";
import { by, type DB } from "./db";
import { loyCustomer } from "./loyalty";
import { staff } from "./people";
import { parse, TABLES } from "./tables";
const COA: DB["coa"] = [
  { code: "120-0004", name: "House Ledger", type: "A", group: "Receivables" }, { code: "230-0002", name: "Voucher Payable", type: "L", group: "Taxes and Service" },
  { code: "400-0006", name: "Golf and Membership Revenue", type: "R", group: "Other Operated" }, { code: "600-0012", name: "Entertainment and Compliment", type: "X", group: "Expenses" }, { code: "600-0013", name: "Foreign Exchange Gain or Loss", type: "X", group: "Expenses" }];
/** the first club members. A hotel that was saved before the club gets them too */
const MEMB = [{ id: "MB0001", name: "Kevin Tan", type: "Individual", cls: "IGLD", ar: "C-0002", status: "Active", join: "2026-02-01", expire: "2027-02-01", dues: 750000, nextInv: "2026-12-05", phone: "0800-000-102", club: "MC01" }, { id: "MB0002", name: "Clara Wijaya", type: "Individual", cls: "ISLV", ar: "C-0002", status: "Active", join: "2025-12-20", expire: "2026-12-20", dues: 500000, nextInv: "2026-12-05", phone: "0800-000-103", club: "MC01" }, { id: "MC0001", name: "PT Contoh Logistik", type: "Corporate", cls: "CGLD", ar: "C-0001", status: "Active", join: "2026-06-01", expire: "2027-06-01", dues: 15000000, nextInv: "2027-06-01", phone: "0800-111-900", club: "MC01" }];
export function up(db: DB): DB {
  let add = false; for (const a of COA) if (!by(db.coa, "code", a.code)) { db.coa.push(a); add = true; } if (add) db.coa.sort((a, b) => a.code.localeCompare(b.code));
  if (!by(db.customers, "code", "C-0004")) db.customers.push({ code: "C-0004", name: "Sample Card Company", type: "Credit Card", term: 3, limit: 500000000, status: "Open without Approval" });
  loyCustomer(db);
  if (!db.rec.MEMB) { db.rec.MEMB = structuredClone(MEMB); db.seq.nMEMB = Math.max(db.seq.nMEMB ?? 0, MEMB.length); }
  for (const [id, name, kind, loc] of [["POLE-CARD", "Card payment terminal", "Service", "Lobby"], ["PABX-IF", "Telephone interface", "Service", "Server room"], ["RHAP-SRV", "Rhapsody application server", "Service", "Server room"], ["ULTRA-REMOTE", "Realta UltraRemote on lobby workstation 1", "Service", "Lobby"]] as const) if (!by(db.devices, "id", id)) db.devices.push({ id, name, kind, loc, ok: true, fault: "", fix: "" });
  // old practice forms used other field names for the same program: keep the rows and add the start rows
  if (!db.rec._up) { for (const [pid, t] of Object.entries(TABLES)) { const old = db.rec[pid] as Record<string, unknown>[] | undefined; if (old) for (const r of t.rows) if (!old.some((x) => x[t.k[0]!] === r[t.k[0]!])) old.push(structuredClone(r)); } db.rec._up = [{ id: "1" }]; }
  staff(db);
  db.budgets ??= { REV: { ...db.budget }, FCST: { ...db.budget } };
  // a hotel that was made with another room layout keeps its own floors and venues in the setup tables
  const seen = db.layout ?? "sample"; if (seen !== HOTEL.id && !db.rec._layout && roomsOf(HOTEL)[0]!.no !== db.rooms[0]?.no) { const V = [...new Set(db.events.map((e) => e.venue).concat("Meeting A", "Meeting B", "Ballroom"))].map((v) => [v, v, "MEET", 60, v === "Ballroom" ? 500 : 50, v === "Ballroom" ? 18000000 : 5000000] as [string, string, string, number, number, number]); for (const [pid, t] of Object.entries(parse(setupOf(db.rooms, db.roomTypes, V)))) db.rec[pid] ??= structuredClone(t.rows); db.rec._layout = [{ id: "1" }]; }
  return db;
}
