# Coste de Fuerza (⊕ tras el título) por capacidad: OCR vs ab.force + Heridas no (solo base)
import json,re,collections
D=json.load(open('ui/data/game_data.json'));O=json.load(open('/tmp/ocrw.json'))
norm=lambda s:re.sub(r"[^a-z0-9]",'',s.lower())
bad=[];tot=0;ok=0
for n,u in D.items():
    k=n if n in O else next((k for k in O if k.split(',')[0]==n.split(',')[0]),None)
    if not k:continue
    W=sorted(O[k],key=lambda w:(w[0]//12,w[1]))
    for a in u.get('abilityImpl',[]):
        tw=[norm(x) for x in a['name'].split() if norm(x)]
        if not tw:continue
        # localizar la última palabra del título consecutiva
        pos=None
        for i in range(len(W)-len(tw)+1):
            if all(norm(W[i+j][5])==tw[j] or (len(tw[j])>=4 and norm(W[i+j][5])[:3]==tw[j][:3]) for j in range(len(tw))):pos=i+len(tw)-1;break
        if pos is None:continue
        last=W[pos];cnt=0
        for w in W[pos+1:pos+4]:
            if abs(w[0]-last[0])>14:break
            t=w[5]
            if not re.search(r'[A-Za-z0-9]{2,}',t):cnt+=max(1,len(re.sub(r'\W','',t)) if re.sub(r'\W','',t) else 1)
        e=a.get('force') or 0
        tot+=1
        if cnt==e or (e==0 and cnt==0):ok+=1
        else:bad.append((n,a['name'],e,cnt))
print(tot,ok);
for b in bad:print(b)
