// Learn, Main flows: the short map of tools/flows.md. The same file makes the notes of the guide.
import { Fragment, type ReactNode } from "react";
import text from "../../tools/flows.md?raw";
import { go, prog } from "./store";

const words = (x: string): ReactNode[] => x.split(/(`[^`]+`)/).map((w, i) => { const c = w.startsWith("`") ? w.slice(1, -1) : "", p = c && prog(c); return p ? <button key={i} type="button" className="link" title={p.name} onClick={() => go(c)}>{c}</button> : <Fragment key={i}>{c || w}</Fragment>; });
const cells = (l: string) => l.split("|").slice(1, -1).map((x) => x.trim());
/** headings, numbered lists, tables and paragraphs: the only parts of the file */
const block = (b: string, i: number) => {
  const L = b.split("\n");
  if (/^\d+\. /.test(b)) return <ol key={i}>{L.map((l) => <li key={l}>{words(l.replace(/^\d+\. /, ""))}</li>)}</ol>;
  if (b.startsWith("|")) return <div key={i} className="scroll"><table><thead><tr>{cells(L[0]!).map((c) => <th key={c}>{c}</th>)}</tr></thead><tbody>{L.slice(2).map((l) => <tr key={l}>{cells(l).map((c, j) => <td key={j}>{words(c)}</td>)}</tr>)}</tbody></table></div>;
  return L.map((l) => <p key={l}>{words(l)}</p>);
};
export function MainFlows() {
  return <div className="flows"><p>This is our reading of the program pages, not a text of Realta. Lines with "(inference)" join several pages, so check them with your supervisor.</p>
    {text.split(/^## /m).slice(1).map((s) => { const n = s.indexOf("\n"); return <section key={s.slice(0, n)}><h2>{s.slice(0, n).replace(/^\d+\. /, "")}</h2>{s.slice(n).trim().split(/\n\n+/).map(block)}</section>; })}</div>;
}
