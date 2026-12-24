// Who uses the app, and which hotel is open. Both are read one time, before the first screen, so another hotel needs a reload (useHotel in ui/store.ts).
import SAMPLE from "./default";
import type { Profile } from "./profile";
export interface Info { id: string; name: string; rooms: number; outlets: number }
export interface Me { name: string; admin: boolean; hotels: Info[] }
export const PICK = "realta-lab-hotel";
const json = async <T,>(url: string): Promise<T> => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return (await r.json()) as T; };
async function boot(): Promise<{ me: Me | null; hotel: Profile }> {
  const guest = { me: null, hotel: SAMPLE }; if (typeof localStorage === "undefined") return guest;
  try {
    // npm run dev without the worker has no accounts: the developer is the admin, and the work stays in the browser
    const me = await json<{ me: Me | null }>("/api/me").then((x) => x.me, async (e) => { if (!import.meta.env.DEV) throw e; return { name: "admin", admin: true, hotels: await json<Info[]>("/hotel/index.json") }; });
    if (!me) return guest;
    const id = (me.hotels.find((h) => h.id === localStorage.getItem(PICK)) ?? me.hotels[0])?.id ?? SAMPLE.id;
    return { me, hotel: id === SAMPLE.id ? SAMPLE : await json<Profile>(`/hotel/${id}.json`) };
  } catch (e) { console.error(e); return guest; } // the visitor view saves nothing, so it is always safe
}
const START = await boot();
export const ME = START.me;
export default START.hotel;
