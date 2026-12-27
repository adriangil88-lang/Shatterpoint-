#!/usr/bin/env python3
# Mutación del ORÁCULO 52 (objetivos de choose_obj / contesting). MUT_MODE=std MUT_N=10 MUT_SEED=61 python3 mutate52.py [M1 ...] (NUNCA a la vez que otra auditoría)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak52/';AC='engine/actions.js'
POOL=open('/home/claude/work/tools/ko_clean_pool.txt').read();FX={'KOPOOL':POOL}
M=[
 ('M1 choose_obj sin rango',AC,"(op.range==null||mine.some(c=>Geo.gap(c,{x:o.x,y:o.y,r:0})<=Geo.rangeMM(op.range)+1e-9))","true",'obj-',FX),
 ('M2 choose_obj ignora Activo',AC,"(!op.active||o.active)&&","",'obj-',FX),
 ('M3 opp_control sin oponente',AC,"(!op.opp_control||(o.active&&o.control!=null&&o.control!==p))","(!op.opp_control||(o.active&&o.control!=null))",'obj-',FX),
 ('M4 contesting_enemy sin alcance',AC,"cont.has(c.id)&&mine.some(m=>Geo.inRange(m,c,op.range)));\n      if(!fl.length){t.chosen=null","cont.has(c.id));\n      if(!fl.length){t.chosen=null",'cont-',FX),
 ('M5 enemy_contesting sin Activo',AC,"if(!ob.active||!contesting(g,ob)[c.owner]","if(!contesting(g,ob)[c.owner]",'encont-',FX),
 ('M6 near_own rango +1',AC,"Geo.gap(o0,c)<=Geo.rangeMM(op.range)+1e-9);","Geo.gap(o0,c)<=Geo.rangeMM(op.range+1)+1e-9);",'near-',FX),
 ('M7 not_mine ignorado',AC,"&&(!op.not_mine||o.control!==p)","",'obj-',FX),
]
only=sys.argv[1:];N=os.environ.get('MUT_N','10');S=os.environ.get('MUT_SEED','61');MODE=os.environ.get('MUT_MODE','std')
for f in {m[1] for m in M}:
    if not os.path.exists(B+f):
        os.makedirs(os.path.dirname(B+f),exist_ok=True);shutil.copy(U+f,B+f)
for name,f,old,new,key,*xe in M:
    if only and name.split()[0] not in only:continue
    s=open(B+f).read()
    if s.count(old)<1:print(name,'-> NO APLICA (',s.count(old),')');continue
    open(U+f,'w').write(s.replace(old,new,1))
    try:
        subprocess.run(['node','audit_selfplay.mjs',MODE,'0',N,S],cwd='/home/claude/work/tools',capture_output=True,timeout=1700,env=dict(os.environ,**(xe[0] if xe else {})))
        J=json.load(open('/home/claude/work/data/audit_selfplay_'+MODE+'.json'));v=J.get('oraculo52',{}).get('V',{})
        hit=[k for k in v if k.startswith(key)]
        print(name,'->','DETECTADA por '+','.join(hit) if hit else 'NO DETECTADA (V52 %s)'%list(v),flush=True)
    except Exception as e:print(name,'-> error',e,flush=True)
    finally:shutil.copy(B+f,U+f)
