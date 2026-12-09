import json,os,sys,re,subprocess,cv2,numpy as np
from PIL import Image
from multiprocessing import Pool
g=json.load(open('/home/claude/work/ui/data/game_data.json'))
os.makedirs('/tmp/ocrfull',exist_ok=True)
def job(n):
    o='/tmp/ocrfull/%s.txt'%re.sub(r'\W','_',n)
    if os.path.exists(o):return n
    u=g[n];p='/home/claude/work/ui/'+u['card'];p=p if os.path.exists(p) else u['card']
    im=np.array(Image.open(p).convert('RGB'));f=2200/im.shape[1];im=cv2.resize(im,None,fx=f,fy=f,interpolation=cv2.INTER_CUBIC)
    t='/tmp/ocrfull/%s.png'%re.sub(r'\W','_',n);cv2.imwrite(t,im[:,:,::-1])
    r=subprocess.run(['tesseract',t,'-','--psm','6'],capture_output=True,text=True).stdout
    open(o,'w').write(r);os.remove(t);return n
if __name__=='__main__':
    with Pool(3) as p:
        for i,n in enumerate(p.imap_unordered(job,[n for n,u in g.items() if u.get('card')])):pass
    print('done')
