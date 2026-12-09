import json,sys,numpy as np
from PIL import Image
items=json.load(open('stance_items.json'));g=json.load(open('ui/data/game_data.json'))
P={(a,b):c for a,b,c in items}
def score(img,p,q,r=62):
    # fracción de píxeles claros (líneas blancas) a lo largo del segmento p→q entre bordes de caja
    p=np.array(p,float);q=np.array(q,float);d=q-p;L=np.hypot(*d);u=d/L
    s=0;n=0
    for t in np.linspace(r+10,L-r-10,max(8,int((L-2*r-20)/4))):
        x,y=p+u*t
        # perpendicular ±6 px
        v=0
        for off in(-6,0,6):
            xx,yy=int(round(x-u[1]*off)),int(round(y+u[0]*off))
            if 0<=yy<img.shape[0] and 0<=xx<img.shape[1]:v=max(v,img[yy,xx])
        s+=v>200;n+=1
    return s/max(1,n)
def check(name,face,tree,verbose=False):
    path=P.get((name,face))
    if not path:return None
    im=Image.open(path).convert('L');w,h=im.size
    cr=im.crop((int(w*.02),int(h*.04),int(w*.70),int(h*.58)));cr=cr.resize((1100,int(cr.height*1100/cr.width)))
    a=np.array(cr);N=tree['nodes']
    X=lambda c:130+170*c;Y=lambda r:115+145*r
    E={(x,y) for x,y,*_ in tree.get('edges',[])}
    out=[]
    ids=list(N)
    for i in ids:
        for j in ids:
            if i==j:continue
            ci,ri=N[i][0],N[i][1];cj,rj=N[j][0],N[j][1]
            if cj-ci not in(0,1) or (cj==ci and rj<=ri):continue
            if cj==ci+1 and abs(rj-ri)>1:continue
            sc=score(a,(X(ci),Y(ri)),(X(cj),Y(rj)))
            has=(i,j) in E or (j,i) in E
            out.append((i,j,round(sc,2),has))
    return out
if __name__=='__main__':
    n,f=sys.argv[1],sys.argv[2]
    key=n+'|'+f
    t=g[n]['stanceData'][key]['tree'] if key in g[n]['stanceData'] else None
    for o in check(n,f,t):print(o)
