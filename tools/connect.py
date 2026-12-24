"""Connect the notes of notes.py with [[links]], so a person (Obsidian graph) and an agent can follow them.
usage: connect.py <guide folder>. Run it one time on fresh notes. Reads relations.txt and departments.txt."""
import collections, json, pathlib, re, sys
T = pathlib.Path(__file__).parent; G = pathlib.Path(sys.argv[1]); P = json.loads((T.parent / "source/programs.json").read_text())
FILE = {f.name[:8]: f for f in G.glob("*/*.md") if re.match(r"[A-Z]{3}\d{5} ", f.name)}; STEM = {c: f.stem for c, f in FILE.items()}
if len(STEM) != len(P): sys.exit(f"{len(STEM)} notes, {len(P)} programs")
if any("## Connections" in f.read_text() for f in FILE.values()): sys.exit("The notes have connections already. Run notes.py first.")
MOD = {f.parent.name[:2]: f.parent.name for f in FILE.values()}; idx = lambda m: f"[[00 {m} index|{MOD[m]}]]"
WRONG = {("DFT00100", "DFM00300")}  # the official text has the wrong code here: it means DFM00400
CODE = re.compile(r"\b([A-Z]{3}) ?(\d{5})\b")

# 1. relations: (kind, a, b) -> label
rel = {}
def many(s):
    out = []
    for x in s.split():
        hit = [c for c in STEM if c.startswith(x[:-1])] if x.endswith("*") else [x] if x in STEM else []
        if not hit: sys.exit(f"relations.txt: {x} is not a program")
        out += hit
    return out
for line in (T / "relations.txt").read_text().splitlines():
    if not line or line.startswith("#"): continue
    a, k, rest = line.split(" ", 2); b, _, label = rest.partition(" : "); a = many(a)[0]
    for c in many(b):
        if c == a: sys.exit(f"relations.txt: {a} points to itself")
        rel.setdefault((k, a, c), label)
guide = set()
for p in P:
    for t in [p["desc"]] + [x for s in p["secs"] for x in [s["title"]] + [x for r in s["rows"] for c in r for x in c if isinstance(x, str)]]:
        guide |= {(p["id"], c) for m in CODE.finditer(t) if (c := m[1] + m[2]) in STEM and c != p["id"] and (p["id"], c) not in WRONG}
known = {frozenset(x[1:]) for x in rel}
for a, b in sorted(guide):
    if frozenset((a, b)) in known: continue
    ka, kb = a[2], b[2]
    if (b, a) in guide and ka == kb: k = "~"; a, b = min(a, b), max(a, b)
    elif kb == "M": k = "+"
    elif ka == "M": a, b, k = b, a, "+"
    elif ka in "RI": a, b, k = b, a, "<"
    else: k = "~"
    rel.setdefault((k, a, b), "")
official = {frozenset(x) for x in guide}

# 2. departments
D = [[x.strip() for x in l.split("|")] for l in (T / "departments.txt").read_text().splitlines() if l and l[0] != "#"]
dep = lambda n: f"[[{n} department]]"; NAMES = {d[0] for d in D}; of = collections.defaultdict(list)
for d in D:
    for c in STEM:
        if c[:2] in d[1].split() or c in many(d[3]): of[c].append(d[0])

# 3. one section in each note
OUT = {">": "Next", "+": "Uses the setup of", "<": "See the result in", "!": "To correct or cancel", "=": "Same kind of work", "~": "Works together with"}
IN = {">": "Before", "+": "Is setup for", "<": "Shows the data of", "!": "Corrects or cancels", "=": "Same kind of work", "~": "Works together with"}
ORDER = ["Before", "Next", "To correct or cancel", "Corrects or cancels", "Same kind of work", "Works together with", "Uses the setup of", "Is setup for", "Shows the data of", "See the result in"]
con = collections.defaultdict(lambda: collections.defaultdict(dict))
for (k, a, b), label in rel.items():
    con[a][OUT[k]].setdefault(b, label); con[b][IN[k]].setdefault(a, label)
alone = sorted(set(STEM) - set(con))
if alone: sys.exit(f"{len(alone)} programs have no connection: {' '.join(alone)}")
def section(c):
    L = ["## Connections", "", f"- Department: {', '.join(dep(d) for d in of[c])}. Module: {idx(c[:2])}"]
    for k in ORDER:
        if con[c][k]: L.append(f"- {k}: " + "; ".join(f"[[{STEM[b]}]]" + (f" ({l})" if l else "") + ("*" if frozenset((b, c)) in official else "") for b, l in sorted(con[c][k].items())))
    return "\n".join(L + ["- `*` = the official text names it. No mark = our map (inference).", "", ""])
