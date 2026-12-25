#!/usr/bin/env python3
# Mutación del ORÁCULO 37 (cambio de Postura por capacidad). Uso: MUT_N=40 MUT_SEED=83 python3 mutate35.py [M1 ...]  (NUNCA a la vez que otra auditoría)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak37/'
E1="Baze Malbus and Chirrut Imwe|Crosshair|104th Wolfpack Troopers";E2="Queen Padmé Amidala|Naboo Royal Handmaidens|Padawan Learners"
M=[
 ('M1 Aura de Padmé ignora la Postura de la fuente','engine/cond.js',"if(i.other&&U2.id===U.id)continue;if(i.src_stance&&!(U2.stance&&U2.stance.stance===i.src_stance))continue;","if(i.other&&U2.id===U.id)continue;",'d-'),
 ('M2 Aura de dados invierte el filtro de rol','engine/cond.js',"if(i.role&&U.role!==i.role)continue;","if(i.role&&U.role===i.role)continue;",'d-'),
 ('M3 Aura de Padmé aplica aunque esté Herida','engine/cond.js',"if(i.src_not_wounded&&U2.wounded)continue;if(i.other&&","if(i.other&&",'d-'),
 ('M4 Palabras clave de Postura: nunca aplican','engine/abilities.js',"(u.kwArg.Sharpshooter||0)+stanceKwArg(u,'Sharpshooter')","(u.kwArg.Sharpshooter||0)",'d-'),
 ('M5 Aura de Padmé da 0 dados','engine/cond.js',"n+=i.dice;}}}\n  return n;};","n+=0;}}}\n  return n;};",'d-'),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v=J.get('oraculo37',{}).get('V',{})
        hit=[k for k in v if k.startswith(key)]
        print(name,'->','DETECTADA por '+','.join(hit) if hit else 'NO DETECTADA (V37 %s)'%list(v),flush=True)
    except Exception as e:print(name,'-> error',e,flush=True)
    finally:shutil.copy(B+f,U+f)
