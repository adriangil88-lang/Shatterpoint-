import sys,json,glob,os,cv2,numpy as np
sys.path.insert(0,'/home/claude/work/tools')
import icon_match as M
from multiprocessing import Pool
CL=['PIN','STRAIN','DISARM','HUNKER','EXPOSE','HEAL','REPOSITION','JUMP','CLIMB','ADVANCE','DASH']
def det(args):
    n,path=args
    g=M.load(path);B=M.prep(g);H,W=B.shape;res={}
    for k in CL:
        t=M.T[k];tb=M.tbin(t);pts=[]
        for h in (22,26,30,34,38):
            s=h/t.shape[0];tt=cv2.resize(tb,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
            if tt.shape[0]<8 or tt.shape[1]<6:continue
            r=cv2.matchTemplate(B,tt,cv2.TM_CCOEFF_NORMED)
            ys,xs=np.where(r>=0.74)
            for y,x in zip(ys,xs):pts.append((float(r[y,x]),int(x+tt.shape[1]/2),int(y+tt.shape[0]/2)))
        pts.sort(reverse=True);keep=[]
        for sc,x,y in pts:
            if any(abs(x-a[1])<11 and abs(y-a[2])<11 for a in keep):continue
            keep.append((sc,x,y))
        res[k]=keep
    return n,res
if __name__=='__main__':
    g=json.load(open('/home/claude/work/ui/data/game_data.json'))
    jobs=[]
    for n,u in g.items():
        c=u.get('card')
        if not c:continue
        p='/home/claude/work/ui/'+c if os.path.exists('/home/claude/work/ui/'+c) else c
        if os.path.exists(p):jobs.append((n,p))
    out={}
    with Pool(3) as pl:
        for n,r in pl.imap_unordered(det,jobs):out[n]=r;print(n,flush=True)
    json.dump(out,open('/tmp/icon_count.json','w'))
