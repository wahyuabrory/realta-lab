# programs.json (+ OCR when present) -> public/spec/<MOD>.json and src/gen/index.json
import json,re,os,glob,collections
P=json.load(open("source/programs.json")); IDS={p["id"]:p for p in P}
OCR={}
for f in glob.glob("source/ocr-*.jsonl")+glob.glob("source/ocr/**/ocr-*.jsonl",recursive=True):
    for l in open(f):
        try: d=json.loads(l); OCR[d["h"]]=d
        except ValueError: pass
Q="[\"“”]"
def strs(r): return [x for c in r for x in c if isinstance(x,str)]
def imgs(r): return [x["i"] for c in r for x in c if isinstance(x,dict) and x["i"]]
def clean(s): return re.sub(r"\s+"," ",s).strip(" .:,\"“”")
def fields_in(rows,defs):
    out=[];seen=set()
    for r in rows:
        ss=strs(r); t=" ".join(ss)
        names=[]
        for m in re.finditer(r"[Ii]n (?:the )?(?:fields? )?"+Q+r"([^\"“”]{1,42})"+Q+r"((?:\s*(?:,|and|or)\s*"+Q+r"[^\"“”]{1,42}"+Q+r")*)\s*(?:fields?|columns?|,|it is|filled)|[Tt]he field "+Q+r"([^\"“”]{1,42})"+Q,ss[0] if ss else ""):
            n=[m[1] or m[3]]+re.findall(Q+r"([^\"“”]{1,42})"+Q,m[2] or ""); names+=n; break
        for n in names:
            n=clean(n)
            if not n or n.lower() in seen or len(n)<2: continue
            if re.search(r"(?i)grid list|\btab\b",n): continue
            f={"n":n}; low=t.lower(); nl=n.lower()
            opts=[]
            m=re.search(r"(?i)(?:options?|choices|types?|status(?:es)?)[^.]{0,60}?(?:namely|i\.e\.?|:)\s*((?:"+Q+r"[^\"“”]{1,40}"+Q+r"[\s,.andor]*)+)",t)
            if m: opts=[clean(x) for x in re.findall(Q+r"([^\"“”]{1,40})"+Q,m[1])]
            if len(opts)<2: opts=list(dict.fromkeys(clean(x) for x in re.findall(r"(?:[Ss]elect|[Cc]hoose)(?:ed)?(?: the)?(?: option)? "+Q+r"([^\"“”]{1,40})"+Q,t)))
            opts=[o for o in dict.fromkeys(opts) if o and o.lower()!=nl]
            d=defs.get(re.sub(r"\W","",nl))
            dt=(d or "").lower()
            if "[tick]" in low or "check box" in dt: f["t"]="check"
            elif len(opts)>=2: f["t"]="opts"; f["o"]=opts[:12]
            elif "password" in nl or "passcode" in low[:120]: f["t"]="password"
            elif re.search(r"date\b",nl) and "update" not in nl or re.search(r"(fill|enter|input)\w* (in |with )?(the |what )?(start |end |starting |ending )?(transaction )?date\b",low): f["t"]="date"
            elif re.search(r"\btime\b",nl) and "times" not in nl: f["t"]="time"
            elif re.search(r"(?i)amount|qty|quantity|price|percent|%|rate value|value$|\bpax\b|total|cost$|limit$|balance|budget",n) or re.search(r"fill(ed)? in (with )?(the )?(nominal|number of|amount|percentage|quantity|how many)",low): f["t"]="num"
            elif re.search(r"period",nl): f["t"]="period"
            elif re.search(r"\bcode\b|look ?up",low[:260]) and not re.search(r"(?i)^(code|.* id|id|.*description|.*name)$",n) or "lookup" in dt or "look up" in dt: f["t"]="lookup"
            else: f["t"]="text"
            s=re.search(r"([A-Z]{2,3}[MT]\d{5})",t)
            if s and s[1] in IDS: f["src"]=s[1]
            m=re.search(r"(?i)maximum (\d+)|(\d+) characters? max",dt+" "+t)
            if m: f["max"]=int(m[1] or m[2])
            f["h"]=ss[0][:260] if len(ss)==1 else (ss[0]+" "+" ".join(ss[1:]))[:420]
            f["h"]=f["h"].replace("[tick]","✓")
            seen.add(nl); out.append(f)
    return out
