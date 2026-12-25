#!/usr/bin/env python3
# Mutación del ORÁCULO 38 (cambio de Postura por capacidad). Uso: MUT_N=40 MUT_SEED=83 python3 mutate35.py [M1 ...]  (NUNCA a la vez que otra auditoría)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak38/'
E1="Paz Vizsla";E2="Queen Padmé Amidala|Crosshair"
M=[
 ('M1 Paz ofrece la reactiva sin exigir Heavy Firepower','engine/attack.js',"      if(i.stance_name&&!(U2.stance&&U2.stance.stance===i.stance_name))continue;\n      if(i.melee_only&&akind!=='melee')continue;","      if(i.melee_only&&akind!=='melee')continue;",'r-'),
 ('M2 El ataque de la reactiva lanza un dado menos','engine/attack.js',"\n      yield* attackFlow(g,{attacker:{owner:defender.owner,unit:U2.id,char:mover.id,stance:st,extraDice:0,hadFocus:false,fixedAtk:i.dice}","\n      yield* attackFlow(g,{attacker:{owner:defender.owner,unit:U2.id,char:mover.id,stance:st,extraDice:0,hadFocus:false,fixedAtk:i.dice-1}",'r-'),
 ('M3 La reactiva no cobra el recargo por fichas','engine/attack.js',"const i=ab.impl,cost=(ab.force?+ab.force:0)+xcA(ab,U2);\n      if(!fok(g,P,U2,cost))continue;\n      if(i.stance_name","const i=ab.impl,cost=(ab.force?+ab.force:0);\n      if(!fok(g,P,U2,cost))continue;\n      if(i.stance_name",'r-'),
 ('M4 La reactiva se ofrece sin Fuerza suficiente','engine/attack.js',"      if(!fok(g,P,U2,cost))continue;\n      if(i.stance_name","      if(i.stance_name",'r-'),
 ('M5 El ataque de la reactiva es cuerpo a cuerpo','engine/attack.js',"fixedAtk:i.dice},defender:{owner:attacker.owner,unit:attacker.unit,char:attacker.char,stance:A.stance,extraDice:0},kind:'ranged'});\n      g.lastAtkTarget=save;","fixedAtk:i.dice},defender:{owner:attacker.owner,unit:attacker.unit,char:attacker.char,stance:A.stance,extraDice:0},kind:'melee'});\n      g.lastAtkTarget=save;",'r-'),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v=J.get('oraculo38',{}).get('V',{})
        hit=[k for k in v if k.startswith(key)]
        print(name,'->','DETECTADA por '+','.join(hit) if hit else 'NO DETECTADA (V38 %s)'%list(v),flush=True)
    except Exception as e:print(name,'-> error',e,flush=True)
    finally:shutil.copy(B+f,U+f)
