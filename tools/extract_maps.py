# Extrae los mapas del mod: cada bolsa SET_ (LuaScript '--GUID,x,y,z,rx,ry,rz' en pulgadas TTS) + piezas por GUID.
import json,re,glob,os,sys
J='/mnt/user-data/uploads/3703820480.json'
j=json.load(open(J))
hv={}
for f in glob.glob('ex/*/*'):
    b=re.sub(r'\.[a-z0-9]+$','',os.path.basename(f));hv.setdefault(b[-40:].upper(),f)
def local(u):
    if not u:return None
    return hv.get(u.rstrip('/').split('/')[-1].upper()) if 'steamusercontent' in u else next((f for f in glob.glob('ex/*/*') if re.sub(r'[^A-Za-z0-9]','',u.split('://')[1]) in os.path.basename(f)),None)
_bb={}
def bbox(path):
    if not path or not path.endswith('.obj'):return None
    if path in _bb:return _bb[path]
    mn=[1e9]*3;mx=[-1e9]*3;n=0
    for l in open(path,errors='ignore'):
        if l.startswith('v '):
            v=list(map(float,l.split()[1:4]));n+=1
            for i in range(3):mn[i]=min(mn[i],v[i]);mx[i]=max(mx[i],v[i])
    _bb[path]=(mn,mx) if n else None
    return _bb[path]
_ab={}
def bundle_bb(path):
    if not path:return None
    if path in _ab:return _ab[path]
    r=None
    g='/tmp/aud/mapd/'+os.path.basename(path).split('.')[0][-10:].upper()+'.glb'
    if os.path.exists(g):   # límites reales del GLB exportado (sin transformación de la raíz); X deshecha del espejo
        import trimesh
        b=trimesh.load(g).bounds;r=([-b[1][0],b[0][1],b[0][2]],[-b[0][0],b[1][1],b[1][2]]);_ab[path]=r;return r
    try:
        import UnityPy,numpy as np
        from UnityPy.helpers.MeshHelper import MeshHandler
        env=UnityPy.load(path);vs=[]
        for o in env.objects:
            if o.type.name=='Mesh':
                m=o.read()
                if 'base' in (m.m_Name or '').lower():continue
                h=MeshHandler(m);h.process();v=np.array(h.m_Vertices,float).reshape(-1,3)
                if len(v):vs.append(v)
        if vs:
            v=np.vstack(vs);r=(list(v.min(0)),list(v.max(0)))
    except Exception as e:r=None
    _ab[path]=r;return r
def walk(o,pre=()):
    nm=o.get('Nickname') or o['Name']
    if o['Name'] in('Bag','Custom_Model_Bag') and nm.startswith('SET_') and o.get('LuaScript'):
        yield pre,o;return
    for s in o.get('ContainedObjects') or []:yield from walk(s,pre+(nm,))
# Sustitución por nombre: la misma pieza subida varias veces al Workshop (hash distinto). Solo si todas las copias locales del nombre coinciden.
def kids2(o):
    for k in('ContainedObjects','ChildObjects'):
        for s_ in o.get(k) or []:yield s_
    for v in (o.get('States') or {}).values():yield v
def walk2(o):
    yield o
    for s_ in kids2(o):yield from walk2(s_)
BYN={}
for o in j['ObjectStates']:
    for x in walk2(o):
        if x['Name'] in('Custom_Model','Custom_Assetbundle'):
            n=(x.get('Nickname') or '').strip()
            if not n or n in('Custom_Model','Wall','Crate','Terrain Feature','Hammer','Bar','Seat','Ground','Container','Railing'):continue
            if x['Name']=='Custom_Model':
                cm=x['CustomMesh'];m_=local(cm['MeshURL']);d_=local(cm['DiffuseURL'])
                if m_:BYN.setdefault(('M',n),set()).add((m_,d_,local(cm.get('ColliderURL'))))
            else:
                b_=local(x['CustomAssetbundle']['AssetbundleURL'])
                if b_:BYN.setdefault(('B',n),set()).add((b_,))
maps=[];seen=set()
for o in j['ObjectStates']:
    for pre,s in walk(o):
        pcs={p['GUID']:p for p in s.get('ContainedObjects') or []}
        items=[]
        for l in s['LuaScript'].replace('\r','').split('\n'):
            m=re.match(r'--(\w+),(.+)',l)
            if not m:continue
            g=m.group(1);v=list(map(float,m.group(2).split(',')))
            p=pcs.get(g)
            if not p:continue
            sc=p['Transform']
            it={'guid':g,'name':p.get('Nickname') or p['Name'],'type':p['Name'],'desc':(p.get('Description') or '').strip(),
                'x':v[0],'y':v[1],'z':v[2],'rx':v[3],'ry':v[4],'rz':v[5],'sx':sc['scaleX'],'sy':sc['scaleY'],'sz':sc['scaleZ']}
            cm=p.get('CustomMesh')
            if cm:
                it['mesh']=local(cm['MeshURL']);it['diffuse']=local(cm['DiffuseURL']);it['collider']=local(cm.get('ColliderURL'))
                bb=bbox(it['mesh'] or it['collider'])
                if bb:it['bb']=bb
            ab=p.get('CustomAssetbundle')
            if ab:
                it['bundle']=local(ab.get('AssetbundleURL'))
                bb=bundle_bb(it['bundle'])
                if bb:it['bb']=bb
            if it['type']=='Custom_Model' and not it.get('mesh'):
                alt=BYN.get(('M',it['name']))
                if alt and len(alt)==1:
                    mm,dd,cc=next(iter(alt));it['mesh']=mm;it['diffuse']=dd;it['collider']=cc;it['sub']=1
                    bb=bbox(mm or cc)
                    if bb:it['bb']=bb
            if it['type']=='Custom_Assetbundle' and not it.get('bundle'):
                alt=BYN.get(('B',it['name']))
                if alt and len(alt)==1:
                    it['bundle']=next(iter(alt))[0];it['sub']=1;bb=bundle_bb(it['bundle'])
                    if bb:it['bb']=bb
            ci=p.get('CustomImage')
            if ci:it['image']=local(ci['ImageURL'])
            items.append(it)
        name=(s.get('Nickname') or '')
        mapname=' / '.join(pre[-2:]) if pre else name
        key=(mapname,tuple(sorted(i['guid'] for i in items)))
        if key in seen:continue
        seen.add(key);maps.append({'name':mapname,'bag':s.get('GUID'),'pieces':items})
print(len(maps),'mapas;',sum(len(m['pieces']) for m in maps),'piezas')
os.makedirs('data/maps',exist_ok=True)
idx=[]
for i,m in enumerate(maps):
    fn='m%03d.json'%i;json.dump(m,open('data/maps/'+fn,'w'));idx.append({'id':i,'file':fn,'name':m['name'],'n':len(m['pieces'])})
json.dump(idx,open('data/maps/index.json','w'),indent=0)
nb=sum(1 for m in maps for p in m['pieces'] if p['type']=='Custom_Model' and 'bb' not in p)
print('piezas modelo sin bbox:',nb)
