#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 15: rompe una regla del motor a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate15.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak15/'
M=[
 ('M1 el contador de usos permite uno más por Turno','engine/actions.js',"export const usedT=(g,o,u,ab)=>((g.used&&g.used[o+':'+u+':'+ab.id])||0)>=((ab.impl&&ab.impl.times)||1);","export const usedT=(g,o,u,ab)=>((g.used&&g.used[o+':'+u+':'+ab.id])||0)>=(((ab.impl&&ab.impl.times)||1)+1);",'uso-limite-turno|contador-motor-limite|oferta-agotada'),
 ('M2 markT no cuenta el uso','engine/actions.js',"g.used[k]=(g.used[k]||0)+1;if(noPay)return;","g.used[k]=(g.used[k]||0)+0;if(noPay)return;",'uso-limite-turno|oferta-agotada'),
 ('M3 los usos no se reinician al empezar el Turno','engine/game.js',"  g.used={}; // «Una","  g.used=g.used||{}; // «Una",'contador-reinicio'),
 ('M4 se permiten varias Reactivas ante el mismo suceso','engine/actions.js',"s.rxUsed&&s.rxUsed[rxKey(r.value)||'-']","false",'reactiva-una-por-evento|reactiva-una-por-suceso'),
 ('M5 una Táctica no se consume al resolverse','engine/actions.js',"pd.tactics=pd.tactics.filter(x=>x!==act.id)","pd.tactics=pd.tactics.slice()",'tactica-una-vez'),
 ('M6 las Activas se ofrecen sin límite en la activación','engine/actions.js',"if((pd.abilUsed[ab.id]||0)>=(ab.impl.times||1)||usedT(g,p,pd.unit,ab))continue;","if(false)continue;",'uso-limite-turno|oferta-agotada|contador-motor-limite'),
 ('M7 las capacidades de fin de activación no cuentan el uso','engine/endfx.js',"g.used=g.used||{};g.used[p+':'+u.id+':'+ab.id]=1;","g.used=g.used||{};g.used[p+':'+u.id+':'+ab.id]=0;",'uso-limite-turno'),
 ('M8 el contador acepta «>» en vez de «>=»','engine/actions.js',"export const usedT=(g,o,u,ab)=>((g.used&&g.used[o+':'+u+':'+ab.id])||0)>=((ab.impl&&ab.impl.times)||1);","export const usedT=(g,o,u,ab)=>((g.used&&g.used[o+':'+u+':'+ab.id])||0)>((ab.impl&&ab.impl.times)||1);",'uso-limite-turno|contador-motor-limite|oferta-agotada'),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v={**J['oraculo15']['V'],**J['oraculo14']['V'],**J['oraculo13']['V'],**J['oraculo12']['V'],**J['oraculo11']['V'],**J['oraculo10']['V']}
        ks=key.split('|')
        print(name,'->','DETECTADA por '+','.join(k for k in v if any(k==x or k.startswith(x) for x in ks)) if any(k==x or k.startswith(x) for k in v for x in ks) else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
