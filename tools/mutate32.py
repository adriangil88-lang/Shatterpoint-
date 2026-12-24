#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 32 (Trabado, Once per Turn). Uso: MUT_N=60 MUT_SEED=81 python3 mutate32.py [M1 ...]  (NUNCA a la vez que otra auditoría)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak32/'
M=[
 ('M1 Hunting Horn: Unidad trabada gana PIN en vez de EXPOSE','engine/actions.js',"        const eng=uc.some(x=>chars(g).some(o=>o.owner!==x.owner&&!o.defeated&&Geo.engagedWith(x,o,g.terrain||[])));","        const eng=false;",'e-horn'),
 ('M2 Par «Engaged»: propios sin filtrar por Trabado','engine/actions.js',"      if(op.engaged)mine=mine.filter(m=>chars(g).some(c=>c.owner!==p&&!c.defeated&&GeoEng(m,c,g.terrain||[])));","",'e-par'),
 ('M3 Par «Engaged»: enemigos por alcance 2 sin Trabado','engine/actions.js',"(R==='eng'?GeoEng(me,c,g.terrain||[]):Geo.inRange(me,c,R))).map(c=>({kind:'char',id:c.id}));","(R==='eng'?Geo.inRange(me,c,3):Geo.inRange(me,c,R))).map(c=>({kind:'char',id:c.id}));",'e-par'),
 ('M4 Once per Turn sin marcar uso (Wounds)','engine/attack.js',"if(woundPart(ab).once_per_turn)markT(g,attacker.owner,A.id,ab);}","}",'e-once'),
 ('M5 Reactiva «not Engaged» ofrecida trabada','engine/actions.js',"      if(i.not_engaged&&unitChars(g,p,U2.id).some(h=>chars(g).some(o=>o.owner!==p&&!o.defeated&&GeoEng(h,o,g.terrain||[]))))continue;","",'e-reactiva'),
]
only=sys.argv[1:]
N=os.environ.get('MUT_N','60');S=os.environ.get('MUT_SEED','81')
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v={k:x for o in J if o.startswith('oraculo') and isinstance(J[o],dict) for k,x in J[o].get('V',{}).items()}
        ks=key.split('|')
        hit=[k for k in v if any(k==x or k.startswith(x) for x in ks)]
        print(name,'->','DETECTADA por '+','.join(hit) if hit else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
