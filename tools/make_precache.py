# Genera ui/precache.json: lista 'core' (código, datos, librerías, cartas) y 'full' (además modelos/mapas; sin PDFs ni assets_hq)
import os,json
R='/home/claude/work/ui';core=[];full=[]
for d,ds,fs in os.walk(R):
    rel=os.path.relpath(d,R)
    if rel.startswith(('assets_hq','docs')) or rel=='.git':ds[:]=[];continue
    for f in fs:
        p=os.path.normpath(os.path.join(rel,f)).replace(os.sep,'/')
        if p.endswith(('.bak','.bak_h2')) or p.startswith('data/maps/m') and False:continue
        (full if p.startswith('assets/') else core).append(p)
        if p.startswith('assets/cards'):core.append(p)
core=sorted(set(core));full=sorted(set(core+full))
json.dump({'core':core,'full':full},open(R+'/precache.json','w'))
print(len(core),len(full))
