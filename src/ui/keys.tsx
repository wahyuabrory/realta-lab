// Keyboard control. It reads the page, not each screen, so every program gets the same keys.
import { useEffect, useRef, useState } from "react";
import { Modal } from "./kit";
import { closeTab, get, go, isDark, set, setTheme, toggleMenu, useS } from "./store";

export const KEYS: [string, [string, string][]][] = [
  ["Anywhere", [["Ctrl K  or  /", "Find a program"], ["F", "Show a letter on each button, then press that letter"], ["?", "Show this list"], ["G then H", "Home"], ["G then A", "Desk: approvals and messages"], ["G then L", "Learn"], ["G then I", "IT lab"], ["G then P", "Program list"], ["U", "Work as another person"], ["D", "Light or dark theme"], [",", "Settings: hotel and colors"]]],
  ["Open programs", [["1 to 9", "Go to open program 1 to 9"], ["[  and  ]", "Previous and next open program"], ["X", "Close this program"], ["H", "Open or close the guide"], ["\u2190  and  \u2192", "Move between tabs on the page"]]],
  ["Tables and lists", [["T", "Go to the table"], ["\u2191  and  \u2193", "Move between rows"], ["Home  and  End", "First and last row"], ["Enter", "Choose the row"], ["Shift F", "Search in the table"]]],
  ["Buttons", [["N", "New or Add"], ["E", "Edit"], ["P", "Print"], ["Ctrl S", "Main button: save, process or next"]]],
  ["Forms, same as Rhapsody", [["Enter  or  Tab", "Next field. Enter on the last field saves"], ["Shift Tab", "Previous field"], ["F4", "Open the list for this field"], ["Esc", "Close without saving"]]]];

const scope = () => [...document.querySelectorAll<HTMLElement>("dialog[open]")].at(-1) ?? document.querySelector<HTMLElement>(".sheet") ?? document.querySelector<HTMLElement>(".app")!;
const usable = (e: HTMLElement) => !(e as HTMLButtonElement).disabled && !e.closest("[inert]") && e.checkVisibility({ visibilityProperty: true });
const all = (root: ParentNode, q: string) => [...root.querySelectorAll<HTMLElement>(q)].filter(usable);
const typing = (e: EventTarget | null) => e instanceof Element && e.matches("textarea, select, input:not([type=checkbox], [type=radio])");
const focus = (e?: HTMLElement | null) => { if (!e) return false; e.focus({ focusVisible: true } as FocusOptions); e.scrollIntoView({ block: "nearest", inline: "nearest" }); return true; };
const FIELD = ".field input:not(:disabled), .field select:not(:disabled), .field textarea:not(:disabled), .check input:not(:disabled)";
const LISTS = ".rack, .tables, .menu, .quick, .tree, .pick, .rail, .stats, .floors, .quiz ol, .bar, .opentabs, .orders, .tasks, .duty, .people";
const named = (re: RegExp) => all(scope(), ".btn").find((b) => re.test(b.textContent!.trim()));

/** the nearest control in the direction of the arrow */
function step(from: HTMLElement, box: Element, key: string) {
  const a = from.getBoundingClientRect(), x = a.left + a.width / 2, y = a.top + a.height / 2, side = key === "ArrowLeft" || key === "ArrowRight", dir = key === "ArrowRight" || key === "ArrowDown" ? 1 : -1; let best: HTMLElement | null = null, min = Infinity;
  for (const e of all(box, "button, a, input")) { if (e === from) continue; const r = e.getBoundingClientRect(), dx = r.left + r.width / 2 - x, dy = r.top + r.height / 2 - y, on = (side ? dx : dy) * dir; if (on < 4 || (side && Math.abs(dy) > a.height / 2)) continue; const d = on + Math.abs(side ? dy : dx) * 3; if (d < min) { min = d; best = e; } }
  return focus(best);
}
function rows(tr: HTMLElement, key: string) { const L = [...tr.parentElement!.children] as HTMLElement[], i = L.indexOf(tr), n = key === "Home" ? 0 : key === "End" ? L.length - 1 : i + ({ ArrowDown: 1, ArrowUp: -1, PageDown: 10, PageUp: -10 }[key] ?? 0); return focus(L[Math.max(0, Math.min(L.length - 1, n))]); }
const table = () => focus(document.querySelector<HTMLElement>("main tr.tap.on") ?? document.querySelector<HTMLElement>("main tr.tap"));

