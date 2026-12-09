# Auditoría de renderizado de unidades: compara cada GLB servido (ui/assets/models) con su original.
# Métricas: tris, textura, desviación geométrica (p95 vértices->original, % altura) y "rotura de UV" (caras con salto de UV desproporcionado).
import sys,os,glob,json,numpy as np,trimesh
from scipy.spatial import cKDTree
served=sys.argv[1] if len(sys.argv)>1 else 'ui/assets/models'
out=sys.argv[2] if len(sys.argv)>2 else 'data/render_audit.json'
srcs=['glb/units_children','glb/units','glb/units_old']+sorted(glob.glob('/tmp/aud/*'))
def orig(n):
    c=[p for d in srcs for p in [os.path.join(d,n)] if os.path.exists(p)]
    return max(c,key=os.path.getsize) if c else None
def load(p):
    m=trimesh.load(p,force='mesh');return m
def uvstat(m):
    try:uv=m.visual.uv
    except Exception:return None
    F=m.faces;U=uv[F];e=np.linalg.norm(U-np.roll(U,1,axis=1),axis=2).max(1)
    return float((e>0.15).mean())
res=[]
for f in sorted(glob.glob(served+'/*.glb')):
    n=os.path.basename(f);o=orig(n);r={'file':n,'bytes':os.path.getsize(f)}
    try:
        a=load(f);r['tris']=int(len(a.faces));h=float(a.bounds[1][1]-a.bounds[0][1]) or 1
        try:
            img=a.visual.material.baseColorTexture or getattr(a.visual.material,'image',None);r['tex']=list(img.size) if img is not None else None
        except Exception:r['tex']=None
        r['uv_tear']=uvstat(a)
        if o and o!=f:
            b=load(o);r['orig_tris']=int(len(b.faces));r['orig_bytes']=os.path.getsize(o)
            try:
                img=b.visual.material.baseColorTexture or getattr(b.visual.material,'image',None);r['orig_tex']=list(img.size) if img is not None else None
            except Exception:r['orig_tex']=None
            r['orig_uv_tear']=uvstat(b)
            # muestreo de superficie del servido vs vértices del original
            S=a.sample(4000);t=cKDTree(b.sample(20000));d=t.query(S)[0]/h*100
            r['dev_p95_pct']=float(np.percentile(d,95));r['dev_max_pct']=float(d.max())
            # peso de la textura: calidad de UV (muestras: color en el vértice más cercano) se omite
        else:r['note']='sin original distinto'
    except Exception as e:r['err']=str(e)[:80]
    res.append(r)
json.dump(res,open(out,'w'),indent=0)
ok=[r for r in res if 'dev_p95_pct' in r]
print(len(res),'modelos;',len(ok),'comparados')
if ok:
    import statistics as st
    print('tris servidos mediana',st.median(r['tris'] for r in res),'orig mediana',st.median(r['orig_tris'] for r in ok))
    print('dev p95 mediana %',round(st.median(r['dev_p95_pct'] for r in ok),2),' peor 10:',[(r['file'][:8],round(r['dev_p95_pct'],1)) for r in sorted(ok,key=lambda r:-r['dev_p95_pct'])[:10]])
    t=[r for r in ok if r.get('uv_tear') is not None and r.get('orig_uv_tear') is not None]
    print('uv_tear servido mediana',round(st.median(r['uv_tear'] for r in t),3),'orig',round(st.median(r['orig_uv_tear'] for r in t),3))
