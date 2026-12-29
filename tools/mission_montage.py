import json,re,glob,os,sys
from PIL import Image,ImageDraw,ImageFont
d=json.load(open('/tmp/mc/data.json'))
DIRS={'ntmto':None,'ss':'sabotage_showdown','fc':'first_contact','sp':'core_and_strategic','stp':'strategic_positions'}
norm=lambda s:re.sub(r'[^a-z]','',s.lower())
def find(setid,name,idx,img=None):
    if setid=='ntmto':return f'data/confrontation/{img}.png'
    dr=DIRS[setid]
    if not dr:return None
    fs=glob.glob(f'data/mission_cards/{dr}/*.png')
    n=norm(name)
    if setid=='stp' and n=='establishaperimeter':return [f for f in fs if 'establishaperimeter' in f][idx if idx<2 else 0]
    cand=[f for f in fs if n in norm(os.path.basename(f))]
    if not cand:
        # nombres con grafías distintas
        alias={'sp':{'sumuchfortheelementofsurprise':'suprise','wearegoingtoneedanewexit':'weregoingtoneedanexit','commandeeranewride':'commendeer'},'ss':{'theyrejammingourcomms':'arejammingourcomms'}}
        for k,v in alias.get(setid,{}).items():
            if k==n or k in n:cand=[f for f in fs if v in norm(os.path.basename(f))]
        if not cand:
            cand=[f for f in fs if norm(os.path.basename(f)).replace('shatterpoint','')[:12]==n[:12]]
    return cand[0] if cand else None
font=ImageFont.load_default()
def render(M,pos,w=330,h=150):
    im=Image.new('RGB',(w,h),(25,25,25));dr=ImageDraw.Draw(im)
    for L,(u,v) in pos.items():
        x,y=10+u*(h-20)+ (w-h)/2,10+v*(h-20)
        act=L in M['active'];ic=''
        if M['icons']:
            for k,vv in M['icons'].items():
                if vv==L:ic={'BLOCK':'B','XP':'X','MISS':'M'}[k]
        dr.ellipse([x-9,y-9,x+9,y+9],fill=(255,170,0) if act else (70,70,70))
        dr.text((x-8,y-5),L+ic,fill=(0,0,0) if act else (200,200,200),font=font)
    return im
setid=sys.argv[1];ph=int(sys.argv[2])
cards=d[setid]['phases'][ph];pos=d[setid]['pos']
W=330;tiles=[]
for i,c in enumerate(cards):
    f=find(setid,c['name'],i,c.get('img'))
    if f:
        im=Image.open(f).convert('RGB');im=im.resize((W,int(im.height*W/im.width)))
    else:im=Image.new('RGB',(W,500),(60,0,0))
    H=im.height+len(c['maps'])*155+14
    t=Image.new('RGB',(W,H),(0,0,0));t.paste(im,(0,14));ImageDraw.Draw(t).text((2,1),c['name']+' '+(os.path.basename(f) if f else 'SIN IMAGEN'),fill=(255,255,0),font=font)
    y=im.height+14
    for m in c['maps']:t.paste(render(m,pos),(0,y));y+=155
    tiles.append(t)
Hm=max(t.height for t in tiles);out=Image.new('RGB',(W*len(tiles)+10*(len(tiles)-1),Hm),(0,0,0))
for i,t in enumerate(tiles):out.paste(t,(i*(W+10),0))
out.save(f'/tmp/mc/{setid}_{ph}.png');print(out.size)
