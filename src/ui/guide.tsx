// Official guide text and pictures for one program. Pictures of one program are packed in one file.
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Btn } from "./kit";
import { NeedLogin } from "./account";
import { prog, set, useS } from "./store";
type Cell = string | [number, number, number, number, string, string?];
interface G { url: string; secs: { t: string; r: Cell[][][] }[] }
const inline = (t: string) => t.split("[tick]").flatMap((x, i) => (i ? [<b key={i}>[x]</b>, x] : [x]));
export function Guide({ pid }: { pid: string }) {
  const [g, setG] = useState<G | null>(null), [img, setImg] = useState<Map<number, string>>(new Map()), [err, setErr] = useState(""), [zoom, setZoom] = useState(""), on1 = !!useS().me;
  useEffect(() => { let on = true; const urls: string[] = []; setG(null); setErr(""); setImg(new Map()); if (!on1) return;
    (async () => { const j = (await (await fetch(`/guide/${pid}.json`)).json()) as G; if (!on) return; setG(j); const buf = await (await fetch(`/guide/${pid}.bin`)).arrayBuffer(); if (!on) return; const m = new Map<number, string>(); for (const s of j.secs) for (const r of s.r) for (const c of r) for (const x of c) if (typeof x !== "string" && !m.has(x[0])) { const u = URL.createObjectURL(new Blob([buf.slice(x[0], x[0] + x[1])], { type: `image/${x[4]}` })); urls.push(u); m.set(x[0], u); } setImg(m); })().catch(() => on && setErr("Guide could not load. Check the internet connection."));
    return () => { on = false; urls.forEach((u) => URL.revokeObjectURL(u)); }; }, [pid, on1]);
  const p = prog(pid);
  return <aside className="guide" aria-label="Guide"><header><h2>Guide</h2><Btn kind="bare" aria-label="Close guide" onClick={() => set({ guide: false })}><X size={18} strokeWidth={1.5} /></Btn></header><div className="gbody"><p>{p?.desc}</p>{!on1 && <NeedLogin what="The guide text and pictures belong to Realta. Log in to read them." />}{err && <p className="red">{err}</p>}
    {g?.secs.map((s, i) => <details key={i} open={i < 2}><summary>{s.t || "Overview"}</summary>{s.r.map((r, j) => <div key={j} className={r.length > 1 ? "grow" : ""}>{r.map((c, k) => <div key={k}>{c.map((x, n) => (typeof x === "string" ? <p key={n}>{inline(x)}</p> : <button key={n} type="button" className="shot" aria-label={x[5] ? `Zoom picture: ${x[5].slice(0, 80)}` : "Zoom picture"} onClick={() => setZoom(img.get(x[0]) ?? "")}><img alt={x[5] ?? ""} src={img.get(x[0])} width={x[2]} height={x[3]} loading="lazy" /></button>))}</div>)}</div>)}</details>)}
    {g && <p><a href={g.url} target="_blank" rel="noreferrer">Open the original page</a></p>}</div>{zoom && <button type="button" className="zoom" aria-label="Close picture" onClick={() => setZoom("")}><img src={zoom} alt="" /></button>}</aside>;
}
