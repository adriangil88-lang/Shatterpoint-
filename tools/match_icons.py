import json,cv2,numpy as np,sys
items=json.load(open('stance_items.json'));D=json.load(open('data/stances_norm.json'))
TN=['D1','DISPLACE','STRAIN','EXPOSE','PIN','ADVANCE','CLIMB','DASH','JUMP','REPOSITION','HEAL','DISARM']
TM={k:cv2.imread(f'tmpl/{k}.png',0) for k in TN}
def iconmask(c):
    from scipy import ndimage as ndi
    hsv=cv2.cvtColor(c,cv2.COLOR_BGR2HSV)
    org=((hsv[...,0]>5)&(hsv[...,0]<22)&(hsv[...,1]>130)&(hsv[...,2]>130)).astype(np.uint8)
    cl=cv2.morphologyEx(org,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    lab,n=ndi.label(cl)
    out=np.zeros_like(org);white=(c.min(axis=2)>190).astype(np.uint8)
    for i in range(1,n+1):
        comp=(lab==i)
        ys,xs=np.where(comp)
        bw=xs.max()-xs.min()+1;bh=ys.max()-ys.min()+1
        if bw>=26 and bh>=26 and comp.sum()>0.55*bw*bh:   # nodo naranja
            region=ndi.binary_fill_holes(comp)
            out|=((region&(white>0))).astype(np.uint8)
        else:
            out|=(comp&(org>0)).astype(np.uint8)
    return out*255
def detect(path,scale=5):
    im=cv2.imread(path);h,w=im.shape[:2]
    c=im[int(h*0.04):int(h*0.58),int(w*0.02):int(w*0.70)]
    m=iconmask(c)
    m=cv2.resize(m,None,fx=scale,fy=scale,interpolation=cv2.INTER_CUBIC)
    m=cv2.GaussianBlur(m,(3,3),0)
    return c,m
def score(m,name):
    t=TM[name];best=[]
    for s in np.linspace(0.18,0.55,12):
        tt=cv2.resize(t,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
        if tt.shape[0]<8 or tt.shape[0]>=m.shape[0]:continue
        r=cv2.matchTemplate(m,tt,cv2.TM_CCOEFF_NORMED)
        best.append((r,s))
    return best
def classify(path,thr=0.0):
    c,m=detect(path,3)
    res=[]
    for n in TN:
        for r,s in score(m,n):
            ys,xs=np.where(r>0.55)
            for y,x in zip(ys,xs):
                th,tw=int(TM[n].shape[0]*s),int(TM[n].shape[1]*s)
                res.append((float(r[y,x]),n,x+tw//2,y+th//2,tw,th))
    res.sort(reverse=True);keep=[]
    for sc,n,x,y,tw,th in res:
        if any(abs(x-kx)<max(tw,kw)*0.55 and abs(y-ky)<max(th,kh)*0.7 for _,_,kx,ky,kw,kh in keep):continue
        keep.append((sc,n,x,y,tw,th))
    return c,keep
if __name__=='__main__' and len(sys.argv)>1:
    p=[i[2] for i in items if i[0].startswith(sys.argv[1])][0]
    c,k=classify(p)
    for a in sorted(k,key=lambda z:(z[3]//200,z[2])):print(round(a[0],2),a[1],a[2],a[3])
