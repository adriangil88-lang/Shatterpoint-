#!/usr/bin/env python3
# Mutación del ORÁCULO 43 (Resguardo/Hunker). Uso: MUT_N=20 MUT_SEED=83 python3 mutate46.py [M1 ...]  (NUNCA a la vez que otra auditoría)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak46/'
MAPS='0,1,2,3,4,5,6,7,8,9,10,11,12'
FX={'FORCEU0':'C-3PO and R2-D2|Ewok Hunters|Rebel Pathfinders|RC-1138 "Boss"','FORCEU1':'Gwarm|Asajj Ventress, Sith Assassin|Sabine Wren, Spectre-5'}
A='engine/actions.js'
M=[
 ('M1 Escalar no da Trepar',A,"&&condKw(g,ch.owner,Uc,ch.id,'Scale'))k.push('climb')","&&false)k.push('climb')",'m-oferta-falta',FX),
 ('M2 Trabado conserva Trepar',A,"if(k.includes('climb')&&!climbEngOk(g,ch))k.splice(k.indexOf('climb'),1);","",'m-oferta-sobra',FX),
 ('M3 Trabado conserva Avanzar',A,"if(k.includes('advance')&&!advEngOk(g,ch)){k.splice","if(false){k.splice",'m-oferta-sobra',FX),
 ('M4 Saltar sin Sabine para todos',A,"if(hasPart(Uc,'jump_instead')&&!k.includes('jump')","if(!k.includes('jump')",'m-oferta-sobra',FX),
 ('M5 dash_to_advance también trabado',A,"k.includes('run')&&!k.includes('advance')&&!isEngaged(g,ch))k.push('advance')","k.includes('run')&&!k.includes('advance'))k.push('advance')",'m-oferta-sobra',FX),
 ('M6 dash_adv_if_focus sin Resguardo',A,"(Uc.cover||0)>0)k.push('advance')","true)k.push('advance')",'m-oferta-sobra',FX),
 ('M7 dato: aura Scale de C-3PO eliminada','__DATA__',None,None,'m-scale-texto',FX),
]
only=sys.argv[1:];N=os.environ.get('MUT_N','20');S=os.environ.get('MUT_SEED','83')
for f in {m[1] for m in M if m[1]!='__DATA__'}:
    if not os.path.exists(B+f):
        os.makedirs(os.path.dirname(B+f),exist_ok=True);shutil.copy(U+f,B+f)
import re
D='ui/data/game_data.json'
for name,f,old,new,key,*xe in M:
    if only and name.split()[0] not in only:continue
    if f=='__DATA__':
        dp=U+'data/game_data.json';orig=open(dp).read();m=orig.replace(',{"type":"aura_keywords","keywords":["Scale"],"tags":["Ewok"],"range":5,"src_stance":"Against My Programming"}','')
        if m==orig:print(name,'-> NO APLICA');continue
        open(dp,'w').write(m)
        try:
            subprocess.run(['node','audit_selfplay.mjs','std','0','4',S],cwd='/home/claude/work/tools',capture_output=True,timeout=900,env=dict(os.environ,O40OFF='1',**xe[0]))
            v=json.load(open('/home/claude/work/data/audit_selfplay_std.json')).get('oraculo46',{}).get('V',{});print(name,'->','DETECTADA' if any(k.startswith(key) for k in v) else 'NO DETECTADA',flush=True)
        finally:open(dp,'w').write(orig)
        continue
    s=open(B+f).read()
    if s.count(old)<1:print(name,'-> NO APLICA (',s.count(old),')');continue
    open(U+f,'w').write(s.replace(old,new))
    try:
        subprocess.run(['node','audit_selfplay.mjs','std','0',N,S],cwd='/home/claude/work/tools',capture_output=True,timeout=1700,env=dict(os.environ,O40OFF='1',O40MAP=MAPS,**(xe[0] if xe else {})))
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v=J.get('oraculo46',{}).get('V',{})
        hit=[k for k in v if k.startswith(key)]
        print(name,'->','DETECTADA por '+','.join(hit) if hit else 'NO DETECTADA (V46 %s)'%list(v),flush=True)
    except Exception as e:print(name,'-> error',e,flush=True)
    finally:shutil.copy(B+f,U+f)
