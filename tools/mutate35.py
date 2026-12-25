#!/usr/bin/env python3
# Mutación del ORÁCULO 35 (cambio de Postura por capacidad). Uso: MUT_N=40 MUT_SEED=83 python3 mutate35.py [M1 ...]  (NUNCA a la vez que otra auditoría)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak35/'
E1="General Anakin Skywalker|Paz Vizsla";E2="Grand Inquisitor, Fallen Jedi|Jedi Master Mace Windu"
M=[
 ('M1 Inquisidor: +1 dado de defensa en vez de +2','engine/attack.js',"extraDef+=op.dice;announce(g,`${D.name} añade ${op.dice} dados","extraDef+=op.dice-1;announce(g,`${D.name} añade ${op.dice} dados",'g-'),
 ('M2 Oferta de cambio incluye la Postura activa','engine/actions.js',"if(s.action==='STANCE')return Object.keys(U.stances).filter(k=>k!==U.stanceKey).map(","if(s.action==='STANCE')return Object.keys(U.stances).map(",'s-'),
 ('M3 CHANGE_STANCE no actualiza la carta (stance)','engine/actions.js',"if(act.type==='CHANGE_STANCE'&&!(pd.sub&&pd.sub.flow)){U.stance=U.stances[act.key];U.stanceKey=act.key;","if(act.type==='CHANGE_STANCE'&&!(pd.sub&&pd.sub.flow)){U.stanceKey=act.key;",'s-'),
 ('M4 CHANGE_STANCE no actualiza la clave','engine/actions.js',"if(act.type==='CHANGE_STANCE'&&!(pd.sub&&pd.sub.flow)){U.stance=U.stances[act.key];U.stanceKey=act.key;","if(act.type==='CHANGE_STANCE'&&!(pd.sub&&pd.sub.flow)){U.stance=U.stances[act.key];",'s-'),
 ('M5 Reactiva tras combate paga sin recargo por fichas de Herida/Lesión','engine/actions.js',"if(act.type==='AFTER_USE'){const ab=(U.abilityImpl||[]).find(x=>x.id===act.id);const full2=abFull(U,ab),cost=","if(act.type==='AFTER_USE'){const ab=(U.abilityImpl||[]).find(x=>x.id===act.id);const full2=(ab.force||0),cost=",'a-'),
]
only=sys.argv[1:];N=os.environ.get('MUT_N','40');S=os.environ.get('MUT_SEED','83')
for f in {m[1] for m in M}:
    if not os.path.exists(B+f):
        os.makedirs(os.path.dirname(B+f),exist_ok=True);shutil.copy(U+f,B+f)
env=dict(os.environ,FORCEU0=E1,FORCEU1=E2)
for name,f,old,new,key in M:
    if only and name.split()[0] not in only:continue
    s=open(B+f).read()
    if s.count(old)!=1:print(name,'-> NO APLICA (',s.count(old),')');continue
    open(U+f,'w').write(s.replace(old,new))
    try:
        subprocess.run(['node','audit_selfplay.mjs','std','0',N,S],cwd='/home/claude/work/tools',capture_output=True,timeout=900,env=env)
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v=J.get('oraculo35',{}).get('V',{})
        hit=[k for k in v if k.startswith(key)]
        print(name,'->','DETECTADA por '+','.join(hit) if hit else 'NO DETECTADA (V35 %s)'%list(v),flush=True)
    except Exception as e:print(name,'-> error',e,flush=True)
    finally:shutil.copy(B+f,U+f)
