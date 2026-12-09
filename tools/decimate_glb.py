# Decima mallas con UV (soldadura por posición+UV, simplificación cuadrática, UV por vecino más cercano). Uso: decimate_glb.py in_dir out_dir [maxfaces]
import sys,os,glob,numpy as np,trimesh,fast_simplification
from scipy.spatial import cKDTree
src,dst=sys.argv[1],sys.argv[2];mf=int(sys.argv[3]) if len(sys.argv)>3 else 7000
os.makedirs(dst,exist_ok=True)
for f in sorted(glob.glob(src+'/*.glb')):
    m=trimesh.load(f,force='mesh');uv=m.visual.uv;mt=m.visual.material;img=getattr(mt,'image',None) or getattr(mt,'baseColorTexture',None)
    key=np.round(np.hstack([m.vertices,uv]),5);_,idx,inv=np.unique(key,axis=0,return_index=True,return_inverse=True)
    V=m.vertices[idx];U=uv[idx];F=inv[m.faces]
    if len(F)>mf:
        V2,F2=fast_simplification.simplify(V.astype(np.float32),F.astype(np.int32),target_reduction=1-mf/len(F),agg=5)
        U2=U[cKDTree(V).query(V2)[1]]
    else:V2,F2,U2=V,F,U
    n=trimesh.Trimesh(V2,F2,process=False);n.visual=trimesh.visual.TextureVisuals(uv=U2,image=img)
    n.export(os.path.join(dst,os.path.basename(f)))
print('ok')
