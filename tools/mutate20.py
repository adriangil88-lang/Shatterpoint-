#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 20: rompe una regla del motor a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate19.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak20/'
M=[
 ('M1 el primer turno también mueve la ficha','engine/meter.js',"if(firstTurnOfGame)return null;","",'medidor-movimiento|predominio-cuenta|medidor-escenario'),
 ('M2 la ficha se mueve una casilla de más','engine/meter.js',"for(let i=0;i<n;i++){\n    const nx=m.conf+s;","for(let i=0;i<n+1;i++){\n    const nx=m.conf+s;",'medidor-movimiento|medidor-escenario'),
 ('M3 Predominio sobre la ficha no gana','engine/meter.js',"if(sq===m.conf){log.push({t:'confrontation_won',p,how:'dominance_on_conf'});return{win:p};}","",'medidor-ficha-sobre-predominio|medidor-escenario|victoria'),
 ('M4 ficha sobre Predominio propio no gana','engine/meter.js',"if(m.dom[p].includes(nx)){log.push({t:'confrontation_won',p,how:'conf_into_dominance'});return{win:p};}","",'medidor-ficha-sobre-predominio|medidor-escenario|victoria'),
 ('M5 el Predominio se coloca junto al centro','engine/meter.js',"for(let k=8;k>=1;k--){const sq=s*k;\n    if(!m.dom[p].includes(sq)){\n      if(sq===m.conf)","for(let k=1;k<=8;k++){const sq=s*k;\n    if(!m.dom[p].includes(sq)){\n      if(sq===m.conf)",'medidor-contiguo|medidor-escenario'),
 ('M6 en la casilla central sólo recibe el jugador activo','engine/meter.js',"for(const q of [p,opp]){r=addDominance","for(const q of [p]){r=addDominance",'predominio-cuenta|medidor-escenario'),
 ('M7 recibe Predominio con la ficha en su propio lado','engine/meter.js',"Math.sign(m.conf)===sideSign(opp)","Math.sign(m.conf)===sideSign(p)",'predominio-cuenta|medidor-escenario'),
 ('M8 el reinicio conserva los Predominio','engine/meter.js',"m.conf=0;m.dom={0:[8],1:[-8]};}","m.conf=0;}",'victoria-reinicio|medidor-escenario|medidor-contiguo'),
 ('M9 la herida da Predominio al propio jugador','engine/effects.js',"addDominance(g.meter,1-owner,g.log)","addDominance(g.meter,owner,g.log)",'predominio-cuenta'),
 ('M10 con 1 confrontación se gana la partida','engine/game.js',"g.meter.claimed[res.win]>=2","g.meter.claimed[res.win]>=1",'victoria-partida|victoria-cuenta|confrontacion-indice'),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v={**J['oraculo20']['V'],**J['oraculo19']['V'],**J['oraculo18']['V'],**J['oraculo17']['V'],**J['oraculo16']['V'],**J['oraculo15']['V'],**J['oraculo14']['V'],**J['oraculo13']['V'],**J['oraculo12']['V'],**J['oraculo11']['V'],**J['oraculo10']['V']}
        ks=key.split('|')
        print(name,'->','DETECTADA por '+','.join(k for k in v if any(k==x or k.startswith(x) for x in ks)) if any(k==x or k.startswith(x) for k in v for x in ks) else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
