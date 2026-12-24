// Settings of this device: which hotel to use, spare copies, and the colors.
import { Settings as Gear } from "lucide-react";
import { dt } from "../engine/db";
import HOTEL, { HOTELS } from "../hotel";
import { roomsOf } from "../hotel/profile";
import { ask, Bar, Btn, Modal } from "./kit";
import { set, setTheme, spareInfo, useHotel, useS, useSpare, type Theme } from "./store";

const THEMES: [Theme, string][] = [["system", "Same as this device"], ["light", "Light"], ["dark", "Dark"]];
export const SettingsBtn = () => <Btn kind="bare" className="gear" aria-label="Settings" title={`Settings. Hotel: ${HOTEL.name}`} onClick={() => set({ settings: true })}><Gear size={18} strokeWidth={1.5} aria-hidden="true" /></Btn>;
export function SettingsBox() {
  const { theme, moving } = useS(), done = () => set({ settings: false }), sp = spareInfo();
  return <Modal title="Settings" onClose={done}><div className="prefs">
    {HOTELS.length > 1 && <fieldset disabled={moving}><legend>Hotel</legend><p className="mute">Each hotel has its own data, level and achievements. A change in one hotel does not change the other hotel.</p>
      {HOTELS.map((h) => <label key={h.id}><input type="radio" name="hotel" checked={h.id === HOTEL.id} onChange={() => void useHotel(h.id)} /><span><b>{h.name}</b><span className="mute">{h.id === "sample" ? "Sample hotel" : "Your own hotel"}, {roomsOf(h).length} rooms, {h.outlets.length} outlets</span></span></label>)}
      {moving && <p role="status">Saving this hotel, then opening the other one</p>}</fieldset>}
    <fieldset><legend>Colors</legend>{THEMES.map(([k, n]) => <label key={k}><input type="radio" name="theme" checked={theme === k} onChange={() => setTheme(k)} /><span><b>{n}</b></span></label>)}</fieldset>
    {sp && <fieldset><legend>Spare copy</legend><p className="mute">Saved {dt(sp.at)}, from {sp.from === "cloud" ? "the server" : "this device"}.</p><Bar><Btn onClick={() => { done(); ask("Use spare copy", [], {}, () => { void useSpare(); }, { ok: "Use spare copy", note: "The spare copy opens. The copy that is open now becomes the spare." }); }}>Use spare copy</Btn></Bar></fieldset>}
  </div></Modal>;
}
