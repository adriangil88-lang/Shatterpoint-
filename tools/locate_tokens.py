import json,os,sys,re,subprocess,cv2
import numpy as np
from PIL import Image
g=json.load(open('/home/claude/work/ui/data/game_data.json'))
cache={}
def ocr(n):
    if n in cache:return cache[n]
    u=g[n];p='/home/claude/work/ui/'+u['card'];p=p if os.path.exists(p) else u['card']
    im=np.array(Image.open(p).convert('RGB'));f=2200/im.shape[1];im=cv2.resize(im,None,fx=f,fy=f,interpolation=cv2.INTER_CUBIC)
    cv2.imwrite('/tmp/lt.png',im[:,:,::-1])
    t=subprocess.run(['tesseract','/tmp/lt.png','-','--psm','6','tsv'],capture_output=True,text=True).stdout.split('\n')
    W=[]
    for l in t[1:]:
        c=l.split('\t')
        if len(c)>11 and c[11].strip():W.append((re.sub(r'[^a-z0-9]','',c[11].lower()),int(c[6]),int(c[7]),int(c[8]),int(c[9])))
    cache[n]=(im,W);return cache[n]
def find(n,before,w=130):
    im,W=ocr(n)
    toks=[re.sub(r'[^a-z0-9]','',x.lower()) for x in before.split()][-4:]
    toks=[t for t in toks if t]
    for k in range(len(toks),1,-1):
        seq=toks[-k:]
        for i in range(len(W)-k+1):
            if all(W[i+j][0]==seq[j] or (len(seq[j])>3 and seq[j][:3]==W[i+j][0][:3]) for j in range(k)):
                x,y,ww,hh=W[i+k-1][1:];x0=x+ww
                return im[max(0,y-14):y+hh+14,max(0,x0-6):x0+w]
    return None
