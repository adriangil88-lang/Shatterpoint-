#!/usr/bin/env python3
# Mutación del ORÁCULO 48 (Ventajas KO sin dados). Uso: MUT_N=20 MUT_SEED=11 python3 mutate48.py [M1 ...]  (NUNCA a la vez que otra auditoría)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak48/'
POOL=open('/home/claude/work/tools/ko_clean_pool.txt').read()
FX={'KOPOOL':POOL,'KOADV_A':'Remorseless,Stalwart,Run Out the Clock,Reset the Clock,Special Surprise,Fight to the Last','KOADV_S':'Stalwart,Fight to the Last,Friends in High Places,Run Out the Clock,Remorseless,Special Surprise'}
AD='engine/advantage.js';EF='engine/effects.js';GM='engine/game.js'
M=[
 ('M1 Stalwart cuesta 0 de daño',AD,"announce(g,`${H.name} («Stalwart»): sufre 1 de daño; ${U.name} no gana ${STN[it.st]||it.st}.`);applyDamage(g,it.player,H.id,1);","announce(g,`${H.name} («Stalwart»): sufre 1 de daño; ${U.name} no gana ${STN[it.st]||it.st}.`);",'st-daño',FX),
 ('M2 Stalwart sin límite de alcance G5',AD,"if(!unitsWithin(g,owner,H.id,owner,unitId,5))return false;","",'st-sin-pregunta',FX),
 ('M3 Stalwart con Veterana Herida',AD,"if(!H||H.wounded||H.id===unitId)return false;\n  if(!unitsWithin","if(!H||H.id===unitId)return false;\n  if(!unitsWithin",'st-pregunta-ilegal',FX),
 ('M4 FtL daño 2->1',AD,"applyDamage(g,it.player,H.id,2);}","applyDamage(g,it.player,H.id,1);}",'ftl-efecto',FX),
 ('M5 FtL sin Lesión',AD,"U.injuries=(U.injuries||0)+1;U.wounded=false;","U.wounded=false;",'ftl-efecto',FX),
 ('M6 Special Surprise 4 dados',AD,"const faces=rollAttack(r,5);g.rngState=r.s;const n=faces.filter(f=>f==='HIT'||f==='CRIT').length;\n  announce(g,`${U.name} («Special","const faces=rollAttack(r,4);g.rngState=r.s;const n=faces.filter(f=>f==='HIT'||f==='CRIT').length;\n  announce(g,`${U.name} («Special",'ss-dados',FX),
 ('M7 Special Surprise 1 de daño fijo',AD,"announce(g,`${g.players[1-p].units[k].name} sufre ${n} de daño (Special Surprise).`);applyDamage(g,1-p,k,n);","announce(g,`${g.players[1-p].units[k].name} sufre ${n} de daño (Special Surprise).`);applyDamage(g,1-p,k,1);",'ss-daño',FX),
 ('M8 Friends in High Places 3 dados',AD,"const faces=rollAttack(r,4);g.rngState=r.s;const n=faces.filter(f=>f==='HIT'||f==='CRIT').length;\n      announce(g,`${H.name} («Friends","const faces=rollAttack(r,3);g.rngState=r.s;const n=faces.filter(f=>f==='HIT'||f==='CRIT').length;\n      announce(g,`${H.name} («Friends",'fhp-daño',FX),
 ('M9 Run Out the Clock repetible',EF,"&&!V.used.rotc&&g.meter.ko","&&g.meter.ko",'rotc-unica',FX),
 ('M10 Reset the Clock cada Turno',GM,"g.active===g.aggressor&&!g.aggFirstDone){g.aggFirstDone=true;","g.active===g.aggressor){g.aggFirstDone=true;",'rtc-unica',FX),
]
only=sys.argv[1:];N=os.environ.get('MUT_N','12');S=os.environ.get('MUT_SEED','11')
for f in {m[1] for m in M}:
    if not os.path.exists(B+f):
        os.makedirs(os.path.dirname(B+f),exist_ok=True);shutil.copy(U+f,B+f)
for name,f,old,new,key,*xe in M:
    if only and name.split()[0] not in only:continue
    s=open(B+f).read()
    if s.count(old)<1:print(name,'-> NO APLICA (',s.count(old),')');continue
    open(U+f,'w').write(s.replace(old,new))
    try:
        subprocess.run(['node','audit_selfplay.mjs','ko','0',N,S],cwd='/home/claude/work/tools',capture_output=True,timeout=1700,env=dict(os.environ,**(xe[0] if xe else {})))
        J=json.load(open('/home/claude/work/data/audit_selfplay_ko.json'));v=J.get('oraculo48',{}).get('V',{})
        hit=[k for k in v if k.startswith(key)]
        print(name,'->','DETECTADA por '+','.join(hit) if hit else 'NO DETECTADA (V48 %s)'%list(v),flush=True)
    except Exception as e:print(name,'-> error',e,flush=True)
    finally:shutil.copy(B+f,U+f)
