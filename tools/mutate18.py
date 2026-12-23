#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 18: rompe una regla del motor a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate18.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak18/'
M=[
 ('M1 la Inmunidad no protege','engine/effects.js',"if((u.immune&&u.immune[st])||auraImmune(g,owner,u,st)){announce(g,`${u.name} es inmune a","if(false&&(u.immune&&u.immune[st])||auraImmune(g,owner,u,st)){announce(g,`${u.name} es inmune a",'inmunidad-condicion|escenario-inmunidad'),
 ('M2 Impact no suma dados con la concentración','engine/abilities.js',"(u.kwArg.Impact||0)+stanceKwArg(u,'Impact')","0",'dados-ataque|escenario-concentracion'),
 ('M3 Sharpshooter no suma dados con la concentración','engine/abilities.js',"(u.kwArg.Sharpshooter||0)+stanceKwArg(u,'Sharpshooter')","0",'dados-ataque|escenario-concentracion'),
 ('M4 la concentración da 2 dados','engine/abilities.js',"export const focusDice=(u,kind)=>1+","export const focusDice=(u,kind)=>2+",'dados-ataque-exacto|dados-ataque|escenario-concentracion'),
 ('M5 Tenaz nunca actúa','engine/attack.js',"!e.fromTable&&condKw(g,defender.owner,D,defender.char,'Steadfast')&&!tenazUsed","false&&!tenazUsed",'tenaz-anuncio|tenaz-empujes'),
 ('M6 Tenaz ignora todos los empujones','engine/attack.js',"'Steadfast')&&!tenazUsed){","'Steadfast')){",'tenaz-empujes|tenaz-anuncio'),
 ('M7 Tenaz ignora el primer empujón de la Tabla','engine/attack.js',"!e.fromTable&&condKw(g,defender.owner,D,defender.char,'Steadfast')","condKw(g,defender.owner,D,defender.char,'Steadfast')",'tenaz-anuncio|tenaz-empujes'),
 ('M8 Escalar no ofrece trepar (movimiento)','engine/actions.js',"condKw(g,ch.owner,Uc,ch.id,'Scale'))k.push('climb')","false)k.push('climb')",'escalar-trepar-ofrecido'),
 ('M10 Escalar no ofrece trepar (efecto personal)','engine/actions.js',"'Scale'))toks.push('CLIMB')","'Scale')&&false)toks.push('CLIMB')",'escalar-trepar-ofrecido'),
 ('M9 Protección no retira daño','engine/attack.js',"if(condKw(g,defender.owner,D,defender.char,'Protection')&&dmgPool.n>0","if(false&&dmgPool.n>0",'proteccion'),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v={**J['oraculo18']['V'],**J['oraculo17']['V'],**J['oraculo16']['V'],**J['oraculo15']['V'],**J['oraculo14']['V'],**J['oraculo13']['V'],**J['oraculo12']['V'],**J['oraculo11']['V'],**J['oraculo10']['V']}
        ks=key.split('|')
        print(name,'->','DETECTADA por '+','.join(k for k in v if any(k==x or k.startswith(x) for x in ks)) if any(k==x or k.startswith(x) for k in v for x in ks) else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
