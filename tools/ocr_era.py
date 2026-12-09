import sys,json,cv2,numpy as np,collections
sys.path.insert(0,'tools')
from ocr_cards import icon_crop,up,band,d,circ,sim
ks=list(d);S=96
def ic(k):return circ(icon_crop(band(up(d[k]['cardBack']))),S)
T={'R':'104th Wolfpack Troopers','B':'Agent Kallus, Inside Man'}
idx={'I':38,'N':109}
T['I']=ks[38];T['N']=ks[109]
tm={e:ic(k) for e,k in T.items()}
ERA={'R':'Fall of the Jedi','I':'Reign of the Empire','B':'Age of Rebellion','N':'New Republic'}
def half(m,side):return m[:,:S//2] if side=='L' else m[:,S//2:]
out={};
for k in ks:
    if k in('HK-87 Assassin Droids','RC-1138 "Boss"','RC-1140 "Fixer"','"Sev" and "Scorch"'):out[k]=None;continue
    m=ic(k);res=[]
    for side in 'LR':
        sc=sorted(((sim(half(m,side),half(tm[e],side)),e) for e in tm),reverse=True)
        res.append((sc[0][1],round(sc[0][0],2),round(sc[0][0]-sc[1][0],2)))
    out[k]=res
json.dump(out,open('/tmp/era_pred.json','w'))
low=[(i,k,v) for i,(k,v) in enumerate(out.items()) if v and (min(x[1] for x in v)<0.7 or min(x[2] for x in v)<0.12)]
print(len(low))
for i,k,v in low:print(i,k,v)
print(collections.Counter(''.join(sorted({v[0][0],v[1][0]})) for v in out.values() if v))
