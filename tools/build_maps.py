# Convierte data/maps/mNNN.json (piezas crudas TTS) en terreno de juego (polígonos en mm) + lista de render.
import json,glob,re,math,os
RANGE={1:25.4,2:76.2,3:152.4,4:203.2,5:254}
IN=25.4;C=450.0
def rot(x,z,deg):
    t=math.radians(deg);return x*math.cos(t)+z*math.sin(t),-x*math.sin(t)+z*math.cos(t)
def sem(desc):
    d=desc.lower().replace('heigth','height')
    h=re.search(r'height\s*(\d)',d)
    return {'height':int(h.group(1)) if h else None,
            'blocked':'blocked' in d,'clear':'clear' in d or 'allows line of sight' in d,
            'impassable':'impassable' in d,'passable':bool(re.search(r'(?<!im)passable',d)),
            'cover':'heavy' if 'heavy cover' in d else ('light' if 'light cover' in d else None)}
def build(m):
    mat=[p for p in m['pieces'] if p['type']=='Custom_Tile' and p['sx']>=10]
    y0=mat[0]['y'] if mat else 0.96
    terr=[];rend=[]
    for p in m['pieces']:
        if p['type'] in('Deck','Custom_Token','Custom_Dice'):continue
        if abs(p['x'])>19.5 or abs(p['z'])>19.5:continue   # piezas guardadas fuera del tablero (36x36 in)
        s=sem(p['desc']);bb=p.get('bb')
        r={'guid':p['guid'],'name':p['name'],'type':p['type'],'x':round(C-p['x']*IN,2),'y':round(p['z']*IN+C,2),'h':round((p['y']-y0)*IN,2),
           'ry':p['ry'],'rx':p['rx'],'rz':p['rz'],'sx':p['sx'],'sy':p['sy'],'sz':p['sz']}
        H=lambda f:os.path.basename(f).split('.')[0][-10:].upper()
        if p.get('mesh'):r['asset']='O'+H(p['mesh'])+('_'+H(p['diffuse'])[-5:] if p.get('diffuse') else '')
        elif p.get('bundle'):r['asset']='B'+H(p['bundle'])
        elif p['type']=='Custom_Tile' and p.get('image'):r['asset']='T'+H(p['image']);r['ext']='png' if os.path.exists('ui/assets/maps/T'+H(p['image'])+'.png') else 'jpg'
        rend.append(r)
        if p['type']=='Custom_Tile':continue
        if not bb:continue
        (a0,b0,c0),(a1,b1,c1)=bb
        flat=abs(p['rx'])>5 and abs(abs(p['rx'])-180)>5 or abs(p['rz'])>5 and abs(abs(p['rz'])-180)>5
        if flat:continue
        hx=(a1-a0)/2*p['sx'];hz=(c1-c0)/2*p['sz'];cx=(a0+a1)/2*p['sx'];cz=(c0+c1)/2*p['sz']
        ox,oz=rot(cx,cz,p['ry']);X=p['x']+ox;Z=p['z']+oz
        pts=[]
        for sx_,sz_ in((-1,-1),(1,-1),(1,1),(-1,1)):
            qx,qz=rot(cx+sx_*hx-cx,cz+sz_*hz-cz,p['ry']);pts.append({'x':round(C-(X+qx)*IN,2),'y':round((Z+qz)*IN+C,2)})
        topg=(p['y']-y0+b1*p['sy'])*IN
        hasdesc=s['blocked'] or s['clear'] or s['impassable'] or s['passable'] or s['height'] or s['cover']
        if hasdesc:
            top=RANGE.get(s['height'],s['height']*50.8) if s['height'] else topg
            imp=s['impassable'] and not s['passable']
            obs=s['blocked'] or (imp and not s['clear'])
        else:
            if 'building' not in p['name'].lower() and 'wall' not in p['name'].lower() and 'tower' not in p['name'].lower():continue
            top=topg;imp=True;obs=True
        if top<=1:continue
        t={'shape':'poly','pts':pts,'x':round(C-X*IN,2),'y':round(Z*IN+C,2),'top':round(top,1),'obstructed':bool(obs),'impassable':bool(imp),'guid':p['guid'],'name':p['name']}
        if s['cover']:t['cover']=s['cover']
        terr.append(t)
    return terr,rend,(mat[0].get('image') if mat else None)
idx=json.load(open('data/maps/index.json'))
for e in idx:
    m=json.load(open('data/maps/'+e['file']));t,r,img=build(m)
    e['terrain']=len(t);e['pieces']=len(r)
    json.dump({'name':m['name'],'terrain':t,'render':r,'mat':None},open('data/maps/g_'+e['file'],'w'))
json.dump(idx,open('data/maps/index.json','w'),indent=0)
print(sum(e['terrain'] for e in idx),'partes de terreno en',len(idx),'mapas; vacíos:',sum(1 for e in idx if e['terrain']==0))
