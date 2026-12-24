import { Component, useEffect, useMemo, useRef, useState, type FC, type ReactNode } from "react";
import { BookOpen, CalendarDays, ChevronRight, CloudCheck, CloudOff, CloudUpload, Keyboard, LogIn, Moon, PanelLeft, Search, Sun, Target, UserRound, X } from "lucide-react";
import { by, dt, fmtDate, need, nights, now, type DB } from "../engine/db";
import { TX } from "../engine/acct";
import * as fo from "../engine/fo";
import { MASTERS } from "../engine/masters";
import { REPORTS } from "../engine/reports2";
import HOTEL from "../hotel";
import { Allocation, Approvals, Batch, Close, Docs, IncomeAudit, Night, AdvanceRoom, Recon, Security, Transfer } from "./back";
import { Cashier, Deposits, RateSchedule, Reservations } from "./front";
import { Folio } from "./folio";
import { Groups } from "./groups";
import { Loan, LostFound, Maintenance, RoomStatus } from "./house";
import { BillFix, Kitchen, Pos, RapidPos, Tips } from "./outlet";
import { Banquet, BqNoShow, EventSchedule, VenueMaint } from "./banquet";
import { Master, Report, Setup } from "./generic";
import { More, MORE } from "./more";
import { Club, CLUB } from "./club";
import { PaperHost } from "./list";
import { Guide } from "./guide";
import { ask, AskHost, Bar, Btn, Facts, Modal } from "./kit";
import { Dashboard } from "./dash";
import { Icon, Logo } from "./icons";
import { Keys } from "./keys";
import { Lab } from "./lab";
import { hue } from "./hue";
import { Count, Learn, Player, Shift, Tag } from "./game";
import { ApprovalSetup, Desk, Duties, People, StoryBar } from "./office";
import { LoginBox, Users } from "./account";
import { SettingsBox, SettingsBtn } from "./settings";
import { totals } from "../engine/office";
import { Loyalty } from "./loyalty";
import { QUICK } from "../engine/people";
import { AREA_OF, dayOf, gameOf, level, task } from "../engine/game";
import { allowed, closeTab, decide, go, isDark, MODS, onlyIn, prog, PROGS, run, saveNow, say, set, setTheme, toggleMenu, TYPES, useDb, useS, type Prog } from "./store";

type S = FC<{ pid: string }>; const many = (c: S, ids: string) => ids.split(" ").map((i) => [i, c] as const);
const SCREENS: Record<string, S> = Object.fromEntries([
  ...many(Reservations, "HTT01101 HTT01102 HTT01110 HTT01130 HTT01140 HTT01510 HTT03210 HTT03220 HTT03300 HTT03510 HTT03520 HTT06100 HTT21000"), ...many(RateSchedule, "HTT00300"), ...many(Groups, "HTT11101 HTT11102 HTT11110"), ...many(Folio, "HST00420 BQT12100"), ...many(Cashier, "CST00100"), ...many(Deposits, "CST00800 CST00810"), ...many(RoomStatus, "HKT00100 HKT00300 HKT00600"), ...many(Maintenance, "HKT00200"), ...many(LostFound, "HKT00400"), ...many(Loan, "HKT00500 HKT00510"), ...many(Tips, "CST00700"),
  ...many(Pos, "PST00100 PST00200 PST00300"), ...many(Kitchen, "PST01000 PST01100"), ...many(RapidPos, "PST00350"), ...many(BillFix, "PST00400 PST00500 PST00600 PST00700"), ...many(Night, "NAB00100 NAB00200 NAB00300 NAB01100 HTB00100"), ...many(AdvanceRoom, "HTB00200"), ...many(IncomeAudit, "IAT00100 IAB00100"), ...many(Approvals, "PJT00180 PJT00190 PJT01280 PJT01290 PJT01300 ICT01310 CBT02900"), ...many(Allocation, "APT01100"), ...many(ApprovalSetup, "GSM01000"),
  ...many(Transfer, "APB01100 CBB01100 ICB01100 PJB01100 GLB01100"), ...many(Close, "APB00100 APB00200 ARB00100 ARB00200 CBB00100 CBB00200 ICB00100 ICB00200 FAB01100 FAB01200 PJB00100 GLB09100 GLB09900"), ...many(Batch, "FAB00100 GLB00100"), ...many(Recon, "CBT05000"), ...many(Banquet, "BQT01200 BQT01101 BQT01102 BQT01103"), ...many(EventSchedule, "BQT01110"), ...many(BqNoShow, "BQT11100"), ...many(VenueMaint, "BQT00100"), ...many(Security, "SAM01100 SAM01200 SAM01300 SAM01400 SAM01500"),
  ...many(More, Object.keys(MORE).join(" ")), ...many(Club, CLUB), ...Object.keys(TX).map((i) => [i, Docs] as const)]);