const ABC = "ASDFGHJKLQWERTYUIOPZXCVBNM";
interface Hint { k: string; e: HTMLElement; x: number; y: number }
/** one letter for each visible control, from its own name when that letter is free */
function hints(): Hint[] {
  const s = scope(), L = all(s, "button, a[href], input, select, textarea, summary").filter((e) => { const r = e.getBoundingClientRect(); return !e.closest("thead, .tree, .opentabs") && r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && e.contains(document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)))); }).slice(0, 26 * 26);
  const used = new Set<string>(), two = L.length > 26;
  return L.map((e, i) => { let k = ""; if (two) k = ABC[Math.floor(i / 26)]! + ABC[i % 26]!; else { const w = `${e.getAttribute("aria-label") ?? e.textContent ?? ""}`.toUpperCase().replace(/[^A-Z]/g, "") + ABC; k = [...w].find((c) => !used.has(c))!; used.add(k); } const r = e.getBoundingClientRect(); return { k, e, x: Math.max(0, Math.min(innerWidth - 28, r.left - 4)), y: Math.max(0, r.top - 8) }; });
}

export function Keys() {
  const { keys: help } = useS(), [H, setH] = useState<Hint[]>([]), [typed, setTyped] = useState(""), pop = useRef<HTMLDivElement>(null), now = useRef({ H, typed, g: 0 });
  now.current.H = H; now.current.typed = typed;
  useEffect(() => { if (H.length) pop.current?.showPopover(); }, [H]);
  useEffect(() => { if (!H.length) return; const off = () => setH([]); addEventListener("pointerdown", off); addEventListener("scroll", off, true); addEventListener("resize", off); return () => { removeEventListener("pointerdown", off); removeEventListener("scroll", off, true); removeEventListener("resize", off); }; }, [H]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.isComposing) return; const t = e.target instanceof HTMLElement ? e.target : document.body, s = get(), n = now.current, top = scope(), page = top.matches(".app"), mod = e.ctrlKey || e.metaKey, stop = () => { e.preventDefault(); e.stopPropagation(); };
      if (n.H.length) { // letters are on the screen: the next key chooses one
        if (["Shift", "Control", "Alt", "Meta"].includes(e.key)) return; stop(); const k = n.typed + e.key.toUpperCase(), hit = n.H.find((h) => h.k === k); if (hit) { setH([]); hit.e.focus(); if (!typing(hit.e)) hit.e.click(); } else if (n.H.some((h) => h.k.startsWith(k))) setTyped(k); else setH([]); return; }
      if (mod && e.key.toLowerCase() === "k") { stop(); if (page) set({ find: true }); return; }
      if (mod && (e.key.toLowerCase() === "s" || e.key === "Enter")) { stop(); all(top, ".btn.main").at(-1)?.click(); return; }
      if (mod || e.metaKey) return;
      if ((e.key === "F4" || (e.altKey && e.key === "ArrowDown")) && t.closest(".look")) { stop(); t.closest(".look")!.querySelector<HTMLElement>(".btn")?.click(); return; }
      if (e.altKey) return;
      if (e.key === "Enter" && t.matches(FIELD) && !t.matches("textarea") && !t.closest(".find") && t.closest("form, .fields")) { // Rhapsody: Enter goes to the next field and saves on the last one
        const L = all(t.closest("form") ?? t.closest(".fields")!, FIELD), nx = L[L.indexOf(t) + 1]; if (nx) { stop(); focus(nx); if (nx instanceof HTMLInputElement && ["text", "number", "password"].includes(nx.type)) nx.select(); } else if (!t.closest("form")) { stop(); focus(all(top, ".btn.main").at(-1)); } return; }
      if (e.key === "Escape") { const z = document.querySelector<HTMLElement>(".zoom"); if (z && page) { stop(); z.click(); return; } if (!page && !top.matches("dialog")) { stop(); top.querySelector<HTMLElement>("[data-close]")?.click(); } else if (page && typing(t)) t.blur(); else if (page && s.menu && innerWidth < 1100) toggleMenu(); else if (page && s.guide) set({ guide: false }); return; }
      if (e.key.startsWith("Arrow") || ["Home", "End", "PageUp", "PageDown"].includes(e.key)) {
        const tr = t.closest<HTMLElement>("tr[tabindex]"), tab = t.closest<HTMLElement>("[role=tab]"), box = t.closest(LISTS), pick = t.matches("input") && t.closest("dialog")?.querySelector(".pick button");
        if (tr && t === tr) { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") { stop(); rows(tr, e.key); } }
        else if (tab) { const L = all(tab.parentElement!, "[role=tab]"), i = L.indexOf(tab), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key], nx = d ? L[(i + d + L.length) % L.length] : e.key === "ArrowDown" ? undefined : null; if (nx) { stop(); nx.click(); focus(nx); } else if (nx === undefined) { stop(); table(); } }
        else if (pick && e.key === "ArrowDown") { stop(); focus(pick as HTMLElement); }
        else if (box && !typing(t) && e.key.startsWith("Arrow")) { stop(); if (!step(t, box, e.key) && e.key === "ArrowUp" && box.matches(".pick")) focus(box.closest("dialog")?.querySelector("input")); else if (e.key === "ArrowDown" && document.activeElement === t && box.matches(".bar")) table(); }
        else if (page && e.key === "ArrowDown" && (t === document.body || t.matches("main"))) { if (table() || focus(document.querySelector<HTMLElement>("main :is(.tasks, .rack, .tables, .skills, .stories, .quick) button"))) stop(); }
        return; }
      if (typing(t)) return;
      if (e.key === "Enter") { if (!page && !t.closest("button, a, summary, tr, input")) { stop(); all(top, ".btn.main").at(-1)?.click(); } return; }
      const k = e.key.toLowerCase(), done = (f: unknown) => { if (f) stop(); };
      if (e.key === "?") { stop(); set({ keys: !s.keys }); return; }
      if (k === "f" && !e.shiftKey) { stop(); setTyped(""); setH(hints()); return; }
      if (e.repeat || (!page && (k !== "p" || top.matches("dialog")))) return;
      if (n.g > Date.now()) { n.g = 0; const to = ({ h: "home", a: "desk", l: "missions", i: "lab" } as Record<string, string>)[k]; if (to) { stop(); go(to); return; } if (k === "p") { stop(); toggleMenu(); if (!s.menu) requestAnimationFrame(() => focus(document.querySelector<HTMLElement>(".tree [aria-current]") ?? document.querySelector<HTMLElement>(".tree button"))); return; } }
      if (/^[1-9]$/.test(k) && !document.querySelector(".quiz")) { const id = s.tabs[Number(k) - 1]; if (id) { stop(); go(id); } }
      else if (k === "[" || k === "]") { if (s.tabs.length) { stop(); const i = s.tabs.indexOf(s.cur); go(s.tabs[i < 0 ? 0 : (i + (k === "]" ? 1 : -1) + s.tabs.length) % s.tabs.length]!); } }
      else if (k === "/") { stop(); set({ find: true }); }
      else if (k === "g") { stop(); n.g = Date.now() + 1500; }
      else if (k === "x") { if (s.tabs.includes(s.cur)) { stop(); closeTab(s.cur); } }
      else if (k === "h") { if (s.tabs.includes(s.cur)) { stop(); set({ guide: !s.guide }); } }
      else if (k === "u") { stop(); set({ who: true }); }
      else if (k === "d") { stop(); setTheme(isDark() ? "light" : "dark"); }
      else if (k === ",") { stop(); set({ settings: true }); }
      else if (k === "t") done(table());
      else if (k === "f") { const b = document.querySelector<HTMLElement>("main .gridbar input"); if (b) { stop(); focus(b); } }
      else { const re = ({ n: /^(new|add)\b/i, e: /^(edit|modify|revise|change)\b/i, p: /^print\b/i } as Record<string, RegExp>)[k], b = re && named(re); if (b) { stop(); b.focus(); b.click(); } }
    };
    addEventListener("keydown", down, true); return () => removeEventListener("keydown", down, true);
  }, []);
  return <>{H.length > 0 && <div ref={pop} popover="manual" className="hints" aria-hidden="true">{H.filter((h) => h.k.startsWith(typed)).map((h) => <kbd key={h.k} style={{ left: h.x, top: h.y }}>{h.k}</kbd>)}</div>}
    {help && <Modal title="Keyboard shortcuts" wide onClose={() => set({ keys: false })}><div className="keys">{KEYS.map(([n, L]) => <section key={n}><h3>{n}</h3><dl>{L.map(([k, d]) => <div key={k}><dt>{k.split("  ").map((x) => (["or", "and"].includes(x) ? ` ${x} ` : x.split(" ").map((y) => (["to", "then"].includes(y) ? ` ${y} ` : <kbd key={y}>{y}</kbd>))))}</dt><dd>{d}</dd></div>)}</dl></section>)}</div></Modal>}</>;
}
