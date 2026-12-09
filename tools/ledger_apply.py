import json,sys,glob,os
L=json.load(open('data/rules_ledger.json'));by={e['id']:e for e in L};n=0
for f in glob.glob('/tmp/ruleres/*.json'):
    r=json.load(open(f));name=os.path.basename(f)[:-5]
    for i in r['ok']:
        e=by.get(i)
        if e and e['status']=='conforme_codigo':
            e['status']='conforme_test';e['evidence']=f'tools/test_rules_{name}.mjs (regla {i})';n+=1
json.dump(L,open('data/rules_ledger.json','w'),indent=1,ensure_ascii=False)
from collections import Counter;print('flipped',n,Counter(e['status'] for e in L))
