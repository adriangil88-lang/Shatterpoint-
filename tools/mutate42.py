import subprocess,shutil,os,json,sys
W='/home/claude/work';B='/tmp/bak42'
shutil.rmtree(B,ignore_errors=True);shutil.copytree(W+'/ui/engine',B+'/engine')
M=[('M1 alcance +40','geometry.js',"CFG.run)+2*ch.r","CFG.run)+2*ch.r+40",'m-alcance'),
 ('M2 run=150','geometry.js',"run:84.1","run:150",'m-alcance'),
 ('M3 trabado avanza','actions.js',"if(kind==='advance'&&!advEngOk(g,c))return'run';","",'m-trabado-tipo'),
 ('M4 sin elevacion','geometry.js',"d.z>ch.z+rangeMM(CFG.levelDiff)+1e-9)return{ok:false,why:'no puede terminar más alto'}","false)return{ok:false}",'m-elevacion'),
 ('M5 atraviesa muro','geometry.js',"t.impassable&&t.top>ch.z+rangeMM(CFG.levelDiff)+1e-9&&segHitsShape","false&&segHitsShape",'m-pared')]
res=[]
for n,f,o,nw,k in M:
    p=W+'/ui/engine/'+f;s=open(p).read()
    if o not in s: res.append((n,'PATRON NO ENCONTRADO'));continue
    open(p,'w').write(s.replace(o,nw,1))
    try:
        out=subprocess.run(['node','audit_selfplay.mjs','std','0','12','83'],cwd=W+'/tools',env={**os.environ,'O40OFF':'1','O40MAP':'0,1,2,3,4,5,6,7,8,9,10,11,12'},capture_output=True,text=True,timeout=560).stdout
        v=json.load(open(W+'/data/audit_selfplay_std.json'))['oraculo42']['V']
        res.append((n,k,'DETECTADA' if v.get(k) else 'NO detectada',v))
    except Exception as e: res.append((n,'ERR',str(e)))
    shutil.copy(B+'/engine/'+f,p)
for r in res: print(r)
