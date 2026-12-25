#!/usr/bin/env python3
# Mutación del ORÁCULO 41 (Resguardo/Hunker). Uso: MUT_N=20 MUT_SEED=83 python3 mutate41.py [M1 ...]  (NUNCA a la vez que otra auditoría)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak41/'
MAPS='0,1,2,3,4,5,6,7,8,9,10,11,12'
M=[
 ('M1 Resguardo de terreno nunca se aplica','engine/actions.js',"(T.cover>0?Math.min(1,Geo.coverFromTerrain(","(T.cover>0?0*Math.min(1,Geo.coverFromTerrain(",'c-exacto'),
 ('M2 Las fichas de Resguardo no suman dados','engine/actions.js',"):0)+T.cover+stanceKwArg(T,'Cover')","):0)+0*T.cover+stanceKwArg(T,'Cover')",'c-exacto'),
 ('M3 El Resguardo también se aplica a cuerpo a cuerpo','engine/actions.js',"const cov=act.kind==='ranged'&&!hasPart(AU,'ignore_cover')","const cov=!hasPart(AU,'ignore_cover')",'c-melee',{'FORCEU0':'Aqua Droids','FORCEU1':'MagnaGuard|Death Troopers'}),
 ('M4 Una Unidad Trabada conserva sus fichas de Resguardo','engine/game.js',"if(Object.values(g.chars).some(c=>c.unit===U.id&&c.owner===(g.players[0]===pl?0:1)&&!c.defeated&&isEngaged(g,c))){U.cover=0;","if(false&&Object.values(g.chars).some(c=>c.unit===U.id&&c.owner===(g.players[0]===pl?0:1)&&!c.defeated&&isEngaged(g,c))){U.cover=0;",'h-trabado'),
 ('M5 Resguardo [1] por aura no se aplica','engine/actions.js',"if(i.roles&&!i.roles.includes(TU.role))continue;","if(i.roles&&!i.roles.includes(TU.role))continue;if(true)continue;",'c-exacto'),
 ('M6 reduce_cover del atacante no resta','engine/actions.js',"ab.impl.type==='reduce_cover')?1:0)","ab.impl.type==='reduce_cover')?0:0)",'c-exacto',{'FORCEU0':'Aqua Droids','FORCEU1':'MagnaGuard|Death Troopers'}),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v=J.get('oraculo41',{}).get('V',{})
        hit=[k for k in v if k.startswith(key)]
        print(name,'->','DETECTADA por '+','.join(hit) if hit else 'NO DETECTADA (V41 %s)'%list(v),flush=True)
    except Exception as e:print(name,'-> error',e,flush=True)
    finally:shutil.copy(B+f,U+f)
