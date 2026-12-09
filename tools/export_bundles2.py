# Reexportación de los assetbundles del mod a GLB con TEXTURAS REALES y POSE (skinning con la jerarquía de huesos del bundle).
import UnityPy,glob,os,sys,json,numpy as np,trimesh
from UnityPy.helpers.MeshHelper import MeshHandler
from scipy.spatial.transform import Rotation as R
src=sys.argv[1];out=sys.argv[2];only=sys.argv[3:] 
os.makedirs(out,exist_ok=True)
def tmat(t):
    p,q,s=t.m_LocalPosition,t.m_LocalRotation,t.m_LocalScale
    M=np.eye(4);M[:3,:3]=R.from_quat([q.x,q.y,q.z,q.w]).as_matrix()@np.diag([s.x,s.y,s.z]);M[:3,3]=[p.x,p.y,p.z];return M
_wc={}
def world(t):
    k=id(t.object_reader) if hasattr(t,'object_reader') else id(t)
    pid=t.object_reader.path_id if hasattr(t,'object_reader') else None
    if pid in _wc:return _wc[pid]
    M=tmat(t);f=t.m_Father
    if f and f.path_id:
        try:M=world(f.read())@M
        except Exception:pass
    if pid is not None:_wc[pid]=M
    return M
_wn={}
def world_nr(t):   # TTS coloca la RAÍZ del prefab en la posición del objeto: se ignora la transformación local de la raíz
    pid=t.object_reader.path_id
    if pid in _wn:return _wn[pid]
    f=t.m_Father
    if not(f and f.path_id):M=np.eye(4)
    else:
        try:M=world_nr(f.read())@tmat(t)
        except Exception:M=tmat(t)
    _wn[pid]=M;return M
def m4(b):return np.array([[getattr(b,f'e{r}{c}') for c in range(4)] for r in range(4)],float)
def _comps(go):
    try:return go.m_Components
    except Exception:return [(x.component if hasattr(x,'component') else x[1]) for x in go.m_Component]
def _sr(m):
    try:return m.read() if m and m.path_id else None
    except Exception:return None
def tex_of(mat):
    if mat is None:return None
    try:
        te=mat.m_SavedProperties.m_TexEnvs
        items=te.items() if hasattr(te,'items') else te
        best=None
        for k,v in items:
            if k in('_MainTex','_BaseMap','_BaseColorMap','_Albedo','_Diffuse') and v.m_Texture and v.m_Texture.path_id:
                best=v.m_Texture.read().image;break
        if best is None:
            for k,v in items:
                if v.m_Texture and v.m_Texture.path_id and not k.startswith(('_Bump','_Normal','_Occ','_Emis','_Detail','_Spec','_Metal','_Mask')):
                    best=v.m_Texture.read().image;break
        return best
    except Exception:return None
def color_of(mat):
    try:
        cs=mat.m_SavedProperties.m_Colors;items=cs.items() if hasattr(cs,'items') else cs
        for k,v in items:
            if k in('_Color','_BaseColor'):return [int(max(0,min(1,x))*255) for x in (v.r,v.g,v.b,v.a)]
    except Exception:pass
    return [200,200,200,255]
DEPS=[x for x in glob.glob(src+'/*FEB659EB18.unity3d')+glob.glob(src+'/*9AD1F2A531.unity3d')]
STATIC_ROOT=os.environ.get('STATIC_ROOT')=='1'
rep={}
for f in sorted(glob.glob(src+'/*.unity3d')):
    name=os.path.basename(f)[-18:-8]
    if only and name not in only:continue
    _wc.clear();_wn.clear()
    try:env=UnityPy.load(f,*DEPS)
    except Exception as e:rep[name]='ERR '+str(e)[:60];continue
    sc=trimesh.Scene();n=0;errs=[]
    for o in env.objects:
        if o.type.name not in('MeshFilter','SkinnedMeshRenderer'):continue
        try:
            c=o.read();go=c.m_GameObject.read();mesh=c.m_Mesh.read() if c.m_Mesh and c.m_Mesh.path_id else None
            if mesh is None:continue
            rend=None;tr=None
            for comp in _comps(go):
                try:tn=comp.type.name;cc=comp.read()
                except Exception:continue
                if tn in('MeshRenderer','SkinnedMeshRenderer'):rend=cc
                if tn=='Transform':tr=cc
            if rend is None or not getattr(rend,'m_Enabled',1):continue
            h=MeshHandler(mesh);h.process()
            V=np.array(h.m_Vertices,float).reshape(-1,3);UV=np.array(h.m_UV0,float).reshape(len(V),-1)[:,:2] if h.m_UV0 is not None else None
            if o.type.name=='SkinnedMeshRenderer' and h.m_BoneWeights is not None and len(rend.m_Bones):
                bones=[b.read() for b in rend.m_Bones if b.path_id];bp=[m4(b) for b in mesh.m_BindPose]
                BW=np.array(h.m_BoneWeights,float).reshape(len(V),-1);BI=np.array(h.m_BoneIndices,int).reshape(len(V),-1)
                SK=[world(bones[i])@bp[i] for i in range(min(len(bones),len(bp)))]
                P=np.zeros_like(V);Vh=np.c_[V,np.ones(len(V))]
                for j in range(BW.shape[1]):
                    for i in np.unique(BI[:,j]):
                        sel=(BI[:,j]==i)&(BW[:,j]>0)
                        if sel.any() and i<len(SK):P[sel]+=BW[sel,j][:,None]*(Vh[sel]@SK[i].T)[:,:3]
                W=P
            else:
                M=(world_nr(tr) if STATIC_ROOT else world(tr)) if tr is not None else np.eye(4);W=(np.c_[V,np.ones(len(V))]@M.T)[:,:3]
            W=W*np.array([-1,1,1])      # Unity (izq.) -> glTF (der.)
            mats=[_sr(m) for m in rend.m_Materials]
            tris=h.get_triangles()
            for si,tri in enumerate(tris):
                t=np.array(tri,int).reshape(-1,3)[:,::-1]
                if len(t)==0:continue
                mat=mats[min(si,len(mats)-1)] if mats else None
                img=tex_of(mat)
                g=trimesh.Trimesh(vertices=W,faces=t,process=False)
                if img is not None and UV is not None:
                    uv=UV.copy();uv[:,1]=1-uv[:,1]
                    g.visual=trimesh.visual.TextureVisuals(uv=uv,image=img.convert('RGBA'))
                else:g.visual=trimesh.visual.ColorVisuals(mesh=g,face_colors=np.tile(color_of(mat),(len(t),1)))
                sc.add_geometry(g,node_name=f'{go.m_Name}_{n}_{si}');n+=1
        except Exception as e:errs.append(repr(e)[:90])
    if n:sc.export(os.path.join(out,name+'.glb'))
    rep[name]={'n':n,'err':errs[:2]}
    print(name,rep[name],flush=True)
json.dump(rep,open(os.path.join(out,'_report.json'),'w'),indent=0)
