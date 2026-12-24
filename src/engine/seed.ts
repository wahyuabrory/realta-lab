import HOTEL from "../hotel";
import { roomsOf } from "../hotel/profile";
import { FIRST, LAST } from "./names";
import { rng } from "./quiz";
import { up } from "./up";
import { addDays, nett, type DB, type Rsv, type Product, type User } from "./db";

const D0 = "2026-12-01"; // practice business date at the start
const rsv = (p: Partial<Rsv> & Pick<Rsv, "no" | "last" | "first" | "arr" | "dep" | "type">): Rsv => ({
  id: `${p.no}-1`, seq: 1, status: "Definite", title: "Mr", sex: "M", guest: "", company: "", ta: "", adl: 1, chd: 0, inf: 0, rateType: "Rack", rate: "RACKBF", amt: 0, seg: "FIT", gtd: "None",
  pay: "Cash", pov: "Business", src: "Direct", phone: "0800-000-000", email: "", contact: "", remark: "", room: "", group: "", vip: "", tel: true, outlet: true, notes: [], traces: [], msgs: [], addCharges: [], keys: 0, log: [], ...p,
});
export const seed = (): DB => up(start());
function start(): DB {
  const d = (n: number) => addDays(D0, n);
  const rooms = roomsOf(HOTEL), roomTypes = structuredClone(HOTEL.types), of = (type: string) => rooms.filter((r) => r.type === type), T = roomTypes.map((x) => x.code), S = T[0]!, D = T[1]!, F = roomTypes.filter((x) => x.max > 3)[0]?.code ?? T.at(-2)!, X = T.at(-1)!;
  const rm = { a: of(S)[0]!.no, b: of(D)[0]!.no, c: of(X)[0]!.no, d: of(S)[2]!.no, e: of(D)[1]!.no, off: of(S).at(-3)!.no };
  const rates = [
    { code: "RACKRO", name: "Rack Rate Room Only", type: "Rack", cls: "RACK", bf: false, mul: 1 }, { code: "RACKBF", name: "Rack Rate Breakfast", type: "Rack", cls: "RACK", bf: true, mul: 1.15 },
    { code: "CORP", name: "Corporate Breakfast", type: "Corporate", cls: "CORP", bf: true, mul: 0.95 }, { code: "OTA", name: "Online Travel Agent", type: "Travel Agent", cls: "OTA", bf: false, mul: 0.85 },
    { code: "GROUP", name: "Group Breakfast", type: "Group", cls: "GRP", bf: true, mul: 0.8 }, { code: "COMP", name: "Complimentary", type: "Compliment", cls: "FREE", bf: true, mul: 0, compl: true }, { code: "HOUSE", name: "House Use", type: "House Use", cls: "FREE", bf: false, mul: 0, compl: true }];
  const price = (t: string, r: string) => Math.round((roomTypes.find((x) => x.code === t)!.price * rates.find((x) => x.code === r)!.mul) / 1000) * 1000;
  const G = [["Mr", "Santoso", "Budi", "M"], ["Mrs", "Lestari", "Ayu", "F"], ["Mr", "Tan", "Kevin", "M"], ["Ms", "Wijaya", "Clara", "F"], ["Mr", "Smith", "John", "M"], ["Mrs", "Rahma", "Siti", "F"], ["Mr", "Halim", "Rudi", "M"], ["Ms", "Putri", "Dewi", "F"], ["Mr", "Nugroho", "Agus", "M"], ["Mr", "Lee", "Daniel", "M"], ["Ms", "Kusuma", "Rina", "F"], ["Mr", "Prasetyo", "Eko", "M"]] as const;
  const guests = G.map((g, i) => ({ id: `G${String(i + 1).padStart(5, "0")}`, title: g[0], last: g[1], first: g[2], sex: g[3], nat: i === 4 ? "United Kingdom" : i === 9 ? "Singapore" : "Indonesia", phone: `0800-000-${String(100 + i)}`, email: `${g[2].toLowerCase()}@example.com`, vip: i === 4 ? "VIP 1" : "", stays: i % 4, idno: "" }));
  const mk = (i: number, no: string, arr: number, dep: number, type: string, rate: string, x: Partial<Rsv> = {}) => { const g = guests[i]!; return rsv({ no, guest: g.id, title: g.title, last: g.last, first: g.first, sex: g.sex, phone: g.phone, email: g.email, vip: g.vip, arr: d(arr), dep: d(dep), type, rate, rateType: rates.find((r) => r.code === rate)!.type, amt: price(type, rate), ...x }); };
  const list = [
    mk(0, "100001", -1, 1, S, "CORP", { status: "In House", room: rm.a, company: "CMP001", gtd: "AR Account", pay: "City Ledger", ciAt: d(-1) + "T14:05:00Z", keys: 1 }),
    mk(1, "100002", -2, 0, D, "RACKBF", { status: "In House", room: rm.b, ciAt: d(-2) + "T15:20:00Z", keys: 2, adl: 2 }),
    mk(4, "100003", -1, 2, X, "RACKBF", { status: "In House", room: rm.c, gtd: "Credit Card", pay: "Credit Card", ciAt: d(-1) + "T13:10:00Z", keys: 1 }),
    mk(7, "100004", -1, 0, S, "OTA", { status: "In House", room: rm.d, ta: "TA0001", gtd: "AR Account", pay: "City Ledger", src: "OTA", seg: "OTA", ciAt: d(-1) + "T18:40:00Z", keys: 1 }),
    mk(2, "100005", 0, 2, D, "CORP", { company: "CMP002", gtd: "AR Account", pay: "City Ledger", seg: "CORP", room: rm.e }),
    mk(3, "100006", 0, 1, S, "OTA", { ta: "TA0001", src: "OTA", seg: "OTA" }),
    mk(5, "100007", 0, 3, F, "RACKBF", { adl: 2, chd: 2, pov: "Leisure", gtd: "Deposit" }),
    mk(6, "100008", 0, 1, S, "RACKRO", { status: "Tentative" }),
    mk(9, "100009", 1, 3, D, "CORP", { company: "CMP001", seg: "CORP" }),
    mk(10, "100010", 2, 4, S, "RACKBF"),
    mk(11, "100011", 3, 5, X, "RACKBF", { vip: "VIP 2" }),
  ];
  // a bigger hotel starts with more guests. The same numbers every time
  const x = HOTEL.extra, r = rng("start"), at = <T,>(L: T[]) => L[Math.floor(r() * L.length)]!; let no = 100011;
  for (let i = 0; x && i < x.house + x.arrive + x.later; i++) {
    const inH = i < x.house, arr = inH ? -1 - Math.floor(r() * 3) : i < x.house + x.arrive ? 0 : 1 + Math.floor(r() * 5), dep = Math.max(arr + 1, (inH ? (r() < 0.25 ? 0 : 1) : arr) + Math.floor(r() * 3)), room = inH ? at(rooms.filter((y) => y.no !== rm.off && y.no !== rm.e && !list.some((z) => z.room === y.no))) : undefined, [title, first] = at(FIRST), rate = at(["RACKBF", "OTA", "CORP", "RACKRO"]), type = room?.type ?? at(rooms).type;
    list.push(rsv({ no: String(++no), title, first, last: at(LAST), sex: title === "Mr" ? "M" : "F", arr: d(arr), dep: d(dep), type, rate, rateType: rates.find((y) => y.code === rate)!.type, amt: price(type, rate), adl: 1 + Math.floor(r() * 2), seg: rate === "OTA" ? "OTA" : rate === "CORP" ? "CORP" : "FIT", ...(rate === "OTA" ? { ta: "TA0001", src: "OTA" } : rate === "CORP" ? { company: at(["CMP001", "CMP002"]) } : {}), log: ["Made by IT lab"], ...(room ? { status: "In House" as const, room: room.no, keys: 1, ciAt: `${d(arr)}T${14 + Math.floor(r() * 7)}:10:00Z` } : {}) }));
  }
  const seq: Record<string, number> = { rsv: no, guest: guests.length, line: 0, log: 0 };
  const folio: DB["folio"] = [];
  const post = (f: string, n: number, code: string, desc: string, base: number, rev: Record<string, number>) => folio.push({ id: ++seq.line!, folio: f, split: "A", date: d(n), at: d(n) + "T23:30:00Z", code, desc, ...nett(base), ref: "", by: "NAUDIT", rev });
  for (const r of list) if (r.status === "In House") for (let x = r.arr; x < D0; x = addDays(x, 1)) { post(r.id, Math.round((Date.parse(x) - Date.parse(D0)) / 864e5), "ROOM", `Room charge ${r.room}`, r.amt, { "400-0001": r.amt }); r.chargedTo = x; }
  for (const r of rooms) if (list.some((x) => x.room === r.no && x.status === "In House")) r.hk = "Dirty";
  for (const [i, r] of rooms.entries()) if (i % 9 === 1) r.hk = "Dirty";
  const P = (code: string, name: string, cat: string, unit: string, cost: number, min: number, main: number, out: Record<string, number> = {}): Product => ({ code, name, cat, unit, cost, min, acc: cat === "Food" ? "130-0001" : cat === "Beverage" ? "130-0002" : "130-0003", stock: { MAIN: main, ...out } });
  const U = (id: string, name: string, pos: string, group: string, cashier = false): User => ({ id, name, pos, pw: "latihan", email: `${id.toLowerCase()}@example.com`, group, tries: 0, cashier, pwAt: d(-20) });
  const products = [
    P("F001", "Beef Tenderloin", "Food", "Kg", 180000, 10, 25, { KIT: 6 }), P("F002", "Chicken Whole", "Food", "Kg", 42000, 15, 40, { KIT: 10 }), P("F003", "Rice Premium", "Food", "Kg", 14500, 50, 120, { KIT: 20 }),
    P("F004", "Egg", "Food", "Kg", 29000, 20, 18, { KIT: 6 }), P("F005", "Fresh Milk", "Food", "Ltr", 19000, 20, 36, { KIT: 8 }), P("B001", "Mineral Water 600ml", "Beverage", "Btl", 2800, 240, 480, { BAR: 48 }),
    P("B002", "Coffee Bean Arabica", "Beverage", "Kg", 165000, 5, 9, { BAR: 2 }), P("B003", "Orange Juice", "Beverage", "Ltr", 32000, 10, 24, { BAR: 4 }), P("G001", "Thermal Paper 80mm", "General", "Roll", 9500, 50, 35), P("G002", "Key Card Blank", "General", "Pcs", 4500, 200, 350),
    P("G003", "Guest Soap", "General", "Pcs", 1500, 500, 1200, { HK: 300 }), P("G004", "Bottled Shampoo", "General", "Pcs", 2200, 500, 900, { HK: 280 }), P("G005", "Patch Cord Cat6 3m", "General", "Pcs", 28000, 10, 22), ...(HOTEL.products ?? []).map((x) => P(...x))];
  const inv = (c: string) => products.filter((p) => p.acc === c).reduce((s, p) => s + p.cost * Object.values(p.stock).reduce((a, b) => a + b, 0), 0);
  const guestBal = folio.reduce((s, l) => s + l.amt, 0);
  const assets: DB["assets"] = [
    { no: "FA-0001", name: "Front office workstation 1", cat: "IT", dept: "IT", date: "2025-01-15", cost: 12000000, life: 48, accum: 5500000, status: "Active", loc: "Lobby" },
    { no: "FA-0002", name: "Core switch 48 port", cat: "IT", dept: "IT", date: "2025-03-01", cost: 48000000, life: 60, accum: 16000000, status: "Active", loc: "Server room" },
    { no: "FA-0003", name: "Kitchen combi oven", cat: "KIT", dept: "FBP", date: "2024-07-01", cost: 96000000, life: 96, accum: 28000000, status: "Active", loc: "Main kitchen" }];
  const open: [string, number][] = [["110-0001", 15000000], ["110-0002", 5000000], ["111-0001", 850000000], ["111-0002", 120000000], ["120-0001", guestBal], ["120-0002", 27500000], ["130-0001", inv("130-0001")], ["130-0002", inv("130-0002")], ["130-0003", inv("130-0003")], ["140-0001", 24000000], ["150-0001", 96000000], ["150-0002", 60000000], ["159-0001", -49500000], ["210-0001", -32450000], ["220-0001", -18000000], ["250-0001", -1500000]];
  open.push(["300-0001", -open.reduce((s, x) => s + x[1], 0)]);
  const prev = "2026-11-30";
  return {
    v: 1, hotel: HOTEL.name, layout: HOTEL.id, sysDate: D0, auditDate: null, backup: null, roomCharge: null, lastAudit: d(-1),
    periods: Object.fromEntries(["GL", "AP", "AR", "CB", "IC", "PJ", "FA"].map((m) => [m, { cur: "2026-12", soft: null }])),
    user: "ADMIN", seq: { ...seq, dep: 1, grp: 1, nMEMB: 2, nGFPLAY: 2 },
    users: [U("ADMIN", "Practice Admin", "IT", "ALL", true), U("FO01", "Dina Front Desk", "Guest Service Agent", "FO", true), U("FB01", "Bayu Cashier", "F&B Cashier", "FB", true), U("HK01", "Sari Housekeeping", "Floor Supervisor", "HK"), U("NAUDIT", "Yoga Night Audit", "Night Auditor", "NA", true), U("ACC01", "Mega Accounting", "Accounting Staff", "ACC"), U("PUR01", "Andi Purchasing", "Purchasing", "PUR"), { ...U("FO02", "Raka Front Desk", "Guest Service Agent", "FO", true), locked: true, tries: 5 }],
    groups: [{ id: "ALL", name: "Full access", mods: ["*"], deny: [] }, { id: "FO", name: "Front Office", mods: ["HT", "HS", "CS", "HK", "SM"], deny: [] }, { id: "FB", name: "Food and Beverage", mods: ["PS", "CS"], deny: [] }, { id: "HK", name: "Housekeeping", mods: ["HK"], deny: [] }, { id: "NA", name: "Night Audit", mods: ["NA", "HT", "HS", "CS", "PS", "HK", "IA"], deny: [] }, { id: "ACC", name: "Accounting", mods: ["AP", "AR", "CB", "GL", "FA", "IA", "GS", "CS", "DF"], deny: [] }, { id: "PUR", name: "Purchasing and Store", mods: ["PJ", "IC", "RC"], deny: [] }],
    security: { minLen: 6, maxTries: 5, expDays: 90, policy: "By User" }, logins: [{ at: d(-1) + "T22:10:00Z", user: "FO02", ok: false, note: "Wrong password, user locked" }],
    rooms, maint: [{ id: "MT001", room: rm.off, from: d(-1), to: d(1), status: "Maintenance", type: "Out of Service", reason: "AC repair", remark: "Waiting for spare part" }], roomTypes, rates, guests,
    companies: [{ code: "CMP001", name: "PT Contoh Logistik", kind: "Company", ar: "C-0001", city: "Surabaya", contact: "HR Office" }, { code: "CMP002", name: "PT Maju Latihan", kind: "Company", ar: "C-0002", city: "Jakarta", contact: "GA Office" }, { code: "TA0001", name: "Sample Online Travel", kind: "Travel Agent", ar: "C-0003", city: "Jakarta", contact: "Partner Desk" }],
    rsv: list, groupsM: [{ code: "GRP001", name: "Sample Seminar Group", arr: d(1), dep: d(3), company: "CMP002", status: "Definite", type: "MICE", rate: "GROUP", pay: "Room", block: { [D]: 4 }, log: [] }], folio,
    deposits: [{ no: "DP00001", date: d(-1), from: "Siti Rahma", paid: "Bank Transfer", amt: 1500000, ref: "TRF-1201", remark: "Family room", by: "FO01", alloc: [{ rsv: "100007-1", amt: 1500000 }], applied: 0 }], shifts: [],
    outlets: structuredClone(HOTEL.outlets), kitchens: structuredClone(HOTEL.kitchens), menu: structuredClone(HOTEL.menu),
    bills: [], korders: [],
    coa: ([["110-0001", "House Bank", "A", "Cash and Bank"], ["110-0002", "Petty Cash", "A", "Cash and Bank"], ["111-0001", "Bank Operational IDR", "A", "Cash and Bank"], ["111-0002", "Bank Payroll IDR", "A", "Cash and Bank"], ["119-0001", "Cash In Transit", "A", "Cash and Bank"], ["120-0001", "Guest Ledger", "A", "Receivables"], ["120-0002", "City Ledger", "A", "Receivables"], ["120-0003", "Credit Card Receivable", "A", "Receivables"], ["130-0001", "Food Inventory", "A", "Inventory"], ["130-0002", "Beverage Inventory", "A", "Inventory"], ["130-0003", "General Supplies Inventory", "A", "Inventory"], ["140-0001", "Prepaid Insurance", "A", "Prepaid"], ["150-0001", "Kitchen Equipment", "A", "Fixed Assets"], ["150-0002", "IT Equipment", "A", "Fixed Assets"], ["159-0001", "Accumulated Depreciation", "A", "Fixed Assets"],
      ["210-0001", "A/P Trade", "L", "Payables"], ["210-0002", "Received Not Invoiced", "L", "Payables"], ["220-0001", "Hotel Tax Payable", "L", "Taxes and Service"], ["220-0002", "Service Charge Payable", "L", "Taxes and Service"], ["220-0003", "VAT In", "A", "Receivables"], ["230-0001", "Tips Payable", "L", "Taxes and Service"], ["250-0001", "Guest Deposit", "L", "Deposits"], ["300-0001", "Owner Equity", "E", "Equity"], ["310-0001", "Retained Earnings", "E", "Equity"],
      ["400-0001", "Room Revenue", "R", "Rooms"], ["400-0002", "Food Revenue", "R", "Food and Beverage"], ["400-0003", "Beverage Revenue", "R", "Food and Beverage"], ["400-0004", "Laundry Revenue", "R", "Other Operated"], ["400-0005", "Banquet Revenue", "R", "Food and Beverage"], ["400-0009", "Other Revenue", "R", "Other Operated"],
      ["500-0001", "Cost of Food", "X", "Cost of Sales"], ["500-0002", "Cost of Beverage", "X", "Cost of Sales"], ["600-0001", "Salaries and Wages", "X", "Expenses"], ["600-0002", "Guest Supplies", "X", "Expenses"], ["600-0003", "IT Expense", "X", "Expenses"], ["600-0004", "Electricity and Water", "X", "Expenses"], ["600-0005", "Repair and Maintenance", "X", "Expenses"], ["600-0006", "Insurance Expense", "X", "Expenses"], ["600-0007", "Depreciation Expense", "X", "Expenses"], ["600-0008", "Card Commission and Bank Charge", "X", "Expenses"], ["600-0009", "Office Supplies", "X", "Expenses"], ["600-0010", "Inventory Variance", "X", "Expenses"], ["600-0011", "Gain or Loss on Asset", "X", "Expenses"]] as const).map(([code, name, type, group]) => ({ code, name, type, group })),
    depts: [["ANG", "Admin and General"], ["FO", "Front Office"], ["HK", "Housekeeping"], ["FBS", "F&B Service"], ["FBP", "F&B Product"], ["ENG", "Engineering"], ["IT", "Information Technology"], ["SM", "Sales and Marketing"], ["PUR", "Purchasing"]].map(([code, name]) => ({ code: code!, name: name! })),
    cashbanks: [{ code: "C0001", name: "House Bank", kind: "cash", acc: "110-0001" }, { code: "C0002", name: "Petty Cash", kind: "cash", acc: "110-0002" }, { code: "B0001", name: "Bank Operational IDR", kind: "bank", acc: "111-0001" }, { code: "B0002", name: "Bank Payroll IDR", kind: "bank", acc: "111-0002" }],
    suppliers: [{ code: "S-0001", name: "Sample Fresh Food", cat: "FB", term: 14, phone: "0800-111-001", status: "Normal" }, { code: "S-0002", name: "Sample Beverage", cat: "FB", term: 30, phone: "0800-111-002", status: "Normal" }, { code: "S-0003", name: "Sample IT Store", cat: "IT", term: 30, phone: "0800-111-003", status: "Normal" }, { code: "S-0004", name: "Sample Hotel Supplies", cat: "GEN", term: 30, phone: "0800-111-004", status: "Normal" }],
    customers: [{ code: "C-0001", name: "PT Contoh Logistik", type: "Corporate Account", term: 30, limit: 50000000, status: "Open without Approval" }, { code: "C-0002", name: "PT Maju Latihan", type: "Corporate Account", term: 30, limit: 40000000, status: "Open without Approval" }, { code: "C-0003", name: "Sample Online Travel", type: "Travel Agent", term: 14, limit: 100000000, status: "Open without Approval" }],
    products, warehouses: [{ code: "MAIN", name: "Main Store", dept: "PUR" }, { code: "KIT", name: "Main Kitchen", dept: "FBP" }, { code: "BAR", name: "Lobby Bar", dept: "FBS" }, { code: "HK", name: "Housekeeping Store", dept: "HK" }], moves: [],
    docs: [
      { no: "OPENING", pid: "GLT00100", mod: "GL", date: prev, dept: "ANG", party: "", cash: "", ref: "OPENING", desc: "Opening balance", status: "COMMITTED", amount: 0, tax: 0, paid: 0, by: "ADMIN", at: prev, log: [], lines: open.map(([code, v]) => ({ code, name: "", qty: 1, price: 0, amt: Math.abs(v), side: v >= 0 ? "D" as const : "C" as const })) },
      { no: "ARI-00001", pid: "ART00100", mod: "AR", date: "2026-10-20", dept: "ANG", party: "C-0001", cash: "", ref: "FOLIO 99120", desc: "Stay October", status: "CLOSED", amount: 9500000, tax: 0, paid: 0, due: "2026-11-19", by: "ADMIN", at: prev, log: [], lines: [] },
      { no: "ARI-00002", pid: "ART00100", mod: "AR", date: "2026-11-22", dept: "ANG", party: "C-0003", cash: "", ref: "FOLIO 99544", desc: "OTA stays November", status: "CLOSED", amount: 18000000, tax: 0, paid: 0, due: "2026-12-06", by: "ADMIN", at: prev, log: [], lines: [] },
      { no: "API-00001", pid: "PJT02200", mod: "PJ", date: "2026-11-10", dept: "ANG", party: "S-0001", cash: "", ref: "INV-8812", desc: "Fresh food November", status: "CLOSED", amount: 12450000, tax: 0, paid: 0, due: "2026-11-24", by: "ADMIN", at: prev, log: [], lines: [] },
      { no: "API-00002", pid: "PJT02200", mod: "PJ", date: "2026-11-18", dept: "IT", party: "S-0003", cash: "", ref: "INV-2207", desc: "Network parts", status: "CLOSED", amount: 20000000, tax: 0, paid: 0, due: "2026-12-18", by: "ADMIN", at: prev, log: [], lines: [] }],
    sj: [], ia: [], assets, budget: { "400-0001": 620000000, "400-0002": 210000000, "400-0003": 60000000, "400-0004": 12000000, "400-0005": 90000000, "500-0001": 75000000, "500-0002": 18000000, "600-0001": 240000000, "600-0003": 15000000, "600-0004": 85000000 },
    events: [{ no: "BQ00001", name: "Sales Meeting", customer: "CMP002", venue: HOTEL.venues[0]![0], date: d(0), from: "09:00", to: "16:00", pax: 25, layout: "U-Shape", status: "Definite", amt: 6250000 }],
    lostFound: [], rec: {
      MEMB: [{ id: "MB0001", name: "Kevin Tan", type: "Individual", cls: "IGLD", ar: "C-0002", status: "Active", join: "2026-02-01", expire: "2027-02-01", dues: 750000, nextInv: "2026-12-05", phone: "0800-000-102", club: "MC01" }, { id: "MB0002", name: "Clara Wijaya", type: "Individual", cls: "ISLV", ar: "C-0002", status: "Active", join: "2025-12-20", expire: "2026-12-20", dues: 500000, nextInv: "2026-12-05", phone: "0800-000-103", club: "MC01" }, { id: "MC0001", name: "PT Contoh Logistik", type: "Corporate", cls: "CGLD", ar: "C-0001", status: "Active", join: "2026-06-01", expire: "2027-06-01", dues: 15000000, nextInv: "2027-06-01", phone: "0800-111-900", club: "MC01" }],
      GFPLAY: [{ id: "GF0001", kind: "GF", name: "Tan, Kevin", member: "MB0001", rate: "MB18", holes: 18, price: 300000, course: "North", time: "06:30", date: d(0), status: "Definite" }, { id: "GF0002", kind: "GF", name: "Lee, Daniel", member: "", rate: "WD18", holes: 18, price: 900000, course: "North", time: "06:30", date: d(0), status: "Definite" }],
    }, log: [], locks: [], stuck: [], missions: {},
    devices: [
      { id: "KITCHEN-HOT", name: "Hot kitchen printer", kind: "Printer", loc: "Main kitchen", ok: true, fault: "", fix: "" }, { id: "BAR-SLIP", name: "Bar slip printer", kind: "Printer", loc: "Lobby bar", ok: true, fault: "", fix: "" }, { id: "FO-LASER", name: "Front office laser printer", kind: "Printer", loc: "Lobby", ok: true, fault: "", fix: "" }, { id: "REST-BILL", name: "Restaurant bill printer", kind: "Printer", loc: "Restaurant cashier", ok: true, fault: "", fix: "" },
      { id: "ENC-01", name: "Key card encoder", kind: "Encoder", loc: "Lobby", ok: true, fault: "", fix: "" }, { id: "FO-PC1", name: "Lobby workstation 1", kind: "Workstation", loc: "Lobby", ok: true, fault: "", fix: "" }, { id: "BACKUP", name: "Backup storage", kind: "Service", loc: "Server room", ok: true, fault: "", fix: "" }, ...structuredClone(HOTEL.devices ?? [])],
    tickets: [],
  };
}
