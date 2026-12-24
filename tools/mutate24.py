#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 24: rompe una regla del motor a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate19.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak24/'
M=[
 ('M1 el efecto personal Saltar no se resuelve','engine/attack.js',"const PERSONAL=new Set(['ADVANCE','DASH','CLIMB','JUMP','REPOSITION','HEAL','ACTIVE']);","const PERSONAL=new Set(['ADVANCE','DASH','CLIMB','REPOSITION','HEAL','ACTIVE']);",'efecto-personal-falta'),
 ('M2 Inmovilizado de las opciones no se aplica','engine/attack.js',"for(const e of result.effects)if(e.directed&&STATUS[e.token]&&!e.dup)yield* condGain(g,defender.owner,defender.unit,e.token);","for(const e of result.effects)if(e.directed&&STATUS[e.token]&&!e.dup&&e.token!=='PIN')yield* condGain(g,defender.owner,defender.unit,e.token);",'efecto-estado-falta'),
 ('M3 sólo se resuelve el primer Desplazamiento','engine/attack.js',"for(const e of result.effects.filter(e=>e.token==='DISPLACE')){","for(const e of result.effects.filter(e=>e.token==='DISPLACE').slice(0,1)){",'efecto-desplaza-falta'),
 ('M4 la reserva de daño se aplica con 1 menos','engine/attack.js',"applyDamage(g,defender.owner,defender.unit,dmgPool.n);\n  // Efectos dirigidos de estado","applyDamage(g,defender.owner,defender.unit,Math.max(0,dmgPool.n-1));\n  // Efectos dirigidos de estado",'efecto-dano-aplicado'),
 ('M5 los efectos personales no se resuelven','engine/attack.js',"for(const e of result.effects.filter(e=>PERSONAL.has(e.token))){","for(const e of result.effects.filter(e=>PERSONAL.has(e.token)).slice(0,0)){",'efecto-personal-falta'),
 ('M6 Extenuado se aplica al atacante','engine/attack.js',"for(const e of result.effects)if(e.directed&&STATUS[e.token]&&!e.dup)yield* condGain(g,defender.owner,defender.unit,e.token);","for(const e of result.effects)if(e.directed&&STATUS[e.token]&&!e.dup)yield* condGain(g,e.token==='STRAIN'?attacker.owner:defender.owner,e.token==='STRAIN'?attacker.unit:defender.unit,e.token);",'efecto-estado-falta'),
 ('M7 Reposicionar se resuelve antes de aplicar el daño','engine/attack.js',"  result.dmg=dmgPool.n;if(kind==='melee'&&dmgPool.n>0)jailMeleeDamage","  for(const e of result.effects.filter(e=>e.token==='REPOSITION'))yield{type:'PERSONAL',player:attacker.owner,token:e.token,char:attacker.char};\n  result.dmg=dmgPool.n;if(kind==='melee'&&dmgPool.n>0)jailMeleeDamage",'efecto-personal-orden'),
 ('M8 el efecto personal Curar no se resuelve','engine/attack.js',"const PERSONAL=new Set(['ADVANCE','DASH','CLIMB','JUMP','REPOSITION','HEAL','ACTIVE']);","const PERSONAL=new Set(['ADVANCE','DASH','CLIMB','JUMP','REPOSITION','ACTIVE']);",'efecto-personal-falta'),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v={**J['oraculo24']['V'],**J['oraculo23']['V'],**J['oraculo22']['V'],**J['oraculo21']['V'],**J['oraculo20']['V'],**J['oraculo19']['V'],**J['oraculo18']['V'],**J['oraculo17']['V'],**J['oraculo16']['V'],**J['oraculo15']['V'],**J['oraculo14']['V'],**J['oraculo13']['V'],**J['oraculo12']['V'],**J['oraculo11']['V'],**J['oraculo10']['V']}
        ks=key.split('|')
        print(name,'->','DETECTADA por '+','.join(k for k in v if any(k==x or k.startswith(x) for x in ks)) if any(k==x or k.startswith(x) for k in v for x in ks) else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
