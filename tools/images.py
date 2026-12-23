# write a curl config for every referenced image that is not on disk yet
import re,os,html,urllib.parse,json,glob
B="https://rhapsody.cloud.co.id/LIVE/RHAPSODY_HELP/en/"; R="source/mirror"; use={}
for p in glob.glob(R+"/**/*.htm",recursive=True):
    u=os.path.relpath(p,R); t=open(p,encoding="utf-8",errors="replace").read()
    for s in re.findall(r'(?i)<img[^>]+src="([^"]+)"',t):
        x=urllib.parse.unquote(html.unescape(s)).split("#")[0].split("?")[0].replace("\\","/")
        if re.match(r"(?i)[a-z]+:",x): continue
        q=os.path.normpath(os.path.join(os.path.dirname(u),x))
        if not q.startswith(".."): use.setdefault(q,[]).append(u)
json.dump(use,open("source/images.json","w"))
todo=[q for q in sorted(use) if not (os.path.exists(f"{R}/{q}") and os.path.getsize(f"{R}/{q}"))]
with open("source/curl.cfg","w") as f:
    for q in todo: f.write(f'url = "{B}{urllib.parse.quote(q)}"\noutput = "{R}/{q}"\n')
print("images",len(use),"todo",len(todo))
