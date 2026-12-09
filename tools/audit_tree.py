import json,sys
from PIL import Image,ImageDraw,ImageFont
items=json.load(open('stance_items.json'));D=json.load(open('data/stances_norm.json'))
F=ImageFont.load_default()
def tree_img(name,face,W=720):
    import re
    nm=lambda x:re.sub(r'\s*\(.*?\)','',x).replace('"','').strip()
    p=[i[2] for i in items if nm(i[0])==nm(name) and i[1]==face][0]
    im=Image.open(p).convert('RGB');w,h=im.size
    c=im.crop((int(w*0.02),int(h*0.04),int(w*0.70),int(h*0.58)));c=c.resize((W,int(c.height*W/c.width)),Image.LANCZOS)
    t=D[f'{name}|{face}']['tree'];nodes={k:[v[0],v[1],'+'.join(q for q in v[2].split('+'))] for k,v in t['nodes'].items()}
    cols=max(v[0] for v in nodes.values())+1;rows=max(v[1] for v in nodes.values())+1
    cw=W//max(cols,5);rh=34
    s=Image.new('RGB',(W,rows*rh+16),(255,255,255));d=ImageDraw.Draw(s)
    d.text((2,0),f'{name}|{face}',fill=(0,0,0),font=F)
    for nid,(x,y,tk) in nodes.items():
        col=(230,120,0) if nid in t['start'] else (0,0,0)
        d.rectangle((x*cw+4,16+y*rh,x*cw+cw-4,16+y*rh+rh-6),outline=col)
        d.text((x*cw+7,16+y*rh+8),nid+':'+tk,fill=col,font=F)
    M=Image.new('RGB',(W,c.height+s.height));M.paste(c,(0,0));M.paste(s,(0,c.height));return M
if __name__=='__main__':
    keys=sys.argv[2:];ims=[]
    for k in keys:
        n,f=k.rsplit('|',1);ims.append(tree_img(n,f))
    M=Image.new('RGB',(720,sum(i.height for i in ims)),(120,120,120));y=0
    for i in ims:M.paste(i,(0,y));y+=i.height
    M.save(sys.argv[1]);print(M.size)
