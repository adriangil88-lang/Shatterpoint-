import sys,glob,os,json,numpy as np,trimesh
from PIL import Image,ImageDraw
S=320
def load(p):
    sc=trimesh.load(p,force='scene')
    out=[]
    for name,g in sc.geometry.items():
        T=None
        for nn in sc.graph.nodes_geometry:
            tr,gn=sc.graph[nn]
            if gn==name: T=tr;break
        if T is None: T=np.eye(4)
        v=trimesh.transformations.transform_points(g.vertices,T)
        f=g.faces
        uv=getattr(g.visual,'uv',None)
        tex=None;col=np.array([200,200,200])
        m=getattr(g.visual,'material',None)
        if m is not None:
            im=getattr(m,'baseColorTexture',None) or getattr(m,'image',None)
            if im is not None: tex=np.asarray(im.convert('RGB'))
            bc=getattr(m,'baseColorFactor',None)
            if bc is not None and tex is None: col=np.array(bc[:3])
        out.append((v,f,uv,tex,col))
    return out
def render(p,az=35,el=15):
    parts=load(p)
    allv=np.vstack([x[0] for x in parts]);lo,hi=allv.min(0),allv.max(0);c=(lo+hi)/2;sz=(hi-lo).max()
    a=np.radians(az);e=np.radians(el)
    R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]])
    img=np.full((S,S,3),24,np.uint8);zb=np.full((S,S),1e9)
    L=np.array([0.4,0.7,0.6]);L/=np.linalg.norm(L)
    stats={'tris':0,'uv_oor':0,'degen':0,'notex':0}
    for v,f,uv,tex,col in parts:
        w=((v-c)/sz)@R.T
        y=w[:,1]*np.cos(e)-w[:,2]*np.sin(e);z=w[:,2]*np.cos(e)+w[:,1]*np.sin(e)
        X=(w[:,0]*0.85+0.5)*S;Y=(0.5-(y*0.85))*S
        stats['tris']+=len(f)
        if tex is None: stats['notex']+=1
        if uv is not None and len(uv): stats['uv_oor']+=int(((uv<-0.01)|(uv>1.01)).any(1).sum())
        for t in f:
            i0,i1,i2=t
            x0,y0,x1,y1,x2,y2=X[i0],Y[i0],X[i1],Y[i1],X[i2],Y[i2]
            d=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
            if abs(d)<1e-9: stats['degen']+=1;continue
            xa=int(max(0,min(x0,x1,x2)));xb=int(min(S-1,max(x0,x1,x2)));ya=int(max(0,min(y0,y1,y2)));yb=int(min(S-1,max(y0,y1,y2)))
            if xb<xa or yb<ya: continue
            gx,gy=np.meshgrid(np.arange(xa,xb+1)+.5,np.arange(ya,yb+1)+.5)
            l0=((y1-y2)*(gx-x2)+(x2-x1)*(gy-y2))/d;l1=((y2-y0)*(gx-x2)+(x0-x2)*(gy-y2))/d;l2=1-l0-l1
            m=(l0>=0)&(l1>=0)&(l2>=0)
            if not m.any(): continue
            zz=l0*z[i0]+l1*z[i1]+l2*z[i2]
            n=np.cross(v[i1]-v[i0],v[i2]-v[i0]);nn=np.linalg.norm(n)
            sh=0.55+0.45*abs(np.dot(n/nn,L)) if nn>0 else 0.8
            ys,xs=np.nonzero(m);zs=zz[m]
            Ys=ya+ys;Xs=xa+xs;ok=zs<zb[Ys,Xs]
            if not ok.any(): continue
            Ys,Xs=Ys[ok],Xs[ok];zb[Ys,Xs]=zs[ok]
            if tex is not None and uv is not None:
                u=(l0*uv[i0][0]+l1*uv[i1][0]+l2*uv[i2][0])[m][ok];vv=(l0*uv[i0][1]+l1*uv[i1][1]+l2*uv[i2][1])[m][ok]
                H,W=tex.shape[:2]
                px=tex[np.clip(((1-vv)*H).astype(int)%H,0,H-1),np.clip((u*W).astype(int)%W,0,W-1)]
            else: px=np.tile(col,(len(Ys),1))
            img[Ys,Xs]=np.clip(px*sh,0,255).astype(np.uint8)
    return img,stats
if __name__=='__main__':
    d=sys.argv[1];out=sys.argv[2];files=sorted(glob.glob(d+'/*.glb'))
    lo,hi=int(sys.argv[3]),int(sys.argv[4]);files=files[lo:hi]
    cols=6;rows=(len(files)+cols-1)//cols
    sheet=Image.new('RGB',(cols*S,rows*(S+14)),(0,0,0));dr=ImageDraw.Draw(sheet);res={}
    for k,p in enumerate(files):
        try: im,st=render(p)
        except Exception as ex: im=np.zeros((S,S,3),np.uint8);st={'err':str(ex)}
        res[os.path.basename(p)]=st
        x=(k%cols)*S;y=(k//cols)*(S+14);sheet.paste(Image.fromarray(im),(x,y+14))
        dr.text((x+2,y+1),os.path.basename(p)[:-4]+' '+str(st.get('tris','')),fill=(255,255,0))
    sheet.save(out);json.dump(res,open(out+'.json','w'))
