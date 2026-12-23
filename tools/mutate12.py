#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 12: rompe una regla del motor/datos a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate12.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak12/'
M=[
 ('M1 el empuje avanza un alcance menos','engine/push.js',"const L=Geo.rangeMM(n);","const L=Geo.rangeMM(Math.max(0,n-1));",'empuja-longitud'),
 ('M2 el empuje ignora el borde del campo','engine/push.js',"if(!Geo.inField(t))break;","",'empuja-'),
 ('M3 el empuje atraviesa personajes','engine/push.js',"if(others.some(o=>o.z>=ch.z-Geo.rangeMM(Geo.CFG.levelDiff)&&Math.hypot(o.x-t.x,o.y-t.y)<o.r+t.r))break;","",'empuja-'),
 ('M4 el empuje no se detiene en terreno','engine/push.js',"if(blocked)break;","",'empuja-'),
 ('M5 el empuje va en dirección contraria','engine/push.js',"if(mode==='toward'){dx=-dx;dy=-dy;}","if(mode!=='toward'){dx=-dx;dy=-dy;}",'empuja-direccion'),
 ('M6 el empuje se frena contra personajes derrotados','engine/push.js',"o.id!==ch.id&&!o.defeated);","o.id!==ch.id);",'empuja-parada-injustificada'),
 ('M7 tabla de alcances: Alcance 3 erróneo','engine/geometry.js',"3:152.4,","3:150,",'datos-alcances'),
 ('M8 la ficha de Struggle se mueve un paso de menos','engine/meter.js',"for(let i=0;i<n;i++){\n    const nx=m.conf+s;","for(let i=0;i<n-1;i++){\n    const nx=m.conf+s;",'struggle-'),
 ('M9 las fichas de Resguardo no se pierden al trabarse','engine/game.js',"U.cover=0;announce(g,`${U.name} se traba con un enemigo:","announce(g,`${U.name} se traba con un enemigo:",'resguardo-enzarzada'),
 ('M10 las fichas de Resguardo no se pierden al activarse','engine/game.js',"  if(u)u.cover=0;\n  enterActivation(g,unitId);","  enterActivation(g,unitId);",'resguardo-activacion'),
 ('M11 quitar daño a una Herida no la reevalúa','engine/effects.js',"if(u.damage>=u.stamina&&!u.wounded&&!u.defeated){u.wounded=true;","if(false&&u.damage>=u.stamina&&!u.wounded&&!u.defeated){u.wounded=true;",'herida-umbral'),
 ('M12 canMoveTo bloqueado por peanas de Derrotados','engine/geometry.js',"for(const o of chars)if(o.id!==ch.id&&!o.defeated&&Math.abs(o.z-d.z)","for(const o of chars)if(o.id!==ch.id&&Math.abs(o.z-d.z)",'mov-'),
 ('M13 el solape círculo–rectángulo vuelve a usar el cuadrado envolvente','engine/geometry.js',"{const cx=Math.max(t.x,Math.min(o.x,t.x+t.w)),cy=Math.max(t.y,Math.min(o.y,t.y+t.h));return Math.hypot(o.x-cx,o.y-cy)<=o.r+e;}","{return o.x+o.r>=t.x-e&&o.x-o.r<=t.x+t.w+e&&o.y+o.r>=t.y-e&&o.y-o.r<=t.y+t.h+e;}",'geom-escenario-esquina'),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v={**J['oraculo12']['V'],**J['oraculo11']['V'],**J['oraculo1']['V']} if 'oraculo1' in J else {**J['oraculo12']['V'],**J['oraculo11']['V']}
        print(name,'->','DETECTADA por '+key if any(k==key or k.startswith(key) for k in v) else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