const screen = (id: string): S => SCREENS[id] ?? (MASTERS[id] ? Master : REPORTS[id] ? Report : Setup);

class Safe extends Component<{ children: ReactNode }, { e: string }> { state = { e: "" }; static getDerivedStateFromError(e: unknown) { return { e: String(e) }; } render() { return this.state.e ? <div className="pad"><p className="red">This screen has an error: {this.state.e}</p><Btn onClick={() => this.setState({ e: "" })}>Try again</Btn></div> : this.props.children; } }
const I = { size: 18, strokeWidth: 1.5, "aria-hidden": true } as const, mhue = (m?: string) => hue(m ? AREA_OF[m] : undefined);

function login() {
  ask("Log in", [{ k: "id", n: "User", t: "look", src: "User", list: (d) => d.users.map((u) => ({ v: u.id, n: `${u.name}, ${u.pos}` })) }, { k: "pw", n: "Password", t: "password" }], {}, (v) => {
    let bad = "", must = false, old = false; const id = String(v.id ?? "").toUpperCase();
    const y = run("login", "Login", (d) => { const u = by(d.users, "id", id); need(u, "User not found"); need(!u!.locked, `${id} is locked. IT must reset the password in SAM01200`); need(u!.group, `${id} has no menu. IT must use Assign to Company in SAM01200`); const z = d.stuck.find((x) => x.user === id); need(!z, `${id} is already logged in on ${z?.pc}. IT must end that login in SAM01500`); need(!u!.inactive, `${id} is inactive`); if (u!.pw !== v.pw) { u!.tries++; if (u!.tries >= d.security.maxTries) u!.locked = true; bad = u!.locked ? `${id} is locked now` : `Password is not correct. Try ${u!.tries} of ${d.security.maxTries}`; d.logins.push({ at: now(), user: id, ok: false, note: bad }); return; } u!.tries = 0; old = !u!.noExpire && nights(u!.pwAt, d.sysDate) > d.security.expDays; must = !!u!.mustChange || old; d.user = id; d.logins.push({ at: now(), user: id, ok: true, note: "Login" }); }, { ok: `Logged in as ${id}` });
    if (bad) { say(bad, true); return false; } if (y && must) setTimeout(() => ask("Change Password", [{ k: "pw", n: "New Password", t: "password" }], {}, (x) => run("login", "Change Password", (d) => { need((x.pw ?? "").length >= d.security.minLen, `Password needs ${d.security.minLen} characters or more`); const u = by(d.users, "id", d.user)!; need(x.pw !== u.pw, "The new password must be different"); u.pw = x.pw; u.mustChange = false; u.pwAt = d.sysDate; }), { note: old ? "Your password is expired. Choose a new practice password." : "This password was given by IT. Choose your own practice password." }), 50); return y;
  }, { ok: "Log in", note: "This is the login of Realta. The password of every person is latihan. The button beside User shows all persons." });
}

const find = (q: string) => { const w = q.toLowerCase().split(/\s+/).filter(Boolean); return PROGS.map((p) => { const n = p.name.toLowerCase(), a = `${p.id} ${n}`.toLowerCase(), b = `${a} ${p.desc} ${MODS[p.mod]}`.toLowerCase(); return { p, s: p.id.toLowerCase() === w.join("") ? 4 : n.startsWith(w.join(" ")) ? 3 : w.every((x) => a.includes(x)) ? 2 : w.every((x) => b.includes(x)) ? 1 : 0 }; }).filter((x) => x.s).sort((x, y) => y.s - x.s).slice(0, 40).map((x) => x.p); };

