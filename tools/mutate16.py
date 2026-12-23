#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 16: rompe una regla del motor a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate16.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak16/'
M=[
 ('M1 la fila de la Tabla excluye el límite inferior','engine/attack.js',"n>=lo&&n<=hi","n>lo&&n<=hi",'tabla-'),
 ('M2 los bloqueos restan también éxitos críticos','engine/attack.js',"let successes=crits+hits;","let successes=Math.max(0,crits+hits-Math.max(0,blocks-0));",'exitos-suma|tabla-exitos'),
 ('M3 la Tabla de ataque no añade CRIT','engine/attack.js',"if(t==='CRIT'||t==='HIT')atk.push(t);","if(t==='HIT')atk.push(t);",'tabla-criticos|criticos-cuenta|tabla-exitos'),
 ('M4 la Tabla de defensa no añade BLOCK','engine/attack.js',"if(t==='BLOCK')def.push('BLOCK');","if(false)def.push('BLOCK');",'tabla-bloqueos|tabla-impactos|tabla-exitos'),
 ('M5 el recuento XP de defensa suma uno de más','engine/attack.js',"defXP=def.filter(f=>f==='XP').length;","defXP=def.filter(f=>f==='XP').length+1;",'tabla-'),
 ('M6 el daño Dn de la defensa suma uno de más','engine/attack.js',"else if(/^D\\d+$/.test(t)){defDmg+=+t.slice(1);}","else if(/^D\\d+$/.test(t)){defDmg+=+t.slice(1)+1;}",'tabla-dano-defensa'),
 ('M7 los efectos de la Tabla de defensa se pierden','engine/attack.js',"else{post.push({side:'def',token:t});","else{",'tabla-efectos-presentes'),
 ('M8 el recuento de bloqueos suma uno de más','engine/attack.js',"const blocks=def.filter(f=>f==='BLOCK').length;","const blocks=def.filter(f=>f==='BLOCK').length+1;",'bloqueos-cuenta|impactos-restantes|exitos-suma'),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v={**J['oraculo15']['V'],**J['oraculo16']['V'],**J['oraculo13']['V'],**J['oraculo12']['V'],**J['oraculo11']['V'],**J['oraculo10']['V']}
        ks=key.split('|')
        print(name,'->','DETECTADA por '+','.join(k for k in v if any(k==x or k.startswith(x) for x in ks)) if any(k==x or k.startswith(x) for k in v for x in ks) else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
