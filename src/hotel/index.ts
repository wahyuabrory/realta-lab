// The hotels that this build has, and the one this device uses. The choice is read one time, so a change needs a reload (useHotel in ui/store.ts).
import OWN from "#hotel";
import SAMPLE from "./default";
import type { Profile } from "./profile";
export const HOTELS: Profile[] = OWN.id === SAMPLE.id ? [SAMPLE] : [OWN, SAMPLE];
export const PICK = "realta-lab-hotel";
const id = typeof localStorage === "undefined" ? null : localStorage.getItem(PICK);
const HOTEL: Profile = HOTELS.find((h) => h.id === id) ?? HOTELS[0]!;
export default HOTEL;
