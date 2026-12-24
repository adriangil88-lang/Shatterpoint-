#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 26: rompe una regla del motor a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate27.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak27/'
M=[
 ('M1 Sabacc recupera 3 de Fuerza','engine/game.js',"giveStatus(g,p,ru.id,act.st);P.force.cur=Math.min(P.force.max,P.force.cur+2);","giveStatus(g,p,ru.id,act.st);P.force.cur=Math.min(P.force.max,P.force.cur+3);",'sabacc-efecto'),
 ('M2 Sabacc no marca su uso','engine/game.js',"markT(g,p,ru.id,ab);giveStatus(g,p,ru.id,act.st);","giveStatus(g,p,ru.id,act.st);",'sabacc-una-vez'),
 ('M3 Submerge ofrecido tras Sabacc','engine/game.js',"if(ru0&&!P.noReserveNow&&P.reserve&&","if(ru0&&P.reserve&&",'sabacc-no-reserva'),
 ('M4 Hedged Bets aliado no retira la condición','engine/game.js',"delete u.status[act.st];announce(g,`${u.name} retira","announce(g,`${u.name} retira",'hedge-aliado'),
 ('M5 Hedged Bets enemigo gana otra condición','engine/game.js',"giveStatus(g,1-p0,u.id,act.st);announce","giveStatus(g,1-p0,u.id,act.st==='PIN'?'STRAIN':'PIN');announce",'hedge-enemigo'),
 ('M6 Hedged Bets no descuenta elecciones','engine/game.js',"pd.left--;if(pd.left<=0||act.type==='HEDGE_SKIP')","if(pd.left<=0||act.type==='HEDGE_SKIP')",'hedge-cantidad'),
 ('M7 Struggle con Fuerza no cuesta','engine/game.js',"if(act.type==='STRUGGLE_FORCE')Pp.force.cur-=1;","if(act.type==='STRUGGLE_FORCE')Pp.force.cur-=0;",'struggle-efecto'),
 ('M8 Challenging the Odds cuesta 2','engine/game.js',"P.force.cur-=1;const r=moveConf(g.meter,pd.player,1,g.log);","P.force.cur-=2;const r=moveConf(g.meter,pd.player,1,g.log);",'challenge-uso'),
 ('M9 PUT_BOTTOM pone la carta arriba','engine/game.js',"if(bottom)P.deck.push({kind:P.revealed.kind,unit:P.revealed.unit});","if(bottom)P.deck.unshift({kind:P.revealed.kind,unit:P.revealed.unit});",'bottom-efecto'),
 ('M10 Submerge arriba/abajo invertido','engine/game.js',"if(top)P.deck.unshift({kind:rc.kind,unit:rc.unit});else P.deck.push","if(!top)P.deck.unshift({kind:rc.kind,unit:rc.unit});else P.deck.push",'submerge-efecto'),
 ('M11 Struggle cambia el marcador','engine/game.js',"g.mission.deck[g.mission.conf]=nc;g.mission.map=0;","g.mission.deck[g.mission.conf]=nc;g.mission.map=0;g.meter.conf=0;",'struggle-efecto'),
 ('M12 Hedged Bets ofrece de más','engine/game.js',"if(!u.defeated)for(const st of ['STRAIN','DISARM','EXPOSE','PIN'])if(!u.status[st])o.push({type:'HEDGE_ENEMY'","if(!u.defeated)for(const st of ['STRAIN','DISARM','EXPOSE','PIN'])o.push({type:'HEDGE_ENEMY'",'hedge-oferta'),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v={**J['oraculo27']['V'],**J['oraculo25']['V'],**J['oraculo24']['V'],**J['oraculo23']['V'],**J['oraculo22']['V'],**J['oraculo21']['V'],**J['oraculo20']['V'],**J['oraculo19']['V'],**J['oraculo18']['V'],**J['oraculo17']['V'],**J['oraculo16']['V'],**J['oraculo15']['V'],**J['oraculo14']['V'],**J['oraculo13']['V'],**J['oraculo12']['V'],**J['oraculo11']['V'],**J['oraculo10']['V']}
        ks=key.split('|')
        print(name,'->','DETECTADA por '+','.join(k for k in v if any(k==x or k.startswith(x) for x in ks)) if any(k==x or k.startswith(x) for k in v for x in ks) else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
