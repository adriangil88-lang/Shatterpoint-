#!/usr/bin/env python3
# Mutación del ORÁCULO 34 (Posturas). Uso: MUT_N=30 MUT_SEED=81 python3 mutate34.py [M1 ...]  (NUNCA a la vez que otra auditoría)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak34/'
E1="Kanan Jarrus, Spectre-1|Baze Malbus and Chirrut Imwe|Director Krennic|Paz Vizsla";E2="Queen Padmé Amidala|Jedi Master Mace Windu|C-3PO and R2-D2|General Anakin Skywalker"
M=[
 ('M1 Mace: efecto aplazado nunca se resuelve','engine/game.js',"shatterPickEffects(g,d.p,unitId,true);}}","}}",'w-'),
 ('M2 Ops con if_stance se ejecutan en cualquier Postura','engine/actions.js',"const op=ab.impl.ops[t.i++];if(op.if_stance&&((U.stance||{}).stance)!==op.if_stance)continue;","const op=ab.impl.ops[t.i++];",'k-'),
 ('M3 Baze Dash sólo un personaje','engine/actions.js',"if(op.op==='dash_unit_all'){const ids=unitChars(g,p,pd.unit).map(c=>c.id);","if(op.op==='dash_unit_all'){const ids=unitChars(g,p,pd.unit).map(c=>c.id).slice(0,1);",'b-'),
 ('M4 Krennic toma control en cualquier Postura','engine/endfx.js',"&&(u.stance&&u.stance.stance===ab.impl.stance)&&!u.wounded?true:false","&&!u.wounded?true:false",'r-'),
 ('M5 Mace Jedi Master recupera 1 en vez de 2','engine/game.js',"P.force.cur=Math.min(P.force.max,P.force.cur+2);announce(g,`${M.name} («Shatterpoint»)","P.force.cur=Math.min(P.force.max,P.force.cur+1);announce(g,`${M.name} («Shatterpoint»)",'w-'),
 ('M6 Descuento de Arrogance en cualquier Postura','engine/actions.js',"  if((U.stance&&U.stance.stance)!==part.stance)return;","",'r-'),
]
only=sys.argv[1:];N=os.environ.get('MUT_N','30');S=os.environ.get('MUT_SEED','81')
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v=J.get('oraculo34',{}).get('V',{})
        hit=[k for k in v if k.startswith(key)]
        print(name,'->','DETECTADA por '+','.join(hit) if hit else 'NO DETECTADA (V34 %s)'%list(v),flush=True)
    except Exception as e:print(name,'-> error',e,flush=True)
    finally:shutil.copy(B+f,U+f)
