import re,json,urllib.request,sys
B="https://rhapsody.cloud.co.id/LIVE/RHAPSODY_HELP/en/"
def get(u):
    return urllib.request.urlopen(urllib.request.Request(B+u,headers={"User-Agent":"Mozilla/5.0"}),timeout=25).read().decode("utf-8","replace")
n=0;out=[]
def walk(k,d):
    global n
    t=get(f"whxdata/{k}.new.js"); a=json.loads(re.search(r"var toc =\s*(\[.*?\]);",t,re.S).group(1))
    for i in a:
        out.append("  "*d+i["name"]+(" | "+i["url"] if i.get("url") else ""))
        if i.get("url"): n+=1
        if i.get("key"): walk(i["key"],d+1)
walk("toc",0)
open(sys.argv[1],"w").write("\n".join(out)); print(n,"topics",len(out),"lines")
