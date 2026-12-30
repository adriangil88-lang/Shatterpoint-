# Verifica ÁRBOLES de Posturas (nodos, contenido de iconos por agrupación, aristas) contra las imágenes de las cartas de Postura del mod. Independiente del motor para la detección; el motor sólo da la etiqueta esperada.
import sys,json,collections;sys.path.insert(0,'/home/claude/work/tools')
from stance_img import *
D=json.load(open('/home/claude/work/ui/data/game_data.json'))
def sample_line(a,p,q,half=5):
    """fracción de píxeles blancos a lo largo del segmento p-q (30%-70%), banda ±half perpendicular"""
    (x1,y1),(x2,y2)=p,q;L=np.hypot(x2-x1,y2-y1);ux,uy=(x2-x1)/L,(y2-y1)/L;nx,ny=-uy,ux;vals=[]
    for t in np.linspace(.35,.65,13):
        cx,cy=x1+(x2-x1)*t,y1+(y2-y1)*t
        best=0
        for o in range(-half,half+1):
            x=int(round(cx+nx*o));y=int(round(cy+ny*o))
            if 0<=y<a.shape[0] and 0<=x<a.shape[1]: best=max(best,a[y,x])
        vals.append(best)
    return float(np.mean(np.array(vals)>200))
def analyse(u,k):
    side=k.split('|')[1];s=D[u]['stanceData'].get(k)
    if not s or 'tree' not in s: return None
    f=f'/home/claude/work/audit/stancecards/{key(u)}__st{side}.png'
    nd,im=nodes(f)
    if not nd: return {'k':k,'err':'sin nodos'}
    a=np.asarray(im.convert('L'),dtype=float)
    x0=min(n[0] for n in nd);y0=min(n[1] for n in nd)
    T=s['tree'];eng=T['nodes']
    ex=min(n[0] for n in eng.values());ey=min(n[1] for n in eng.values())
    # emparejar nodos detectados con nodos del motor por posición esperada
    det=[]
    for n in nd: det.append((n[0],n[1]))
    res={'k':k,'nodos':{},'aristas':{}}
    pos={}
    for nid,(c,r,lab) in eng.items():
        px=x0+144*(c-ex);py=y0+130*(r-ey)
        m=[(abs(d[0]-px)+abs(d[1]-py),d) for d in det]
        dm,dd=min(m) if m else (999,None)
        pos[nid]=(dd if dm<45 else (px,py),dm<45)
    res['pos']={n:(round(p[0][0]),round(p[0][1]),p[1]) for n,p in pos.items()}
    res['faltan']=[n for n,p in pos.items() if not p[1]]
    # nodos detectados sin nodo del motor
    used={p[0] for p in pos.values() if p[1]}
    res['sobran']=[(round(d[0]),round(d[1])) for d in det if d not in used]
    return res,im,a,pos,T

def assign(nd,eng,ex,ey):
    """emparejado voraz único nodo-motor ↔ nodo-detectado (por posición esperada; tolerante a pasos de rejilla irregulares)"""
    x0=min(n[0] for n in nd);y0=min(n[1] for n in nd)
    exp={nid:(x0+144*(c-ex),y0+130*(r-ey)) for nid,(c,r,l) in eng.items()}
    pairs=sorted(((abs(exp[n][0]-d[0])+abs(exp[n][1]-d[1])),n,i) for n in eng for i,d in enumerate(nd))
    mn={};md=set()
    for dist,n,i in pairs:
        if n in mn or i in md: continue
        if dist<=95: mn[n]=i;md.add(i)
    return mn,md
def edges_img(nd,a,thr=.75):
    """aristas visibles: fracción de puntos blancos del segmento entre centros FUERA de ambos nodos (banda ±5 px)"""
    E={}
    def inside(x,y,n,m=4): return abs(x-n[0])<n[2]/2+m and abs(y-n[1])<n[3]/2+m
    for i in range(len(nd)):
        for j in range(i+1,len(nd)):
            dx=abs(nd[i][0]-nd[j][0]);dy=abs(nd[i][1]-nd[j][1])
            if dx>210 or dy>250 or (dx<40 and dy<40): continue
            p=(nd[i][0],nd[i][1]);q=(nd[j][0],nd[j][1]);L=np.hypot(q[0]-p[0],q[1]-p[1]);ux,uy=(q[0]-p[0])/L,(q[1]-p[1])/L;nx,ny=-uy,ux
            vals=[]
            for t in np.linspace(0,1,int(L/3)):
                cx,cy=p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t
                if inside(cx,cy,nd[i]) or inside(cx,cy,nd[j]): continue
                # un nodo ajeno encima del segmento -> descartar par
                if any(inside(cx,cy,nd[m],0) for m in range(len(nd)) if m not in (i,j)): vals=None;break
                best=0
                for o in range(-5,6):
                    x=int(round(cx+nx*o));y=int(round(cy+ny*o))
                    if 0<=y<a.shape[0] and 0<=x<a.shape[1]: best=max(best,a[y,x])
                vals.append(best>190)
            if vals is None or len(vals)<3: continue
            E[(i,j)]=float(np.mean(vals))
    return {e for e,v in E.items() if v>=thr},E
def feature(im,nd):
    x,y,w,h=nd
    c=im.crop((int(x-w/2)+6,int(y-h/2)+6,int(x+w/2)-6,int(y+h/2)-6)).resize((28,24),Image.LANCZOS).convert('RGB')
    arr=np.asarray(c,dtype=float)/255.
    return arr.reshape(-1)

def icon_mask(im,nd):
    x,y,w,h=nd
    c=im.crop((int(x-w/2)+8,int(y-h/2)+8,int(x+w/2)-8,int(y+h/2)-8)).convert('RGB')
    arr=np.asarray(c,dtype=float)
    r,g,b=arr[...,0],arr[...,1],arr[...,2]
    orange_node=(r.mean()>180 and (r-b).mean()>70 and (arr[:4,:4,0].mean()>180) and (arr[:4,:4,2].mean()<120))
    if orange_node: m=((r>200)&(g>200)&(b>200)).astype(float)   # iconos blancos sobre naranja
    else: m=(((r-b)>70)&(r>150)).astype(float)                  # iconos naranjas sobre blanco
    mi=Image.fromarray((m*255).astype('uint8')).resize((40,32),Image.BILINEAR)
    v=np.asarray(mi,dtype=float)/255.
    return v.reshape(-1),orange_node
