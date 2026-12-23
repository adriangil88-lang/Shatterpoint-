#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 20: rompe una regla del motor a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate19.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak22/'
M=[
 ('M1 el defensor sin ataque a distancia usa su defensa cuerpo a cuerpo','engine/attack.js',"const dsOf=st=>st[kind]||(kind==='ranged'&&st.ranged_def!=null?{...st.melee,def:+st.ranged_def}:st.melee);","const dsOf=st=>st[kind]||st.melee;",'postura-dados-defensa'),
 ('M2 la vuelta de carta puede repetirse','engine/actions.js',"if(!pd.flipped&&U.stances&&Object.keys(U.stances).length>1)for(const k of Object.keys(U.stances))if(k!==U.stanceKey)out.push({type:'FLIP',key:k});","if(U.stances&&Object.keys(U.stances).length>1)for(const k of Object.keys(U.stances))if(k!==U.stanceKey)out.push({type:'FLIP',key:k});",'postura-flip-una-vez'),
 ('M3 la vuelta de carta no cambia la Postura','engine/actions.js',"if(act.type==='FLIP'){U.stance=U.stances[act.key];U.stanceKey=act.key;pd.flipped=true;","if(act.type==='FLIP'){pd.flipped=true;",'postura-cambio-sin-causa|postura-flip|postura-coherente'),
 ('M4 la elección inicial no fija la Postura','engine/deploy.js',"U.stance=U.stances[act.key];U.stanceKey=act.key;\n    announce(g,`${U.name}: Postura activa","\n    announce(g,`${U.name}: Postura activa",'postura-inicial|postura-dados|postura-arbol|postura-coherente'),
 ('M5 la postura y su carta se desincronizan','engine/actions.js',"if(act.type==='FLIP'){U.stance=U.stances[act.key];U.stanceKey=act.key;","if(act.type==='FLIP'){U.stanceKey=act.key;",'postura-coherente'),
 ('M6 el atacante usa el árbol de la otra cara','engine/actions.js',"if(act.type==='FLIP'){U.stance=U.stances[act.key];U.stanceKey=act.key;","if(act.type==='FLIP'){U.stance=U.stances[act.key==='A'?'B':'A']||U.stances[act.key];U.stanceKey=act.key;",'postura-arbol|postura-coherente|postura-dados'),
 ('M7 el defensor tira un dado menos','engine/attack.js',"nD=ds.def+(defender.extraDice||0)","nD=ds.def-1+(defender.extraDice||0)",'postura-dados-defensa'),
 ('M8 el atacante tira un dado menos','engine/attack.js',"let nA=(attacker.fixedAtk!=null?attacker.fixedAtk:as.atk)+","let nA=(attacker.fixedAtk!=null?attacker.fixedAtk:as.atk-1)+",'postura-dados-ataque'),
 ('M9 se ofrece la vuelta de carta a una Unidad de una sola cara','engine/actions.js',"if(!pd.flipped&&U.stances&&Object.keys(U.stances).length>1)for(const k of Object.keys(U.stances))if(k!==U.stanceKey)out.push({type:'FLIP',key:k});","if(!pd.flipped&&U.stances)for(const k of Object.keys(U.stances).concat(['Z']))if(k!==U.stanceKey)out.push({type:'FLIP',key:k});",'postura-flip-oferta'),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v={**J['oraculo22']['V'],**J['oraculo21']['V'],**J['oraculo20']['V'],**J['oraculo19']['V'],**J['oraculo18']['V'],**J['oraculo17']['V'],**J['oraculo16']['V'],**J['oraculo15']['V'],**J['oraculo14']['V'],**J['oraculo13']['V'],**J['oraculo12']['V'],**J['oraculo11']['V'],**J['oraculo10']['V']}
        ks=key.split('|')
        print(name,'->','DETECTADA por '+','.join(k for k in v if any(k==x or k.startswith(x) for x in ks)) if any(k==x or k.startswith(x) for k in v for x in ks) else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
