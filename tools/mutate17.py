#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 17: rompe una regla del motor a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate17.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak17/'
M=[
 ('M1 Ponerse a cubierto ignora el terreno al empujar','engine/actions.js',"d=pushDest(g,ch,Math.cos(a),Math.sin(a),1)","d={x:ch.x+Math.cos(a)*Geo.rangeMM(1),y:ch.y+Math.sin(a)*Geo.rangeMM(1)}",'sobre-infranqueable|cuelga|solape-peanas|campo'),
 ('M2 el empuje ignora el terreno','engine/push.js',"    if(blocked)break;","    if(false)break;",'sobre-infranqueable|escenario-empuje'),
 ('M3 el empuje ignora el borde del campo','engine/push.js',"    if(!Geo.inField(t))break;","",'campo|escenario-empuje|escenario-campo'),
 ('M4 el empuje ignora otros personajes','engine/push.js',"    if(others.some(o=>o.z>=ch.z-Geo.rangeMM(Geo.CFG.levelDiff)&&Math.hypot(o.x-t.x,o.y-t.y)<o.r+t.r))break;","",'solape-peanas|escenario-empuje'),
 ('M5 el movimiento termina sobre Infranqueable','engine/geometry.js',"for(const t of terrain)if(t.impassable&&overlaps(d,t)&&","for(const t of terrain)if(false&&t.impassable&&overlaps(d,t)&&",'escenario-sobre-infranqueable|sobre-infranqueable'),
 ('M6 el movimiento solapa otra peana','engine/geometry.js',"Math.hypot(o.x-d.x,o.y-d.y)<o.r+d.r-1e-9)return{ok:false,why:'solapa otra peana'}","Math.hypot(o.x-d.x,o.y-d.y)<0)return{ok:false,why:'solapa otra peana'}",'escenario-solape-peanas|solape-peanas|escenario-peana-rechazado'),
 ('M7 el movimiento termina colgando de una parte de terreno','engine/geometry.js',"if(hangs(d,terrain))return","if(false&&hangs(d,terrain))return",'escenario-cuelga|cuelga'),
 ('M8 el movimiento sale del campo','engine/geometry.js',"if(!inField(d))return{ok:false,why:'fuera del campo'};","",'escenario-campo|escenario-fuera-rechazado|campo'),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v={**J['oraculo17']['V'],**J['oraculo16']['V'],**J['oraculo15']['V'],**J['oraculo14']['V'],**J['oraculo13']['V'],**J['oraculo12']['V'],**J['oraculo11']['V'],**J['oraculo10']['V']}
        ks=key.split('|')
        print(name,'->','DETECTADA por '+','.join(k for k in v if any(k==x or k.startswith(x) for x in ks)) if any(k==x or k.startswith(x) for k in v for x in ks) else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
