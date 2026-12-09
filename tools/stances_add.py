import json,os
P='data/stances.json'
def add(entries):
    D=json.load(open(P)) if os.path.exists(P) else {}
    for k,v in entries.items(): D[k]=v
    json.dump(D,open(P,'w'),ensure_ascii=False,indent=0)
    print(len(D))

def T(start,nodes,edges=None): return {"approx":True,"start":start,"nodes":nodes,"edges":edges or []}
def R(rng,atk,dfn,wp,tab): return {"range":rng,"atk":atk,"def":dfn,"weapon":wp,"table":tab}
def ML(atk,dfn,wp,tab): return {"atk":atk,"def":dfn,"weapon":wp,"table":tab}
def F(name,ranged,melee,dn,dt,tree,rdef=None):
    d={"stance":name,"ranged":ranged,"melee":melee,"defense":{"name":dn,"table":dt},"tree":tree}
    if rdef is not None: d["ranged_def"]=rdef
    return d
PHB={"stance":None,"placeholder":True}
