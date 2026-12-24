"""Read OCR results as {image hash: [text lines in reading order]}."""
import glob, json, pathlib, re
ROOT = pathlib.Path(__file__).parent.parent

def clean(s):
    s = s.replace("口", "[ ]")
    s = re.sub(r"[\u4e00-\u9fff\u3000-\u303f]+", "", s)
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"[\w.+-]*\(?@[\w.-]+\.\w+", "(e-mail)", s)
    s = re.sub(r"(?i)(password \| )(?=\S*[A-Z]*\d)[A-Z0-9]{5,}\b|(?<=Password \| )RGCRSV", "Password | (hidden)", s)
    s = re.sub(r"(?i)((?:KTP|NIK)\s*\|\s*)\d{10,}", r"\1(id number)", s)
    s = re.sub(r"(?i)((?:NPWP|PKP\s*Number|Tax\s*Register\s*ID)\s*\|\s*)\d[\d.\-]{4,}", r"\1(tax id)", s)
    s = re.sub(r"(?i)(BCA\s+IDR\s+)\d{3}-\d{3}-\d{4}", r"\1(account)", s)
    s = re.sub(r"(?<![\d,-])(?:\+62|08)[\d -]{6,}\d?", "(phone)", s)
    s = re.sub(r"(?:\|\s*){2,}", "| ", s)
    return re.sub(r"\s+", " ", s).strip()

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
            lines = [clean(" | ".join(y[4].strip() for y in sorted(g, key=lambda y: y[0]))) for g in rows]
            out[r["h"]] = [l for l in lines if l and l != "|"]
    return out
