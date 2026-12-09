# Extrae PE/CP (puntos) y época(s) de los reversos de las cartas de Perfil (§8). Salida data/unit_squad.json
import json,cv2,numpy as np,subprocess,re,sys
sys.path.insert(0,'tools')
from ocr_norm import upright,band,d
def icon_crop(b):
    h,w=b.shape[:2];return b[:, int(w*0.185):int(w*0.355)]
def circ(c,S=64):
    g=cv2.cvtColor(c,cv2.COLOR_BGR2GRAY)
    cir=cv2.HoughCircles(cv2.GaussianBlur(g,(5,5),0),cv2.HOUGH_GRADIENT,dp=1,minDist=g.shape[1]//2,param1=100,param2=18,minRadius=int(g.shape[0]*0.30),maxRadius=int(g.shape[0]*0.55))
    if cir is not None:
        x,y,r=cir[0][0];r*=0.80   # solo el interior del disco (sin anillo blanco)
    else:
        x,y,r=g.shape[1]/2,g.shape[0]/2,g.shape[0]*0.36
    x0,y0=int(max(0,x-r)),int(max(0,y-r));p=g[y0:int(y+r),x0:int(x+r)]
    p=cv2.resize(p,(S,S));m=np.zeros((S,S),np.uint8);cv2.circle(m,(S//2,S//2),S//2-1,255,-1)
    _,bw=cv2.threshold(p,0,255,cv2.THRESH_BINARY+cv2.THRESH_OTSU)
    # polaridad: el fondo del disco (borde) negro y el glifo claro
    ring=bw[m>0][np.hypot(*np.meshgrid(np.arange(S)-S//2,np.arange(S)-S//2))[m>0]>S*0.40]
    if ring.mean()>127:bw=255-bw
    bw[m==0]=0;return bw
def sim(a,b):
    a=a.astype(np.float32)/255;b=b.astype(np.float32)/255
    return float((a*b).sum()/max(1,np.sqrt((a*a).sum()*(b*b).sum())))
def refs():
    R={}
    for name,key in(('cog','104th Wolfpack Troopers'),('bird','Agent Kallus, Inside Man')):
        R[name]=circ(icon_crop(band(upright(d[key]['cardBack']))))
    return R
def classify(ic,R):
    S=ic.shape[0];h=S//2
    out={}
    for nm,r in R.items():
        out[nm]=(sim(ic[:,:h],r[:,:h]),sim(ic[:,h:],r[:,h:]))
    return out
def _ocr(img,wl,psm):
    img=cv2.copyMakeBorder(img,24,24,24,24,cv2.BORDER_CONSTANT,value=255);cv2.imwrite('/tmp/_p.png',img)
    return subprocess.run(['tesseract','/tmp/_p.png','-','--psm',psm,'-c','tessedit_char_whitelist='+wl],capture_output=True,text=True).stdout.strip()
def seg(b):
    """Segmenta el relleno blanco de «N PC/SP». Devuelve (bw, dígitos[], letras[]) con componentes (x,y,w,h,area)."""
    h,w=b.shape[:2];z=b[:int(h*0.66),:int(w*0.2)];g=cv2.cvtColor(z,cv2.COLOR_BGR2GRAY);H=g.shape[0];W=g.shape[1]
    for t in (None,215,195,230,175):
        tt=t
        if t is None:tt,_=cv2.threshold(g,0,255,cv2.THRESH_BINARY+cv2.THRESH_OTSU)
        bw=(g>=tt).astype(np.uint8)*255
        n,lab,st,_=cv2.connectedComponentsWithStats(bw,8)
        cs=[tuple(st[i]) for i in range(1,n) if st[i][0]>2 and st[i][1]>2 and st[i][4]>40 and st[i][2]<W*0.5]
        big=[c for c in cs if 0.28*H<=c[3]<=0.75*H and c[2]<=1.15*c[3]]
        if not big:continue
        big.sort(key=lambda c:c[0]);dg=[big[0]]
        for c in big[1:]:
            if abs(c[1]-dg[0][1])<0.15*H and c[0]-(dg[-1][0]+dg[-1][2])<0.5*dg[0][2]:dg.append(c)
        x1=dg[-1][0]+dg[-1][2];ys=dg[0][1]+dg[0][3]
        lt=[c for c in cs if c[0]>=x1-2 and c[3]>=0.12*H and abs((c[1]+c[3])-ys)<0.2*H and c not in dg]
        if len(lt)>=2:return bw,dg,sorted(lt,key=lambda c:c[0])
    return None,[],[]
def points(b):
    bw,dg,lt=seg(b)
    if bw is None:return None,None,{}
    x0=dg[0][0];x1=dg[-1][0]+dg[-1][2];y=min(c[1] for c in dg);hh=max(c[3] for c in dg)
    dimg=255-bw[max(0,y-3):y+hh+3,max(0,x0-3):x1+3]
    votes=[]
    for sc in (60,80,110):
        im=cv2.resize(dimg,None,fx=sc/dimg.shape[0],fy=sc/dimg.shape[0],interpolation=cv2.INTER_CUBIC)
        t=_ocr(im,'0123456789','10' if len(dg)==1 else '7')
        if re.fullmatch(r'\d{1,2}',t):votes.append(int(t))
    lx0=lt[0][0];lx1=lt[-1][0]+lt[-1][2];ly=min(c[1] for c in lt);lh=max(c[3] for c in lt)
    limg=255-bw[max(0,ly-3):ly+lh+3,max(0,lx0-3):lx1+3];us=[]
    for sc in (50,70):
        im=cv2.resize(limg,None,fx=sc/limg.shape[0],fy=sc/limg.shape[0],interpolation=cv2.INTER_CUBIC)
        us.append(_ocr(im,'SPCE','8').upper())
    n=max(set(votes),key=votes.count) if votes else None
    unit=max(set(us),key=us.count) if us else None
    return n,unit,{'votes':votes,'units':us,'ndig':len(dg)}
def has_text(im):
    return seg(band(im))[0] is not None
def up(path):return upright(path,has_text)
if __name__=='__main__':
    R=refs();res={};
    for k,u in d.items():
        b=band(up(u['cardBack']));ic=circ(icon_crop(b));n,un,raw=points(b)
        res[k]={'n':n,'unit':un,'raw':raw,'sim':classify(ic,R)}
    json.dump(res,open('/tmp/cards_raw.json','w'),ensure_ascii=False,indent=0)
    bad=[k for k,v in res.items() if v['n'] is None];print('sin puntos:',len(bad),bad)
    for k,v in list(res.items())[:12]:print(k,v['n'],v['unit'],{a:tuple(round(x,2) for x in s) for a,s in v['sim'].items()})
