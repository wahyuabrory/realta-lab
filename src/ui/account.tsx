// Accounts of Realta Lab: the login window, and the page where the admin makes users. These are not the hotel users of SAM01200.
import { useEffect, useState } from "react";
import { by, dt } from "../engine/db";
import type { Me } from "../hotel";
import { ask, Bar, Btn, cols, Grid, Modal, type F, type V } from "./kit";
import { call, logIn, say, set, useS } from "./store";

export function LoginBox() {
  const { login, me } = useS(), [name, setName] = useState(me?.name ?? ""), [pass, setPass] = useState(""), [bad, setBad] = useState(""), [busy, setBusy] = useState(false);
  const send = async () => { setBusy(true); setBad(""); setBad(await logIn(name, pass)); setBusy(false); };
  return <Modal title={login === "act" ? "Log in to change this hotel" : "Log in"} onClose={() => set({ login: "" })}><form onSubmit={(e) => { e.preventDefault(); void send(); }}>
    <div className="note">{login === "act" ? "You can look at everything without an account. To save a change, log in. Your text in this form stays." : "Use the account that the admin gave you. It is not a hotel user, such as ACC01."}</div>
    <div className="fields"><div className="field full"><label htmlFor="acc-name">Username</label><input id="acc-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} required /></div>
      <div className="field full"><label htmlFor="acc-pass">Password</label><input id="acc-pass" type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="current-password" required /></div></div>
    {bad && <p className="red" role="alert">{bad}</p>}<footer><Btn onClick={() => set({ login: "" })}>Cancel</Btn><button className="btn main" disabled={busy}>Log in</button></footer></form></Modal>;
}
/** for a part that only people with an account can read */
export const NeedLogin = ({ what }: { what: string }) => <div className="pad"><p>{what}</p><Bar><Btn kind="main" onClick={() => set({ login: "open" })}>Log in</Btn></Bar></div>;

interface User { name: string; hotels: string[]; off: boolean; at: string }
type Made = { name: string; pass?: string };
const Users1 = ({ me }: { me: Me }) => {
  const [L, setL] = useState<User[] | null>(null), [err, setErr] = useState(""), [sel, setSel] = useState(""), [made, setMade] = useState<Made | null>(null), x = L ? by(L, "name", sel) : undefined;
  const load = async () => { try { const r = await fetch("/api/users"); if (!r.ok) throw 0; setL((await r.json()) as User[]); setErr(""); } catch { setErr("The list of users could not load. Check the internet connection"); } };
  useEffect(() => { void load(); }, []);
  const send = async (body: V, ok: string, method = "PATCH") => { const r = await call<Made>("/api/users", body, method); if ("bad" in r) return say(r.bad, true); setSel(r.ok.name); if (r.ok.pass) { set({ msg: null }); setMade(r.ok); } else say(ok); await load(); };
  const boxes: F[] = me.hotels.map((h) => ({ k: `h-${h.id}`, n: h.name, t: "check" })), picked = (v: V) => me.hotels.filter((h) => v[`h-${h.id}`]).map((h) => h.id), one = (v: V) => picked(v).length > 0 || (say("Choose one hotel or more", true), false);
  const share = "People who can open the same hotel share one saved copy.";
  return <><h1>Users</h1><p className="mute">People who can log in to Realta Lab. You make the account, and the app makes the password. Visitors can look without an account.</p>
    <Bar><Btn kind="main" onClick={() => ask("Add user", [{ k: "name", n: "Username", max: 20, wide: true }, ...boxes], { "h-sample": true }, (v) => { const name = String(v.name ?? "").trim().toLowerCase(); if (!/^[a-z0-9-]{2,20}$/.test(name) || name === "admin") { say("Use 2 to 20 letters, numbers or hyphens for the username. The name admin is not free", true); return false; } if (L && by(L, "name", name)) { say(`Username ${name} exists already`, true); return false; } if (!one(v)) return false; void send({ name, hotels: picked(v) }, "", "POST"); }, { ok: "Add user", note: `Choose the hotels that this person can open. ${share}` })}>Add user</Btn>
      <Btn disabled={!x} onClick={() => ask(`Hotels of ${sel}`, boxes, Object.fromEntries(x!.hotels.map((h) => [`h-${h}`, true])), (v) => { if (!one(v)) return false; void send({ name: sel, hotels: picked(v) }, `Hotels of ${sel} are saved`); }, { ok: "Save", note: share })}>Choose hotels</Btn>
      <Btn disabled={!x} onClick={() => ask(`New password for ${sel}`, [], {}, () => { void send({ name: sel, reset: true }, ""); }, { ok: "Make new password", note: "The old password stops, and this person must log in again on every device." })}>New password</Btn>
      <Btn disabled={!x} kind={x && !x.off ? "bad" : ""} onClick={() => (x!.off ? void send({ name: sel, off: false }, `${sel} can log in again`) : ask(`Turn off ${sel}`, [], {}, () => { void send({ name: sel, off: true }, `${sel} is off`); }, { ok: "Turn off", note: "This person cannot log in or save. You can turn the account on again. No hotel data changes." }))}>{x?.off ? "Turn on" : "Turn off"}</Btn></Bar>
    {err ? <div className="pad"><p className="red" role="alert">{err}</p><Bar><Btn onClick={() => void load()}>Try again</Btn></Bar></div> : !L ? <p className="mute pad">Loading</p> : <Grid id="name" cols={cols("name:Username|hotels:Hotels|st:Status|made:Added")} rows={L.map((u) => ({ name: u.name, hotels: u.hotels.map((h) => by(me.hotels, "id", h)?.name ?? h).join(", "), st: u.off ? "Off" : "Active", made: dt(u.at) }))} sel={sel} onSel={setSel} empty="No user yet. Press Add user to make the first account" />}
    <p className="mute pad">Your own account is admin. Its password is the secret PASSCODE in Cloudflare.</p>
    {made && <Modal title={`Password for ${made.name}`} onClose={() => setMade(null)}><p>Copy this password and send it to {made.name}. You cannot see it again. If it is lost, make a new password.</p><p className="newpass">{made.pass}</p><footer><Btn onClick={() => setMade(null)}>Close</Btn><Btn kind="main" onClick={() => void navigator.clipboard.writeText(made.pass!).then(() => say("Password is copied"), () => say("This browser did not copy. Select the password and copy it", true))}>Copy password</Btn></footer></Modal>}</>;
};
export function Users() { const { me } = useS(); return me?.admin ? <Users1 me={me} /> : <NeedLogin what="Only the admin can open this page." />; }
