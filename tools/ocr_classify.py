import json,cv2,numpy as np,sys,collections
sys.path.insert(0,'tools')
from ocr_norm import upright,band,d
from ocr_cards import seg,circ,icon_crop,refs,classify,points,up
def norm(img,w=32,h=48):
    ys,xs=np.where(img>0)
    if len(xs)==0:return np.zeros((h,w),np.float32)
    c=img[ys.min():ys.max()+1,xs.min():xs.max()+1]
    return cv2.resize(c,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)/255
def parts(k):
    b=band(up(d[k]['cardBack']));bw,dg,lt=seg(b)
    if bw is None:return None
    x0=dg[0][0];x1=dg[-1][0]+dg[-1][2];y=min(c[1] for c in dg);hh=max(c[3] for c in dg)
    # separar dígitos
    dig=[bw[c[1]:c[1]+c[3],c[0]:c[0]+c[2]] for c in dg]
    lx0=lt[0][0];lx1=lt[-1][0]+lt[-1][2];ly=min(c[1] for c in lt);lh=max(c[3] for c in lt)
    let=bw[ly:ly+lh,lx0:lx1]
    return dig,let,len(dg),b
if __name__=='__main__':
    raw=json.load(open('/tmp/cards_raw.json'))
    P={k:parts(k) for k in d}
    # prototipos de dígitos: lecturas unánimes con 1 dígito
    protos=collections.defaultdict(list)
    for k,v in raw.items():
        vs=v['raw'].get('votes',[]) if isinstance(v['raw'],dict) else []
        if P[k] and P[k][2]==1 and len(vs)>=2 and len(set(vs))==1:protos[vs[0]].append(norm(P[k][0][0]))
    print({k:len(v) for k,v in protos.items()})
    json.dump({str(k):[a.tolist() for a in v] for k,v in protos.items()},open('/tmp/protos.json','w'))