/** find any program from any screen */
function Palette() {
  const { tabs } = useS(), db = useDb(), [q, setQ] = useState(""), [i, setI] = useState(0), L = useMemo(() => (q.trim() ? find(q) : [...tabs].reverse().map((t) => prog(t)!).filter(Boolean)), [q, tabs]), ref = useRef<HTMLDialogElement>(null), list = useRef<HTMLUListElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []); useEffect(() => { list.current?.children[i]?.scrollIntoView({ block: "nearest" }); }, [i]);
  const open = (p?: Prog) => { if (!p) return; if (!allowed(db, p.id)) return say(`User ${db.user} has no access to ${p.id}`, true); set({ find: false }); go(p.id); };
  return <dialog ref={ref} className="palette" aria-label="Find a program" onCancel={(e) => { e.preventDefault(); set({ find: false }); }} onClick={(e) => { if (e.target === e.currentTarget) set({ find: false }); }}><div><div className="find"><Search {...I} /><input autoFocus type="search" role="combobox" aria-expanded="true" aria-controls="found" placeholder="Name or code, for example check in" aria-label="Name or code" value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setI(Math.min(L.length - 1, i + 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setI(Math.max(0, i - 1)); } else if (e.key === "Enter") open(L[i]); }} /><Btn kind="bare" aria-label="Close" onClick={() => set({ find: false })}><X {...I} /></Btn></div>
    <p className="mute hint">{q.trim() ? `${L.length} program${L.length === 1 ? "" : "s"}` : L.length ? "Open programs" : "Type a name, a code, or what you want to do"}</p><ul id="found" ref={list}>{L.map((p, k) => <li key={p.id} style={mhue(p.mod)}><button type="button" className={k === i ? "at" : ""} onMouseMove={() => k !== i && setI(k)} onClick={() => open(p)}><Icon n={p.mod} /><b>{p.name}</b><span className="mute">{allowed(db, p.id) ? MODS[p.mod] : "No access"}</span><span className="code">{p.id}</span></button></li>)}</ul></div></dialog>;
}
const GROUPS: [string, string][] = [["Guests", "HT HS CS HK"], ["Food and sales", "PS RC BQ SM"], ["Night and revenue", "NA IA DF"], ["Accounting", "GL AP AR CB FA"], ["Stock and buying", "PJ IC"], ["System", "GS SA"], ["Club", "GF DR MB"]];
const NAV: [string, string][] = [["home", "Home"], ["desk", "Desk"], ["missions", "Learn"], ["lab", "IT lab"], ["loyalty", "Loyalty"]];
const Badge = () => { const t = totals(useDb()), n = t.me + t.mine + t.mail; return n ? <em className="badge" aria-label={`${n} for you`}>{n > 9 ? "9+" : n}</em> : null; };
/** one sidebar: wide with names, or narrow with icons. On a phone it is a full page */
function Side() {
  const { cur, menu, db } = useS(), can = useMemo(() => PROGS.filter((p) => allowed(db, p.id)), [db.user, db.groups, db.users]), [mod, setMod] = useState(prog(cur)?.mod ?? ""), now1 = prog(cur)?.mod;
  useEffect(() => { if (now1) setMod(now1); }, [cur, now1]);
  const pick = (m: string) => { if (!menu) { setMod(m); toggleMenu(); } else setMod(mod === m ? "" : m); };
  return <><nav className={`side ${menu ? "open" : "mini"}`} aria-label="Programs"><div className="shead"><button type="button" className="brand" onClick={() => go("home")} aria-label="Realta Lab, home"><Logo /><span>Realta Lab</span></button><Btn kind="bare" className="sclose" aria-label="Hide programs" onClick={toggleMenu}><X {...I} /></Btn></div>
    <button type="button" className="find" title="Find a program (Ctrl K)" aria-label="Find a program" onClick={() => set({ find: true })}><Search {...I} /><span>Quick search</span><kbd>Ctrl K</kbd></button>
    <div className="tree"><section className="mainnav">{NAV.map(([k, n]) => <button key={k} type="button" className="mod" title={menu ? undefined : n} aria-current={cur === k ? "page" : undefined} style={hue()} onClick={() => go(k)}><Icon n={k} /><span>{n}</span>{k === "desk" && <Badge />}</button>)}</section>
      {GROUPS.map(([g, all]) => [g, all.split(" ").filter((m) => can.some((p) => p.mod === m) || now1 === m)] as const).filter((x) => x[1].length).map(([g, L]) => <section key={g}><h3>{g}</h3>{L.map((m) => <div key={m} style={mhue(m)}><button type="button" className={`mod ${now1 === m ? "here" : ""}`} title={menu ? undefined : MODS[m]} aria-label={MODS[m]} aria-expanded={menu && mod === m} onClick={() => pick(m)}><Icon n={m} /><span>{MODS[m]}</span><ChevronRight {...I} size={16} /></button>{menu && mod === m && <div className="rise sub">{Object.entries(TYPES).map(([t, tn]) => { const P = can.filter((p) => p.mod === m && p.type === t); return P.length > 0 && <div key={t}><h4>{tn}</h4><ul>{P.map((p) => <li key={p.id}><button type="button" aria-current={cur === p.id ? "page" : undefined} title={p.desc} onClick={() => go(p.id)}><span>{p.name}</span><span className="code">{p.id}</span></button></li>)}</ul></div>; })}</div>}</div>)}</section>)}</div>
    <div className="sfoot"><Btn kind="bare" className="fold" aria-label={menu ? "Make the sidebar narrow" : "Make the sidebar wide"} title={menu ? "Narrow sidebar" : "Wide sidebar"} onClick={toggleMenu}><PanelLeft {...I} /></Btn><Btn kind="bare" className="keysbtn" aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)" onClick={() => set({ keys: true })}><Keyboard {...I} /></Btn><Flip /></div></nav>{menu && <button type="button" className="shade" tabIndex={-1} aria-label="Close program list" onClick={toggleMenu} />}</>;
}
function Home() {
  const db = useDb(), u = by(db.users, "id", db.user)!, d = db.sysDate, tk = db.tickets.filter((t) => t.open).length, h = new Date().getHours();
  const st = [["In house", fo.inHouse(db).length, "HTI01200"], ["Arriving", db.rsv.filter((r) => ["Definite", "Tentative"].includes(r.status) && r.arr <= d).length, "HTT01102"], ["Due out", db.rsv.filter((r) => r.status === "In House" && r.dep <= d).length, "HTT01102"], ["Dirty rooms", db.rooms.filter((r) => r.hk === "Dirty").length, "HKT00100"], ["Open bills", db.bills.filter((b) => ["Open", "Billed"].includes(b.status)).length, "PST00200"], ["To post in GL", db.sj.filter((s) => s.status !== "PROCESSED").length + db.ia.filter((i) => i.status === "AUDIT").length, "GLB01100"]] as [string, number, string][];
  return <div className="home"><div className="hello"><h1>{h < 11 ? "Good morning" : h < 15 ? "Good afternoon" : "Good evening"}. Ready for your shift?</h1><div className="frame"><button type="button" className="find" onClick={() => set({ find: true })}><Search {...I} /><span>Find a program, for example check in</span><kbd>Ctrl</kbd><kbd>K</kbd></button></div></div>
    {db.auditDate && <p className="notice"><Icon n="NA" />Night audit for {fmtDate(db.auditDate)} is not finished. <button className="link" type="button" onClick={() => go("NAB01100")}>Continue</button></p>}{tk > 0 && <p className="notice"><Icon n="lab" />{tk} IT ticket{tk === 1 ? " is" : "s are"} open. <button className="link" type="button" onClick={() => go("lab")}>Open IT lab</button></p>}
    <div className="work"><Duties /><Shift /></div><Player /><ul className="stats">{st.map(([n, v, p]) => <li key={n} style={mhue(prog(p)?.mod)}><button type="button" onClick={() => go(p)}><Icon n={prog(p)?.mod ?? "home"} /><b><Count n={v} /></b><span>{n}</span></button></li>)}</ul>
    <Dashboard /><section className="now"><h2>Programs for {u.name}</h2><ul className="quick">{(QUICK[u.group] ?? QUICK.ALL!).split(" ").map((i) => <li key={i} style={mhue(prog(i)?.mod)}><button type="button" onClick={() => go(i)}><Icon n={prog(i)!.mod} /><b>{prog(i)?.name}</b><span className="code">{i}</span><ChevronRight {...I} size={16} /></button></li>)}</ul></section></div>;
}
function Flip() { useS(); const d = isDark(); return <Btn kind="bare" className="flip" aria-label={d ? "Use light theme" : "Use dark theme"} title={`${d ? "Light" : "Dark"} theme (D)`} onClick={() => setTheme(d ? "light" : "dark")}><span key={String(d)} className="spin">{d ? <Sun {...I} /> : <Moon {...I} />}</span></Btn>; }
/** messages use the top layer, so they are visible above an open dialog */
function Toast() { const { msg, db } = useS(), ref = useRef<HTMLDivElement>(null), up = msg?.news.find((x) => x.startsWith("Level ")) ?? (msg?.text.startsWith("Level ") ? msg.text : undefined); useEffect(() => { const e = ref.current; if (!e?.showPopover) return; if (msg) { if (e.matches(":popover-open")) e.hidePopover(); e.showPopover(); } }, [msg]); if (!msg) return null; return <div ref={ref} popover="manual" key={msg.n} className={`toast ${msg.bad ? "bad" : ""}`} style={hue()} role={msg.bad ? "alert" : "status"}>{up && <Tag n={level(gameOf(db).xp).n} swing />}<div><p>{msg.text}</p>{msg.news.map((x, i) => <p key={x + i} className="ink news" style={{ animationDelay: `${120 + i * 90}ms` }}>{x}</p>)}</div><button type="button" aria-label="Close message" onClick={() => set({ msg: null })}><X {...I} size={16} /></button></div>; }

