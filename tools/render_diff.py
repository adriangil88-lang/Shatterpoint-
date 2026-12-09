import sys,glob,os,json,numpy as np
sys.path.insert(0,'tools')
from soft_render import render
lo,hi=int(sys.argv[1]),int(sys.argv[2])
files=sorted(glob.glob('ui/assets/models/*.glb'))[lo:hi];res={}
for p in files:
    n=os.path.basename(p)
    c=[q for q in (f'glb/units_children/{n}',f'glb/units/{n}',f'glb/units_old/{n}',f'/tmp/aud/{n}') if os.path.exists(q)]
    if not c: res[n]=None;continue
    o=max(c,key=os.path.getsize)
    a,_=render(o);b,_=render(p)
    d=np.abs(a.astype(int)-b.astype(int)).mean(2)
    fg=(a.sum(2)>90)|(b.sum(2)>90)
    res[n]={'src':o,'mean_diff':float(d[fg].mean()) if fg.any() else 0,'frac_diff>40':float((d[fg]>40).mean()) if fg.any() else 0}
json.dump(res,open(f'rv/diff{lo}.json','w'))
