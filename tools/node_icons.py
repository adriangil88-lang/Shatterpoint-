import json,cv2,numpy as np
from scipy import ndimage as ndi
items=json.load(open('stance_items.json'))
D=json.load(open('data/stances_norm.json'))
def blobs(path):
    im=cv2.imread(path);h,w=im.shape[:2]
    x0,y0,x1,y1=int(w*0.02),int(h*0.04),int(w*0.70),int(h*0.58)
    c=im[y0:y1,x0:x1]
    hsv=cv2.cvtColor(c,cv2.COLOR_BGR2HSV)
    white=(c.min(axis=2)>170)
    orange=(hsv[...,0]>5)&(hsv[...,0]<22)&(hsv[...,1]>140)&(hsv[...,2]>150)
    m=(white|orange).astype(np.uint8)
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((9,9),np.uint8))
    dark=(c.max(axis=2)<70).astype(np.uint8)
    dark=cv2.morphologyEx(dark,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    l2,n2=ndi.label(dark)
    if n2:
        sz=ndi.sum(dark,l2,range(1,n2+1));ys,xs=np.where(l2==1+int(np.argmax(sz)))
        bb=(xs.min(),ys.min(),xs.max(),ys.max())
    else:bb=(0,0,c.shape[1],c.shape[0])
    lab,n=ndi.label(m)
    out=[]
    for i in range(1,n+1):
        ys,xs=np.where(lab==i)
        if len(ys)<400:continue
        bx,by,bw,bh=xs.min(),ys.min(),xs.max()-xs.min()+1,ys.max()-ys.min()+1
        if not(0.75<bw/bh<1.35) or bw<22 or bw>int(c.shape[1]*0.2):continue
        if bx<bb[0] or by<bb[1] or bx+bw>bb[2]+3 or by+bh>bb[3]+3:continue
        if len(ys)<0.6*bw*bh:continue
        out.append((bx,by,bw,bh))
    return c,out
if __name__=='__main__':
    bad=0
    for name,face,p in items:
        k=f'{name}|{face}';t=D.get(k,{}).get('tree')
        if not t:continue
        c,b=blobs(p)
        if len(b)!=len(t['nodes']):
            bad+=1;print(k,len(b),len(t['nodes']))
    print('desajustes',bad)
