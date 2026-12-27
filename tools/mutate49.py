#!/usr/bin/env python3
# Mutación del ORÁCULO 49 (Ventajas KO restantes). Uso: MUT_N=20 MUT_SEED=21 python3 mutate49.py [M1 ...]  (NUNCA a la vez que otra auditoría)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak49/'
POOL=open('/home/claude/work/tools/ko_clean_pool.txt').read()
FA='Provide Intel,Skulk,Reckless,Hidden Cache,Fortified Position,Escape Lines';FS='Skulk,Reckless,Hidden Cache,Fortified Position,Escape Lines'
FX={'KOPOOL':POOL,'KOADV_A':FA,'KOADV_S':FS,'KOFORCE49':'1','KOTELE49':'1'}
AD='engine/advantage.js';GM='engine/game.js';AC='engine/actions.js';DP='engine/deploy.js'
M=[
 ('M1 Emplaced Weapon 6 dados',AD,"export const EMPLACED={atk:7,","export const EMPLACED={atk:6,",'fort-dados',FX),
 ('M2 Fortified Position sin límite por Turno',AD,"if(V.used['fort:'+g.turn])return false;","",'fort-condiciones',FX),
 ('M3 Provide Intel con 2 fichas',GM,"if(U.intelTok>=3&&g.meter","if(U.intelTok>=2&&g.meter",'intel-conteo',FX),
 ('M4 Fortified Position a >G2 de aliados',AD,"if(mine.some(c=>gapPt(c,d)<=GeoV.rangeMM(5)+1e-9))continue;","if(mine.some(c=>gapPt(c,d)<=GeoV.rangeMM(2)+1e-9))continue;",'tok-fort-lejos',FX),
 ('M5 Skulk permite cualquier acción',AC,"if(skulk&&pd.actionsUsed.length>=2&&ac!=='COVER')return false;","",'skulk-ilegal',FX),
 ('M6 Hidden Cache cura tres veces',DP,"if(q.stage==='h1'){q.stage='h2';done=false;}","if(q.stage==='h1'||(q.stage==='h2'&&!q.x3)){q.x3=q.stage==='h2';q.stage='h2';done=false;}",'cache-max2',FX),
 ('M7 Reckless no devuelve la Fuerza',AD,"P.force.cur=Math.min(P.force.max!=null?P.force.max:P.force.cur+it.cost,P.force.cur+it.cost);koQueue(g,it.player,'spend');","koQueue(g,it.player,'spend');",'reck-fuerza',FX),
 ('M8 Escape Line sin Inmovilizado',AC,"giveStatus(g,c0.owner,c0.unit,'PIN');}}s.access=null","}}s.access=null",'esc-pin',FX),
 ('M9 Provide Intel con cualquier Unidad disputando',GM,"contesting(g,o)[g.active].some(c=>c.unit===V.unit&&!c.defeated)","contesting(g,o)[g.active].some(c=>!c.defeated)",'intel-',FX),
 ('M10 Hidden Cache a G5',DP,"Geo.inRange(c,{x:t.x,y:t.y,r:0},2))))q.push({p,unit:A.id,id:'adv:Hidden Cache'","Geo.inRange(c,{x:t.x,y:t.y,r:0},5))))q.push({p,unit:A.id,id:'adv:Hidden Cache'",'cache-cerca',FX),
]
only=sys.argv[1:];N=os.environ.get('MUT_N','12');S=os.environ.get('MUT_SEED','21')
for f in {m[1] for m in M}:
    if not os.path.exists(B+f):
        os.makedirs(os.path.dirname(B+f),exist_ok=True);shutil.copy(U+f,B+f)
for name,f,old,new,key,*xe in M:
    if only and name.split()[0] not in only:continue
    s=open(B+f).read()
    if s.count(old)<1:print(name,'-> NO APLICA (',s.count(old),')');continue
    open(U+f,'w').write(s.replace(old,new,1))
    try:
        subprocess.run(['node','audit_selfplay.mjs','ko','0',N,S],cwd='/home/claude/work/tools',capture_output=True,timeout=1700,env=dict(os.environ,**(xe[0] if xe else {})))
        J=json.load(open('/home/claude/work/data/audit_selfplay_ko.json'));v=J.get('oraculo49',{}).get('V',{})
        hit=[k for k in v if k.startswith(key)]
        print(name,'->','DETECTADA por '+','.join(hit) if hit else 'NO DETECTADA (V49 %s)'%list(v),flush=True)
    except Exception as e:print(name,'-> error',e,flush=True)
    finally:shutil.copy(B+f,U+f)
