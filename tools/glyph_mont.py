import json,sys
from PIL import Image
C=json.load(open('cards_index.json'));d={c[0]:c[1:] for c in C}
names=sys.argv[2:];ims=[]
for n in names:
    import re
    nz=lambda x:set(re.findall(r'[a-z0-9]+',x.lower().replace(' card','')))
    k=sorted(d,key=lambda k:-len(nz(k)&nz(n))/max(1,len(nz(k)|nz(n))))
    im=Image.open(d[k[0]][0]).convert('RGB');w=900;im=im.resize((w,int(im.height*w/im.width)),Image.LANCZOS);ims.append(im)
H=sum(i.height for i in ims);M=Image.new('RGB',(900,H));y=0
for i in ims:M.paste(i,(0,y));y+=i.height
M.save(sys.argv[1])
