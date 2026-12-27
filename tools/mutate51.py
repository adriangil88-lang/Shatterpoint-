#!/usr/bin/env python3
# Mutación del ORÁCULO 50 (Ventajas KO: Covert, Lie in Wait, Sleeper, Deft, Operator, Silver Tongued). Uso: MUT_N=12 MUT_SEED=31 python3 mutate50.py [M1 ...]  (NUNCA a la vez que otra auditoría)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak51/'
POOL=open('/home/claude/work/tools/ko_clean_pool.txt').read()
FA='Covert Operations,Deft,Silver Tongued,Lie in Wait,Imperial Authority';FS='Operator,Deft,Silver Tongued,Sleeper Agent,Imposing'
FX={'KOPOOL':POOL}
FX2={'KOPOOL':POOL,'KOADV_A':FA,'KOADV_S':'Deft,Silver Tongued,Sleeper Agent,Imposing'}
AD='engine/advantage.js';AC='engine/actions.js';JB='engine/jailbreak.js';OP='engine/ops.js';DP='engine/deploy.js'
M=[
 ('M1 alternativas ignoradas',AC,"if(alts&&!alts.some(","if(false&&!alts.some(",'ch-',FX),
 ('M2 aliado sin filtro',AC,"if(rel==='ally'&&c.owner!==p)continue;","",'ch-',FX),
 ('M3 enemigo sin filtro',AC,"if(rel==='enemy'&&c.owner===p)continue;","",'ch-',FX),
 ('M4 sin non-Wounded',AC,"if(sel.not_wounded&&U.wounded)continue;","",'ch-',FX),
 ('M5 sin rango',AC,"if(sel.range!=null&&!me.some(","if(false&&!me.some(",'ch-',FX),
 ('M6 sin rol',AC,"if(!alts&&!isSelf&&sel.role&&sel.role.length&&!sel.role.includes(U.role))continue;","",'ch-',FX),
 ('M7 another incluye la propia Unidad',AC,"if(anotherSelf&&c.owner===p&&c.unit===unitId&&sel.unit)continue;","",'ch-',FX),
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
        subprocess.run(['node','audit_selfplay.mjs',os.environ.get('MUT_MODE','ko'),'0',N,S],cwd='/home/claude/work/tools',capture_output=True,timeout=1700,env=dict(os.environ,**(xe[0] if xe else {})))
        J=json.load(open('/home/claude/work/data/audit_selfplay_'+os.environ.get('MUT_MODE','ko')+'.json'));v=J.get('oraculo51',{}).get('V',{})
        hit=[k for k in v if k.startswith(key)]
        print(name,'->','DETECTADA por '+','.join(hit) if hit else 'NO DETECTADA (V51 %s)'%list(v),flush=True)
    except Exception as e:print(name,'-> error',e,flush=True)
    finally:shutil.copy(B+f,U+f)
