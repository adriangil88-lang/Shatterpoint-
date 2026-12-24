#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 23: rompe una regla del motor a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate19.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak23/'
M=[
 ('M1 el trabado ignora el nivel de altura','engine/geometry.js',"export const engagedWith=(a,b,terrain)=>inRange(a,b,2)&&sameLevel(a,b)&&hasLOS(a,b,terrain);","export const engagedWith=(a,b,terrain)=>inRange(a,b,2)&&hasLOS(a,b,terrain);",'blancos-sobra-melee|trabado-oferta|blancos-sobra-distancia|escena-trabado'),
 ('M2 el trabado ignora la línea de visión','engine/geometry.js',"export const engagedWith=(a,b,terrain)=>inRange(a,b,2)&&sameLevel(a,b)&&hasLOS(a,b,terrain);","export const engagedWith=(a,b,terrain)=>inRange(a,b,2)&&sameLevel(a,b);",'blancos-sobra-melee|escena-trabado|trabado-oferta|blancos-sobra-distancia'),
 ('M3 el trabado sólo a Alcance 1','engine/geometry.js',"export const engagedWith=(a,b,terrain)=>inRange(a,b,2)&&sameLevel(a,b)&&hasLOS(a,b,terrain);","export const engagedWith=(a,b,terrain)=>inRange(a,b,1)&&sameLevel(a,b)&&hasLOS(a,b,terrain);",'blancos-falta-melee|escena-trabado|blancos-falta-distancia|libre-oferta'),
 ('M4 se ataca a distancia estando trabado','engine/actions.js',"if(!s.meleeOnly&&st.ranged&&!jailGuard(g,p)&&!isEngaged(g,ch)&&!noRanged(g,o)&&Geo.inRange(ox,o,st.ranged.range)","if(!s.meleeOnly&&st.ranged&&!jailGuard(g,p)&&!noRanged(g,o)&&Geo.inRange(ox,o,st.ranged.range)",'blancos-sobra-distancia'),
 ('M5 alcance a distancia +1','engine/actions.js',"Geo.inRange(ox,o,st.ranged.range)&&Geo.hasLOS(ox,o,g.terrain||[]))out.push({type:'ATTACK',kind:'ranged',target:o.id});","Geo.inRange(ox,o,st.ranged.range+1)&&Geo.hasLOS(ox,o,g.terrain||[]))out.push({type:'ATTACK',kind:'ranged',target:o.id});",'blancos-sobra-distancia|ataque-blanco-legal'),
 ('M6 el ataque a distancia ignora la línea de visión','engine/actions.js',"Geo.inRange(ox,o,st.ranged.range)&&Geo.hasLOS(ox,o,g.terrain||[]))out.push({type:'ATTACK',kind:'ranged',target:o.id});","Geo.inRange(ox,o,st.ranged.range))out.push({type:'ATTACK',kind:'ranged',target:o.id});",'blancos-sobra-distancia|ataque-blanco-legal'),
 ('M7 no se puede atacar cuerpo a cuerpo a Unidades heridas','engine/actions.js',"if(!s.rangedOnly&&st.melee&&Geo.engagedWith(ch,o,g.terrain||[]))out.push","if(!s.rangedOnly&&st.melee&&!g.players[o.owner].units[o.unit].wounded&&Geo.engagedWith(ch,o,g.terrain||[]))out.push",'blancos-falta-melee'),
 ('M8 una Unidad herida traba a efectos de ataque a distancia','engine/actions.js',"&&!g.players[o.owner].units[o.unit].wounded&&Geo.engagedWith(c,o,g.terrain||[]));","&&Geo.engagedWith(c,o,g.terrain||[]));",'blancos-falta-distancia|libre-oferta|trabado-oferta'),
 ('M9 nadie está trabado a efectos de movimiento y disparo','engine/actions.js',"export const isEngaged=(g,c)=>enemyEngaging(g,c).length>0;","export const isEngaged=(g,c)=>false&&enemyEngaging(g,c).length>0;",'trabado-oferta|blancos-sobra-distancia'),
 ('M10 el nivel de altura cuenta el doble','engine/geometry.js',"export const sameLevel=(a,b)=>Math.abs(a.z-b.z)<=rangeMM(CFG.levelDiff)+1e-9;","export const sameLevel=(a,b)=>Math.abs(a.z-b.z)<=2*rangeMM(CFG.levelDiff)+1e-9;",'blancos-sobra-melee|escena-trabado|blancos-sobra-distancia'),
 ('M11 la línea de visión sólo muestrea 9 puntos de cada peana','engine/geometry.js',"const PA=[...pts(a),...ext(a)],PB=[...pts(b),...ext(b)];","const PA=[...pts(a)],PB=[...pts(b)];",'escena-los|escena-motor|blancos-falta-distancia|blancos-falta-melee'),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v={**J['oraculo23']['V'],**J['oraculo22']['V'],**J['oraculo21']['V'],**J['oraculo20']['V'],**J['oraculo19']['V'],**J['oraculo18']['V'],**J['oraculo17']['V'],**J['oraculo16']['V'],**J['oraculo15']['V'],**J['oraculo14']['V'],**J['oraculo13']['V'],**J['oraculo12']['V'],**J['oraculo11']['V'],**J['oraculo10']['V']}
        ks=key.split('|')
        print(name,'->','DETECTADA por '+','.join(k for k in v if any(k==x or k.startswith(x) for x in ks)) if any(k==x or k.startswith(x) for k in v for x in ks) else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
