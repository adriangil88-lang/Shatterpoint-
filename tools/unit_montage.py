# Montajes de verificación visual de Stamina/Durability: recorta la esquina inferior derecha de cada carta de Unidad (ui/assets/cards) y escribe /tmp/mc/units_N.png
# con el valor de los datos encima. Uso: python3 tools/unit_montage.py   (desde la raíz del proyecto)
import json
from PIL import Image,ImageDraw,ImageFont
D=json.load(open('ui/data/game_data.json'));names=sorted(D);font=ImageFont.load_default()
TW,TH=128,128;per=54;cols=9
import os;os.makedirs('/tmp/mc',exist_ok=True)
for s in range(0,len(names),per):
    ch=names[s:s+per];rows=(len(ch)+cols-1)//cols
    sheet=Image.new('RGB',(cols*TW,rows*(TH+22)),(0,0,0));dr=ImageDraw.Draw(sheet)
    for i,n in enumerate(ch):
        u=D[n];im=Image.open('ui/'+u['img']).convert('RGB');W,H=im.size
        c=im.crop((int(W*.80),int(H*.60),W,H)).resize((TW,TH))
        x=(i%cols)*TW;y=(i//cols)*(TH+22)
        sheet.paste(c,(x,y+22));dr.text((x+2,y+1),n[:20],fill=(255,255,0),font=font);dr.text((x+2,y+11),f"S{u['stamina']} D{u['durability']}",fill=(0,255,0),font=font)
    sheet.save(f'/tmp/mc/units_{s//per}.png')
