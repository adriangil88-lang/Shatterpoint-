# OCR de las cartas de Unidad de DOC50 (mitades superior e inferior de cada página, 110 dpi renderizado en /tmp/d50/pN.png) -> /tmp/d50txt.json
import pytesseract,json,sys
from PIL import Image
out={}
for i in range(1,49):
    im=Image.open(f'/tmp/d50/p{i}.png').convert('L');W,H=im.size
    for h,(a,b) in enumerate([(160,605),(605,1048)]):
        c=im.crop((135,a,800,b));c=c.resize((c.width*2,c.height*2))
        out[f'{i}.{h}']=pytesseract.image_to_string(c,config='--psm 4')
json.dump(out,open('/tmp/d50txt.json','w'),ensure_ascii=False)
print(len(out))
