# Tiras con la línea de título de cada capacidad (recortadas por OCR) + coste de Fuerza esperado, para verificar los ⊕ de coste a ojo
import json,re,cv2,numpy as np,sys
sys.path.insert(0,'tools');import icon_match as im
D=json.load(open('ui/data/game_data.json'));O=json.load(open('/tmp/ocrw.json'))
C=json.load(open('cards_index.json'));idx={c[0].replace(' Card',''):c[1] for c in C}
norm=lambda s:re.sub(r"[^a-z0-9]",'',s.lower())
rows=[];miss=[]
for n,u in D.items():
    k=n if n in O else next((k for k in O if k.split(',')[0]==n.split(',')[0]),None)
    if not k:continue
    g=None;W=sorted(O[k],key=lambda w:(w[0]//12,w[1]))
    for a in u.get('abilityImpl',[]):
        tw=[norm(x) for x in a['name'].split() if norm(x)]
        if not tw:continue
        pos=None
        for i in range(len(W)-len(tw)+1):
            if all(norm(W[i+j][5])==tw[j] or (len(tw[j])>=4 and norm(W[i+j][5])[:3]==tw[j][:3]) for j in range(len(tw))):pos=i;break
        if pos is None:
            for i,w in enumerate(W):
                if norm(w[5])==tw[0] and w[1]<200:pos=i;break
        if pos is None:miss.append((n,a['name']));continue
        if g is None:g=im.load(idx[k])
        f=W[pos];last=W[min(pos+len(tw)-1,len(W)-1)]
        y0=max(0,f[0]-6);y1=f[0]+f[3]+44;x0=max(0,f[1]-6)
        line=[w for w in W if abs(w[0]-f[0])<14 and w[1]>=f[1]];x1=min(g.shape[1],max([w[1]+w[2] for w in line]+[last[1]+last[2]])+60)
        crop=cv2.cvtColor(g[y0:y1,x0:x1],cv2.COLOR_GRAY2BGR)
        crop=cv2.resize(crop,None,fx=0.62,fy=0.62,interpolation=cv2.INTER_AREA)
        e=a.get('force') or 0
        rows.append((n,a['name'],e,crop))
print(len(rows),'tiras;',len(miss),'sin localizar',miss[:80])
W_=860;per=24;pg=0
START=int(sys.argv[1]) if len(sys.argv)>1 else 0
for i in range(START,len(rows),per):
    imgs=[]
    for n,nm,e,crop in rows[i:i+per]:
        h=40;cv=np.full((h,W_,3),255,np.uint8)
        c=crop[:h,:W_-170];cv[0:c.shape[0],170:170+c.shape[1]]=c
        cv2.putText(cv,f'{n[:16]}',(2,14),cv2.FONT_HERSHEY_SIMPLEX,0.35,(0,0,160),1)
        cv2.putText(cv,f'cost={e}',(2,30),cv2.FONT_HERSHEY_SIMPLEX,0.45,(0,120,0),1)
        cv2.line(cv,(0,h-1),(W_,h-1),(180,180,180),1);imgs.append(cv)
    cv2.imwrite(f'/tmp/cn{pg}.png',np.vstack(imgs));pg+=1
print(pg,'imágenes')
json.dump([[r[0],r[1],r[2]] for r in rows],open('/tmp/cs_rows.json','w'))
