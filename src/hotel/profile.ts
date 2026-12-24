// What makes one hotel different from another: rooms, outlets, menu, venues and devices.
// src/hotel/default.ts is the public sample. If private/hotel.ts exists, the build uses that file and git ignores it.
import type { DB, Device, Room } from "../engine/db";
export interface Profile {
  id: string; name: string;
  /** each floor: two digit floor number, then rooms as "number type bed" */
  floors: Record<string, string>;
  types: DB["roomTypes"]; outlets: DB["outlets"]; kitchens: DB["kitchens"]; menu: DB["menu"];
  /** extra products: code, name, category, unit, cost, minimum, main stock, stock of other stores */
  products?: [string, string, string, string, number, number, number, Record<string, number>?][];
  /** name, long name, complex, area, maximum pax, price for a full day */
  venues: [string, string, string, number, number, number][];
  /** guests at the start, above the eleven sample reservations */
  extra?: { house: number; arrive: number; later: number };
  devices?: Device[];
  /** problems that really happen in this hotel: device id, title, from, story, and pairs of fault and repair */
  trouble?: { dev: string; title: string; from: string; body: string; faults: [string, string][] }[];
  /** full table blocks that replace the sample setup, same format as engine/tables.ts */
  tables?: string;
}
export const roomsOf = (h: Profile): Room[] => Object.entries(h.floors).flatMap(([floor, L]) => L.split("|").map((x): Room => { const [n, type, bed] = x.split(" "); return { no: floor + n, type: type!, bed: bed!, tower: "A", floor, hk: "Clean", section: `S${floor}` }; }));
/** setup tables that must agree with the rooms and venues, in the format of engine/tables.ts */
export function setupOf(rooms: Room[], types: DB["roomTypes"], venues: Profile["venues"]): string {
  const F = [...new Set(rooms.map((r) => r.floor))], on = (f: string) => rooms.filter((r) => r.floor === f), nt = rooms.length * 31, B = (id: string, f: string, L: string[]) => `${id}|${f}\n${L.join("\n")}`, k = (n: number) => Math.round(n / 1e6) * 1e6;
  const boys = Math.max(4, Math.ceil(rooms.length / 15)), W = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"], pt = (c: string) => (c === "STE" ? "1|2|2.5" : c === "FAM" ? "1|1.5|2" : "0.5|1|1.5");
  const T = types.map((t) => { const n = rooms.filter((r) => r.type === t.code).length * 31, fit = Math.round(n * 0.52), grp = Math.round(n * 0.1); return { c: t.code, fit, grp, rev: k((fit + grp) * t.price * 0.95) }; }), rev = T.reduce((s, x) => s + x.rev, 0), pay = T.reduce((s, x) => s + x.fit + x.grp, 0);
  return [
    B("HTM01400", "Floor", F), B("HTM08500", "Tower|Floor|Room From|Room To", F.map((f) => `A|${f}|${on(f)[0]!.no}|${on(f).at(-1)!.no}`)), B("HKM00400", "Code|Room Boy|User ID|Spv", W.slice(0, boys).map((w, i) => `RB${String(i + 1).padStart(2, "0")}|Attendant ${w}||HK01`)),
    B("HKM00410", "Code|Room Boy|Location", F.map((f, i) => `S${f}|RB${String((i % boys) + 1).padStart(2, "0")}|Floor ${f}`)), B("HKM00420", "Room Type|Point Vac|Point Occ|Point CO", types.map((t) => `${t.code}|${pt(t.cat)}`)),
    B("HTM06100", "Period|Total Room|Revenue|Paying|Compliment|House Use", [`2026-12|${nt}|${rev}|${pay}|10|5`, `2027-01|${nt}|${k(rev * 0.9)}|${Math.round(pay * 0.9)}|10|5`]), B("HTM06110", "Period|Room Type|FIT Pay|Group Pay|Revenue (Local)", T.map((x) => `2026-12|${x.c}|${x.fit}|${x.grp}|${x.rev}`)),
    B("BQM02100", "Venue Code|Name|Complex|Area|Max Pax", venues.map((v) => v.slice(0, 5).join("|"))), B("BQM02400", "Venue|Rate|Amount", venues.map((v) => `${v[0]}|FULL|${v[5]}`)),
  ].join("\n\n");
}
