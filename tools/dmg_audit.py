import sys,json,re,collections
sys.path.insert(0,'tools')
import icon_match as im
C=json.load(open('cards_index.json'));D=json.load(open('ui/data/game_data.json'))
idx={c[0].replace(' Card',''):c[1] for c in C}
def exp(u):
    n=0
    for a in u.get('abilityImpl',[]):
        t=a.get('text','')
        for m in re.finditer(r'\[DAMAGE\](\d)|\[DAMAGE\]',t):n+=int(m.group(1)) if m.group(1) else 1
    return n
im.T={k:v for k,v in im.T.items() if k=='DAMAGE'}
out=[]
for name,u in D.items():
    p=idx.get(name) or next((v for k,v in idx.items() if k.split(',')[0]==name.split(',')[0]),None)
    if not p:continue
    r=im.detect(p,0.8)
    cnt=sum(1 for sc,k,x,y,h in r if k=='DAMAGE' and x>110)
    out.append((name,exp(u),cnt))
bad=[o for o in out if o[1]!=o[2]]
print(len(out),'cartas;',len(bad),'con diferencia (esp,detectado)')
for b in bad:print(b)
