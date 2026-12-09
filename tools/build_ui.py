import json,os,shutil
from PIL import Image
R='/home/claude/work';U=R+'/ui'
shutil.rmtree(U+'/engine',ignore_errors=True);shutil.copytree(R+'/engine',U+'/engine',ignore=shutil.ignore_patterns('package.json'))
os.makedirs(U+'/assets/models',exist_ok=True)
os.makedirs(U+'/assets/cards',exist_ok=True);os.makedirs(U+'/data',exist_ok=True)
units=json.load(open(R+'/data/game_units.json'));S=json.load(open(R+'/data/stances_norm.json'));AB=json.load(open(R+'/data/abilities_impl.json'))
MAN=json.load(open(R+'/data/abil_manual.json'))
for a in AB:
    if str(a['id']) in MAN: a.update(MAN[str(a['id'])])
    if a.get('force') is True:
        import re as _re
        _m=_re.match(r'\(cost (\d+) Force\)',a.get('text') or '')
        a['force']=int(_m.group(1)) if _m else 1
BASE50={'B1 Battle Droids','B2 Battle Droids','General Grievous','Ewok Hunters','Ewok Trappers','Wrecker and Omega'}  # AMG Base Sizes (08/2024); resto 40 mm
UR=json.load(open(R+'/data/unit_roles_clean.json'));UC=json.load(open(R+'/data/unit_chars.json'));UG=json.load(open(R+'/data/unit_glb.json'));out={};n=0
SQ=json.load(open(R+'/data/unit_squad.json'));UQ=json.load(open(R+'/data/unit_unique.json'))
for name,u in units.items():
    slug=''.join(c if c.isalnum() else '_' for c in name)[:50]
    e=dict(u);e['stanceData']={k:S[k] for k in u['stances']}
    e['abilityImpl']=[{k:a[k] for k in ('id','name','kind','force','text','status','impl') if k in a} for a in AB if a['unit']==name]
    for _a in e['abilityImpl']:
        if 'text' in _a: _a['text']=_a['text'].replace('[FOCUS]','Resguardo')
    if u['card'] and os.path.exists(R+'/'+u['card']):
        im=Image.open(R+'/'+u['card']).convert('RGB')
        big=im.copy();big.thumbnail((1024,1024));big.save(f'{U}/assets/cards/{slug}.jpg',quality=82)
        sm=im.copy();sm.thumbnail((384,384));sm.save(f'{U}/assets/cards/{slug}_s.jpg',quality=80)
        e['img']=f'assets/cards/{slug}.jpg';e['imgS']=f'assets/cards/{slug}_s.jpg';n+=1
    if name in UG:e['glb']=[f'assets/models/{h}.glb' for h in UG[name]]
    e['chars']=UC.get(name,1);e['base']=50 if name in BASE50 else 40;e['role']=UR.get(name)
    q=SQ.get(name,{});e['squad']={'points':q.get('points'),'kind':q.get('kind'),'eras':q.get('eras'),'source':q.get('source')}
    if not e['role'] and q.get('kind'):e['role']='Primary' if q['kind']=='PE' else ('Secondary' if name=='RC-1140 "Fixer"' else 'Supporting')
    e['unique']=UQ.get(name,name)
    out[name]=e
json.dump(out,open(U+'/data/game_data.json','w'),ensure_ascii=False)
print('unidades',len(out),'imágenes',n)

shutil.copy(R+'/data/terrain_default.json',U+'/data/terrain_default.json')
import glob as _g
os.makedirs(U+'/data/maps',exist_ok=True)
_idx=json.load(open(R+'/data/maps/index.json'))
for e in _idx:
    gm=json.load(open(R+'/data/maps/g_'+e['file']));json.dump({'name':gm['name'],'terrain':gm['terrain'],'render':[{k:v for k,v in r.items() if k not in('name','type')} for r in gm['render'] if r.get('asset')]},open(U+'/data/maps/'+e['file'],'w'),separators=(',',':'))
json.dump([{'id':e['id'],'name':e['name'],'terrain':e['terrain']} for e in _idx],open(U+'/data/maps/index.json','w'),separators=(',',':'))
