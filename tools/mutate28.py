#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 28: rompe una regla del motor a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate28.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak28/'
M=[
 ('M1 Trampas HIT hace 3 de daño','engine/actions.js',"else if(face==='HIT'){for(const c of foes){announce(g,`«${ab.name}»: ${g.players[1-p].units[c.unit].name} sufre 2 de daño.`);applyDamage(g,1-p,c.unit,2);}}","else if(face==='HIT'){for(const c of foes){announce(g,`«${ab.name}»: ${g.players[1-p].units[c.unit].name} sufre 2 de daño.`);applyDamage(g,1-p,c.unit,3);}}",'bt-trampas-dano'),
 ('M2 Trampas XP hace 1 de daño','engine/actions.js',"announce(g,`«${ab.name}»: ${g.players[1-p].units[u].name} sufre 2 de daño.`);applyDamage(g,1-p,u,2);","announce(g,`«${ab.name}»: ${g.players[1-p].units[u].name} sufre 2 de daño.`);applyDamage(g,1-p,u,1);",'bt-trampas-dano'),
 ('M3 Trampas MISS no inmoviliza','engine/actions.js',"if(face==='MISS'||face==='XP'||face==='CRIT'){for(const u of units)","if(face==='XP'||face==='CRIT'){for(const u of units)",'bt-trampas-estado'),
 ('M4 Trampas CRIT empujado sin daño','engine/actions.js',"alejándolo del objetivo.`);applyDamage(g,1-p,c.unit,2);}}","alejándolo del objetivo.`);}}",'bt-trampas-dano'),
 ('M5 Trampas CRIT empuja hacia el objetivo','engine/actions.js',"pushChar(g,c,{x:ob.x,y:ob.y,r:0},2,'away');","pushChar(g,c,{x:ob.x,y:ob.y,r:0},2,'toward');",'bt-trampas-empuje'),
 ('M6 Brutal A no quita Resguardo','engine/actions.js',"U2.cover=0;applyDamage(g,c.owner,c.unit,op.n);","applyDamage(g,c.owner,c.unit,op.n);",'bt-resguardo'),
 ('M7 Brutal A hace 3 de daño','engine/actions.js',"U2.cover=0;applyDamage(g,c.owner,c.unit,op.n);","U2.cover=0;applyDamage(g,c.owner,c.unit,op.n+1);",'bt-brutal-dano'),
 ('M8 Resultados B no quita Resguardo','engine/actions.js',"U3.cover=0;announce(g,`«${ab.name}»: ${U3.name} pierde","announce(g,`«${ab.name}»: ${U3.name} pierde",'bt-resultados-b'),
 ('M9 Reserva ofrecida tras cualquier Táctica','engine/game.js',"canReserve:P.reserve!==null&&!!pd.btAlt,btNext:true","canReserve:P.reserve!==null,btNext:true",'bt-reserva-oferta'),
 ('M10 Reserva nunca ofrecida tras Táctica','engine/game.js',"canReserve:P.reserve!==null&&!!pd.btAlt,btNext:true","canReserve:false,btNext:true",'bt-reserva-oferta'),
 ('M11 Táctica no va al descarte','engine/game.js',"const def=BT_CARDS[c.card];P.discard.push(c);P.revealed=c;","const def=BT_CARDS[c.card];P.revealed=c;",'bt-descarte'),
 ('M12 choose_obj admite objetivos inactivos','engine/actions.js',"(!op.active||o.active)&&(op.range==null","(true)&&(op.range==null",'bt-objetivo'),
 ('M13 Táctica B no da Extenuado','engine/actions.js',"gana ${STATUS.STRAIN}.`);giveStatus(g,own,un,'STRAIN');continue;}","gana ${STATUS.STRAIN}.`);continue;}",'bt-turn-b-extenuado'),
 ('M14 Apuesta temeraria 2 de daño','engine/btactics.js',"{op:'bt_own_damage',n:3}","{op:'bt_own_damage',n:2}",'bt-gambit-dano'),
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
