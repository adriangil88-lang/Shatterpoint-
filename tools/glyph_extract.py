import cv2,json,numpy as np,sys
sys.path.insert(0,'tools');import icon_match as im
C=json.load(open('cards_index.json'));idx={c[0].replace(' Card',''):c[1] for c in C}
D=json.load(open('ui/data/game_data.json'))
def comps(path):
    g=im.load(path);H,W=g.shape
    # tinta oscura (texto); el cuerpo de la carta es claro
    _,b=cv2.threshold(g,110,255,cv2.THRESH_BINARY_INV)
    b=cv2.morphologyEx(b,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_RECT,(5,1)))
    n,lab,st,cen=cv2.connectedComponentsWithStats(b,8)
    out=[]
    for i in range(1,n):
        x,y,w,h,a=st[i]
        if x<110 or x>1250 or y<175 or y>0.92*H:continue
        if h<12 or h>44 or w<5 or w>130:continue
        m=(lab[y:y+h,x:x+w]==i).astype(np.uint8)*255
        s=max(w,h);sq=np.zeros((s,s),np.uint8);sq[(s-h)//2:(s-h)//2+h,(s-w)//2:(s-w)//2+w]=m
        f=cv2.resize(sq,(20,20),interpolation=cv2.INTER_AREA)
        out.append((x,y,w,h,f))
    return out
if __name__=='__main__':
    X=[];meta=[]
    names=[n for n in D if n in idx or any(k.split(',')[0]==n.split(',')[0] for k in idx)]
    for n in D:
        p=idx.get(n) or next((v for k,v in idx.items() if k.split(',')[0]==n.split(',')[0]),None)
        if not p:continue
        for x,y,w,h,f in comps(p):X.append(f.reshape(-1));meta.append((n,int(x),int(y),int(w),int(h)))
    X=np.array(X,np.uint8);np.save('/tmp/gx.npy',X);json.dump(meta,open('/tmp/gmeta.json','w'));print(X.shape)
