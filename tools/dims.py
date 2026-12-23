import glob,collections
from PIL import Image
c=collections.Counter();big=[]
for f in glob.glob("mirror/**/*.*",recursive=True):
    if f.endswith((".gif",".png")):
        try: w,h=Image.open(f).size
        except Exception: c["bad"]+=1; continue
        c["screen" if w>400 and h>250 else "mid" if h>60 else "label"]+=1
        if w>700 and h>400: big.append((f,w,h))
print(c,len(big),big[:12])
