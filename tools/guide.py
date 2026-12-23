"""Write public/guide/<ID>.json: guide text, picture positions inside <ID>.bin, and text read from pictures."""
import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from ocrtext import load
ROOT = pathlib.Path(__file__).parent.parent
BASE = "https://rhapsody.cloud.co.id/LIVE/RHAPSODY_HELP/en/"
ocr = load(); n = miss = 0
for p in json.loads((ROOT / "source/programs.json").read_text()):
    pack = json.loads((ROOT / f"source/pack/{p['id']}.json").read_text())
    def cell(x):
        global miss
        if isinstance(x, str): return x
        if x["i"] not in pack: miss += 1; return "(picture is missing on the official site)"
        t = " ".join(ocr.get(x["i"], []))[:300]
        return [*pack[x["i"]], *([t] if t else [])]
    secs = [{"t": s["title"], "r": [[[cell(x) for x in c] for c in r] for r in s["rows"]]} for s in p["secs"]]
    (ROOT / f"public/guide/{p['id']}.json").write_text(json.dumps({"url": BASE + p["url"], "secs": secs}, ensure_ascii=False, separators=(",", ":"))); n += 1
print(n, "guides,", miss, "missing pictures,", len(ocr), "pictures with text")
