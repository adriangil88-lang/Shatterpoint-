# Aplica data/api/units_api.json (shatterpoint-miniatures.eu/api/units, datos vigentes = shatterpointdb) a data/unit_squad.json y ui/data/game_data.json:
# puntos SP/PC, eras (iconos de la carta; el API trae el rango Cross-Era expandido) y FUERZA (V) de cada Unidad (la reserva de Fuerza = suma de las Fuerzas de las Unidades del equipo).
import json,re,unicodedata
O=['FJ','RE','AR','NR'];E_={'FJ':'Fall of the Jedi','RE':'Reign of the Empire','AR':'Age of Rebellion','NR':'New Republic'}
def nm(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower();return re.sub(r'[^a-z0-9]','',s)
ALIAS={'landocalrissiangalacticentrepreneur':'landocalrissiangalacticentrepeneur'}
api={nm(u['n']):u for u in json.load(open('data/api/units_api.json'))}
def icons(codes):
    # el API trae todas las eras del rango; el icono muestra los extremos (cada era intermedia se infiere): se guardan los extremos
    ix=sorted(O.index(c) for c in codes);return [E_[O[ix[0]]]] if ix[0]==ix[-1] else [E_[O[ix[0]]],E_[O[ix[-1]]]]
sq=json.load(open('data/unit_squad.json'));gd=json.load(open('ui/data/game_data.json'))
chg=[]
for k in gd:
    a=api.get(nm(k)) or api.get(ALIAS.get(nm(k),'-'))
    if not a:print('SIN API',k);continue
    pts=a['sp'] if a['tc']=='prim' else a['pc'];kind='PE' if a['tc']=='prim' else 'CP'
    old=gd[k].get('squad') or {}
    # eras: si el rango expandido del dato actual ya coincide con el API se conservan los iconos actuales (no se pierde información de qué iconos se ven)
    cur=old.get('eras') or [];ixc=sorted(O.index({v:k_ for k_,v in E_.items()}[e]) for e in cur) if cur else []
    exp=[O[i] for i in range(ixc[0],ixc[-1]+1)] if ixc else []
    eras=cur if sorted(exp)==sorted(a['ec']) else icons(a['ec'])
    n={'points':pts,'kind':kind,'eras':eras,'force':a['f'],'source':'api:shatterpoint-miniatures.eu'}
    if (old.get('points'),old.get('kind'),old.get('eras'))!=(pts,kind,eras):chg.append((k,old.get('points'),old.get('kind'),old.get('eras'),'->',pts,kind,eras))
    gd[k]['squad']=n;sq[k]=n
for c in chg:print(c)
json.dump(sq,open('data/unit_squad.json','w'),ensure_ascii=False,indent=1)
json.dump(gd,open('ui/data/game_data.json','w'),ensure_ascii=False)
import collections;print(len(chg),collections.Counter(gd[k]['squad']['force'] for k in gd))
