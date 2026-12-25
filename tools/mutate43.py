#!/usr/bin/env python3
# Mutación del ORÁCULO 43 (Resguardo/Hunker). Uso: MUT_N=20 MUT_SEED=83 python3 mutate43.py [M1 ...]  (NUNCA a la vez que otra auditoría)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak43/'
MAPS='0,1,2,3,4,5,6,7,8,9,10,11,12'
M=[
 ('M1 Tenaz nunca ignora el primer desplazamiento','engine/attack.js',"if(!e.fromTable&&condKw(g,defender.owner,D,defender.char,'Steadfast')&&!tenazUsed)","if(false&&!e.fromTable&&condKw(g,defender.owner,D,defender.char,'Steadfast')&&!tenazUsed)",'t-tenaz-total'),
 ('M2 unit_has_cover siempre cumple','engine/cond.js',"if(cond.unit_has_cover&&!(U.cover>0))return false;","",'t-tenaz-total'),
 ('M3 disputa de objetivo a Alcance 3','engine/objectives.js',"Geo.gap(c,{x:o.x,y:o.y,r:o.r||0})<=Geo.rangeMM(2)+1e-9","Geo.gap(c,{x:o.x,y:o.y,r:o.r||0})<=Geo.rangeMM(3)+1e-9",'t-tenaz-total'),
 ('M4 aura src_not_wounded ignorada','engine/cond.js',"      if(i.src_not_wounded&&U2.wounded)continue;\n      if(i.src_stance&&!(U2.stance","      if(i.src_stance&&!(U2.stance",'t-tenaz-total',{'FORCEU0':'Wrecker and Omega|Echo and Tech','FORCEU1':'Fourth Sister|Clone Sergeant Hunter','O39WOUND':'Wrecker and Omega'}),
 ('M5 aura sin límite de alcance','engine/cond.js',"if(i.range==null||Object.values(g.chars).some(x=>x.owner===owner&&x.unit===U2.id&&!x.defeated&&GeoA.inRange(x,c,i.range)))return true;","if(true)return true;",'t-tenaz-total'),
 ('M6 aura src_engaged ignorada','engine/cond.js',"if(i.src_engaged&&!Object.values","if(false&&i.src_engaged&&!Object.values",'t-tenaz-total'),
 ('M7 engaged_enemy_role ignora el rol','engine/cond.js',"g.players[o.owner].units[o.unit].role===cond.engaged_enemy_role&&","true&&",'t-tenaz-total'),
]
only=sys.argv[1:];N=os.environ.get('MUT_N','20');S=os.environ.get('MUT_SEED','83')
for f in {m[1] for m in M}:
    if not os.path.exists(B+f):
        os.makedirs(os.path.dirname(B+f),exist_ok=True);shutil.copy(U+f,B+f)
for name,f,old,new,key,*xe in M:
    if only and name.split()[0] not in only:continue
    s=open(B+f).read()
    if s.count(old)!=1:print(name,'-> NO APLICA (',s.count(old),')');continue
    open(U+f,'w').write(s.replace(old,new))
    try:
        subprocess.run(['node','audit_selfplay.mjs','std','0',N,S],cwd='/home/claude/work/tools',capture_output=True,timeout=1700,env=dict(os.environ,O40OFF='1',O40MAP=MAPS,**(xe[0] if xe else {})))
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v=J.get('oraculo43',{}).get('V',{})
        hit=[k for k in v if k.startswith(key)]
        print(name,'->','DETECTADA por '+','.join(hit) if hit else 'NO DETECTADA (V43 %s)'%list(v),flush=True)
    except Exception as e:print(name,'-> error',e,flush=True)
    finally:shutil.copy(B+f,U+f)
