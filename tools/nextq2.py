import json,subprocess,sys
from PIL import Image
D=json.load(open('data/stances_norm.json'))
L=[]
import json as _j
L=[tuple(x) for x in _j.load(open("/tmp/badtok.json"))]
for k,v in []:
    fs=[f for f in('ranged','melee','defense') if (v.get(f) or {}).get('table') and any('?' in b or '[' in b for a,b in v[f]['table'])]
    if fs:L.append((k,fs))
print(len(L),'caras pendientes')
n=int(sys.argv[1]) if len(sys.argv)>1 else 4
import glob,os
for f in glob.glob('/tmp/q[0-9].png'):os.remove(f)
ims=[]
for i,(k,fs) in enumerate(L[:n]):
    nm,face=k.rsplit('|',1);out=f'/tmp/q{i}.png'
    subprocess.run(['python3','tools/crop_tab.py',nm,face,out,'0.55','0.98'],capture_output=True)
    if not os.path.exists(out):print('FALLO recorte',k);continue
    ims.append(Image.open(out));print(i,k,{f:D[k][f]['table'] for f in fs})
M=Image.new('RGB',(1100,sum(i.height for i in ims)));y=0
for i in ims:M.paste(i,(0,y));y+=i.height
M.save('/tmp/montq.png')
