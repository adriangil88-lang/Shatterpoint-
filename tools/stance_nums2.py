import sys,json,collections,pickle;sys.path.insert(0,'/home/claude/work/tools')
from stance_nums import *
BOX2={'ratk':(1025,268,1110,330),'matk':(1245,268,1330,330),'rdef':(1030,388,1105,470),'mdef':(1250,388,1325,470),'rrange':(1072,198,1125,234)}
def feat(c):
    a=np.asarray(c.convert('RGB'),dtype=float);r,g,b=a[...,0],a[...,1],a[...,2]
    m=((r>215)&(g>215)&(b>215)).astype(float)
    if m.sum()<15: return None
    ys,xs=np.where(m>0);m=m[ys.min():ys.max()+1,xs.min():xs.max()+1]
    mi=Image.fromarray((m*255).astype('uint8')).resize((20,28),Image.BILINEAR)
    v=np.asarray(mi,dtype=float)/255.;return v.reshape(-1),(m.shape[1]/m.shape[0])
def gather():
    rows=[]
    for u in D:
        for k,s in D[u]['stanceData'].items():
            if 'tree' not in s: continue
            side=k.split('|')[1];f=f'/home/claude/work/audit/stancecards/{key(u)}__st{side}.png'
            im=norm(f)
            e={}
            for w,tp in (('r','ranged'),('m','melee')):
                if s.get(tp): e[w+'atk']=str(s[tp]['atk']);e[w+'def']=str(s[tp]['def'])
                else: e[w+'atk']='-';e[w+'def']='-'
            e['rrange']=str(s['ranged']['range']) if s.get('ranged') else '-'
            for b,bx in BOX2.items():
                ft=feat(im.crop(bx))
                rows.append((k,b,e[b],ft))
    return rows
if __name__=='__main__':
    rows=gather();pickle.dump(rows,open('/tmp/nrows.pkl','wb'))
    print(len(rows),sum(1 for r in rows if r[3] is None),collections.Counter(r[2] for r in rows))
