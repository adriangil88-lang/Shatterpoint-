import sys,json,numpy as np,cv2
sys.path.insert(0,'/home/claude/work/tools');import tree_lines as T
from PIL import Image
def prep(name,face):
    im=Image.open(T.P[(name,face)]).convert('RGB');w,h=im.size
    cr=im.crop((int(w*.02),int(h*.04),int(w*.70),int(h*.58)));cr=cr.resize((1100,int(cr.height*1100/cr.width)))
    return np.array(cr)
def boxes(a):
    g=cv2.cvtColor(a,cv2.COLOR_RGB2GRAY);hsv=cv2.cvtColor(a,cv2.COLOR_RGB2HSV)
    white=(g>215).astype(np.uint8)
    orange=((hsv[...,0]>5)&(hsv[...,0]<22)&(hsv[...,1]>120)&(hsv[...,2]>150)).astype(np.uint8)
    m=cv2.morphologyEx(np.maximum(white,orange)*255,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((25,25),np.uint8))
    nl,lab,st,cen=cv2.connectedComponentsWithStats(m);out=[]
    for i in range(1,nl):
        x,y,ww,hh,ar=st[i]
        if 85<=ww<=150 and 85<=hh<=150 and ar/(ww*hh)>0.7:out.append((float(cen[i][0]),float(cen[i][1])))
    return out
def cluster(vals,tol=35):
    vals=sorted(vals);cl=[[vals[0]]]
    for v in vals[1:]:
        if v-cl[-1][-1]<=tol:cl[-1].append(v)
        else:cl.append([v])
    return [sum(c)/len(c) for c in cl]
def check(name,face,tree):
    if (name,face) not in T.P:return None,'sin imagen'
    a=prep(name,face);B=boxes(a);N=tree['nodes']
    if len(B)!=len(N):return None,f'cajas {len(B)}≠nodos {len(N)}'
    xs=cluster([b[0] for b in B]);ys=cluster([b[1] for b in B])
    cols=sorted({v[0] for v in N.values()});rows=sorted({v[1] for v in N.values()})
    if len(xs)!=len(cols) or len(ys)!=len(rows):return None,f'rejilla {len(xs)}x{len(ys)}≠{len(cols)}x{len(rows)}'
    pos={i:(xs[cols.index(v[0])],ys[rows.index(v[1])]) for i,v in N.items()}
    E={(x,y) for x,y,*_ in tree.get('edges',[])};g=cv2.cvtColor(a,cv2.COLOR_RGB2GRAY);res=[]
    ids=list(N)
    for i in ids:
        for j in ids:
            if i==j:continue
            ci,ri=N[i][0],N[i][1];cj,rj=N[j][0],N[j][1]
            if cj-ci<0 or (cj==ci and rj<=ri):continue
            if cj-ci>=2:continue
            if cj==ci+1 and abs(cols.index(cj)-cols.index(ci))!=1:continue
            if cj==ci+1 and abs(rows.index(rj)-rows.index(ri))>1:continue
            if cj==ci and abs(rows.index(rj)-rows.index(ri))!=1:continue
            sc=T.score(g,pos[i],pos[j],r=52)
            res.append((i,j,round(float(sc),2),(i,j) in E or (j,i) in E))
    return res,'ok'
if __name__=='__main__':
    g=T.g;bad=[];tot=0;sk={}
    for n,u in g.items():
        for key,v in u.get('stanceData',{}).items():
            t=v.get('tree')
            if not t or not t.get('nodes'):continue
            name,face=key.split('|')
            try:r,why=check(name,face,t)
            except Exception as e:r,why=None,'error '+str(e)[:40]
            if r is None:sk[key]=why;continue
            tot+=1
            for i,j,sc,has in r:
                if has and sc<0.5:bad.append((key,i,j,'arista sin línea',sc))
                if (not has) and sc>=0.7:bad.append((key,i,j,'línea sin arista',sc))
    print('comprobados',tot,'omitidos',len(sk),'discrepancias',len(bad))
    json.dump({'bad':bad,'skip':sk},open('/tmp/tree2.json','w'))
    for b in bad[:50]:print(b)
