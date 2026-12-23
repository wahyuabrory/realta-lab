# mirror/*.htm -> source/programs.json : structured text with image references kept in reading order
import bs4,re,json,os,glob,html,urllib.parse
R="source/mirror/"; FH=json.load(open("source/filehash.json"))
MODS={"AP":"Account Payable","AR":"Account Receivable","BQ":"Banquet","CB":"Cash Bank","CS":"Cashier","DF":"Daily Flash","DR":"Driving Range","FA":"Fixed Asset","GF":"Golf System","GL":"General Ledger","GS":"General System","HK":"Housekeeping","HS":"Hospitality System","HT":"Hotel System","IA":"Income Audit","IC":"Inventory Control","MB":"Membership","NA":"Night Audit","PJ":"Purchase Journal","PS":"Point Of Sales","RC":"Recipe","SA":"System Master","SM":"Sales Marketing"}
TYPES={"B":"Batch","I":"Inquiry","M":"Maintenance","R":"Report","T":"Transaction"}
toc={}
for l in open("source/toc.txt"):
    m=re.match(r"\s*([A-Z]{2,3}\d{4,5}\w*)\s*-\s*(.+?) \| ([^#]+)$",l.rstrip())
    if m: toc.setdefault(m[3].strip(),(m[1],m[2].strip()))
def ws(s): return re.sub(r"\s+"," ",s.replace("\xa0"," ").replace("\u200b","")).strip()
def items(node,base):
    """cell -> ordered list of strings and {'i':hash,'f':file}"""
    out=[];buf=[]
    def flush():
        t=ws("".join(buf)); buf.clear()
        if t: out.append(t)
    def walk(n):
        for c in n.children:
            if isinstance(c,bs4.NavigableString):
                if not isinstance(c,bs4.Comment): buf.append(str(c))
            elif c.name=="img":
                src=urllib.parse.unquote(html.unescape(c.get("src") or "")).split("?")[0].replace("\\","/")
                q=os.path.normpath(os.path.join(os.path.dirname(base),src)); h=FH.get(q)
                small=False
                if h: 
                    small=h in TICK
                if small: buf.append(" [tick] ")
                else: flush(); out.append({"i":h,"f":q})
            elif c.name in("p","li","div","ul","ol","tr","td","table","h1","h2","h3","h4","br"):
                flush(); walk(c); flush()
            else: walk(c)
    walk(node); flush(); return out
from PIL import Image
TICK=set()
for f,h in FH.items():
    if h in TICK: continue
    p=R+f
    if os.path.getsize(p)<1500:
        try:
            w,hh=Image.open(p).size
            if w<=22 and hh<=22: TICK.add(h)
        except Exception: pass
progs=[];skip=[]
for p in sorted(glob.glob(R+"*/*/*.htm")+glob.glob(R+"*.htm")+glob.glob(R+"*/*.htm")):
    u=os.path.relpath(p,R); s=bs4.BeautifulSoup(open(p,encoding="utf-8",errors="replace"),"html.parser")
    [x.decompose() for x in s(["script","style"])]
    if not s.body: skip.append(u); continue
    fn=os.path.basename(u)[:-4]; pid,name=toc.get(u,(None,None))
    if not pid:
        m=re.match(r"([A-Z]{2,3}\d{5}\w*)",fn); pid=m[1] if m else None
    if not pid: skip.append(u); continue
    secs=[];cur={"title":"","rows":[]};secs.append(cur)
    def top(n):
        global cur
        for c in n.children:
            if isinstance(c,bs4.NavigableString):
                if ws(str(c)) and not isinstance(c,bs4.Comment): cur["rows"].append([[ws(str(c))]])
                continue
            if c.name=="table":
                for tr in c.find_all("tr"):
                    if tr.find_parent("table") is not c: continue
                    cells=[items(td,u) for td in tr.find_all(["td","th"],recursive=False)]
                    cells=[x for x in cells if x]
                    if not cells: continue
                    t=cells[0][0] if isinstance(cells[0][0],str) else ""
                    if len(cells)==1 and len(cells[0])==1 and re.match(r"(\d+\s*\.\s*)?(Field|Button|Process|Prerequisite|Tab|Form|Menu|Sub|Proses)\b",t) and len(t)<170 and not t.endswith("."):
                        cur={"title":t,"rows":[]}; secs.append(cur); continue
                    cur["rows"].append(cells)
            elif c.name in("p","ul","ol","h1","h2","h3","h4","li","span","a","font","b"):
                it=items(c,u)
                if not it: continue
                if isinstance(it[0],str) and len(it)==1 and re.match(r"(\d+\s*\.\s*)?(Form|Tab|Field|Button|Process|Prerequisite|Sub)\b",it[0]) and len(it[0])<170 and not it[0].endswith("."):
                    cur={"title":it[0],"rows":[]}; secs.append(cur)
                else: cur["rows"].append([it])
            else: top(c)
    top(s.body)
    head=secs[0]; ttl=""; desc=[]
    for r in head["rows"]:
        for cell in r:
            for x in cell:
                if isinstance(x,str):
                    if not ttl and pid[:5] in x.replace(" ",""): ttl=x
                    else: desc.append(x)
    icon=next((x for r in head["rows"] for c in r for x in c if isinstance(x,dict)),None)
    for q in secs: q["rows"]=[r for r in q["rows"] if not(len(r)>=1 and isinstance(r[0][0],str) and re.match(r"(Field( Navigator)? Name|Field|Button|Program Name|Button Name)$",r[0][0]) and len(" ".join(x for c in r for x in c if isinstance(x,str)))<70)]
    if not name: name=ws(re.sub(r"^\W*"+pid+r"\W*","",ttl)).title() or fn
    m=re.match(r"([A-Z]{2})([A-Z])",pid)
    progs.append({"id":pid,"name":name.replace("Parrameter","Parameter"),"mod":m[1],"type":m[2],"url":u,"desc":" ".join(desc),"icon":icon,"secs":[q for q in secs[1:] if q["title"] or q["rows"]]})
json.dump(progs,open("source/programs.json","w"),ensure_ascii=False)
import collections
print(len(progs),"programs; skipped",len(skip),skip[:12]); print("ticks",len(TICK)); ids=collections.Counter(p["id"] for p in progs); print("dups",[(k,v) for k,v in ids.items() if v>1][:20])
print("no desc",[p["id"] for p in progs if not p["desc"]][:30]); print("no secs",[p["id"] for p in progs if not p["secs"]][:40])
print("toc pages not parsed",[u for u in toc if u not in {p["url"] for p in progs}][:20]); print("missing img",sum(1 for p in progs for q in p["secs"] for r in q["rows"] for c in r for x in c if isinstance(x,dict) and not x["i"]))
c=collections.Counter(re.sub(r"^\d+\s*\.\s*","",q["title"]).split(" ")[0] for p in progs for q in p["secs"]); print(c.most_common(12))
