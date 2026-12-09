import sys,json,re,collections
sys.path.insert(0,'tools')
import icon_match as im
thr=float(sys.argv[1]) if len(sys.argv)>1 else 0.85
types=sys.argv[2].split(',') if len(sys.argv)>2 else ['DAMAGE','DASH','ADVANCE','JUMP','CLIMB','REPOSITION','PIN','DISARM','HUNKER','STRAIN','HEAL']
C=json.load(open('cards_index.json'));D=json.load(open('ui/data/game_data.json'))
idx={c[0].replace(' Card',''):c[1] for c in C}
def exp(u,t):
    n=0
    for a in u.get('abilityImpl',[]):
        s=a.get('name','')+' '+a.get('text','')
        if t=='DAMAGE':
            for m in re.finditer(r'\[DAMAGE\](\d)?',s):n+=int(m.group(1)) if m.group(1) else 1
        elif t=='HEAL':
            for m in re.finditer(r'\[HEAL(\d)?\]',s):n+=int(m.group(1)) if m.group(1) else 1
        else:n+=len(re.findall(r'\['+t+r'\]',s))
    return n
res=collections.defaultdict(list)
cache={}
for name,u in D.items():
    p=idx.get(name) or next((v for k,v in idx.items() if k.split(',')[0]==name.split(',')[0]),None)
    if not p:continue
    full=im.detect(p,thr)
    for t in types:
        cnt=sum(1 for sc,k,x,y,h in full if k==t and x>110)
        e=exp(u,t)
        if e!=cnt:res[t].append((name,e,cnt))
for t in types:print(t,len(res[t]),res[t][:40])
