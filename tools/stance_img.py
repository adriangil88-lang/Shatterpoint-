import json,re,glob,os,numpy as np
from PIL import Image
from scipy import ndimage as ndi
import warnings;warnings.filterwarnings('ignore')
PW,PH=905,462           # panel canónico (referencia 104th Wolfpack 1426x820: x30..935,y28..490)
X0,DX,Y0,DY,CW,CH=58,144,57,130,107,90
def key(u): return re.sub(r'[^\w]','_',u)
def _first_dark(arr,minrun=18,thr=45):
    run=0
    for i,v in enumerate(arr):
        run=run+1 if v<thr else 0
        if run>=minrun: return i-minrun+1
    return None
def panel(f):
    im=Image.open(f).convert('RGB');w,h=im.size;a=np.asarray(im.convert('L'))
    s=w/1426.0
    px=_first_dark(a[int(h*.30),:int(w*.3)]);py=_first_dark(a[:int(h*.5),int(w*.30)])
    if px is None or py is None: return None
    # alto/ancho del panel en el original: 905x462 px de 1426x820
    x0,y0=px,py
    c=im.crop((int(x0),int(y0),int(x0+PW*s),int(y0+PH*s)))
    return c.resize((PW,PH),Image.LANCZOS)
def cell(p,c,r,pad=0):
    x=X0+DX*c;y=Y0+DY*r
    return p.crop((x-pad,y-pad,x+CW+pad,y+CH+pad))
def is_node(p,c,r):
    a=np.asarray(cell(p,c,r).convert('L'),dtype=float)
    return (a>90).mean()

def nodes(f):
    """Detecta los nodos del árbol por componentes conexas (independiente del motor). Devuelve (lista de (cx,cy,w,h) en px normalizados a 1426 de ancho, imagen normalizada)."""
    im=Image.open(f).convert('RGB');w,h=im.size;s=1426.0/w
    im=im.resize((1426,int(round(h*s))),Image.LANCZOS)
    a=np.asarray(im.convert('L'),dtype=float);H=a.shape[0]
    m=a>100
    m[:,int(1426*.66):]=False
    m[int(H*.70):,:]=False
    m[:int(H*.05),:]=False
    m=ndi.binary_opening(m,iterations=4)
    lab,n=ndi.label(m);out=[]
    for i,sl in enumerate(ndi.find_objects(lab),1):
        hh=sl[0].stop-sl[0].start;ww=sl[1].stop-sl[1].start
        cx=(sl[1].start+sl[1].stop)/2;cy=(sl[0].start+sl[0].stop)/2
        if cx>830 and cy<175: continue
        if 80<=ww<=125 and 70<=hh<=108 and (lab[sl]==i).sum()>0.55*ww*hh:
            out.append(((sl[1].start+sl[1].stop)/2,(sl[0].start+sl[0].stop)/2,ww,hh))
    return out,im
def grid(f):
    nd,im=nodes(f)
    if not nd: return set(),nd,im
    x0=min(n[0] for n in nd);y0=min(n[1] for n in nd)
    g={(int(round((n[0]-x0)/144.0)),int(round((n[1]-y0)/130.0))) for n in nd}
    return g,nd,im
