#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 29: rompe una regla del motor a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate29.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak29/'
M=[
 ('M1 another no excluye la Unidad propia','engine/actions.js',"if(anotherSelf&&c.owner===p&&c.unit===unitId&&sel.unit)continue;","",'t-elegir-conjunto'),
 ('M2 filtro Herido ignorado','engine/actions.js',"if(sel.not_wounded&&U.wounded)continue;","",'t-elegir-conjunto'),
 ('M3 alcance +1 en elegir','engine/actions.js',"if(sel.range!=null&&!me.some(m=>Geo.inRange(m,c,sel.range)","if(sel.range!=null&&!me.some(m=>Geo.inRange(m,c,sel.range+1)",'t-elegir-conjunto'),
 ('M4 etiquetas ignoradas','engine/actions.js',"if(!isSelf&&sel.tags&&sel.tags.length&&!sel.tags.every(t=>tagsOf(U).includes(t)))continue;","",'t-elegir-conjunto'),
 ('M5 roles ignorados','engine/actions.js',"if(!isSelf&&sel.role&&sel.role.length&&!sel.role.includes(U.role))continue;","",'t-elegir-conjunto'),
 ('M6 enemigo/aliado invertido','engine/actions.js',"if(rel==='ally'&&c.owner!==p)continue;if(rel==='enemy'&&c.owner===p)continue;","if(rel==='ally'&&c.owner!==p)continue;",'t-elegir-conjunto'),
 ('M7 Toward ignorado','engine/actions.js',"toward:op.toward||null,towardPos:tp?{x:tp.x,y:tp.y}:null,","toward:null,towardPos:null,",'t-mover-hacia'),
 ('M8 mover tipo equivocado (run por advance)','engine/actions.js',"const kinds=[op.move==='reposition'?'advance':op.move];","const kinds=[op.move==='run'?'jump':op.move==='reposition'?'advance':op.move];",'t-mover-tipo'),
 ('M9 un solo personaje cuando mueven todos','engine/actions.js',"const one1=!!op.one||(t.chosen&&t.chosen.kind==='unit'&&!(op.who&&op.who.all));","const one1=true;",'t-mover-uno'),
 ('M10 mueve solo un personaje (alcance self)','engine/actions.js',"else if(op.who.scope==='self')ids=unitChars(g,p,pd.unit).map(c=>c.id);","else if(op.who.scope==='self')ids=unitChars(g,p,pd.unit).map(c=>c.id).slice(0,1);",'t-mover-personajes'),
]
only=sys.argv[1:]
N=os.environ.get('MUT_N','30');S=os.environ.get('MUT_SEED','91')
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
        print(name,'->','DETECTADA por '+','.join(k for k in v if any(k==x or k.startswith(x) for x in ks)) if any(k==x or k.startswith(x) for k in v for x in ks) else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
