# OCR every unique guide image once. Text crops are cached by pixels because the UI repeats the same words.
# usage: ocr.py <shard> <of> [seconds]   (resumable)
import sys,glob,hashlib,json,os,time
import numpy as np
from PIL import Image
from rapidocr_onnxruntime import RapidOCR
k,n=int(sys.argv[1]),int(sys.argv[2]); lim=float(sys.argv[3]) if len(sys.argv)>3 else 1e9
R="source/mirror/"; seen=set(); cache={}
for f in glob.glob("source/ocr-*.jsonl"):
    for l in open(f):
        try: seen.add(json.loads(l)["h"])
        except ValueError: pass
for f in glob.glob("source/crops-*.jsonl"):
    for l in open(f):
        try: a,b,c=json.loads(l); cache[a]=(b,c)
        except ValueError: pass
e=RapidOCR(intra_op_num_threads=1,inter_op_num_threads=1,use_cls=False,det_limit_side_len=960,det_limit_type="max")
o=open(f"source/ocr-{k}.jsonl","a"); oc=open(f"source/crops-{k}.jsonl","a"); c=hit=miss=0; t=time.time()
def tight(a):
    g=a.astype(int).sum(2); bg=np.bincount(g.ravel()).argmax(); m=abs(g-bg)>90
    ys=np.where(m.any(1))[0]; xs=np.where(m.any(0))[0]
    return a if len(ys)==0 or len(xs)==0 else a[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1]
files=json.load(open("source/hashes.json"))
for h,f in files.items():
    if int(h,16)%n!=k or h in seen: continue
    if time.time()-t>lim: break
    try: im=Image.open(R+f).convert("RGB")
    except Exception: continue
    p=8; pad=Image.new("RGB",(im.width+2*p,im.height+2*p),"white"); pad.paste(im,(p,p)); a=np.array(pad)[:,:,::-1].copy()
    boxes=[]
    if im.width>16 and im.height>10:
        d,_=e.text_det(a)
        for q in (d if d is not None else []):
            x0,y0=np.floor(q.min(0)).astype(int); x1,y1=np.ceil(q.max(0)).astype(int)
            x0,y0=max(x0,0),max(y0,0); cr=a[y0:y1,x0:x1]
            if cr.size: boxes.append((x0,y0,x1,y1,cr))
    need=[];keys=[]
    for b in boxes:
        tt=tight(b[4]); key=hashlib.sha1(tt.tobytes()+str(tt.shape).encode()).hexdigest()[:16]; keys.append(key)
        if key not in cache and key not in [x[0] for x in need]: need.append((key,b[4]))
        else: hit+=1
    if need:
        r,_=e.text_rec([x[1] for x in need]); miss+=len(need)
        for (key,_),(s,sc) in zip(need,r):
            cache[key]=(s,round(float(sc),2)); oc.write(json.dumps([key,s,round(float(sc),2)],ensure_ascii=False)+"\n")
    out=[[int(b[0])-p,int(b[1])-p,int(b[2])-p,int(b[3])-p,*cache[key]] for b,key in zip(boxes,keys) if cache[key][1]>=0.5 and cache[key][0].strip()]
    out.sort(key=lambda b:(b[1]//9,b[0]))
    o.write(json.dumps({"h":h,"f":f,"w":im.width,"H":im.height,"b":out},ensure_ascii=False)+"\n"); c+=1
    if c%50==0: o.flush(); oc.flush()
print(c,"images",round(time.time()-t,1),"s; crops hit",hit,"miss",miss,"left ~",sum(1 for h in files if int(h,16)%n==k and h not in seen)-c)
