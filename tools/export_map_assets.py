# Activos de los mapas: OBJ+diffuse -> GLB (espejo X de Unity a glTF, mismo criterio que export_bundles2), bundles ya exportados, tiles -> JPG.
import json,glob,os,trimesh,numpy as np
from PIL import Image
H=lambda f:os.path.basename(f).split('.')[0][-10:].upper()
pairs={}
for f in glob.glob('data/maps/m[0-9]*.json'):
    for p in json.load(open(f))['pieces']:
        if p.get('mesh'):pairs[(p['mesh'],p.get('diffuse'))]=1
out='/tmp/aud/mapo2';os.makedirs(out,exist_ok=True);n=0
for mesh,dif in pairs:
    name='O'+H(mesh)+('_'+H(dif)[-5:] if dif else '')
    try:
        m=trimesh.load(mesh,force='mesh',process=False)
        V=m.vertices.copy();V[:,0]*=-1;F=m.faces[:,::-1].copy()
        g=trimesh.Trimesh(V,F,process=False)
        if dif:
            img=Image.open(dif).convert('RGB')
            if max(img.size)>1024:r=1024/max(img.size);img=img.resize((int(img.width*r),int(img.height*r)))
            uv=getattr(m.visual,'uv',None)
            if uv is not None:g.visual=trimesh.visual.TextureVisuals(uv=uv,image=img)
        g.export(f'{out}/{name}.glb');n+=1
    except Exception as e:print('ERR',name,repr(e)[:80])
print(n,'de',len(pairs))
