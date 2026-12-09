# Correcciones de posturas según DOC50 v1.4 (imágenes) y erratas de shatterpointdb. Aplica sobre ui/data/game_data.json y data/stances_norm.json.
import json,sys
FIX=json.load(open('data/stance_fix_v14.json'))
def apply(sd,f):
    for k,v in f.items():
        if k=='tree_nodes':
            for nid,val in v.items():sd['tree']['nodes'][nid][2]=val
        elif k=='tree_new':sd['tree']=v
        elif k=='tree_edges_add':sd['tree']['edges']+=v
        elif k=='melee_table':sd['melee']['table']=v
        else:sd[k]=v
gd=json.load(open('ui/data/game_data.json'));sn=json.load(open('data/stances_norm.json'))
for key,f in FIX.items():
    us=[n for n,v in gd.items() if key in v.get('stanceData',{})];assert len(us)==1,(key,us)
    apply(gd[us[0]]['stanceData'][key],f)
    try:
        if key in sn:apply(sn[key],f)
    except Exception as e:print('stances_norm no aplicable',key,e)
json.dump(gd,open('ui/data/game_data.json','w'),ensure_ascii=False);json.dump(sn,open('data/stances_norm.json','w'),ensure_ascii=False,indent=1)
print('aplicadas',len(FIX))
