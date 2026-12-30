import sys,json,collections,pickle;sys.path.insert(0,'/home/claude/work/tools')
from stance_nums import *
COLS={'ranged':(40,115,122,470),'melee':(500,578,585,930),'defense':(960,1040,1048,1395)}
def row_feat(im,col,r):
    lx0,lx1,ix0,ix1=COLS[col];y=606+51*r
    c=im.crop((ix0,y-22,ix1,y+22)).convert('RGB')
    a=np.asarray(c,dtype=float);R,G,B=a[...,0],a[...,1],a[...,2];L=a.mean(axis=2)
    m=((L<110)|(((R-B)>60)&(R>150))).astype(float)
    m[:,:6]=0;m[:,-6:]=0;m[:5,:]=0;m[-5:,:]=0
    # recortar al contenido horizontal
    xs=np.where(m.sum(axis=0)>0)[0]
    if len(xs)==0: return np.zeros(24*120),0,0
    m=m[:,xs.min():xs.max()+1]
    mi=Image.fromarray((m*255).astype('uint8')).resize((120,24),Image.BILINEAR)
    return (np.asarray(mi,dtype=float)/255.).reshape(-1),m.shape[1],int(m.sum())
def gather():
    rows=[]
    for u in D:
        for k,s in D[u]['stanceData'].items():
            if 'tree' not in s: continue
            side=k.split('|')[1];im=norm(f'/home/claude/work/audit/stancecards/{key(u)}__st{side}.png')
            for col in COLS:
                x=s.get(col)
                if not x: continue
                for r,(lab,res) in enumerate(x['table']):
                    f,w,n=row_feat(im,col,r);rows.append((k,col,r,lab,res,f,w))
    return rows
if __name__=='__main__':
    rows=gather();pickle.dump(rows,open('/tmp/trows.pkl','wb'));print(len(rows),collections.Counter(r[4] for r in rows).most_common(8),len(set(r[4] for r in rows)))
