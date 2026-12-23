#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 10: rompe una regla del motor a propósito y comprueba que el oráculo la detecta. Uso: MUT_N=30 MUT_SEED=91 python3 mutate10.py [M1 ...]
import os,sys,json,subprocess,shutil
E='/home/claude/work/ui/engine/';B='/tmp/eng_bak10/'
M=[
 ('M1 la Herida pasa a Lesión sin quitar el Daño','game.js',"u.wounded=false;u.injuries+=1;u.damage=0;","u.wounded=false;u.injuries+=1;",'activ-herida'),
 ('M2 el mismo jugador vuelve a jugar el Turno','game.js',"if(g.le){leAfterActivation(g,p,u);return;}g.turn++;g.active=1-p;","if(g.le){leAfterActivation(g,p,u);return;}g.turn++;g.active=p;",'turno-alterna'),
 ('M3 la Renovación no recupera la Fuerza','game.js',"P.discard=[];P.force.cur=P.force.max;save(g,r);","P.discard=[];save(g,r);",'refresco-fuerza'),
 ('M4 tres acciones por activación','actions.js',"pd.actionsUsed.length<(leOff||skulk?3:2)","pd.actionsUsed.length<(leOff||skulk?4:3)",'activ-acciones'),
 ('M5 reservar cuesta 1 de más','game.js',"P.force.cur-=rc0;","P.force.cur-=rc0+1;",'reserva-coste'),
 ('M6 se revela la segunda carta del mazo','game.js',"let c=P.deck.shift();const ep=g.epoch[p]","let c=P.deck.length>2?P.deck.splice(1,1)[0]:P.deck.shift();const ep=g.epoch[p]",'revelar-top'),
 ('M7 la carta activada no va al descarte','game.js',"case'ACTIVATE':{P.noReserveNow=false;P.discard.push(P.revealed);","case'ACTIVATE':{P.noReserveNow=false;",'activar-descarte'),
]
only=sys.argv[1:]
N=os.environ.get('MUT_N','30');S=os.environ.get('MUT_SEED','91')
if not os.path.isdir(B):shutil.copytree(E,B)
for name,f,old,new,key in M:
    if only and name.split()[0] not in only:continue
    s=open(B+f).read()
    if s.count(old)!=1:print(name,'-> NO APLICA (',s.count(old),'coincidencias)');continue
    open(E+f,'w').write(s.replace(old,new))
    try:
        subprocess.run(['node','audit_selfplay.mjs','std','0',N,S],cwd='/home/claude/work/tools',capture_output=True,timeout=900)
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v=J['oraculo10']['V']
        print(name,'->','DETECTADA por '+key if any(k==key or k.startswith(key) for k in v) else 'otras: '+','.join(sorted(v)) if v else 'NO DETECTADA',flush=True)
    finally:
        shutil.copy(B+f,E+f)
