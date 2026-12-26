#!/usr/bin/env python3
# Mutación del ORÁCULO 43 (Resguardo/Hunker). Uso: MUT_N=20 MUT_SEED=83 python3 mutate45.py [M1 ...]  (NUNCA a la vez que otra auditoría)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak45/'
MAPS='0,1,2,3,4,5,6,7,8,9,10,11,12'
FX={'FORCEU0':'Agent Kallus, Inside Man|Bounty Hunters|Covert Mandalorians|General Grievous','FORCEU1':'Imperial Special Forces|Wing Guard|Naboo Royal Handmaidens'}
M=[
 ('M1 la concesión no caduca','engine/game.js',"for(const [k,n] of Ux.tempKw)Ux.kwArg[k]=Math.max(0,(Ux.kwArg[k]||0)-n);","",'k-caduca',FX),
 ('M2 concesión temp_kw +1','engine/actions.js',"U.kwArg[k]=(U.kwArg[k]||0)+op.kw[k];U.tempKw.push([k,op.kw[k]]);","U.kwArg[k]=(U.kwArg[k]||0)+op.kw[k]+1;U.tempKw.push([k,op.kw[k]]);",'k-delta',FX),
 ('M3 Scale no caduca','engine/game.js',"Ux.keywords=(Ux.keywords||[]).filter(k=>!Ux.tempKwNames.includes(k));","",'k-caduca',FX),
 ('M4 Concentración por cercanía con Alcance +2','engine/actions.js',"Geo.inRange(m,o,t.range)","Geo.inRange(m,o,t.range+2)",'k-focus-near',FX),
 ('M5 fractura para cualquier etiqueta','engine/game.js',"if((UA.tags||[]).includes('Rebel Alliance')&&Object.values","if(true&&Object.values",'k-fractura',{'FORCEU0':'Captain Cassian Andor|Agent Kallus, Inside Man','FORCEU1':'Wing Guard|Imperial Special Forces'}),
 ('M6 Scale sólo cuenta como arg (anuncio sin efecto)','engine/actions.js',"U.keywords=[...(U.keywords||[]),kw];U.tempKwNames=U.tempKwNames||[];U.tempKwNames.push(kw);","U.tempKwNames=U.tempKwNames||[];",'k-delta',FX),
]
only=sys.argv[1:];N=os.environ.get('MUT_N','20');S=os.environ.get('MUT_SEED','83')
for f in {m[1] for m in M}:
    if not os.path.exists(B+f):
        os.makedirs(os.path.dirname(B+f),exist_ok=True);shutil.copy(U+f,B+f)
for name,f,old,new,key,*xe in M:
    if only and name.split()[0] not in only:continue
    s=open(B+f).read()
    if s.count(old)<1:print(name,'-> NO APLICA (',s.count(old),')');continue
    open(U+f,'w').write(s.replace(old,new))
    try:
        subprocess.run(['node','audit_selfplay.mjs','std','0',N,S],cwd='/home/claude/work/tools',capture_output=True,timeout=1700,env=dict(os.environ,O40OFF='1',O40MAP=MAPS,**(xe[0] if xe else {})))
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v=J.get('oraculo45',{}).get('V',{})
        hit=[k for k in v if k.startswith(key)]
        print(name,'->','DETECTADA por '+','.join(hit) if hit else 'NO DETECTADA (V45 %s)'%list(v),flush=True)
    except Exception as e:print(name,'-> error',e,flush=True)
    finally:shutil.copy(B+f,U+f)
