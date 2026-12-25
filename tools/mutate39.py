#!/usr/bin/env python3
# Mutación del ORÁCULO 38 (cambio de Postura por capacidad). Uso: MUT_N=40 MUT_SEED=83 python3 mutate35.py [M1 ...]  (NUNCA a la vez que otra auditoría)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak39/'
E1="Paz Vizsla|Baze Malbus and Chirrut Imwe";E2="C-3PO and R2-D2|Ewok Hunters";E3="Baze Malbus and Chirrut Imwe|Crosshair|104th Wolfpack Troopers";E4="Queen Padmé Amidala|Naboo Royal Handmaidens|Padawan Learners"
M=[
 ('M1 Reactiva de Paz sin comprobar el alcance 2','engine/attack.js',"      if(!mine.length||!mine.some(m=>GeoB.inRange(m,dc,i.range)))continue;\n      const ch=yield{type:'REACTION',player:defender.owner,options:[ab.id],kind:'ally_targeted'};","      if(!mine.length)continue;\n      const ch=yield{type:'REACTION',player:defender.owner,options:[ab.id],kind:'ally_targeted'};",'o39','r-',E1,E2),
 ('M2 Tenaz de Postura (Baze) deja de aplicar','engine/abilities.js',"export const stanceKwHas=(u,kw)=>stanceKwList(u).some(x=>x.k===kw);","export const stanceKwHas=(u,kw)=>false;",'o39','t-',E1,E2),
 ('M3 Resguardo de Postura (Baze) no suma dados de defensa','engine/actions.js',"+T.cover+stanceKwArg(T,'Cover')+auraCover(g,tg)","+T.cover+auraCover(g,tg)",'o39','c-',E1,E2),
 ('M4 Aura de C-3PO permite trepar Trabado a no-Ewoks','engine/actions.js',"V.stance.stance===i.src_stance&&(Uc.tags||[]).includes(i.tag)&&Object.values(g.chars).some(x=>x.owner===c.owner&&x.unit===V.id&&!x.defeated&&Geo.inRange(x,c,i.range)))));\n  const ea","V.stance.stance===i.src_stance&&Object.values(g.chars).some(x=>x.owner===c.owner&&x.unit===V.id&&!x.defeated&&Geo.inRange(x,c,i.range)))));\n  const ea",'o39','c-',E1,E2),
 ('M5 Aura de Padmé aplica estando Herida (escenario Padmé Herida)','engine/cond.js',"if(i.src_not_wounded&&U2.wounded)continue;if(i.other&&U2.id===U.id)continue;","if(i.other&&U2.id===U.id)continue;",'o39w','p-',E3,E4),
]
only=sys.argv[1:];N=os.environ.get('MUT_N','40');S=os.environ.get('MUT_SEED','83')
for f in {m[1] for m in M}:
    if not os.path.exists(B+f):
        os.makedirs(os.path.dirname(B+f),exist_ok=True);shutil.copy(U+f,B+f)
for name,f,old,new,orc,key,e1,e2 in M:
    if only and name.split()[0] not in only:continue
    s=open(B+f).read()
    if s.count(old)!=1:print(name,'-> NO APLICA (',s.count(old),')');continue
    open(U+f,'w').write(s.replace(old,new))
    try:
        subprocess.run(['node','audit_selfplay.mjs','std','0',N,S],cwd='/home/claude/work/tools',capture_output=True,timeout=900,env=dict(os.environ,FORCEU0=e1,FORCEU1=e2,**({'O39STANCE':'C-3PO and R2-D2=Angry Trilling'} if orc=='o39' else {}),**({'O39WOUND':'Queen Padmé Amidala','O39STANCE':'Queen Padmé Amidala=Aggressive Negotiations'} if orc=='o39w' else {})))
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v=J.get('oraculo39',{}).get('V',{})
        hit=[k for k in v if k.startswith(key)]
        print(name,'->','DETECTADA por '+','.join(hit) if hit else 'NO DETECTADA (V39 %s)'%list(v),flush=True)
    except Exception as e:print(name,'-> error',e,flush=True)
    finally:shutil.copy(B+f,U+f)
