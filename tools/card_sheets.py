import json,re,os
from PIL import Image,ImageDraw,ImageFont
A='/home/claude/work/audit/stancecards/'
d=json.load(open('/home/claude/work/ui/data/game_data.json'))
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',13)
key=lambda u:re.sub(r'[^\w]','_',u)
units=sorted(u for u in d if os.path.exists(A+key(u)+'__card.png') or os.path.exists(A+key(u)+'__cardBack.png'))
tiles=[]
for u in units:
    v=d[u];t=Image.new('RGB',(640,250),'white');dr=ImageDraw.Draw(t)
    f=A+key(u)+'__card.png';b=A+key(u)+'__cardBack.png'
    if os.path.exists(f):
        im=Image.open(f).convert('RGB').resize((757,503));
        t.paste(im.crop((600,340,757,503)),(0,0));t.paste(im.crop((0,455,520,503)).resize((470,43)),(165,0))
    if os.path.exists(b):
        im=Image.open(b).convert('RGB').resize((760,506))
        t.paste(im.crop((675,0,760,90)),(165,50));t.paste(im.crop((675,410,760,506)),(260,50))
        t.paste(im.crop((25,150,105,370)).rotate(90,expand=True),(360,50))
    sq=v.get('squad',{})
    dr.text((3,170),u[:60],fill='black',font=F)
    dr.text((3,188),f"stam={v['stamina']} dur={v['durability']} chars={v['chars']} role={v['role']} {sq.get('points')}{sq.get('kind')} F={sq.get('force')}",fill='red',font=F)
    dr.text((3,206),'tags='+', '.join(v['tags'])[:78],fill='blue',font=F)
    dr.text((3,224),f"front={os.path.exists(f)} back={os.path.exists(b)} eras={sq.get('eras')}",fill='gray',font=F)
    tiles.append(t)
n=0
for i in range(0,len(tiles),10):
    S=Image.new('RGB',(1280,250*5),'white')
    for j,t in enumerate(tiles[i:i+10]):S.paste(t,((j%2)*640,(j//2)*250))
    S.save(f'/tmp/cs{i//10:02d}.png');n+=1
print(len(units),n)
