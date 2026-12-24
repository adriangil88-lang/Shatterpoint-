#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 31 (Activas). Uso: MUT_N=40 MUT_SEED=81 python3 mutate31.py [M1 ...]  (NUNCA a la vez que otra auditoría)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak31/'
M=[
 ('M1 «si se movió» siempre da el efecto','engine/actions.js',"    if(t.if==='moved'&&!s.moved)continue;","",'a-efecto'),
 ('M2 Activa «Action:» sin comprobar acciones','engine/actions.js',"if(ab.impl.action&&(pd.actionsUsed.length>=2||pd.actionsUsed.includes('ABILITY')))continue;","",'a-oferta'),
 ('M3 Activa sin límite por Turno','engine/actions.js',"if((pd.abilUsed[ab.id]||0)>=(ab.impl.times||1)||usedT(g,p,pd.unit,ab))continue;","",'a-oferta'),
 ('M4 Activa ofrecida sin Fuerza','engine/actions.js',"if(!free&&P.force.cur<abilityCost(U,ab)&&!ragePay(U,ab)&&!momPay(g,p,U,ab))continue;","",'a-oferta'),
 ('M5 Force Push: enemigos sin límite de alcance','engine/actions.js',"(R==='eng'?GeoEng(me,c,g.terrain||[]):Geo.inRange(me,c,R))).map(c=>({kind:'char',id:c.id}));","(R==='eng'?GeoEng(me,c,g.terrain||[]):Geo.inRange(me,c,R+1))).map(c=>({kind:'char',id:c.id}));",'a-par'),
 ('M6 move_all: sólo el primer personaje','engine/actions.js',"    const q=unitChars(g,p,pd.unit).map(c=>c.id);\n    for(const kw of (ab.impl.start_kw||[]))","    const q=unitChars(g,p,pd.unit).map(c=>c.id).slice(0,1);\n    for(const kw of (ab.impl.start_kw||[]))",'a-mover'),
 ('M7 Activa ofrecida ya Derrotada la Unidad rival (par propio incluye derrotados)','engine/actions.js',"    if(op.op==='choose_pair'){let mine=unitChars(g,p,pd.unit);","    if(op.op==='choose_pair'){let mine=unitChars(g,p,pd.unit).concat(chars(g).filter(c=>c.owner!==p).slice(0,1));",'a-par'),
]
only=sys.argv[1:]
N=os.environ.get('MUT_N','40');S=os.environ.get('MUT_SEED','81')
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
