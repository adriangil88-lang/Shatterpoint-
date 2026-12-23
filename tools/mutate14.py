#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 14: rompe una regla del motor/datos a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate14.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak14/'
M=[
 ('M1 Extenuado causa 2 de daño en vez de 3','engine/effects.js',"announce(g,`${u.name} (Extenuado) sufre 3 de daño.`);applyDamage(g,owner,unitId,3);","announce(g,`${u.name} (Extenuado) sufre 3 de daño.`);applyDamage(g,owner,unitId,2);",'extenuado-escenario-3'),
 ('M2 el movimiento personal ignora Inmovilizado','engine/actions.js',"if(UcP.status.PIN){delete UcP.status.PIN;","if(false&&UcP.status.PIN){delete UcP.status.PIN;",'inmov-se-mueve'),
 ('M3 completar una acción no paga Extenuado','engine/actions.js',"['MOVE','COMBAT','RECOVER','COVER','FOCUS'].includes(s.action))payStrain(g,p,pd.unit);","['MOVE','COMBAT','RECOVER','COVER','FOCUS'].includes(s.action)&&false)payStrain(g,p,pd.unit);",'extenuado-impago'),
 ('M4 Reposicionar ignora Inmovilizado','engine/actions.js',"['advance','run','climb','jump','reposition'].includes(act.kind)){delete Uc.status.PIN;","['advance','run','climb','jump'].includes(act.kind)){delete Uc.status.PIN;",'inmov-se-mueve'),
 ('M5 Inmovilizado no se pierde al intentar moverse','engine/actions.js',"['advance','run','climb','jump','reposition'].includes(act.kind)){delete Uc.status.PIN;announce(","['advance','run','climb','jump','reposition'].includes(act.kind)){announce(",'inmov-intento-consume'),
 ('M6 el Punto de Acceso no exige otra Elevación','engine/actions.js',"(!from.esc&&Math.abs((to.z||0)-(ch.z||0))<=Geo.rangeMM(Geo.CFG.levelDiff)+1e-9))continue;","false)continue;",'ingress-escenario-elevacion'),
 ('M7 el Punto de Acceso se usa a Alcance 2','engine/actions.js',"export function accessDests(g,ch){const L=Geo.rangeMM(1)","export function accessDests(g,ch){const L=Geo.rangeMM(2)",'ingress-escenario-lejos'),
 ('M8 pagar Extenuado no quita la condición','engine/effects.js',"  delete u.status.STRAIN;announce(g,`${u.name} (Extenuado) sufre 3 de daño.`);","  announce(g,`${u.name} (Extenuado) sufre 3 de daño.`);",'extenuado-escenario-pierde'),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v={**J['oraculo14']['V'],**J['oraculo13']['V'],**J['oraculo12']['V'],**J['oraculo11']['V']}
        print(name,'->','DETECTADA por '+key if any(k==key or k.startswith(key) for k in v) else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
