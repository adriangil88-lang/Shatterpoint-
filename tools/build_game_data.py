import json,glob,re,difflib
S=json.load(open('data/stances_norm.json'));C={n:(f,b) for n,f,b in json.load(open('cards_index.json'))}
def norm(s):
    s=s.lower().replace('’',"'");s=re.sub(r'\bcard\b','',s);s=re.sub(r"[^a-z0-9]+",' ',s);return ' '.join(w for w in s.split() if w not in('the',))
sk={}
for k in S:sk.setdefault(norm(k.split('|')[0]),[]).append(k)
ck={norm(k):k for k in C}
def best(n,pool):
    if n in pool:return n
    m=difflib.get_close_matches(n,list(pool),1,0.72);return m[0] if m else None
units={};miss_s=[];miss_c=[]
for f in sorted(glob.glob('data/units/*.json')):
    u=json.load(open(f));n=u['name'];nn=norm(n)
    nn2=norm(n.split(',')[0]) if 'Inferno Squad' in n else nn
    b=best(nn2,sk);c=best(nn2,ck)
    if not b:miss_s.append(n)
    if not c:miss_c.append(n)
    units[n]={'name':n,'stamina':u['stamina'],'durability':u['durability'],'tags':u['tags'],'stances':sk[b] if b else [],'card':C[ck[c]][0] if c else None,'cardBack':C[ck[c]][1] if c else None,'stanceMatch':b,'cardMatch':c}
json.dump(units,open('data/game_units.json','w'),indent=1,ensure_ascii=False)
print(len(units),'sin postura',miss_s,'\nsin carta',miss_c)