def btn(r):
    t=" ".join(strs(r)); b=None
    for h in imgs(r)[:1]:
        o=OCR.get(h)
        if o and o["b"] and o["H"]<=70: b=" ".join(x[4] for x in o["b"])
    m=None
    for x in reversed(strs(r)):
        m=re.search(r"(?:^|\b[Tt]he )"+Q+r"\s*([^\"“”]{2,30}?)\s*"+Q+r" ?(?:[Bb]utton|will|is )|[Bb]utton "+Q+r"([^\"“”]{2,30})"+Q,x)
        if m: break
    n=clean((m[1] or m[2]) if m else (b or ""))
    help_=next((x for x in strs(r) if re.match(r"(?i)\W*(u ?sed|it is used|digunakan|to |this)",x)),(strs(r) or [""])[0])
    en=next((x for x in strs(r) if re.search(r"(?i)enable",x)),"")
    return n,help_,en
SPECS=collections.defaultdict(dict); idx=[]; stats=collections.Counter()
for p in P:
    defs={}; buttons=[]; procs=[]; forms=[]; pre=[]; labels=[]
    for s in p["secs"]:
        T=re.sub(r"^\d+\s*\.\s*","",s["title"])
        if re.match(r"(Form|Tab)\b",T): forms.append(clean(re.sub(r"^(Form|Tab)\b","",T)))
        if T.startswith("Prereq"):
            pre+=re.findall(r"[A-Z]{2,3}\d{5}"," ".join(" ".join(strs(r)) for r in s["rows"]))
        if T.startswith("Field"):
            for r in s["rows"]:
                tx=" ".join(strs(r)); hs=imgs(r[:1])
                for h in hs[:1]:
                    o=OCR.get(h)
                    if o and o["b"]:
                        lab=clean(o["b"][0][4]); defs[re.sub(r"\W","",lab.lower())]=tx
                        labels.append({"n":lab,"ro":bool(re.search(r"(?i)cannot be edited|disable",tx)),"grid":len(o["b"])>1 and o["H"]<75 and o["b"][1][1]-o["b"][0][1]>12,"h":tx[:300],"c":T.split(" - ",1)[-1]})
        if T.startswith("Button") or re.match(r"\w+ ?Button",T):
            c=T.split(" - ",1)[-1]
            for r in s["rows"]:
                n,h,e=btn(r)
                if n and n.lower() not in("button","enable","disable") and len(n)<=28: buttons.append({"n":n,"h":h[:240],"e":e[:160],"c":c})
        if re.match(r"(Process|Proses)",T):
            q=clean(re.sub(r"^(Process|Proses)\s*(Process)?","",T)); act=clean(q.split(" - ")[0]); ctx=" - ".join(q.split(" - ")[1:])
            fs=fields_in(s["rows"],defs)
            procs.append({"a":act,"c":ctx,"f":fs})
    seen=set(); bs=[]
    for b in buttons:
        k=(b["n"].lower(),b["c"].lower())
        if k in seen: continue
        seen.add(k); bs.append(b)
    SPECS[p["mod"]][p["id"]]={"forms":forms,"pre":list(dict.fromkeys(pre)),"buttons":bs,"procs":procs,"labels":labels}
    idx.append([p["id"],p["name"],p["mod"],p["type"],p["desc"][:230]])
    stats["fields"]+=sum(len(q["f"]) for q in procs); stats["buttons"]+=len(bs); stats["labels"]+=len(labels)
    if not any(q["f"] for q in procs): stats["nofields"]+=1
os.makedirs("public/spec",exist_ok=True); os.makedirs("src/gen",exist_ok=True)
for m,v in SPECS.items(): json.dump(v,open(f"public/spec/{m}.json","w"),ensure_ascii=False,separators=(",",":"))
json.dump(idx,open("src/gen/index.json","w"),ensure_ascii=False,separators=(",",":"))
print(dict(stats),"ocr",len(OCR)); 
