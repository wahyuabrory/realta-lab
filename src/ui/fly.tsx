// The programs of one module: inside the sidebar after a click, or in a panel beside it while the mouse is on the module.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as Move } from "react";
import { Icon } from "./icons";
import { go, MODS, TYPES, type Prog } from "./store";

export const Programs = ({ list, cur, onGo }: { list: Prog[]; cur: string; onGo?: () => void }) => <>{Object.entries(TYPES).map(([t, tn]) => { const P = list.filter((p) => p.type === t); return P.length > 0 && <div key={t} className="kind"><h4>{tn}</h4><ul>{P.map((p) => <li key={p.id}><button type="button" aria-current={cur === p.id ? "page" : undefined} title={p.desc} onClick={() => { onGo?.(); go(p.id); }}><span>{p.name}</span><span className="code">{p.id}</span></button></li>)}</ul></div>; })}</>;

interface P { x: number; y: number }
const OPEN = 90, REST = 220, PAST = 120; // ms before the first panel opens, ms without movement that end the way to the panel, and ms that a mouse position counts
const turn = (a: P, b: P, c: P) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
/** is p inside the triangle a b c */
const inside = (p: P, a: P, b: P, c: P) => { const x = turn(a, b, p), y = turn(b, c, p), z = turn(c, a, p); return !((x < 0 || y < 0 || z < 0) && (x > 0 || y > 0 || z > 0)); };

/** Which module has the panel. Triangle rule: while the mouse moves toward the panel, the modules that it crosses do not open.
 *  The triangle goes from an earlier mouse position to the two near corners of the panel. */
export function useFly() {
  const [fly, setFly] = useState<{ m: string; at: DOMRect } | null>(null), box = useRef<HTMLDivElement>(null), way = useRef<(P & { t: number })[]>([]), t = useRef(0), next = useRef<HTMLElement | null>(null);
  const stop = () => clearTimeout(t.current), close = () => { stop(); setFly(null); }, take = () => { stop(); const e = next.current; setFly(e?.isConnected ? { m: e.dataset.fly!, at: e.getBoundingClientRect() } : null); };
  useEffect(() => stop, []);
  useEffect(() => { if (!fly) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") close(); }; addEventListener("keydown", k); addEventListener("resize", close); return () => { removeEventListener("keydown", k); removeEventListener("resize", close); }; }, [fly]);
  const move = (e: Move) => {
    if (e.pointerType !== "mouse") return;
    const p = { x: e.clientX, y: e.clientY, t: performance.now() }, from = way.current.find((x) => p.t - x.t < PAST) ?? way.current.at(-1) ?? p, r = box.current?.getBoundingClientRect(); way.current = [...way.current.filter((x) => p.t - x.t < PAST), p];
    next.current = (e.target as Element).closest<HTMLElement>("[data-fly]"); stop();
    if (next.current?.dataset.fly === fly?.m) return;
    if (!fly) { t.current = window.setTimeout(take, OPEN); return; }
    /* a heading between two modules does not close the panel at once */ if (!next.current || r && inside(p, from, { x: r.left, y: r.top - 8 }, { x: r.left, y: r.bottom + 8 })) t.current = window.setTimeout(take, REST); else take();
  };
  const leave = (e: Move) => { if (e.pointerType !== "mouse") return; way.current = []; next.current = null; stop(); t.current = window.setTimeout(take, REST); };
  return { fly, box, close, side: { onPointerMove: move, onPointerLeave: leave, onClick: close }, panel: { onPointerEnter: stop, onPointerLeave: leave } };
}

export function Fly({ f, list, cur, style }: { f: ReturnType<typeof useFly>; list: Prog[]; cur: string; style?: CSSProperties }) {
  const { fly, box } = f, [top, setTop] = useState(0), m = fly?.m;
  /* the panel starts at its module, and moves up when it does not fit */ useLayoutEffect(() => { if (fly && box.current) { box.current.scrollTop = 0; setTop(Math.max(8, Math.min(fly.at.top - 8, innerHeight - box.current.offsetHeight - 8))); } }, [fly]);
  if (!fly || !m) return null; const P = list.filter((p) => p.mod === m), left = document.querySelector(".side")!.getBoundingClientRect().right;
  return <div ref={box} className="fly sub" role="group" aria-label={`Programs of ${MODS[m]}`} style={{ ...style, top, left, "--cols": P.length > 40 ? 3 : P.length > 12 ? 2 : 1 } as CSSProperties} {...f.panel}><h3><Icon n={m} />{MODS[m]}</h3><Programs list={P} cur={cur} onGo={f.close} /></div>;
}
