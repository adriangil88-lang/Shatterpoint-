import cv2,numpy as np,os,glob,json
T={}
for f in glob.glob('/tmp/itpl/*.png'):T[os.path.basename(f)[:-4]]=cv2.imread(f,0)
for k in['CRIT','HIT','XP','MISS','BLOCK','DXP']:T[k]=cv2.imread(f'/tmp/tpl/{k}.png',0)
for f in glob.glob('/tmp/itpl_extra/*.png'):T[os.path.basename(f)[:-4]]=cv2.imread(f,0)
def prep(g):
    g=cv2.GaussianBlur(g,(3,3),0);return cv2.adaptiveThreshold(g,255,cv2.ADAPTIVE_THRESH_GAUSSIAN_C,cv2.THRESH_BINARY_INV,41,12)
def tbin(t):
    t=np.pad(t,4,constant_values=255);return (255-t)  # glifo blanco sobre negro
def load(path):
    g=cv2.imread(path,0)
    if g is None:
        from PIL import Image;g=np.array(Image.open(path).convert('L'))
    f=1536/g.shape[1];return cv2.resize(g,None,fx=f,fy=f,interpolation=cv2.INTER_CUBIC if f>1 else cv2.INTER_AREA)
def detect(path,thr=0.8,hs=(20,24,28,32,36,40)):
    g=load(path);B=prep(g);H,W=B.shape;out=[]
    for k,t in T.items():
        tb=tbin(t)
        for h in hs:
            s=h/t.shape[0];tt=cv2.resize(tb,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
            if tt.shape[0]<8 or tt.shape[1]<6 or tt.shape[0]>=H or tt.shape[1]>=W:continue
            r=cv2.matchTemplate(B,tt,cv2.TM_CCOEFF_NORMED)
            ys,xs=np.where(r>=thr)
            for y,x in zip(ys,xs):out.append((float(r[y,x]),k,int(x+tt.shape[1]/2),int(y+tt.shape[0]/2),h))
    out.sort(reverse=True);keep=[]
    for sc,k,x,y,h in out:
        if any(abs(x-a[2])<16 and abs(y-a[3])<16 for a in keep):continue
        keep.append((sc,k,x,y,h))
    return keep
if __name__=='__main__':
    import sys
    for d in sorted(detect(sys.argv[1]),key=lambda a:(a[3]//26,a[2])):print(round(d[0],2),d[1],d[2],d[3],d[4])
