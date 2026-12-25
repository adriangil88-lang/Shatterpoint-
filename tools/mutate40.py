#!/usr/bin/env python3
# Mutación del ORÁCULO 40 (LOS / Trabado / Cobertura de terreno / empuje en el borde). Uso: MUT_N=6 MUT_SEED=91 python3 mutate40.py [M1 ...]  (NUNCA a la vez que otra auditoría)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak40/'
MAPS='0,1,2,3,4,5,6,7,8,9,10,11,12'
M=[
 ('M1 LOS: partes de poca altura (≤ Alcance 2 + 20 mm) ya no bloquean','engine/geometry.js',"t.obstructed&&t.top>a.z+rangeMM(CFG.levelDiff)&&!overlaps(a,t)","t.obstructed&&t.top>a.z+rangeMM(CFG.levelDiff)+20&&!overlaps(a,t)",'oraculo40',''),
 ('M2 LOS: el observador solapado con la parte también queda bloqueado','engine/geometry.js',"t.top>a.z+rangeMM(CFG.levelDiff)&&!overlaps(a,t)&&!(b.z","t.top>a.z+rangeMM(CFG.levelDiff)&&!(b.z",'oraculo40',''),
 ('M3 Nivel: «mismo nivel» con 2x el Alcance 2','engine/geometry.js',"export const sameLevel=(a,b)=>Math.abs(a.z-b.z)<=rangeMM(CFG.levelDiff)+1e-9;","export const sameLevel=(a,b)=>Math.abs(a.z-b.z)<=2*rangeMM(CFG.levelDiff)+1e-9;",'oraculo40',''),
 ('M4 LOS: sólo 11 puntos (sin segunda pasada)','engine/geometry.js',"  if(!blockers.length)return false;\n  // Segunda pasada","  return false;\n  // Segunda pasada",'oraculo40',''),
 ('M5 Trabado a Alcance 3 en vez de 2','engine/geometry.js',"export const engagedWith=(a,b,terrain)=>inRange(a,b,2)","export const engagedWith=(a,b,terrain)=>inRange(a,b,3)",'oraculo40',''),
 ('M6 Cobertura de terreno ignora la Elevación del atacante','engine/geometry.js',"if(t.top<att.z-rangeMM(CFG.levelDiff)-1e-9)continue;","if(false)continue;",'oraculo40',''),
 ('M7 Empuje: se puede acabar colgando del borde (sin retroceso)','engine/push.js',"if(T.length&&Geo.hangs(hz(last.x,last.y),T)){","if(false&&T.length&&Geo.hangs(hz(last.x,last.y),T)){",'oraculo17','','82'),
 ('M8 Mover: sin muestreo de reserva de destinos','engine/actions.js',"if(!n0){const L=Geo.moveReach(ch,kind);","if(false&&!n0){const L=Geo.moveReach(ch,kind);",'oraculo40','m-'),
]
only=sys.argv[1:];N=os.environ.get('MUT_N','2');S=os.environ.get('MUT_SEED','91')
N0=N
for f in {m[1] for m in M}:
    if not os.path.exists(B+f):
        os.makedirs(os.path.dirname(B+f),exist_ok=True);shutil.copy(U+f,B+f)
for name,f,old,new,orc,key,*ex in M:
    if only and name.split()[0] not in only:continue
    s=open(B+f).read()
    if s.count(old)!=1:print(name,'-> NO APLICA (',s.count(old),')');continue
    open(U+f,'w').write(s.replace(old,new))
    try:
        NN,SS=(('20',ex[0]) if ex else (N,S));MM=ex[1] if len(ex)>1 else MAPS
        subprocess.run(['node','audit_selfplay.mjs','std','0',NN,SS],cwd='/home/claude/work/tools',capture_output=True,timeout=1700,env=dict(os.environ,O40MAP=MM,**({'O40OFF':'1'} if orc!='oraculo40' else {})))
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v=J.get(orc,{}).get('V',{}) if orc!='oraculo23' else J.get('oraculo23',{}).get('V',{})
        hit=[k for k in v if k.startswith(key)]
        print(name,'->','DETECTADA por '+','.join(hit) if hit else 'NO DETECTADA (%s %s)'%(orc,list(v)),flush=True)
    except Exception as e:print(name,'-> error',e,flush=True)
    finally:shutil.copy(B+f,U+f)
