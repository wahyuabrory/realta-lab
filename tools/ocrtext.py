"""Read OCR results as {image hash: [text lines in reading order]}."""
import glob, json, pathlib
ROOT = pathlib.Path(__file__).parent.parent
def load(min_score=0.6):
    out = {}
    for f in glob.glob(str(ROOT / "source/ocr-*.jsonl")) + glob.glob(str(ROOT / "source/ocr/**/ocr-*.jsonl"), recursive=True):
        for line in open(f, encoding="utf-8"):
            try: r = json.loads(line)
            except ValueError: continue
            b = sorted((x for x in r["b"] if x[5] >= min_score and x[4].strip()), key=lambda x: x[1])
            rows = []
            for x in b:
                mid = (x[1] + x[3]) / 2
                if rows and rows[-1][0][1] <= mid <= rows[-1][0][3]: rows[-1].append(x)
                else: rows.append([x])
            out[r["h"]] = [" | ".join(y[4].strip() for y in sorted(g, key=lambda y: y[0])) for g in rows]
    return out
