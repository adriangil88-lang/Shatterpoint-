#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 13: rompe una regla del motor/datos a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate13.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak13/'
M=[
 ('M1 la Concentración no usada pasa a la siguiente activación','engine/game.js',"  for(const c of Object.values(g.chars))if(c.focus)c.focus=false; // SWP01 455","  // SWP01 455",'concentracion-no-persiste'),
 ('M2 Ponerse a Cubierto sin empujar no da Resguardo','engine/actions.js',"if(s.action==='COVER'&&!s.coverGot){s.coverGot=true;","if(false&&s.action==='COVER'&&!s.coverGot){s.coverGot=true;",'cover-una-ficha'),
 ('M3 un descuento de coste devuelve Fuerza aunque no se pagó','engine/actions.js',"if(noPay)return;jediDiscount","jediDiscount",'descuento-sin-pago-no-devuelve'),
 ('M4 renovar el mazo no refresca toda la Fuerza','engine/game.js',"P.discard=[];P.force.cur=P.force.max;save(g,r);","P.discard=[];P.force.cur=Math.max(0,P.force.max-1);save(g,r);",'fuerza-libro-cuentas'),
 ('M5 las fichas de Herida/Lesión no suben el coste','engine/xc.js',"export const xcA=(ab,U)=>(ab&&ab.kind&&!'AR'.includes(ab.kind))?0:xc(U);","export const xcA=(ab,U)=>0;",'coste-capacidad'),
 ('M6 una activación permite tres acciones','engine/actions.js',"if(pd.actionsUsed.length<(leOff||skulk?3:2))for(const ac of ACTIONS)","if(pd.actionsUsed.length<(leOff||skulk?3:3))for(const ac of ACTIONS)",'acciones-max'),
 ('M7 se puede repetir la misma acción','engine/actions.js',"if(!pd.actionsUsed.includes(ac))return true;","return true;if(!pd.actionsUsed.includes(ac))return true;",'accion-repetida'),
 ('M8 la Concentración no añade el dado','engine/abilities.js',"export const focusDice=(u,kind)=>1+(","export const focusDice=(u,kind)=>0*(",'concentracion-dado'),
 ('M9 Ponerse a Cubierto empuja Alcance 2','engine/actions.js',"d={x:ch.x+Math.cos(a)*Geo.rangeMM(1),y:ch.y+Math.sin(a)*Geo.rangeMM(1)};","d={x:ch.x+Math.cos(a)*Geo.rangeMM(2),y:ch.y+Math.sin(a)*Geo.rangeMM(2)};",'cover-empuje-alcance1'),
 ('M10 el recuento de objetivos del rival cuenta uno de más','engine/actions.js',"o.active&&o.control!=null&&o.control!==p).length*(op.n||1);","o.active&&o.control!=null&&o.control!==p).length*(op.n||1)+1;",'refresca-recuento-objetivos'),
 ('M11 coste de Fuerza erróneo en los datos (There is No Place to Run = 3)','data/game_data.json','"name": "There is No Place to Run", "kind": "A", "force": 2','"name": "There is No Place to Run", "kind": "A", "force": 3','datos-coste-texto'),
 ('M12 un efecto se ofrece sin Fuerza suficiente','engine/deploy.js',"if(c>0&&!fok(g,g.players[q.p],U,c-coverDisc(U,c)))return out","if(false&&c>0&&!fok(g,g.players[q.p],U,c-coverDisc(U,c)))return out",'fuerza-insuficiente'),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v={**J['oraculo13']['V'],**J['oraculo12']['V'],**J['oraculo11']['V']}
        print(name,'->','DETECTADA por '+key if any(k==key or k.startswith(key) for k in v) else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
