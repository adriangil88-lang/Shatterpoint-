# Miniaturas de las unidades sin assetbundle: Custom_Model hijos (OBJ + diffuse) -> GLB (unidades TTS = pulgadas, escala del hijo aplicada).
import json,os,sys,numpy as np,trimesh
from PIL import Image
r=json.load(open((sys.argv[1] if len(sys.argv)>1 else '/tmp/aud/childmodels.json')+''));out='/tmp/aud/child_glb';os.makedirs(out,exist_ok=True)
ug=json.load(open('data/unit_glb.json'));new={};done={}
for unit,lst in r.items():
    keys=[];seen=set()
    for c in lst:
        if not c['mesh']:continue
        k=(c['mesh'],c['diff'],round(c['T']['scaleX'],3))
        if k in seen:continue
        seen.add(k)
        name=os.path.basename(c['mesh']).split('.')[0][-10:]+(os.path.basename(c['diff']).split('.')[0][-4:] if c['diff'] else '')
        name='M'+name.upper()
        if name not in done:
            try:
                m=trimesh.load(c['mesh'],force='mesh',process=False)
                ext=m.bounds[1]-m.bounds[0]
                if ext[1]<0.15*max(ext[0],ext[2]):done[name]=None;keys.append(None);continue   # disco plano = peana
                m.apply_scale(c['T']['scaleX']);V=m.vertices.copy();V[:,0]*=-1;uv0=getattr(m.visual,'uv',None);m=trimesh.Trimesh(V,m.faces[:,::-1].copy(),process=False)   # espejo X Unity->glTF
                if c['diff']:
                    img=Image.open(c['diff']).convert('RGB')
                    uv=uv0
                    if uv is not None:m.visual=trimesh.visual.TextureVisuals(uv=uv,image=img)
                m.export(f'{out}/{name}.glb');done[name]=1
            except Exception as e:
                print('ERR',unit,name,repr(e)[:80]);done[name]=None
        if done[name]:keys.append(name)
    keys=[k for k in dict.fromkeys(keys) if k]
    if keys:new[unit]=keys
json.dump(new,open(''+(sys.argv[2] if len(sys.argv)>2 else '/tmp/aud/new_unit_glb.json')+'','w'),indent=0)
print(len(new),'unidades;',sum(1 for v in done.values() if v),'modelos')
