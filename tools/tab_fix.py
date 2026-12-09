# Reescribe tablas de pericia EXACTAS (leídas de la imagen) en data/stances.json y data/stances_norm.json.
# Entradas: CRIT/HIT (ataque), BLOCK (defensa), Dn daño, X>Y modificar dado (tabla de ataque: BLOCK>MISS cambia dado de DEFENSA; tabla de defensa: CRIT>HIT cambia dado de ATAQUE),
# efectos: DASH JUMP CLIMB ADVANCE REPOSITION HEAL ACTIVE STRAIN DISARM EXPOSE PIN DISPLACE. Varios iconos en una misma entrada: unidos con '+'.
import json
def settab(key,ranged=None,melee=None,defense=None):
    for P in ('data/stances.json','data/stances_norm.json'):
        D=json.load(open(P));v=D[key]
        for f,rows in (('ranged',ranged),('melee',melee),('defense',defense)):
            if rows is not None:
                v[f]['table']=[[a,b] for a,b in rows];v[f]['exact']=True
        json.dump(D,open(P,'w'),ensure_ascii=False,indent=0)
    print('OK',key)
