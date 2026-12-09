# Auditoría de peanas: para cada GLB mide el "pie" (vértices a <=2 cm de escena sobre el mínimo) y lo compara con la peana reglamentaria (40/50 mm).
import json,os,sys,numpy as np,trimesh
os.chdir('/home/claude/work/ui');D=json.load(open('data/game_data.json'));out={}
for n,d in D.items():
    for gi,g in enumerate(d.get('glb') or []):
        try:
            sc=trimesh.load(g,force='scene');V=[]
            for name,geom in sc.geometry.items():
                for T in sc.graph.nodes_geometry:
                    pass
            dump=sc.dump(concatenate=False)
            allv=np.vstack([m.vertices for m in dump if hasattr(m,'vertices') and len(m.vertices)])
        except Exception as e:
            out[f'{n}#{gi}']={'err':str(e)[:80]};continue
        lo=allv[:,1].min();ft=allv[allv[:,1]<=lo+0.02/0.254]
        w=(ft[:,0].max()-ft[:,0].min())*25.4;dd=(ft[:,2].max()-ft[:,2].min())*25.4
        out[f'{n}#{gi}']={'base':d.get('base'),'foot_mm':[round(w,1),round(dd,1)],'h_mm':round((allv[:,1].max()-lo)*25.4,1)}
json.dump(out,open('/home/claude/work/data/base_audit.json','w'),indent=0)
big=[k for k,v in out.items() if 'foot_mm' in v and max(v['foot_mm'])>=v['base']*0.85]
print(len(out),'modelos;',len(big),'con peana propia (pie >= 85% de la peana);',sum('err' in v for v in out.values()),'errores')
