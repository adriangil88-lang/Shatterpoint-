# Reconstruye ui/assets/models desde los GLB originales: geometría INTACTA, solo reescala las texturas embebidas (máx. 2048 px).
import sys,os,glob,json,struct,io
from PIL import Image
srcs=['glb/units_children','glb/units','glb/units_old']+sorted(glob.glob('/tmp/aud/*'))
MAXT=int(sys.argv[2]) if len(sys.argv)>2 else 2048
def orig(n):
    c=[os.path.join(d,n) for d in srcs if os.path.exists(os.path.join(d,n))]
    return max(c,key=os.path.getsize) if c else None
def rd(p):
    b=open(p,'rb').read();assert b[:4]==b'glTF'
    L=struct.unpack('<I',b[8:12])[0];o=12;js=None;bn=b''
    while o<L:
        l,t=struct.unpack('<II',b[o:o+8]);d=b[o+8:o+8+l]
        if t==0x4E4F534A:js=json.loads(d)
        elif t==0x004E4942:bn=d
        o+=8+l
    return js,bn
def wr(p,js,bn):
    j=json.dumps(js,separators=(',',':')).encode();j+=b' '*((-len(j))%4);bn+=b'\0'*((-len(bn))%4)
    open(p,'wb').write(b'glTF'+struct.pack('<II',2,12+8+len(j)+8+len(bn))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(bn),0x004E4942)+bn)
def conv(src,dst):
    js,bn=rd(src)
    if 'images' not in js:open(dst,'wb').write(open(src,'rb').read());return 0
    bv=js['bufferViews'];img_bv={im['bufferView'] for im in js['images'] if 'bufferView' in im}
    new={};
    for k,im in enumerate(js['images']):
        if 'bufferView' not in im:continue
        v=bv[im['bufferView']];raw=bn[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
        I=Image.open(io.BytesIO(raw));I.load()
        if max(I.size)>MAXT:
            s=MAXT/max(I.size);I=I.resize((max(1,round(I.size[0]*s)),max(1,round(I.size[1]*s))),Image.LANCZOS)
        if os.environ.get('UP') and max(I.size)<MAXT:
            from PIL import ImageFilter
            s=MAXT/max(I.size);I=I.convert('RGBA' if 'A' in I.getbands() else 'RGB').resize((round(I.size[0]*s),round(I.size[1]*s)),Image.LANCZOS)
        o=io.BytesIO()
        if I.mode in('RGBA','LA','P') and (I.mode!='P' or 'transparency' in I.info) and I.convert('RGBA').getchannel('A').getextrema()[0]<250:I.convert('RGBA').save(o,'PNG',optimize=True);im['mimeType']='image/png'
        else:I.convert('RGB').save(o,'JPEG',quality=int(os.environ.get('Q',88)),optimize=True);im['mimeType']='image/jpeg'
        new[im['bufferView']]=o.getvalue()
    out=b'';
    for i,v in enumerate(bv):
        d=new.get(i,bn[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])
        out+=b'\0'*((-len(out))%4);v['byteOffset']=len(out);v['byteLength']=len(d);out+=d
    js['buffers'][0]['byteLength']=len(out);wr(dst,js,out);return 1
if __name__=='__main__':
    names=[os.path.basename(f) for f in sorted(glob.glob('ui/assets/models/*.glb'))]
    dst=sys.argv[1] if len(sys.argv)>1 else 'ui/assets/models'
    tmp=os.environ.get('TMP','/tmp/models_new');os.makedirs(tmp,exist_ok=True);tot=0
    only=json.load(open(os.environ['ONLY'])) if os.environ.get('ONLY') else None
    for n in names:
        if only and n not in only:continue
        o=orig(n)
        if not o:print('sin original',n);continue
        conv(o,os.path.join(tmp,n));tot+=os.path.getsize(os.path.join(tmp,n))
    print(len(names),'modelos',round(tot/1e6),'MB')
