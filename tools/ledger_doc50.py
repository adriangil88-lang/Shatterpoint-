import json,re,glob,difflib,collections
L=json.load(open('/tmp/ledger_cards.json'))
def norm(s):return re.sub(r'[^a-z0-9 ]',' ',s.lower().replace("’","'")).split()
pages={i:norm(open(f'/tmp/d50ocr/{i}.txt').read()) for i in range(1,49)}
allw=[w for i in pages for w in pages[i]];oset=collections.Counter(allw);ostr=' '.join(allw)
out=collections.Counter();rem=[]
for n,a,s,r,tr,st in L:
    if st=='OK':out['OK_carta']+=1;continue
    w=[x for x in norm(re.sub(r'\[[A-Z0-9]+\]',' ',s)) if len(x)>1 and not x.isdigit()]
    hit=sum(1 for x in w if x in oset or any(difflib.SequenceMatcher(None,x,y).ratio()>=0.84 for y in oset if abs(len(y)-len(x))<=2))
    tri=[' '.join(w[i:i+3]) for i in range(len(w)-2)];t=sum(1 for q in tri if q in ostr)/max(1,len(tri))
    r2=hit/len(w)
    if r2>=0.9 and t>=0.5:out['OK_DOC50']+=1
    else:
        out['REVISAR']+=1;rem.append((n,a,s,round(r2,2),round(t,2),st))
print(out);json.dump(rem,open('/tmp/ledger_rev.json','w'))
for x in rem:print(x[0][:20],'|',x[1][:20],'|',x[3],x[4],x[5][:3],'|',x[2][:80])
