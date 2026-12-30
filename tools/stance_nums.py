import sys,json,re,subprocess,tempfile;sys.path.insert(0,'/home/claude/work/tools')
from stance_img import *
D=json.load(open('/home/claude/work/ui/data/game_data.json'))
def norm(f):
    im=Image.open(f).convert('RGB');w,h=im.size;s=1426.0/w
    return im.resize((1426,int(round(h*s))),Image.LANCZOS)
def ocr(c,wl='0123456789-',psm=8,inv=False,scale=3):
    c=c.convert('L').resize((c.width*scale,c.height*scale),Image.LANCZOS)
    if inv: c=Image.eval(c,lambda v:255-v)
    c=c.point(lambda v:255 if v>140 else 0)
    c=Image.eval(c,lambda v:255-v) if not inv else c
    t=tempfile.NamedTemporaryFile(suffix='.png',delete=False);c.save(t.name)
    r=subprocess.run(['tesseract',t.name,'-','--psm',str(psm),'-c','tessedit_char_whitelist='+wl],capture_output=True,text=True).stdout.strip()
    return r
BOX={'ratk':(1015,262,1115,335),'matk':(1235,262,1335,335),'rdef':(1020,385,1110,475),'mdef':(1240,385,1330,475),'rrange':(1070,198,1125,232)}
def read(f):
    im=norm(f);out={}
    for k,b in BOX.items():
        c=im.crop(b)
        if k in('ratk','matk'): out[k]=ocr(c,inv=True)   # blanco sobre gris -> invertir
        elif k in('rdef','mdef'): out[k]=ocr(c,inv=True)
        else: out[k]=ocr(c,inv=True)
    return out
if __name__=='__main__':
    import itertools
    n=0;bad=[]
    for u in D:
        for k,s in D[u]['stanceData'].items():
            if 'tree' not in s: continue
            side=k.split('|')[1];f=f'/home/claude/work/audit/stancecards/{key(u)}__st{side}.png'
            r=read(f);e={'ratk':str(s['ranged']['atk']) if s.get('ranged') else '-','matk':str(s['melee']['atk']) if s.get('melee') else '-',
                         'rdef':str(s['ranged']['def']) if s.get('ranged') else '-','mdef':str(s['melee']['def']) if s.get('melee') else '-',
                         'rrange':str(s['ranged']['range']) if s.get('ranged') else '-'}
            n+=1
            d={x:(r[x],e[x]) for x in e if r[x]!=e[x]}
            if d: bad.append((k,d))
            if n>=25: break
        if n>=25: break
    print(n,len(bad));[print(b) for b in bad]