const SYNC = {
  saved: [CloudCheck, "Saved"], saving: [CloudUpload, "Saving"],
  offline: [CloudOff, "Not saved to cloud yet"], login: [LogIn, "Log in again to save"],
  conflict: [CloudOff, "Choose a copy"],
} as const;
function SyncBtn() {
  const { sync, dirty, me } = useS();
  if (!me) return <Btn kind="main" title="Log in to save changes" onClick={() => set({ login: "open" })}>Log in</Btn>;
  const k = sync === "saved" || sync === "saving" ? (dirty ? "saving" : "saved") : sync;
  const [V, t] = SYNC[k], cls = `sync ${k === "saved" || k === "saving" ? "mute" : "amber"}`;
  const press = () => (k === "login" ? set({ login: "open" }) : k === "conflict" ? set({ choose: true }) : k === "offline" ? (say("Trying to save to the cloud"), void saveNow()) : say(t));
  return <><Btn kind="bare" className={cls} aria-label={t} title={t} onClick={press}><V {...I} /><span>{t}</span></Btn>
    <span className="sr" role="status">{t}</span></>;
}
function ClashModal() {
  const { db, clash } = useS(); if (!clash) return null;
  const copy = (title: string, a: DB, b: DB, btn: string, pick: "mine" | "cloud") => {
    const l = a.log.at(-1);
    return <section><h3>{title}</h3><Facts items={[["System date", fmtDate(a.sysDate)], ["Actions only in this copy", onlyIn(a, b).length], ["Last action", l ? `${dt(l.at)}, ${l.pid} ${l.act}, ${l.user}` : "None"]]} /><Btn onClick={() => void decide(pick)}>{btn}</Btn></section>;
  };
  return <Modal title="Choose a copy to keep" onClose={() => set({ choose: false })}>
    <p>Compare the two copies of {HOTEL.name}. The other copy stays on this device as a spare.</p>
    <div className="clash">{copy("This device", db, clash.db, "Save my copy over server", "mine")}{copy("Server", clash.db, db, "Keep server copy", "cloud")}</div>
    <footer><Btn onClick={() => set({ choose: false })}>Decide later</Btn></footer>
  </Modal>;
}