def inline(s, me=""):
    """`HTM00500 - Do Not Change Setup` in the text becomes one link"""
    def one(m):
        c = m[1] + m[2]
        if c not in STEM or c == me or (me, c) in WRONG: return m[0]
        w = STEM[c][9:].split(); names = "|".join(re.escape(" ".join(w[i:])) for i in range(max(1, len(w) - 1)))  # the full name, or the last words of it
        rest = re.match(rf"`?(?: program)?\s*[-–]?\s*(?:{names})(?!\w)", s[m.end():], re.I)
        cut.append((m.start() - (s[m.start() - 1:m.start()] == "`"), m.end() + (rest.end() if rest else s[m.end():m.end() + 1] == "`"), f"[[{STEM[c]}]]")); return m[0]
    cut = []; CODE.sub(one, s)
    for a, b, t in reversed(cut): s = s[:a] + t + s[b:]
    return s
md = lambda s: re.sub(r"(\| )?\[([^\]]+)\]\(<(?:[^>]*/)?([^>/]+)\.md>\)", lambda m: (m[1] or "") + (f"[[{m[3]}]]" if m[2] == m[3] else f"[[{m[3]}{chr(92) if m[1] else ''}|{m[2]}]]"), s)
for c, f in FILE.items():
    head, _, body = f.read_text().partition("\n## "); lines = head.split("\n")
    body = "\n".join(l if "Screen text:" in l else inline(l, c) for l in body.split("\n"))
    f.write_text("\n".join(lines[:3] + [inline(l, c) for l in lines[3:]]).rstrip() + "\n\n" + section(c) + ("## " + body if body else ""))
for f in [*G.glob("*/00 * index.md"), G / "All programs.md", G / "START HERE.md"]: f.write_text(md(f.read_text()))
flows = [l if l.startswith("#") else inline(l) for l in (T / "flows.md").read_text().split("\n")]; (G / "Main flows.md").write_text("\n".join(flows))

# 4. department notes and the map
people = lambda s: "\n".join("- " + (dep(n) if n in NAMES else n) + f": {w}" for n, w in (x.strip().split(": ", 1) for x in s.split(";")))
(G / "Departments").mkdir(exist_ok=True)
for n, mods, what, day, src, to in D:
    (G / "Departments" / f"{n} department.md").write_text(f"""# {n} department

{what} This page is our map (inference). The rights in your hotel can be different.

- Map: [[Connections]]. Steps: [[Main flows]]
- Modules: {', '.join(idx(m) for m in mods.split() if m in MOD) or 'no own module'}

## Programs of a normal day

""" + "\n".join(f"- [[{STEM[c]}]]" for c in many(day)) + f"\n\n## Gets work from\n\n{people(src)}\n\n## Gives work to\n\n{people(to)}\n")
cross = collections.defaultdict(list)
for (k, a, b), label in rel.items():
    if k == ">" and a[:2] != b[:2]: cross[a[:2], b[:2]].append(f"- [[{STEM[a]}]] -> [[{STEM[b]}]]" + (f": {label}" if label else ""))
MAP = (T / "map.md").read_text().replace("{{DEPARTMENTS}}", "\n".join(f"| {dep(n)} | {', '.join(f'[[00 {m} index{chr(92)}|{MOD[m]}]]' for m in mods.split() if m in MOD) or '-'} | {what} |" for n, mods, what, *_ in D))
MAP = MAP.replace("{{LINKS}}", "\n\n".join(f"### {MOD[a]} -> {MOD[b]}\n\n" + "\n".join(x) for (a, b), x in sorted(cross.items(), key=lambda x: list(MOD).index(x[0][0]))))
(G / "Connections.md").write_text(MAP)

# 5. check: every link opens a note
stems = collections.Counter(f.stem for f in G.rglob("*.md")); n = 0
for f in G.rglob("*.md"):
    for x in re.findall(r"\[\[([^\]|\\]+)", re.sub(r"`[^`\n]*`", "", f.read_text())):
        n += 1
        if stems[x] != 1: sys.exit(f"{f}: [[{x}]] opens {stems[x]} notes")
print(len(FILE), "notes,", n, "links, 0 broken,", len(rel), "connections,", sum(frozenset(x[1:]) in official for x in rel), "of them named in the official text")
