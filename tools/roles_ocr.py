import json,subprocess,sys,re,os
from PIL import Image
d=json.load(open('data/game_units.json'));out={};bad=[]
for k,u in d.items():
    p=u.get('cardBack')
    try:
        im=Image.open(p).convert('RGB')
    except Exception as e:
        bad.append(k);continue
    w,h=im.size
    # tira izquierda con el subtítulo (texto vertical); varias rotaciones
    strip=im.convert('L').crop((int(w*0.015),int(h*0.05),int(w*0.13),int(h*0.97)))
    txt=''
    for rot in(90,):
        r=strip.rotate(rot,expand=True)
        r.save('/tmp/_s.png')
        t=subprocess.run(['tesseract','/tmp/_s.png','-','--psm','6'],capture_output=True,text=True).stdout
        txt+=' '+t
    m=re.search(r'(Primary|Secondary|Support)',txt,re.I)
    out[k]={'role':m.group(1).capitalize() if m else None,'ocr':txt.strip()[:80]}
json.dump(out,open('data/unit_roles.json','w'),ensure_ascii=False,indent=0)
import collections
print(collections.Counter(v['role'] for v in out.values()),'sin dorso:',len(bad),bad[:5])
