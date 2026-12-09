import UnityPy,glob,os,sys,json,io,numpy as np,trimesh
from PIL import Image
from scipy.spatial.transform import Rotation as R
src=sys.argv[1]; out=sys.argv[2]
os.makedirs(out,exist_ok=True)
def tmat(t):
    p=t.m_LocalPosition; q=t.m_LocalRotation; s=t.m_LocalScale
    M=np.eye(4); M[:3,:3]=R.from_quat([q.x,q.y,q.z,q.w]).as_matrix()@np.diag([s.x,s.y,s.z]); M[:3,3]=[p.x,p.y,p.z]; return M
def world(t):
    M=tmat(t); 
    f=t.m_Father
    if f and f.path_id: 
        try: return world(f.read())@M
        except: return M
    return M
rep={}
for f in sorted(glob.glob(src+'/*.unity3d')):
    name=os.path.basename(f)[-18:-8]
    try: env=UnityPy.load(f)
    except Exception as e: rep[name]='ERR '+str(e)[:60]; continue
    scene=trimesh.Scene(); n=0
    for o in env.objects:
        if o.type.name not in('MeshFilter','SkinnedMeshRenderer'): continue
        try:
            c=o.read(); go=c.m_GameObject.read()
            mesh=c.m_Mesh.read() if c.m_Mesh else None
            if mesh is None: continue
            obj=mesh.export().replace('\r','') if False else None
            # build via obj export
            txt=mesh.export()
            m=trimesh.load(io.StringIO(txt),file_type='obj',force='mesh',process=False)
            # texture: find renderer materials
            tex=None
            rend=None
            tr=None
            for comp in go.m_Components:
                try:
                    tn=comp.type.name; cc=comp.read()
                except Exception: continue
                if tn in('MeshRenderer','SkinnedMeshRenderer'): rend=cc
                if tn=='Transform': tr=cc
            if rend:
                for mp in rend.m_Materials:
                    try:
                        mat=mp.read()
                        for k,v in mat.m_SavedProperties.m_TexEnvs.items():
                            if k in('_MainTex','_BaseMap','_BaseColorMap') and v.m_Texture:
                                tex=v.m_Texture.read().image; break
                    except Exception: pass
                    if tex is not None: break
            if tex is not None and hasattr(m,'visual') and m.visual is not None and getattr(m.visual,'uv',None) is not None:
                m.visual=trimesh.visual.TextureVisuals(uv=m.visual.uv,image=tex.convert('RGBA'))
            W=world(tr) if tr is not None else np.eye(4)
            scene.add_geometry(m,node_name=f'{go.m_Name}_{n}',transform=W); n+=1
        except Exception as e:
            rep.setdefault('_err',[]).append(repr(e)[:80])
    if n:
        scene.export(os.path.join(out,name+'.glb')); rep[name]=n
    else: rep[name]=0
json.dump(rep,open(os.path.join(out,'_report.json'),'w'),indent=0)
print(sum(1 for v in rep.values() if isinstance(v,int) and v>0),'of',len(rep),'exported')
