#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 30: rompe una regla del motor a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate30.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak30/'
M=[
 ('M1 Relax no se ofrece como Reactiva','engine/attack.js',"if(kind==='ranged'&&!A.defeated){const Pa=g.players[attacker.owner];const ab=(A.abilityImpl||[]).find(x=>x.kind==='R'&&x.status==='auto'&&x.impl&&x.impl.type==='heal_to_cond');","if(false){const Pa=g.players[attacker.owner];const ab=(A.abilityImpl||[]).find(x=>x.kind==='R'&&x.status==='auto'&&x.impl&&x.impl.type==='heal_to_cond');",'completitud-pre'),
 ('M2 Reactiva de dados aliada ignora la etiqueta','engine/attack.js',"(U2.id===A.id||(!ab.impl.self_only&&(A.tags||[]).includes(ab.impl.ally_tag)))","(U2.id===A.id||(!ab.impl.self_only))",'oferta-valida'),
 ('M3 Twice the Pride sin límite de alcance','engine/attack.js',"if(!mine.length||!mine.some(m=>GeoB.inRange(m,dc,i.range)))continue;","if(!mine.length)continue;",'oferta-valida'),
 ('M4 Plo Koon ofrecido estando Herido','engine/attack.js',"if(U2.defeated||U2.wounded||U2.id===D.id||U2.status.EXPOSE)continue;","if(U2.defeated||U2.id===D.id||U2.status.EXPOSE)continue;",'oferta-valida'),
 ('M5 Reactiva de movimiento ignora etiqueta del activo','engine/attack.js',"if(ab.impl.ally_tag&&!(T.tags||[]).includes(ab.impl.ally_tag))continue;if(ab.impl.ally_role&&T.role!==ab.impl.ally_role)continue;","",'oferta-valida'),
 ('M6 Reactiva de movimiento sin alcance','engine/attack.js',"if(ab.impl.range!=null&&!theirs.some(t=>mine.some(m=>GeoB.inRange(m,t,ab.impl.range))))continue;if(!mine.length||!theirs.length)continue;","if(!mine.length||!theirs.length)continue;",'oferta-valida'),
 ('M7 Reactiva «melee_only» ofrecida en ataque a distancia','engine/attack.js',"if(i.melee_only&&akind!=='melee')continue;","",'oferta-valida'),
 ('M8 Relax sin gasto de uso (ilimitada)','engine/attack.js',"fpay(g,Pa,A,cst);markT(g,attacker.owner,attacker.unit,ab);relaxOn=true;","fpay(g,Pa,A,cst);relaxOn=true;",'oferta-valida'),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v={k:x for o in J if o.startswith('oraculo') and isinstance(J[o],dict) for k,x in J[o].get('V',{}).items()}
        ks=key.split('|')
        print(name,'->','DETECTADA por '+','.join(k for k in v if any(k==x or k.startswith(x) for x in ks)) if any(k==x or k.startswith(x) for k in v for x in ks) else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
