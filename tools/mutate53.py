import subprocess,shutil
G='/home/claude/work/ui/engine/geometry.js'
src=open(G).read();shutil.copy(G,'/tmp/geometry.bak')
M=[('sameLevel ≤→<',"Math.abs(a.z-b.z)<=rangeMM(CFG.levelDiff)+1e-9","Math.abs(a.z-b.z)<rangeMM(CFG.levelDiff)-1e-9"),
('gap cuenta vertical',"Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r","Math.hypot(a.x-b.x,a.y-b.y,(a.z||0)-(b.z||0))-a.r-b.r"),
('gap desde centro',"Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r","Math.hypot(a.x-b.x,a.y-b.y)"),
('alcance 3 distinto',"3:152.4","3:150"),('campo 914',"field:900","field:914"),
('trabado sin LOS',"inRange(a,b,2)&&sameLevel(a,b)&&hasLOS(a,b,terrain)","inRange(a,b,2)&&sameLevel(a,b)"),
('trabado alcance 3',"inRange(a,b,2)&&sameLevel(a,b)&&hasLOS","inRange(a,b,3)&&sameLevel(a,b)&&hasLOS"),
('obstruida no bloquea',"terrain.filter(t=>t.obstructed&&","terrain.filter(t=>false&&t.obstructed&&"),
('despejada bloquea',"terrain.filter(t=>t.obstructed&&","terrain.filter(t=>(t.obstructed||true)&&"),
('avance 200',"advance:150","advance:200"),('carrera 100',"run:84.1","run:100"),
('solape peanas permitido',"Math.hypot(o.x-d.x,o.y-d.y)<o.r+d.r-1e-9)return{ok:false,why:'solapa otra peana'}","false)return{ok:false,why:'solapa otra peana'}"),
('avanzar puede acabar más alto',"(kind==='advance'||kind==='run')&&d.z>ch.z+","false&&d.z>ch.z+")]
res=[]
try:
  for n,a,b in M:
    if a not in src: res.append((n,'NO-APLICA'));continue
    open(G,'w').write(src.replace(a,b,1))
    r=subprocess.run(['node','test_sentences.mjs'],capture_output=True,text=True,cwd='/home/claude/work/tools')
    res.append((n,'detectado' if r.returncode else 'SOBREVIVE'))
finally:
  shutil.copy('/tmp/geometry.bak',G)
for r in res:print(*r)
