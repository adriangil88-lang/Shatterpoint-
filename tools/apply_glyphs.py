import json,re,sys
res=json.load(open('/tmp/glyph_res.json'));p='/home/claude/work/ui/data/game_data.json';g=json.load(open(p))
CAN={'DMISS':'FAIL','MISS':'FAIL','BLOCK':'BLOCK','CRIT':'CRIT','HIT':'STRIKE','XP':'XPA','DXP':'XPD','DXP2':'XPD'}
OK={'BLOCK':{'FAIL','BLOCK'},'CRIT':{'CRIT','XPA'},'IMPACT':{'STRIKE'},'STRIKE':{'STRIKE'},'DIE':{'XPD'},'DEFENSE-FACE':{'XPD'},'DEFENSE-EXPERTISE':{'XPD'},'DEFENSE-B':{'XPD'},'DEFENSE-A':{'BLOCK'},'EVADE':{'XPD'},'BLOCK-ICON':{'FAIL','BLOCK'}}
chg=[];skipped=[]
for n,u in g.items():
    r=res[n]
    if not r['toks']:continue
    det=[CAN[d[1]] for d in r['det']];toks=r['toks']
    if len(det)!=len(toks) or any(det[i] not in OK.get(toks[i][1],det[i:i+1]) for i in range(len(det))):skipped.append((n,[t[1] for t in toks],det));continue
    it=iter(det)
    for a in u['abilityImpl']:
        t=a.get('text') or ''
        def sub(m):
            k=m.group(1)
            if k in('STATUS','HEAL','MELEE','RANGED','ADVANCE','PUSH','REPOSITION','DISARM','PIN-OR-DISARM'):return m.group(0)
            return '['+next(it)+']'
        nt=re.sub(r'\[([A-Z-]+)\?\]',sub,t)
        if nt!=t:a['text']=nt;chg.append((n,a['name'],nt[:150].replace('\n',' ')))
json.dump(g,open(p,'w'),ensure_ascii=False)
print('cambiadas',len(chg),'saltadas',len(skipped))
for s in skipped:print('SKIP',s)
json.dump(chg,open('/tmp/glyph_chg.json','w'),ensure_ascii=False)
