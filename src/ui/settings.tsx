// Settings of this device: the account, which hotel to use, spare copies, and the colors.
import { Settings as Gear } from "lucide-react";
import { dt } from "../engine/db";
import HOTEL from "../hotel";
import { ask, Bar, Btn, Modal } from "./kit";
import { go, logOut, set, setTheme, spareInfo, useHotel, useS, useSpare, type Theme } from "./store";

const THEMES: [Theme, string][] = [["system", "Same as this device"], ["light", "Light"], ["dark", "Dark"]];
export const SettingsBtn = () => <Btn kind="bare" className="gear" aria-label="Settings" title={`Settings. Hotel: ${HOTEL.name}`} onClick={() => set({ settings: true })}><Gear size={18} strokeWidth={1.5} aria-hidden="true" /></Btn>;
export function SettingsBox() {
  const { theme, moving, me } = useS(), done = () => set({ settings: false }), sp = spareInfo();
  return <Modal title="Settings" onClose={done}><div className="prefs">
    <fieldset disabled={moving}><legend>Account</legend><p className="mute">{me ? `You are logged in as ${me.name}.` : "You look as a visitor. Log in to save changes."}</p><Bar>{me?.admin && <Btn onClick={() => { done(); go("users"); }}>Users</Btn>}{me ? <Btn onClick={() => void logOut()}>Log out</Btn> : <Btn kind="main" onClick={() => { done(); set({ login: "open" }); }}>Log in</Btn>}</Bar></fieldset>
    {me && me.hotels.length > 1 && <fieldset disabled={moving}><legend>Hotel</legend><p className="mute">Each hotel has its own data, level and achievements. A change in one hotel does not change the other hotel.</p>
      {me.hotels.map((h) => <label key={h.id}><input type="radio" name="hotel" checked={h.id === HOTEL.id} onChange={() => void useHotel(h.id)} /><span><b>{h.name}</b><span className="mute">{h.id === "sample" ? "Sample hotel" : "Private hotel"}, {h.rooms} rooms, {h.outlets} outlets</span></span></label>)}
      {moving && <p role="status">Saving this hotel. The page opens again after that</p>}</fieldset>}
    <fieldset><legend>Colors</legend>{THEMES.map(([k, n]) => <label key={k}><input type="radio" name="theme" checked={theme === k} onChange={() => setTheme(k)} /><span><b>{n}</b></span></label>)}</fieldset>
    {sp && <fieldset><legend>Spare copy</legend><p className="mute">Saved {dt(sp.at)}, from {sp.from === "cloud" ? "the server" : "this device"}.</p><Bar><Btn onClick={() => { done(); ask("Use spare copy", [], {}, () => { void useSpare(); }, { ok: "Use spare copy", note: "The spare copy opens. The copy that is open now becomes the spare." }); }}>Use spare copy</Btn></Bar></fieldset>}
  </div></Modal>;
}
