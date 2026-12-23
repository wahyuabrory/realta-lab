# mirror every topic + every referenced image / linked page (help folder only)
import re,sys,os,urllib.request,urllib.parse,html,json,time
from concurrent.futures import ThreadPoolExecutor
B="https://rhapsody.cloud.co.id/LIVE/RHAPSODY_HELP/en/"; R=sys.argv[1]
def get(u):
    p=os.path.join(R,u)
    if os.path.exists(p): return open(p,"rb").read()
    for a in range(4):
        try:
            d=urllib.request.urlopen(urllib.request.Request(B+urllib.parse.quote(u),headers={"User-Agent":"Mozilla/5.0"}),timeout=40).read(); break
        except urllib.error.HTTPError as e:
            if e.code==404: return None
            time.sleep(2)
        except Exception: time.sleep(2)
    else: return None
    os.makedirs(os.path.dirname(p) or R,exist_ok=True); open(p,"wb").write(d); return d
urls={l.split(" | ")[-1].strip().split("#")[0] for l in open(sys.argv[2]) if " | " in l}
done=set(); imgs={}; bad=[]
def norm(base,x):
    x=urllib.parse.unquote(html.unescape(x)).split("#")[0].split("?")[0].replace("\\","/")
    if not x or re.match(r"(?i)[a-z]+:",x): return None
    q=os.path.normpath(os.path.join(os.path.dirname(base),x))
    return None if q.startswith("..") else q
todo={urllib.parse.unquote(u) for u in urls}
while todo:
    cur=sorted(todo-done); todo=set()
    with ThreadPoolExecutor(6) as ex: res=list(ex.map(get,cur))
    for u,d in zip(cur,res):
        done.add(u)
        if d is None: bad.append(u); continue
        t=d.decode("utf-8","replace")
        for s in re.findall(r'(?i)<img[^>]+src="([^"]+)"',t):
            q=norm(u,s)
            if q: imgs.setdefault(q,[]).append(u)
        for h in re.findall(r'(?i)href="([^"]+\.html?(?:#[^"]*)?)"',t):
            q=norm(u,h)
            if q and q not in done: todo.add(q)
with ThreadPoolExecutor(6) as ex: ri=list(ex.map(get,sorted(imgs)))
badi=[i for i,d in zip(sorted(imgs),ri) if d is None]
json.dump({"pages":sorted(done),"imgs":imgs,"bad":bad,"badimg":badi},open(sys.argv[3],"w"))
print("pages",len(done),"missing",bad[:20],"images",len(imgs),"missing img",len(badi),"bytes",sum(len(d) for d in ri if d))
