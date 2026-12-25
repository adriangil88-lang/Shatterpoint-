#!/usr/bin/env python3
# Mutación del ORÁCULO 43 (Resguardo/Hunker). Uso: MUT_N=20 MUT_SEED=83 python3 mutate44.py [M1 ...]  (NUNCA a la vez que otra auditoría)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak44/'
MAPS='0,1,2,3,4,5,6,7,8,9,10,11,12'
FX={'FORCEU0': 'Snowtroopers|Jedi Knight Luke Skywalker', 'FORCEU1': 'Obi-Wan Kenobi, Out of Hiding|Jedi Master Shaak Ti'}
M=[
 ('M1 inmunidad estática ignorada','engine/effects.js',"if((u.immune&&u.immune[st])||auraImmune(g,owner,u,st)){announce(g,`${u.name} es inmune","if(auraImmune(g,owner,u,st)){announce(g,`${u.name} es inmune",'i-',FX),
 ('M2 aura con Alcance +1','engine/effects.js',"Geo.inRange(x,m,i.range)","Geo.inRange(x,m,i.range+1)",'i-',FX),
 ('M3 needs_focus ignorado','engine/effects.js',"if(i.needs_focus&&!((u.cover||0)>0))continue;","",'i-',FX),
 ('M4 etiqueta del aura ignorada','engine/effects.js',"if(i.tag&&!(i.self&&V.id===u.id)&&!(u.tags||[]).includes(i.tag))continue;","",'i-',FX),
 ('M5 condición de carta invertida','engine/effects.js',"return c==='in_deck_or_reserve'?!out:c==='not_in_deck'?out:true;","return c==='in_deck_or_reserve'?out:c==='not_in_deck'?!out:true;",'i-',FX),
 ('M6 Obi-Wan no cura en su lugar','engine/effects.js',"if(ih&&!u.defeated){","if(false&&ih&&!u.defeated){",'i-obiwan',FX),
 ('M7 efecto dirigido ignora la inmunidad','engine/attack.js',"if(isImmune(g,defender.owner,D,e.token))continue;","",'i-',FX),
 ('M8 disputa ignorada en aura','engine/effects.js',"if(i.char_contesting&&!mine.some(m=>(g.objectives||[]).some(o=>o.active&&contesting(g,o)[owner].some(c=>c.id===m.id))))continue;","",'i-',{'FORCEU0':'Bodhi Rook|Captain Cassian Andor|Jyn Erso, Stardust','FORCEU1':'Obi-Wan Kenobi, Out of Hiding|Jedi Master Shaak Ti'}),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v=J.get('oraculo44',{}).get('V',{})
        hit=[k for k in v if k.startswith(key)]
        print(name,'->','DETECTADA por '+','.join(hit) if hit else 'NO DETECTADA (V44 %s)'%list(v),flush=True)
    except Exception as e:print(name,'-> error',e,flush=True)
    finally:shutil.copy(B+f,U+f)
