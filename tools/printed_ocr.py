# OCR (tesseract) de la zona de habilidades de las cartas impresas ui/assets/cards/*.jpg -> audit/printed_cards_ocr.json
import json,re,os,sys,cv2,pytesseract
from multiprocessing import Pool
D=json.load(open('ui/data/game_data.json'))
def key(n):return re.sub(r'[^\w]','_',n)
files={f[:-4]:f for f in os.listdir('ui/assets/cards') if f.endswith('.jpg') and not f.endswith('_s.jpg')}
def job(n):
    k=key(n)
    if k not in files:return n,None
    g=cv2.imread('ui/assets/cards/'+files[k],0);h,w=g.shape
    sub=g[int(h*0.18):int(h*0.90),10:int(w*0.67)]
    sub=cv2.resize(sub,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC)
    t=pytesseract.image_to_string(sub,config='--psm 6')
    foot=pytesseract.image_to_string(cv2.resize(g[int(h*0.92):h,10:int(w*0.7)],None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC),config='--psm 7')
    sub2=cv2.resize(g[int(h*0.18):int(h*0.90),10:int(w*0.80)],None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC)
    _,b=cv2.threshold(sub2,0,255,cv2.THRESH_BINARY+cv2.THRESH_OTSU)
    t2=pytesseract.image_to_string(b,config='--psm 4')
    sub3=cv2.resize(g[int(h*0.18):int(h*0.90),10:int(w*0.96)],None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC)
    t3=pytesseract.image_to_string(sub3,config='--psm 4')
    return n,{'archivo':files[k],'texto':t,'texto2':t2,'texto3':t3,'pie':foot.strip()}
if __name__=='__main__':
    with Pool(4) as p:r=p.map(job,list(D))
    out={n:v for n,v in r if v};miss=[n for n,v in r if not v]
    json.dump({'faltan':miss,'cartas':out},open('audit/printed_cards_ocr.json','w'),ensure_ascii=False)
    print(len(out),'faltan',miss)
