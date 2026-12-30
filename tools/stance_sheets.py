import sys,json;sys.path.insert(0,'/home/claude/work/tools')
from stance_nums import *
from PIL import ImageDraw,ImageFont
FONT=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',15) if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf') else ImageFont.load_default()
def tile(u,k):
    s=D[u]['stanceData'][k];side=k.split('|')[1]
    im=norm(f'/home/claude/work/audit/stancecards/{key(u)}__st{side}.png')
    hd=im.crop((985,25,1426,490)).resize((248,262),Image.LANCZOS)     # cabecera: nombre, alcance, ataque, defensa
    tb=im.crop((25,500,1426,745)).resize((1000,175),Image.LANCZOS)
    T=Image.new('RGB',(1260,330),'white');T.paste(hd,(0,0));T.paste(tb,(255,0))
    d=ImageDraw.Draw(T)
    def tab(x):
        return ' | '.join(f"{a}:{b}" for a,b in x['table']) if x else '-'
    r=s.get('ranged');m=s.get('melee');df=s.get('defense')
    d.text((255,182),f"{k}  «{s['stance']}»",fill='red',font=FONT)
    d.text((255,164),f"ranged_def={s.get('ranged_def')}",fill='blue',font=FONT)
    d.text((255,200),f"R rng={r and r['range']} atk={r and r['atk']} def={r and r['def']} «{r and r.get('weapon')}»  {tab(r)}",fill='black',font=FONT)
    d.text((255,218),f"M atk={m and m['atk']} def={m and m['def']} «{m and m.get('weapon')}»  {tab(m)}",fill='black',font=FONT)
    d.text((255,236),f"D «{df and df.get('name')}»  {tab(df)}",fill='black',font=FONT)
    return T
if __name__=='__main__':
    skip=set(json.load(open('/home/claude/work/audit/doc50_keys.json')))
    start=int(sys.argv[1]) if len(sys.argv)>1 else 0
    keys=[(u,k) for u in D for k,s in D[u]['stanceData'].items() if 'tree' in s]
    keys.sort(key=lambda x:x[1]);keys=keys[start:];keys=[x for x in keys if x[1] not in skip]
    PER=5
    for i in range(0,len(keys),PER):
        ts=[tile(u,k) for u,k in keys[i:i+PER]]
        S=Image.new('RGB',(1260,270*len(ts)),'white')
        for j,t in enumerate(ts): S.paste(t.crop((0,0,1260,270)),(0,j*270))
        S.save(f'/tmp/hs{i//PER:02d}.png')
    print(len(keys),(len(keys)+PER-1)//PER)
