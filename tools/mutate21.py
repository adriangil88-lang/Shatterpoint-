#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 20: rompe una regla del motor a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate19.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak21/'
M=[
 ('M1 el Clever Ploy refresca 3 de Fuerza','engine/game.js',"case'PLOY_REFRESH':{const add=Math.min(2,P.force.max-P.force.cur)","case'PLOY_REFRESH':{const add=Math.min(3,P.force.max-P.force.cur)",'ploy-refresh'),
 ('M2 el Clever Ploy cura 4 de daño','engine/game.js',"const d=Math.min(3,u.damage||0);u.damage=(u.damage||0)-d;","const d=Math.min(4,u.damage||0);u.damage=(u.damage||0)-d;",'ploy-heal'),
 ('M3 PLOY_MOVE no bloquea la activación','engine/game.js',"case'PLOY_MOVE':{announce(g,`${P.units[act.unit].name}: cada personaje puede hacer MOVE; la Unidad no se activa este Turno.`);_ployBlock(g,p,act.unit);","case'PLOY_MOVE':{announce(g,`${P.units[act.unit].name}: cada personaje puede hacer MOVE; la Unidad no se activa este Turno.`);",'ploy-bloqueo'),
 ('M4 «We May Have Miscalculated» no retira el Control','engine/game.js',"if(o){o.control=null;announce(g,`Clever Ploy: se retiran","if(o){announce(g,`Clever Ploy: se retiran",'ploy-obj-control'),
 ('M5 el Clever Ploy empieza por el jugador inactivo','engine/game.js',"g.ploy={order:[g.active,1-g.active]","g.ploy={order:[1-g.active,g.active]",'ploy-orden'),
 ('M6 buscar en el mazo no quita la carta','engine/game.js',"const [d]=P.deck.splice(i,1);P.reserve=d;","const d=P.deck[i];P.reserve=d;",'ploy-search'),
 ('M7b revelar con Predominio es gratis','engine/game.js',"if(act.type==='STRUGGLE_FORCE')Pp.force.cur-=1;else removeMomentum(g.meter,opp,g.log);","if(act.type==='STRUGGLE_FORCE')Pp.force.cur-=1;",'reveal-coste'),
 ('M7 revelar una carta cuesta 0','engine/game.js',"if(act.type==='STRUGGLE_FORCE')Pp.force.cur-=1;else removeMomentum","if(act.type==='STRUGGLE_FORCE')Pp.force.cur-=0;else removeMomentum",'reveal-coste'),
 ('M8 se revela con sólo 2 objetivos controlados','engine/game.js',"&&controlledBy(g,p)>=3){\n    const opp=1-p","&&controlledBy(g,p)>=2){\n    const opp=1-p",'reveal-condicion'),
 ('M9 la ficha prioritaria no se retira al cambiar de confrontación','engine/objectives.js',"o.control=null;delete o.priority;","o.control=null;",'prioridad-activo'),
 ('M10 la tirada de prioridad usa el icono equivocado','engine/game.js',"const tgt=mp.icons&&(g.objectives||[]).find(o=>o.id===mp.icons[f]);","const tgt=mp.icons&&(g.objectives||[]).find(o=>o.id===mp.icons[f==='BLOCK'?'XP':f]);",'prioridad-mapa'),
 ('M11 Dooku no paga el recargo por Herida','engine/attack.js',"const XW=ab?xcA(ab,DU):0,","const XW=0,",'coste-variable-extra|fuerza-libro-cuentas'),
]
only=sys.argv[1:]
N=os.environ.get('MUT_N','30');S=os.environ.get('MUT_SEED','91')
for f in {m[1] for m in M}:
    if not os.path.exists(B+f):
        os.makedirs(os.path.dirname(B+f),exist_ok=True);shutil.copy(U+f,B+f)
for name,f,old,new,key in M:
    if only and name.split()[0] not in only:continue
    s=open(B+f).read()
    if s.count(old)!=1:print(name,'-> NO APLICA (',s.count(old),'coincidencias)');continue
    open(U+f,'w').write(s.replace(old,new))
    try:
        subprocess.run(['node','audit_selfplay.mjs','std','0',N,S],cwd='/home/claude/work/tools',capture_output=True,timeout=900)
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v={**J['oraculo21']['V'],**J['oraculo20']['V'],**J['oraculo19']['V'],**J['oraculo18']['V'],**J['oraculo17']['V'],**J['oraculo16']['V'],**J['oraculo15']['V'],**J['oraculo14']['V'],**J['oraculo13']['V'],**J['oraculo12']['V'],**J['oraculo11']['V'],**J['oraculo10']['V']}
        ks=key.split('|')
        print(name,'->','DETECTADA por '+','.join(k for k in v if any(k==x or k.startswith(x) for x in ks)) if any(k==x or k.startswith(x) for k in v for x in ks) else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
