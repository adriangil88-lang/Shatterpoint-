#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 11: rompe una regla del motor/datos a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate11.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak11/'
M=[
 ('M1 la Herida llega con daño > Aguante (no ≥)','engine/effects.js',"if(u.damage>=u.stamina&&!u.wounded){u.wounded=true;","if(u.damage>u.stamina&&!u.wounded){u.wounded=true;",'herida-umbral'),
 ('M2 una Unidad Herida sigue sufriendo daño','engine/effects.js',"if(!n||u.wounded||u.defeated)return null;","if(!n||u.defeated)return null;",'herida-sin-dano'),
 ('M3 la Herida no da Momentum al oponente','engine/effects.js',"else if(!g.le){const r=addDominance(g.meter,1-owner,g.log);","else if(false){const r=addDominance(g.meter,1-owner,g.log);",'herida-momentum'),
 ('M4 Extenuado no paga los 3 de daño tras atacar','engine/attack.js',"announce(g,`${A.name} (Extenuado) sufre 3 de daño.`);applyDamage(g,attacker.owner,attacker.unit,3);}\n  if(globalThis.__ORACLE)","announce(g,`${A.name} (Extenuado) sufre 3 de daño.`);}\n  if(globalThis.__ORACLE)",'extenuado-3-dano'),
 ('M5 Desarmado no quita la pericia de la tirada','engine/attack.js',"if(A.status.DISARM){atk=atk.filter(f=>f!=='XP');disarmed=true;}","if(A.status.DISARM){disarmed=true;}",'desarmado-sin-pericia'),
 ('M6 condición repetida no causa 1 de daño','engine/attack.js',"if(have.has(e.token)&&!D.wounded){dmgPool.n++;e.dup=true;","if(have.has(e.token)&&!D.wounded){e.dup=true;",'dano-reserva-cota'),
 ('M7 la Derrota exige Lesiones > Resistencia','engine/game.js',"if(u&&u.injuries>=u.durability){u.defeated=true;for(const c of Object.values(g.chars))if(c.owner===p&&c.unit===u.id)c.defeated=true;announce(g,`${u.name} es derrotada.`);","if(u&&u.injuries>u.durability){u.defeated=true;for(const c of Object.values(g.chars))if(c.owner===p&&c.unit===u.id)c.defeated=true;announce(g,`${u.name} es derrotada.`);",'derrota-pendiente'),
 ('M8 la Herida de la Unidad activa no termina su activación','engine/effects.js',"if(g.current===unitId&&g.active===owner)g.activationEnded=true;","",'herida-termina-activacion'),
 ('M9 el dado de ataque tiene 4 impactos y 1 pericia','engine/dice.js',"['CRIT','HIT','HIT','HIT','XP','XP','MISS','MISS']","['CRIT','HIT','HIT','HIT','HIT','XP','MISS','MISS']",'dados-distribucion'),
 ('M10 las opciones del árbol suman la mitad de daño','engine/attack.js',"if(/^D\\d+$/.test(e))dmgPool.n+=+e.slice(1);else result.effects.push(","if(/^D\\d+$/.test(e))dmgPool.n+=Math.floor(+e.slice(1)/2);else result.effects.push(",'dano-reserva-cota'),
 ('M11 se puede curar con efectos que no son Curar','engine/actions.js',"if(t==='HEAL'||(rq.tokens||[]).includes('HEAL')){const act0=","{const act0=",'cura-solo-con-efecto-curar'),
 ('M12 la carta de la Unidad derrotada sale del mazo al instante','engine/game.js',"for(const arr of [P.discard]){","for(const arr of [P.deck,P.discard]){",'derrota-carta-mazo'),
 ('M13 Aguante erróneo en los datos (Ewok Trappers 8)','data/game_data.json','"Ewok Trappers": {"name": "Ewok Trappers", "stamina": 7','"Ewok Trappers": {"name": "Ewok Trappers", "stamina": 8','datos-aguante'),
 ('M14 un árbol con arista hacia la izquierda','data/game_data.json','"edges": [["s", "a", "="], ["a", "t", "="], ["a", "bt", "="], ["t", "m", "="], ["bt", "m", "="], ["m", "n", "="], ["n", "z", "="]]','"edges": [["s", "a", "="], ["a", "t", "="], ["a", "bt", "="], ["t", "m", "="], ["bt", "m", "="], ["m", "n", "="], ["n", "z", "="], ["z", "s", "="]]','datos-arbol-direccion'),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v=J['oraculo11']['V']
        print(name,'->','DETECTADA por '+key if any(k==key or k.startswith(key) for k in v) else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
