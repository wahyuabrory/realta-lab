"""Write the official guide as Markdown: one file per program, one index per module, and one index for all."""
import json, pathlib, re, sys, collections, shutil
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from ocrtext import clean, load
ROOT = pathlib.Path(__file__).parent.parent; OUT = pathlib.Path(sys.argv[1])
BASE = "https://rhapsody.cloud.co.id/LIVE/RHAPSODY_HELP/en/"; LAB = sys.argv[2] if len(sys.argv) > 2 else ""
MODS = dict(HT="Front Office", HS="Hospitality", CS="Cashier", HK="Housekeeping", PS="Point of Sales", BQ="Banquet", SM="Sales and Marketing", NA="Night Audit", IA="Income Audit", GL="General Ledger", AP="Accounts Payable", AR="Accounts Receivable", CB="Cash and Bank", FA="Fixed Asset", PJ="Purchasing", IC="Inventory", RC="Recipe Costing", GS="General Setup", SA="System Administrator", DF="Daily Flash", DR="Driving Range", GF="Golf", MB="Membership")
TYPES = dict(M="Maintenance", T="Transaction", I="Inquiry", B="Batch", R="Report")
ocr = load(); P = json.loads((ROOT / "source/programs.json").read_text()); NAME = {p["id"]: p["name"] for p in P}
SIZE = {}
for f in (ROOT / "source/pack").glob("*.json"):
    for h, x in json.loads(f.read_text()).items(): SIZE[h] = (x[2], x[3])
def one(s): return clean(s)
safe = lambda s: re.sub(r"[^\w &().-]", " ", s).strip()
def fname(p): return f"{p['id']} {one(safe(p['name']))}.md"
folder = lambda m: f"{m} {MODS[m]}"
def pic(h, seen, cap=700):
    """Text of one picture. A picture that was already shown in the same note is only named."""
    if not h or h not in SIZE: return "(picture is missing on the official site)"
    t = [one(x) for x in ocr.get(h, []) if one(x)]
    if not t: return ""
    w, hh = SIZE.get(h, (0, 0)); big = w > 330 and hh > 120
    if h in seen: return "same screen as above" if big else " / ".join(t)[:120]
    seen.add(h); s = " / ".join(t); return s[:cap] + (" ..." if len(s) > cap else "")
def label(h): t = ocr.get(h, []); return one(t[0].split(" | ")[0]).strip(" :.") if t else ""
def sample(h): t = " ".join(ocr.get(h, [])).split(" | "); return one(" ".join(t[1:]))[:60] if len(t) > 1 else ""
strs = lambda c: [one(x).replace("[tick]", "(tick)") for x in c if isinstance(x, str) and one(x)]
imgs = lambda c: [x["i"] for x in c if isinstance(x, dict) and "i" in x]
def note(p):
    L = [f"# {p['id']} {p['name']}", "", f"Module: {p['mod']} {MODS[p['mod']]} | Type: {TYPES[p['type']]} | [Official page with pictures]({BASE}{p['url']})" + (f" | [Practice in Realta Lab]({LAB}/#/{p['id']})" if LAB else ""), "", one(p["desc"]), ""]
    seen = set()
    for s in p["secs"]:
        T = one(re.sub(r"^\d+\s*\.\s*", "", s["title"])); rows = s["rows"]
        if re.match(r"(Process|Proses)", T):
            name = one(re.sub(r"^(Process|Proses)\s*(Process)?", "", T)).strip(' "“”'); L += [f"## How to: {name}", ""]; n = 0
            for r in rows:
                txt = [x for c in r for x in strs(c)]
                if txt and (txt[0].lower().startswith("the steps") or txt == ["Picture"]): continue
                pics = [x for x in (pic(h, seen) for c in r for h in imgs(c)) if x]
                if not txt and not pics: continue
                if txt or not n: n += 1; L.append(f"{n}. {txt[0] if txt else 'See the screen.'}"); L += [f"   - {x}" for x in txt[1:]]; L += [f"   - Screen text: {x}" for x in pics]
                else: L += [f"   - Screen text: {x}" for x in pics]
            L.append("")
        elif T.startswith("Field") or re.match(r"(\w+ )?Button", T):
            L += [f"## {T}", ""]
            for r in rows:
                hs = [h for c in r[:1] for h in imgs(c)]; txt = [x for c in r for x in strs(c)]
                if not hs and not txt: continue
                miss = hs and (not hs[0] or hs[0] not in SIZE)
                nm = "(picture is missing on the official site)" if miss else (label(hs[0]) if hs else ""); sm = "" if miss else (sample(hs[0]) if hs and T.startswith("Field") else "")
                L.append(f"- **{nm or 'Picture without text'}**" + (f" (example: {sm})" if sm else "") + (": " + " ".join(txt) if txt else ""))
            L.append("")
        else:
            L += [f"## {T or 'Overview'}", ""]
            for r in rows:
                for c in r:
                    L += [f"- {x}" for x in strs(c)]; L += [f"- Screen text: {x}" for x in (pic(h, seen, 1500) for h in imgs(c)) if x]
            L.append("")
    return "\n".join(L).rstrip() + "\n"
