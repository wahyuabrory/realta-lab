// The staff of the practice hotel. Every name is fictional. Password of everybody: latihan
import { by, type DB, type User } from "./db";
import { own, TABLES, type Tab } from "./tables";

/** id | name | position | menu | department | c = cashier */
const PEOPLE = `
FO01|Dina Front Desk|Guest Service Agent|FO|FO|c
FO02|Raka Front Desk|Guest Service Agent|FO|FO|c
FOM01|Ratna Front Office Manager|Front Office Manager|FOM|FO|c
HK01|Sari Housekeeping|Floor Supervisor|HK|HK|
HKM01|Wulan Executive Housekeeper|Executive Housekeeper|HKM|HK|
FB01|Bayu Cashier|F&B Cashier|FB|FBS|c
FBM01|Teguh F&B Manager|F&B Manager|FBM|FBS|c
COOK1|Rian Cook|Cook|KIT|FBP|
CHEF01|Gilang Executive Chef|Executive Chef|KIT|FBP|
ENG02|Dodi Technician|Technician|ENG|ENG|
ENG01|Slamet Chief Engineer|Chief Engineer|ENG|ENG|
IT01|Intan IT Staff|IT Staff|IT|IT|
ITM01|Fajar IT Manager|IT Manager|IT|IT|
SAL02|Vina Sales Executive|Sales Executive|SAL|SM|
SAL01|Nadia Director of Sales|Director of Sales|SAL|SM|
PUR01|Andi Purchasing|Purchasing|PUR|PUR|
STR01|Nanda Storekeeper|Storekeeper|STO|PUR|
PM01|Dewi Purchasing Manager|Purchasing Manager|PM|PUR|
CC01|Putri Cost Controller|Cost Controller|CC|ANG|
ACC01|Mega Accounting|Accounting Staff|ACC|ANG|
NAUDIT|Yoga Night Audit|Night Auditor|NA|ANG|c
CA01|Bambang Chief Accounting|Chief Accounting|CA|ANG|
FC01|Hendra Financial Controller|Financial Controller|FC|ANG|
GOLF1|Tari Golf Front Desk|Golf Front Desk|GLF|CLUB|c
CLUB1|Yudha Club Manager|Club Manager|GLFM|CLUB|c
AM01|Arif Executive Assistant Manager|Executive Assistant Manager|GM|ANG|
GM01|Kartika General Manager|General Manager|GM|ANG|
ADMIN|Practice Admin|IT|ALL|IT|c`.trim().split("\n").map((x) => x.split("|") as [string, string, string, string, string, string]);
const REQ = "PJT00110 PJT00120 ICT01100 ICT01200", HEAD = `${REQ} PJT00190 ICT01310 ICI00100`, ACC = "AP AR CB GL FA IA GS CS DF", BOOK = `${REQ} PJT02200 PJT02300 PJT02400 PJT03200 PJT03300 PJB01100 PJB00100 ICB01100 ICB00100 ICB00200 ICT02300`;
/** menu | name | modules | single programs of other modules. Everybody can make a request, only heads see the approval programs */
const MENUS = `
FO|Front Office|HT HS CS HK SM|${REQ}
FOM|Front Office Manager|HT HS CS HK SM DF|${HEAD}
HK|Housekeeping|HK|${REQ}
HKM|Housekeeping Manager|HK|${HEAD} ICT02200
FB|Food and Beverage|PS CS|${REQ}
FBM|F&B Manager|PS CS RC BQ|${HEAD}
KIT|Kitchen|RC|${HEAD} PST01000 PST01100 PSM00800 ICT02200
ENG|Engineering|HK|${HEAD} ICT02200
IT|Information Technology|SA GS|${HEAD} PSM01000 HTM00100 FAT00100
SAL|Sales|SM BQ HT MB|${HEAD}
GLF|Golf and Club|GF DR MB CS|${REQ}
GLFM|Golf and Club Manager|GF DR MB CS|${HEAD}
PUR|Purchasing and Store|PJ IC RC|
STO|Store|IC|${REQ} PJT02100 PJT03100 PJR00300
PM|Purchasing Manager|PJ IC|GSM04300
CC|Cost Control|IC RC PS IA DF GL|${REQ} PJT02100 PJT03100 PJT01290
NA|Night Audit|NA HT HS CS PS HK IA|${REQ}
ACC|Accounting|${ACC}|${BOOK}
CA|Chief Accounting|${ACC}|${BOOK} PJT00190 ICT01310
FC|Financial Controller|${ACC} NA PJ IC|
GM|General Manager|HT HS SM DF NA IA GL AP AR CB FA PJ IC GS|`.trim().split("\n").map((x) => x.split("|") as [string, string, string, string]);
/** quick programs on Home for each menu */
export const QUICK: Record<string, string> = {
  ALL: "HTT01102 HKT00100 PST00200 PJT00110 GLT00100 SAM01200 SAM01100 PSM01000", FO: "CST00100 HTT01101 HTT01102 HTT01130 HTT11102 HST00420 CST00800 HTI01600", FOM: "HTT01102 HTI01600 HTT00100 HST00420 PJT00190 ICT01310 HTR07100 DFR01000", HK: "HKT00100 HKT00200 HKT00300 HKT00600 HKT00400 HKT00500", HKM: "HKT00600 HKT00100 HKT00200 ICT01310 PJT00190 ICT01100",
  FB: "CST00100 PST00200 PST00100 PST01000 PST01100 PSR00900", FBM: "PST00200 PST00600 PSM00800 BQT01101 PJT00190 ICT01310 PSR00900", KIT: "PST01100 PSM00800 ICT01100 PJT00120 RCI00200 PJT00190 ICT01310", ENG: "HKT00200 ICT01100 PJT00110 PJT00190 ICT01310", IT: "SAM01200 SAM01100 SAM01300 SAM01500 PSM01000 PJT00110 PJT00190", SAL: "SMT00100 BQT01200 BQT01101 HTT11101 PJT00190",
  GLF: "CST00100 GFT00350 GFT00100 GFT03000 GFT00700 GFT01000 DRT02100 DRT01100", GLFM: "GFI00100 GFT00620 MBI00100 MBT00300 MBT02600 MBT02200 PJT00190 ICT01310",
  NA: "NAB00100 NAB01100 HTB00100 NAB00300 IAT00100 NAR00100", ACC: "IAB00100 PJT02200 CBT01400 CBT00200 ART00100 GLB01100 GLT00100 GLR01200", CA: "PJT02200 CBT00200 APR01100 ARR01100 GLT00100 GLB01100 GLR00400", FC: "CBT01400 PJT00190 PJT01290 GLR01200 GLR00400 DFR01000 GLB09900", GM: "PJT00190 PJT01290 CBT01400 DFR01000 HTI01600 GLR01200", PUR: "PJT00110 PJT00190 PJT01210 PJT01290 PJT02100 ICT01100 ICT04100 ICI00100", PM: "PJT01290 PJT00190 PJT01210 PJT01300 ICI00100", STO: "PJT02100 ICT02100 ICT04100 ICI00100 ICT01100", CC: "ICT02100 PJT02100 ICT04100 ICI00100 ICR06100 RCI00200",
};
export const DEPTS = [["FO", "Front office"], ["HK", "Housekeeping"], ["FBS", "Restaurant and bar"], ["FBP", "Kitchen"], ["ENG", "Engineering"], ["IT", "IT"], ["SM", "Sales"], ["CLUB", "Golf and club"], ["PUR", "Purchasing and store"], ["ANG", "Accounting and management"]] as const;
export const nameOf = (db: DB, id: string) => by(db.users, "id", id)?.name ?? id;
/** adds missing people, menus and approval setup. It never changes what the player already set */
export function staff(db: DB) {
  for (const [id, name, mods, allow] of MENUS) { const g = by(db.groups, "id", id); if (!g) db.groups.push({ id, name, mods: mods.split(" "), deny: [], allow: allow ? allow.split(" ") : [] }); else g.allow ??= allow ? allow.split(" ") : []; }
  for (const [id, name, pos, group, dept, c] of PEOPLE) { const u = by(db.users, "id", id); if (u) u.dept ??= dept; else { db.users.push({ id, name, pos, pw: "latihan", email: `${id.toLowerCase()}@example.com`, group, dept, tries: 0, cashier: c === "c", pwAt: db.sysDate } satisfies User); if (db.game?.day) db.game.day.base.users = (db.game.day.base.users ?? 0) + 1; } }
  if (!by(db.depts, "code", "CLUB")) db.depts.push({ code: "CLUB", name: "Golf and Club" });
  if (!db.rec._staff) { for (const pid of ["GSM05010", "GSM00900", "GSM01000"]) if (db.rec[pid]) { const t: Tab = TABLES[pid]!, L = own(db, pid), key = (r: Record<string, unknown>) => t.k.slice(0, pid === "GSM00900" ? 3 : 1).map((k) => r[k]).join("|"); t.rows.forEach((r, i) => { if (!L.some((x) => key(x) === key(r))) L.push({ ...structuredClone(r), id: `N${i}` }); }); } db.rec._staff = [{ id: "1" }]; }
  if (!db.rec._club) { const L = db.rec.GSM00900; if (L && !L.some((x) => x.department === "CLUB")) L.push({ id: "NCLUB", position: "DH", department: "CLUB", user_id: "CLUB1" }); db.rec._club = [{ id: "1" }]; }
}
