#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 25: rompe una regla del motor a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate19.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak25/'
M=[
 ('M1 el giro cambia la clave pero no la Postura activa','engine/actions.js',"if(act.type==='FLIP'){U.stance=U.stances[act.key];U.stanceKey=act.key;","if(act.type==='FLIP'){U.stanceKey=act.key;",'flip-cara'),
 ('M2 el giro no cambia la clave de la Postura','engine/actions.js',"if(act.type==='FLIP'){U.stance=U.stances[act.key];U.stanceKey=act.key;","if(act.type==='FLIP'){U.stance=U.stances[act.key];",'flip-otra-cara|flip-cara'),
 ('M3 el giro no marca la activación como girada','engine/actions.js','U.stanceKey=act.key;pd.flipped=true;announce(g,`${U.name} da la vuelta','U.stanceKey=act.key;announce(g,`${U.name} da la vuelta','flip-una-vez|flip-oferta-completa'),
 ('M4 el giro cuesta 1 de Fuerza','engine/actions.js','U.stanceKey=act.key;pd.flipped=true;announce(g,`${U.name} da la vuelta','U.stanceKey=act.key;pd.flipped=true;g.players[p].force.cur=Math.max(0,g.players[p].force.cur-1);announce(g,`${U.name} da la vuelta','flip-no-accion-ni-fuerza'),
 ('M5 el giro gasta una acción','engine/actions.js','U.stanceKey=act.key;pd.flipped=true;announce(g,`${U.name} da la vuelta',"U.stanceKey=act.key;pd.flipped=true;pd.actionsUsed.push('COVER');announce(g,`${U.name} da la vuelta",'flip-no-accion-ni-fuerza'),
 ('M6 el giro no se anuncia','engine/actions.js','announce(g,`${U.name} da la vuelta a su carta de Postura: nueva Postura activa «${act.key}».`);askStanceFocus','askStanceFocus','flip-anuncio'),
 ('M7 el giro no se ofrece en el menú','engine/actions.js',"if(!pd.flipped&&U.stances&&Object.keys(U.stances).length>1)for(const k of Object.keys(U.stances))if(k!==U.stanceKey)out.push({type:'FLIP',key:k});",'','flip-oferta-completa'),
 ('M8 el giro hace daño a la unidad','engine/actions.js','U.stanceKey=act.key;pd.flipped=true;announce(g,`${U.name} da la vuelta','U.stanceKey=act.key;pd.flipped=true;U.damage=(U.damage||0)+1;announce(g,`${U.name} da la vuelta','flip-no-accion-ni-fuerza'),
 ('M9 el giro se ofrece también tras girar (sin límite)','engine/actions.js',"if(!pd.flipped&&U.stances&&Object.keys(U.stances).length>1)for(const k of Object.keys(U.stances))if(k!==U.stanceKey)out.push({type:'FLIP',key:k});","if(U.stances&&Object.keys(U.stances).length>1)for(const k of Object.keys(U.stances))if(k!==U.stanceKey)out.push({type:'FLIP',key:k});",'flip-oferta-completa|flip-una-vez'),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v={**J['oraculo25']['V'],**J['oraculo24']['V'],**J['oraculo23']['V'],**J['oraculo22']['V'],**J['oraculo21']['V'],**J['oraculo20']['V'],**J['oraculo19']['V'],**J['oraculo18']['V'],**J['oraculo17']['V'],**J['oraculo16']['V'],**J['oraculo15']['V'],**J['oraculo14']['V'],**J['oraculo13']['V'],**J['oraculo12']['V'],**J['oraculo11']['V'],**J['oraculo10']['V']}
        ks=key.split('|')
        print(name,'->','DETECTADA por '+','.join(k for k in v if any(k==x or k.startswith(x) for x in ks)) if any(k==x or k.startswith(x) for k in v for x in ks) else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
