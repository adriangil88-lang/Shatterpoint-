# OCR palabra a palabra de cada carta (zona de capacidades) -> /tmp/ocrw.json  {carta:[[top,left,w,h,conf,texto],...]}
import sys,json,cv2;sys.path.insert(0,'tools');import icon_match as im
import pytesseract
C=json.load(open('cards_index.json'));idx={c[0].replace(' Card',''):c[1] for c in C}
out={}
for n,p in idx.items():
    g=im.load(p);H=g.shape[0]
    y0=170;y1=int(H*0.93)
    sub=g[y0:y1,100:1250]
    d=pytesseract.image_to_data(sub,config='--psm 6',output_type=pytesseract.Output.DICT)
    out[n]=[[d['top'][i]+y0,d['left'][i]+100,d['width'][i],d['height'][i],float(d['conf'][i]),d['text'][i]] for i in range(len(d['text'])) if d['text'][i].strip()]
json.dump(out,open('/tmp/ocrw.json','w'));print(len(out))