if OUT.exists() and any(OUT.iterdir()) and not (OUT / "All programs.md").exists(): sys.exit(f"{OUT} has other files. Choose an empty folder.")
OUT.mkdir(parents=True, exist_ok=True); size = 0; mods = collections.defaultdict(list)
for p in P:
    d = OUT / folder(p["mod"]); d.mkdir(exist_ok=True); t = note(p); (d / fname(p)).write_text(t); size += len(t.encode()); mods[p["mod"]].append(p)
short = lambda p: one(p["desc"]).split(". ")[0].rstrip(".")[:170]
A = ["# All programs", "", f"{len(P)} programs in {len(mods)} modules. Search this file by code, name, or a word from the description, then open the program note.", ""]
for m in MODS:
    I = [f"# {m} {MODS[m]}", ""]; A += [f"## {m} {MODS[m]}", ""]
    for t, tn in TYPES.items():
        q = [p for p in mods[m] if p["type"] == t]
        if not q: continue
        I += [f"## {tn}", ""]
        for p in q:
            I.append(f"- [{p['id']} {p['name']}](<{fname(p)}>): {short(p)}"); A.append(f"- [{p['id']} {p['name']}](<{folder(m)}/{fname(p)}>) ({tn}): {short(p)}")
        I.append("")
    A.append(""); (OUT / folder(m) / f"00 {m} index.md").write_text("\n".join(I))
(OUT / "All programs.md").write_text("\n".join(A)); print(len(P), "notes", round(size / 1e6, 1), "MB")
START = f"""# START HERE: Realta Rhapsody guide

This folder is the full official Rhapsody help site as text. It has {len(P)} programs in {len(mods)} modules, and the text inside {sum(1 for h in ocr if ocr[h])} pictures.

- Find a program: open [All programs](<All programs.md>) and search a code or a word.
- See how modules, departments and programs connect: open [Connections](<Connections.md>).
- Follow a process step by step, or solve an IT problem: open [Main flows](<Main flows.md>).
- Read one program: open its note. It has the screen text, fields, buttons, and steps.
- See the original pictures: open the folder `PDF with pictures`. It has one PDF for each module, and the bookmarks of the PDF have the program codes.
- Read with links and a graph: open this folder as a vault in Obsidian. `[[name]]` is a link to another note.
- Practise with fake data: {LAB or 'Realta Lab'}

## Read a program code

`HTT01102` = module `HT` + type `T` + number. Types: `M` maintenance (setup data), `T` transaction, `I` inquiry (look only), `B` batch (process), `R` report.

## Modules

| Code | Module | Programs |
|---|---|---|
""" + "\n".join(f"| {m} | [{n}](<{folder(m)}/00 {m} index.md>) | {len(mods[m])} |" for m, n in MODS.items()) + f"""

## Limits

- Source: {BASE} (help version for Rhapsody). Your hotel can use a different version or setup. If a screen is different, trust the screen.
- Text from pictures was read by software. Small letters can be wrong, for example `O` and `0`. Open the official page link to see the picture.
- 13 picture references across 10 programs are missing on the official site.
- Sample e-mails, phone numbers, ID numbers, tax IDs and bank account numbers from the pictures are removed.
- UltraRemote has no page in this help site.

## For an agent

Search with `grep -ril "<word>" "Realta Guide"`. Read `Connections.md` first for a question about modules or departments, and `Main flows.md` for a process question. `[[X]]` opens the note `X.md`: find it with `find . -name "X.md"`. The "Connections" part at the top of a program note names the steps before and after, the setup, the correction and the reports, so follow those links before you search more. Say the program code in the answer.
"""
(OUT / "START HERE.md").write_text(START); (OUT / "Main flows.md").write_text((ROOT / "tools/flows.md").read_text())
