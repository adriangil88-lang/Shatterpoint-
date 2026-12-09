import json,cv2,numpy as np
from PIL import Image
d=json.load(open('data/game_units.json'))
def candidates(path):
    im=cv2.imread(path);h,w=im.shape[:2]
    if w>h:return [cv2.rotate(im,cv2.ROTATE_90_COUNTERCLOCKWISE),cv2.rotate(im,cv2.ROTATE_90_CLOCKWISE)]  # banner derecho -> arriba
    return [im,cv2.rotate(im,cv2.ROTATE_180)]
def upright(path,ok=None):
    c=candidates(path)
    if ok:
        for im in c:
            if ok(im):return im
    return c[0]
def band(im,frac=0.13):
    h,w=im.shape[:2]
    return im[:int(h*frac),:]
if __name__=='__main__':
    ks=list(d);sel=ks[0:136:6]
    rows=[]
    for k in sel:
        b=band(upright(d[k]['cardBack']))
        b=cv2.resize(b,(900,int(b.shape[0]*900/b.shape[1])))
        cv2.putText(b,k[:30],(300,20),cv2.FONT_HERSHEY_SIMPLEX,.5,(0,0,255),1)
        rows.append(b)
    H=max(r.shape[0] for r in rows)
    rows=[cv2.copyMakeBorder(r,0,H-r.shape[0],0,0,cv2.BORDER_CONSTANT,value=(255,255,255)) for r in rows]
    cv2.imwrite('/tmp/bands.png',np.vstack(rows))
    print(len(rows),H)
