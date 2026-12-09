# Extrae de los reversos de las cartas de Perfil: PE (Primary, «SP») o CP (Secondary/Supporting, «PC») y época(s) (icono). → data/unit_squad.json
import json,cv2,numpy as np,sys,collections
sys.path.insert(0,'tools')
from ocr_classify import norm,parts
from ocr_cards import circ,icon_crop,refs,classify,up,band,d
def cor(a,b):return float((a*b).sum()/np.sqrt((a*a).sum()*(b*b).sum()+1e-9))
raw=json.load(open('/tmp/cards_raw.json'))
P={k:parts(k) for k in d}
# prototipos de dígitos (lecturas de tesseract unánimes) + letras SP/PC por lectura unánime
dp=collections.defaultdict(list);lp=collections.defaultdict(list)
for k,v in raw.items():
    r=v['raw'] if isinstance(v['raw'],dict) else {}
    vs=r.get('votes',[]);us=r.get('units',[])
    if P[k] and P[k][2]==1 and len(vs)>=1 and len(set(vs))==1:dp[vs[0]].append(norm(P[k][0][0]))
    if P[k] and us and len(set(us))==1 and us[0] in('SP','PC'):lp[us[0]].append(norm(P[k][1],48,32))
def knn(P_,a):
    r=sorted(((max(cor(a,b) for b in L),lab) for lab,L in P_.items()),reverse=True);return r[0][1],r[0][0],r[1][0]
R=refs();out={}
for k in d:
    if not P[k]:out[k]={'n':None};continue
    dig,let,nd,b=P[k]
    ds=[knn(dp,norm(x)) for x in dig];u=knn(lp,norm(let,48,32))
    n=int(''.join(str(x[0]) for x in ds))
    ic=circ(icon_crop(b));sm=classify(ic,R)
    cogL,cogR=sm['cog'];birdL,birdR=sm['bird']
    L='cog' if cogL>birdL else 'bird';Rr='cog' if cogR>birdR else 'bird'
    out[k]={'n':n,'unit':u[0],'era':sorted({L,Rr}),'conf':{'dig':round(min(x[1] for x in ds),3),'dig2':round(min(x[1]-x[2] for x in ds),3),'unit':round(u[1]-u[2],3),'icon':[round(x,2) for x in (cogL,cogR,birdL,birdR)]}}
json.dump(out,open('/tmp/squad_pred.json','w'),ensure_ascii=False,indent=0)
# hoja de QA
tiles=[];ks=list(d)
for i,k in enumerate(ks):
    b=band(up(d[k]['cardBack']));h,w=b.shape[:2];c=cv2.resize(b[:,:int(w*0.37)],(300,int(300*b.shape[0]/(w*0.37))))
    o=out[k];t=np.full((c.shape[0]+36,300,3),255,np.uint8);t[:c.shape[0]]=c
    lab=f"{i} {o.get('n')}{o.get('unit','')} {'+'.join(o.get('era',[]))}"
    cv2.putText(t,lab,(3,c.shape[0]+14),0,.5,(0,0,200),1);cv2.putText(t,k[:34],(3,c.shape[0]+31),0,.4,(0,0,0),1);tiles.append(t)
H=max(t.shape[0] for t in tiles);tiles=[cv2.copyMakeBorder(t,0,H-t.shape[0],0,0,0,value=(255,255,255)) for t in tiles]
cols=4;per=36
for s in range(0,len(tiles),per):
    part=tiles[s:s+per]
    while len(part)%cols:part.append(np.full_like(tiles[0],255))
    cv2.imwrite(f'/tmp/qa{s//per}.png',np.vstack([np.hstack(part[r:r+cols]) for r in range(0,len(part),cols)]))
low=[(k,v.get('conf')) for k,v in out.items() if v.get('n') is None or v['conf']['dig']<0.93 or v['conf']['dig2']<0.04 or v['conf']['unit']<0.05]
print('baja confianza:',len(low))
for k,c in low:print(' ',k,c)
print(collections.Counter(tuple(v.get('era',[])) for v in out.values()))
