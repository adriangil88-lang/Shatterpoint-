#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 26: rompe una regla del motor a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate19.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak26/'
M=[
 ('M1 Resguardo inmediato da 2 fichas','engine/actions.js',"if(act.type==='COVFOC_COVER'){pd.sub=null;gainCover(g,p,pd.unit,1);","if(act.type==='COVFOC_COVER'){pd.sub=null;gainCover(g,p,pd.unit,2);",'covfoc-cover'),
 ('M2 Concentración inmediata también da Resguardo','engine/actions.js','for(const c of unitChars(g,p,pd.unit))c.focus=true;announce(g,`${U.name}: realiza inmediatamente','for(const c of unitChars(g,p,pd.unit))c.focus=true;gainCover(g,p,pd.unit,1);announce(g,`${U.name}: realiza inmediatamente','covfoc-focus'),
 ('M3 Concentración inmediata sólo al primer personaje','engine/actions.js','for(const c of unitChars(g,p,pd.unit))c.focus=true;announce(g,`${U.name}: realiza inmediatamente','for(const c of unitChars(g,p,pd.unit).slice(0,1))c.focus=true;announce(g,`${U.name}: realiza inmediatamente','covfoc-focus'),
 ('M4 no pagar la Concentración causa daño igualmente','engine/actions.js',"if(act.type==='PAYFOCUS_NO'){pd.sub=null;","if(act.type==='PAYFOCUS_NO'){pd.sub=null;U.damage+=1;",'payfocus-no'),
 ('M5 Impulso de combate sin coste','engine/actions.js','fpay(g,g.players[p],AU0,c0);markT(g,p,AU0.id,ab);s.boost=','markT(g,p,AU0.id,ab);s.boost=','boost-coste'),
 ('M6 alcance desde aliado sin coste','engine/actions.js','fpay(g,g.players[p],AU0,c382);markT(g,p,AU0.id,ab);s.rangeFrom=','markT(g,p,AU0.id,ab);s.rangeFrom=','rango-desde-coste'),
 ('M7 Impulso de combate sin marcar uso','engine/actions.js','fpay(g,g.players[p],AU0,c0);markT(g,p,AU0.id,ab);s.boost=','fpay(g,g.players[p],AU0,c0);s.boost=','boost-una-vez|boost-marca-uso'),
 ('M8 alcance desde aliado mide desde el atacante','engine/actions.js','const ox=(s.rangeFrom&&g.chars[s.rangeFrom])||ch;','const ox=ch;','rango-desde-blancos'),
 ('M9 Concentración siempre ofrecida','engine/actions.js',"(focusAvail(pd,pd.unit)?[{type:'COVFOC_FOCUS'}]:[])","[{type:'COVFOC_FOCUS'}]",'covfoc-oferta'),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v={**J['oraculo26']['V'],**J['oraculo25']['V'],**J['oraculo24']['V'],**J['oraculo23']['V'],**J['oraculo22']['V'],**J['oraculo21']['V'],**J['oraculo20']['V'],**J['oraculo19']['V'],**J['oraculo18']['V'],**J['oraculo17']['V'],**J['oraculo16']['V'],**J['oraculo15']['V'],**J['oraculo14']['V'],**J['oraculo13']['V'],**J['oraculo12']['V'],**J['oraculo11']['V'],**J['oraculo10']['V']}
        ks=key.split('|')
        print(name,'->','DETECTADA por '+','.join(k for k in v if any(k==x or k.startswith(x) for x in ks)) if any(k==x or k.startswith(x) for k in v for x in ks) else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
