import fitz,re,json,hashlib
PDF='/mnt/user-data/uploads/0a1f1221-Reglas_Shatterpoint-1.pdf'
norm=lambda t:re.sub(r'\s+',' ',t).strip().lower()
d=fitz.open(PDF);sents=[];sec='(portada/créditos)';sub=''
def isHead(sp):return (sp['size']>=13 and ('Bold' in sp['font'] or 'Teuton' in sp['font'] or 'Franklin' in sp['font'] or 'Black' in sp['font'])) and sp['size']<22
for pi,pg in enumerate(d):
    W=pg.rect.width;items=[]
    for b in pg.get_text('dict')['blocks']:
        if 'lines' not in b:continue
        items.append(b)
    L=sorted([b for b in items if b['bbox'][0]<W*0.48],key=lambda b:(round(b['bbox'][1]),b['bbox'][0]))
    R=sorted([b for b in items if b['bbox'][0]>=W*0.48],key=lambda b:(round(b['bbox'][1]),b['bbox'][0]))
    for b in L+R:
        spans=[s for l in b['lines'] for s in l['spans']]
        if len(spans)==1 and spans[0]['size']>=19:continue   # nº de página
        medium=all('Medi' in s['font'] or 'Ital' in s['font'] for s in spans if s['text'].strip())
        small=max(s['size'] for s in spans)<10
        buf='';segs=[]
        for s in spans:
            t=s['text']
            if isHead(s):
                if buf.strip():segs.append(('b',buf));buf=''
                segs.append(('h',t.strip()))
            else:buf+=t
        if buf.strip():segs.append(('b',buf))
        for k,t in segs:
            t=t.replace('-\n','').replace('\n',' ').replace('\t',' ');t=re.sub(r'\s+',' ',t).strip()
            t=re.sub(r'(\w)- (\w)',r'\1\2',t) if False else t
            if not t:continue
            if k=='h':
                sec=t if len(t)>2 else sec;continue
            tipo='lateral' if medium else ('pie' if small else 'cuerpo')
            for s in re.split(r'(?<=[.!?:;])\s+(?=[A-ZÁÉÍÓÚÑ¿¡«\[•0-9(])',t):
                s=s.strip()
                if s:sents.append({'pg':pg.number+1,'sec':sec,'t':s,'blk':tipo})
for i,s in enumerate(sents):s['i']=i;s['h']=hashlib.sha1(norm(s['t']).encode()).hexdigest()[:12]
json.dump(sents,open(__import__('sys').argv[1] if len(__import__('sys').argv)>1 else 'rules_sentences_full.json','w'),ensure_ascii=False)
import collections
c=collections.OrderedDict()
for s in sents:c.setdefault((s['pg'],s['sec']),0);c[(s['pg'],s['sec'])]+=1
print(len(sents))
for k,v in c.items():print(k,v)
