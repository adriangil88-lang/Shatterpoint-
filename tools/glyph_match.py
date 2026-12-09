import cv2,numpy as np,os,json
TP={k:cv2.imread(f'/tmp/tpl/{k}.png',0) for k in['CRIT','HIT','XP','MISS','BLOCK','DXP','DMISS']}
def bin_(g):
    g=cv2.GaussianBlur(g,(3,3),0);return cv2.adaptiveThreshold(g,255,cv2.ADAPTIVE_THRESH_GAUSSIAN_C,cv2.THRESH_BINARY_INV,41,12)
def detect(path,thr=0.62,scales=np.arange(0.9,1.5,0.1)):
    g=cv2.imread(path,0)
    if g is None:
        from PIL import Image;g=np.array(Image.open(path).convert('L'))
    f=1536/g.shape[1];g=cv2.resize(g,None,fx=f,fy=f,interpolation=cv2.INTER_CUBIC if f>1 else cv2.INTER_AREA);B=bin_(g);H,W=g.shape;out=[]
    for k,t in TP.items():
        tb=bin_(np.pad(t,6,constant_values=255))
        for s in scales:
            tt=cv2.resize(tb,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
            if tt.shape[0]>=H or tt.shape[1]>=W:continue
            r=cv2.matchTemplate(B,tt,cv2.TM_CCOEFF_NORMED)
            ys,xs=np.where(r>=thr)
            for y,x in zip(ys,xs):out.append((float(r[y,x]),k,int(x+tt.shape[1]/2),int(y+tt.shape[0]/2),s))
    out.sort(reverse=True);keep=[]
    for sc,k,x,y,s in out:
        if any(abs(x-a[2])<14 and abs(y-a[3])<14 for a in keep):continue
        keep.append((sc,k,x,y,s))
    return keep
if __name__=='__main__':
    import sys
    for d in sorted(detect(sys.argv[1]),key=lambda a:(a[3]//40,a[2])):print(round(d[0],2),d[1],d[2],d[3],round(d[4],1))
