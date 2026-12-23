# per program: one binary with all its images (webp) -> public/guide/<ID>.bin, offsets in source/pack/<ID>.json
import json,io,os,sys
from PIL import Image
os.makedirs("public/guide",exist_ok=True); os.makedirs("source/pack",exist_ok=True)
P=json.load(open("source/programs.json")); H=json.load(open("source/hashes.json")); tot=0; big=[]
def refs(p):
    seen=[]
    def w(x):
        if isinstance(x,dict):
            if "i" in x:
                if x["i"] and x["i"] not in seen: seen.append(x["i"])
            else: [w(v) for v in x.values()]
        elif isinstance(x,list): [w(v) for v in x]
    w(p["icon"]); w(p["secs"]); return seen
for p in P:
    ix=f"source/pack/{p['id']}.json"
    if os.path.exists(ix): continue
    b=io.BytesIO(); m={}
    for h in refs(p):
        d=open("source/mirror/"+H[h],"rb").read(); t="image/gif"
        try:
            i=Image.open(io.BytesIO(d)); wh=i.size; o=io.BytesIO(); i.convert("RGB").save(o,"webp",lossless=True,method=2)
            if o.tell()<len(d): d=o.getvalue(); t="image/webp"
            else: t="image/"+(i.format or "gif").lower()
        except Exception as e: big.append((p["id"],H[h],str(e)[:40])); wh=(0,0)
        m[h]=[b.tell(),len(d),*wh,t[6:]]; b.write(d)
    open(f"public/guide/{p['id']}.bin","wb").write(b.getvalue()); json.dump(m,open(ix,"w")); tot+=b.tell()
print("MB",tot/1e6,"errors",big[:5],len(big))
