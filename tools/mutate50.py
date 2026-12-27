#!/usr/bin/env python3
# Mutación del ORÁCULO 50 (Ventajas KO: Covert, Lie in Wait, Sleeper, Deft, Operator, Silver Tongued). Uso: MUT_N=12 MUT_SEED=31 python3 mutate50.py [M1 ...]  (NUNCA a la vez que otra auditoría)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak50/'
POOL=open('/home/claude/work/tools/ko_clean_pool.txt').read()
FA='Covert Operations,Deft,Silver Tongued,Lie in Wait,Imperial Authority';FS='Operator,Deft,Silver Tongued,Sleeper Agent,Imposing'
FX={'KOPOOL':POOL,'KOADV_A':FA,'KOADV_S':FS}
FX2={'KOPOOL':POOL,'KOADV_A':FA,'KOADV_S':'Deft,Silver Tongued,Sleeper Agent,Imposing'}
AD='engine/advantage.js';AC='engine/actions.js';JB='engine/jailbreak.js';OP='engine/ops.js';DP='engine/deploy.js'
M=[
 ('M1 Covert Operations a G6',AD,"if(!U||!VU||U.role==='Primary'||(U.squad??null)!==(VU.squad??null))return 1;return 3;}","if(!U||!VU||U.role==='Primary'||(U.squad??null)!==(VU.squad??null))return 1;return 6;}",'dep-covert-rango',FX),
 ('M2 Lie in Wait a G6 del borde',DP,"[3,25,50,73,96,112]:[3,25,50,73]","[3,25,50,73,96,112,150,190]:[3,25,50,73]",'dep-liw-borde',FX),
 ('M3 Sleeper Agent sin reserva',AD,"if(n==='Lie in Wait'||n==='Sleeper Agent'){const P=","if(n==='Lie in Wait'){const P=",'res-orden',FX),
 ('M4 Deft cambia 2 dados',AD,"const m=Math.max(1,n+s.d);","const m=Math.max(1,n+s.d*2);",'deft-valor',FX),
 ('M5 Operator no devuelve la ficha',JB,"if(ret!==undefined)op.pool.push(ret);","",'op-conserva',FX),
 ('M6 Operator sin ser Veterano',JB,"if(!U||U.defeated||!V.names.includes('Operator'))return false;","if(!U||U.defeated)return false;",'op-ilegal',FX2),
 ('M7 Silver Tongued HIT sin DASH',AC,"if(f==='HIT'||f==='CRIT'){announce(g,`«${ab.name}»: el personaje elegido hace DASH","if(f==='CRIT'){announce(g,`«${ab.name}»: el personaje elegido hace DASH",'st-dash',FX),
 ('M8 Silver Tongued sin estado',AC,"announce(g,`«${ab.name}»: ${g.players[own].units[un].name} recibe ${STATUS[st]}.`);giveStatus(g,own,un,st);})();","announce(g,`«${ab.name}»: ${g.players[own].units[un].name} recibe ${STATUS[st]}.`);})();",'st-estado-real',FX),
 ('M9 Deft sin disputar',AD,"return (g.objectives||[]).some(o=>o.active&&contestingFn(g,o)[p].some(c=>c.unit===V.unit&&!c.defeated))?U:null;}","return U;}",'deft-ilegal',FX),
 ('M10 Operator sin ficha adicional',JB,"if(op.pool.length){const r=rngOf(g);extra=","if(false){const r=rngOf(g);extra=",'op-',FX),
]
only=sys.argv[1:];N=os.environ.get('MUT_N','12');S=os.environ.get('MUT_SEED','31')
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_ko.json'));v=J.get('oraculo50',{}).get('V',{})
        hit=[k for k in v if k.startswith(key)]
        print(name,'->','DETECTADA por '+','.join(hit) if hit else 'NO DETECTADA (V50 %s)'%list(v),flush=True)
    except Exception as e:print(name,'-> error',e,flush=True)
    finally:shutil.copy(B+f,U+f)
