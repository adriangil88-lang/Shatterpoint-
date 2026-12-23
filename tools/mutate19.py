#!/usr/bin/env python3
# Prueba de mutación del ORÁCULO 19: rompe una regla del motor a propósito y comprueba que el oráculo la detecta.
# Uso: MUT_N=30 MUT_SEED=91 python3 mutate19.py [M1 ...]   (NUNCA a la vez que otra auditoría: comparten ficheros del motor)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak19/'
M=[
 ('M1 el árbol permite ir a la izquierda (aristas en ambos sentidos)','engine/attack.js',"return tree.edges.filter(e=>e[0]===id).map(e=>e[1]);","return tree.edges.filter(e=>e[0]===id||e[1]===id).map(e=>e[0]===id?e[1]:e[0]);",'arbol-izquierda|arbol-vecinos-escenario|arbol-camino'),
 ('M2 se puede repetir una opción','engine/attack.js',"treeNeighbors(tree,cur).filter(x=>!used.has(x))","treeNeighbors(tree,cur)",'arbol-repite'),
 ('M3 se puede empezar por cualquier nodo','engine/attack.js',"tree.start.filter(x=>!used.has(x))","Object.keys(tree.nodes).filter(x=>!used.has(x))",'arbol-inicio'),
 ('M4 una opción más que éxitos','engine/attack.js',"let cur=null,left=successes;","let cur=null,left=successes+1;",'arbol-cuenta-exceso'),
 ('M5 la opción da 1 de daño de más','engine/attack.js',"if(/^D\\d+$/.test(e))dmgPool.n+=+e.slice(1);else result.effects.push","if(/^D\\d+$/.test(e))dmgPool.n+=1+ +e.slice(1);else result.effects.push",'arbol-dano-exacto'),
 ('M6 se ignora el daño de la Tabla','engine/attack.js',"else if(/^D\\d+$/.test(t))dmgPool.n+=+t.slice(1);\n    else if(modDie(def,t,A.name))","else if(/^D\\d+$/.test(t))dmgPool.n+=0;\n    else if(modDie(def,t,A.name))",'arbol-dano-exacto'),
 ('M7 las condiciones del árbol no se aplican','engine/attack.js',"for(const e of result.effects)if(e.directed&&STATUS[e.token]&&!e.dup)yield* condGain","for(const e of result.effects)if(false&&e.directed&&STATUS[e.token]&&!e.dup)yield* condGain",'arbol-condicion-aplicada'),
 ('M8 «no tiene salida» con opciones disponibles','engine/attack.js',"if(opts.length===0){announce(g,'El árbol no tiene salida","if(opts.length<=1&&cur!==null){announce(g,'El árbol no tiene salida",'arbol-sin-salida-falso|arbol-cuenta-defecto'),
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
        J=json.load(open('/home/claude/work/data/audit_selfplay_std.json'));v={**J['oraculo19']['V'],**J['oraculo18']['V'],**J['oraculo17']['V'],**J['oraculo16']['V'],**J['oraculo15']['V'],**J['oraculo14']['V'],**J['oraculo13']['V'],**J['oraculo12']['V'],**J['oraculo11']['V'],**J['oraculo10']['V']}
        ks=key.split('|')
        print(name,'->','DETECTADA por '+','.join(k for k in v if any(k==x or k.startswith(x) for x in ks)) if any(k==x or k.startswith(x) for k in v for x in ks) else ('otras: '+','.join(sorted(v)) if v else 'NO DETECTADA'),flush=True)
    except Exception as e:
        print(name,'-> error',e,flush=True)
    finally:
        shutil.copy(B+f,U+f)
