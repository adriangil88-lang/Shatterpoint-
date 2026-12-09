# Compara palabras OCR de cada carta con el texto UI (frase a frase): informa palabras de la UI no halladas en la imagen y viceversa
import json,re,difflib,sys,collections
D=json.load(open('ui/data/game_data.json'));O=json.load(open('/tmp/ocrw.json'))
C=json.load(open('cards_index.json'));idx={c[0].replace(' Card',''):c[1] for c in C}
norm=lambda s:re.sub(r"[^a-z0-9']",'',s.lower().replace('’',"'"))
def uiwords(u):
    ws=[]
    for a in u.get('abilityImpl',[]):
        t=a.get('name','')+' '+a.get('text','')
        t=re.sub(r'\[[A-Z0-9_]+\]',' ',t)
        ws+=[norm(w) for w in t.split() if norm(w)]
    return ws
res=[]
for n,u in D.items():
    k=n if n in O else next((k for k in O if k.split(',')[0]==n.split(',')[0]),None)
    if not k:continue
    ow=[norm(w[5]) for w in O[k] if w[4]>=0];ow=[w for w in ow if len(w)>=2 or w in('a','i','2','1','3','4','5')]
    uw=[w for w in uiwords(u) if w!='resguardo']
    uw=[w for w in uw if len(w)>=2 or w in('a','i','2','1','3','4','5')]
    S=collections.Counter(uw);Oc=collections.Counter(ow)
    miss=[w for w in S if Oc[w]<S[w] and len(w)>=3]   # en la UI, no (suficientes veces) en la imagen
    rate=1-sum((S-Oc).values())/max(1,sum(S.values()))
    res.append((rate,n,miss))
res.sort()
for r,n,m in res:print(f'{r:.2f} {n}: {m[:12]}')
