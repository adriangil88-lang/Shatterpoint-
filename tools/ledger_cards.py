import json,re,os,difflib,collections
g=json.load(open('ui/data/game_data.json'))
def norm(s):return re.sub(r'[^a-z0-9 ]',' ',s.lower().replace("’","'")).split()
def strip(t):
    t=re.sub(r'\[[A-Z0-9]+\]',' ',t);t=re.sub(r'\[\d+\]',' ',t);return t
L=[];summ=collections.Counter();unit_stat={}
for n,u in g.items():
    f='/tmp/ocrfull/%s.txt'%re.sub(r'\W','_',n)
    if not os.path.exists(f):continue
    ocr=norm(open(f).read());oset=collections.Counter(ocr);ostr=' '.join(ocr)
    for a in u.get('abilityImpl',[]):
        for s in re.split(r'(?<=[.!?])\s+(?=[A-Z\[])',strip(a.get('text') or '')):
            w=[x for x in norm(s) if len(x)>1 and not x.isdigit()]
            if len(w)<3:continue
            hit=0
            for x in w:
                if x in oset or any(difflib.SequenceMatcher(None,x,y).ratio()>=0.84 for y in oset if abs(len(y)-len(x))<=2):hit+=1
            r=hit/len(w)
            # trigramas consecutivos
            tri=[' '.join(w[i:i+3]) for i in range(len(w)-2)]
            tr=sum(1 for t in tri if t in ostr)/max(1,len(tri))
            st='OK' if r>=0.9 and tr>=0.5 else ('PARCIAL' if r>=0.75 else 'SIN_VERIFICAR')
            L.append((n,a['name'],s,round(r,2),round(tr,2),st));summ[st]+=1
json.dump(L,open('/tmp/ledger_cards.json','w'))
tot=sum(summ.values());print(tot,{k:(v,round(100*v/tot,1)) for k,v in summ.items()})
bu=collections.defaultdict(collections.Counter)
for n,_,_,_,_,st in L:bu[n][st]+=1
bad=sorted(bu.items(),key=lambda kv:-(kv[1]['SIN_VERIFICAR']+kv[1]['PARCIAL']))[:25]
for n,c in bad:print(n,dict(c))