export function App() {
  const s = useS(), { db, cur, tabs, guide } = s, p = prog(cur), Sc = p ? screen(cur) : null, ok = !p || allowed(db, cur), main = useRef<HTMLElement>(null), day = dayOf(db), left = day.tasks.filter((t) => !t.done).length + (day.quiz.some((q) => q.pick === undefined) ? 1 : 0), goal = p && day.tasks.find((t) => !t.done && task(t.id)?.pid === cur), lv = level(gameOf(db).xp);
  useEffect(() => { main.current?.scrollTo(0, 0); document.title = p ? `${p.id} ${p.name}` : "Realta Lab"; }, [cur, p]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); set({ find: true }); } }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  const at = p ? "programs" : cur;
  return <div className={`app ${guide && p ? "with-guide" : ""} ${s.menu ? "with-menu" : ""}`} style={mhue(p?.mod)}><Side />
    <nav className="rail" aria-label="Main">{[NAV[0]!, NAV[1]!, ["programs", "Programs"] as [string, string], NAV[2]!, NAV[3]!].map(([k, n]) => <button key={k} type="button" aria-current={at === k && !s.menu || (k === "programs" && s.menu) ? "page" : undefined} onClick={() => (k === "programs" ? toggleMenu() : (set({ menu: false }), go(k)))}><i><Icon n={k} size={22} />{k === "desk" && <Badge />}</i><span>{n}</span></button>)}</nav>
    <header className="top"><button type="button" className="brand" onClick={() => go("home")} aria-label="Realta Lab, home"><Logo /></button><p className="crumb">{p ? <><button type="button" onClick={() => { if (!s.menu) toggleMenu(); }}>{MODS[p.mod]}</button><i>/</i><b>{p.name}</b></> : <b>{NAV.find((x) => x[0] === cur)?.[1] ?? (cur === "users" ? "Users" : "Realta Lab")}</b>}</p>
      <SyncBtn /><span className="date" title="System date of the hotel"><CalendarDays {...I} />{fmtDate(db.sysDate)}</span><Btn kind="bare" className="tfind" aria-label="Find a program" onClick={() => set({ find: true })}><Search {...I} /></Btn><Btn className="shiftlink" style={hue()} onClick={() => go("home")} aria-label={`${left ? `${left} items left in today's shift` : "Shift complete"}. Lv ${lv.n}`}><Target {...I} /><span>{left ? `${left} left` : "Complete"}</span><b>Lv {lv.n}</b></Btn><Btn kind="bare" title="Change user (U)" onClick={() => set({ who: true })} aria-label={`User ${db.user}. Change user`}><UserRound {...I} /><span>{db.user}</span></Btn><SettingsBtn /></header>
    <main ref={main}>{tabs.length > 0 && p && <div className="opentabs">{tabs.map((t, i) => <span key={t} className={t === cur ? "on" : ""} style={mhue(prog(t)?.mod)}><button type="button" aria-current={t === cur ? "page" : undefined} onClick={() => go(t)} title={prog(t)?.name}>{i < 9 && <kbd>{i + 1}</kbd>}{t === cur ? prog(t)?.name : t}</button><button type="button" aria-label={`Close ${prog(t)?.name}`} onClick={() => closeTab(t)}><X {...I} size={16} /></button></span>)}</div>}
      {s.clash && <aside className="now1" style={hue()} role="alert"><div><b>This hotel has two copies</b><p className="mute">Another device saved newer data. Your work on this device is not in the cloud yet.</p></div><Bar><Btn kind="main" onClick={() => set({ choose: true })}>Choose a copy</Btn></Bar></aside>}
      <StoryBar /><div className="page" key={cur}><Safe key={["desk", "missions"].includes(cur) ? cur : cur + s.arg}>{p && Sc ? <><div className="phead"><span className="tile"><Icon n={p.mod} size={26} /></span><div><h1>{p.name}</h1><p className="mute">{p.id}, {TYPES[p.type]!.toLowerCase()}</p></div><Btn aria-pressed={guide} title="Guide (H)" onClick={() => set({ guide: !guide })}><BookOpen {...I} />Guide</Btn></div>{goal && <p className="goal" style={hue()}><Target {...I} /><span><b>{task(goal.id)!.t(goal.p, db)}</b> <span className="mute">{task(goal.id)!.how}</span></span></p>}{ok ? <Sc pid={cur} /> : <div className="pad"><p className="red">User {db.user} has no access to this program.</p><p className="mute">In a hotel, IT gives access in SAM01100 Menu Access. Change to a person of that department, or to ADMIN.</p><Bar><Btn onClick={() => set({ who: true })}>Change person</Btn></Bar></div>}</> : cur === "missions" ? <Learn tab={s.arg} /> : cur === "lab" ? <Lab /> : cur === "loyalty" ? <Loyalty tab={s.arg} /> : cur === "desk" ? <Desk /> : cur === "users" ? <Users /> : cur === "home" ? <Home /> : <p className="mute pad">This program is not in the guide.</p>}</Safe></div></main>
    {guide && p && <Guide key={cur} pid={cur} />}{s.find && <Palette />}<Toast /><AskHost /><PaperHost />{s.who && <People login={login} />}{s.settings && <SettingsBox />}{s.login && <LoginBox />}{s.choose && s.clash && <ClashModal />}<Keys /></div>;
}
