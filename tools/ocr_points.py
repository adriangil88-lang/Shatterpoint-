import json,re,subprocess,sys,os
from PIL import Image
d=json.load(open('data/game_units.json'));roles=json.load(open('data/unit_roles.json'))
PAT=re.compile(r'(\d{1,2})\s*(SP|PE|PC|CP)\b',re.I)
def tsv(im):
    im.save('/tmp/_o.png')
    out=subprocess.run(['tesseract','/tmp/_o.png','-','--psm','11','tsv'],capture_output=True,text=True).stdout.splitlines()
    rows=[]
    for l in out[1:]:
        p=l.split('\t')
        if len(p)==12 and p[11].strip():rows.append((int(p[6]),int(p[7]),int(p[8]),int(p[9]),p[11].strip()))
    return rows
res={};bad=[]
for k,u in d.items():
    im0=Image.open(u['cardBack']).convert('RGB');found=None
    for rot in (0,90,180,270):
        im=im0.rotate(rot,expand=True)
        w,h=im.size
        s=1200/max(w,h) if max(w,h)<1200 else 1
        if s!=1:im=im.resize((int(w*s),int(h*s)))
        rows=tsv(im)
        txt=' '.join(r[4] for r in rows)
        m=PAT.search(txt)
        if not m:
            # a veces "8" y "SP" separados o pegados distinto
            m=re.search(r'(\d{1,2})(SP|PE|PC|CP)',txt.replace(' ',''),re.I)
        if m:found=(rot,int(m.group(1)),m.group(2).upper());break
    res[k]={'rot':found[0] if found else None,'n':found[1] if found else None,'unit':found[2] if found else None,'role':roles.get(k,{}).get('role')}
    if not found:bad.append(k)
json.dump(res,open('/tmp/ocr_pts.json','w'),ensure_ascii=False,indent=0)
print(len(res),'sin lectura:',len(bad));print(bad)
