import json,sys,os
# uso: fx.py "Unidad|A" nid=TOKEN ...  (acumula en /tmp/fixes.json y en data/tree_fixes.json)
P='data/tree_fixes.json'
F=json.load(open(P)) if os.path.exists(P) else {}
k=sys.argv[1];F.setdefault(k,{})
for a in sys.argv[2:]:
    n,t=a.split('=',1);F[k][n]=t
json.dump(F,open(P,'w'),ensure_ascii=False,indent=0);print(k,F[k])
