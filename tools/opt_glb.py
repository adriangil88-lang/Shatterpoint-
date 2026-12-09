# Optimiza GLB para la UI: texturas a JPEG q82 con lado máx. N px (misma geometría). Uso: opt_glb.py in_dir out_dir [maxpx]
import sys,os,glob,io,struct,json
from PIL import Image
src,dst=sys.argv[1],sys.argv[2];mx=int(sys.argv[3]) if len(sys.argv)>3 else 512
os.makedirs(dst,exist_ok=True)
def rd(f):
    b=open(f,'rb').read();jl=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+jl]);o=20+jl;bl=struct.unpack('<I',b[o:o+4])[0];return j,b[o+8:o+8+bl]
def wr(f,j,blob):
    js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((4-len(js)%4)%4);blob+=b'\0'*((4-len(blob)%4)%4)
    open(f,'wb').write(b'glTF'+struct.pack('<II',2,12+8+len(js)+8+len(blob))+struct.pack('<I',len(js))+b'JSON'+js+struct.pack('<I',len(blob))+b'BIN\0'+blob)
cache={}
for f in sorted(glob.glob(src+'/*.glb')):
    j,blob=rd(f);views=j['bufferViews'];data=[blob[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']] for v in views]
    for im in j.get('images',[]):
        vi=im['bufferView'];raw=data[vi];key=hash(raw)
        if key not in cache:
            I=Image.open(io.BytesIO(raw));I.load();alpha=I.mode in('RGBA','LA','P') and 'A' in I.convert('RGBA').getbands() and I.convert('RGBA').getchannel('A').getextrema()[0]<250
            I=I.convert('RGBA' if alpha else 'RGB')
            if max(I.size)>mx:r=mx/max(I.size);I=I.resize((max(1,int(I.width*r)),max(1,int(I.height*r))),Image.LANCZOS)
            o=io.BytesIO()
            if alpha:I.save(o,'PNG',optimize=True);mt='image/png'
            else:I.save(o,'JPEG',quality=82,optimize=True);mt='image/jpeg'
            cache[key]=(o.getvalue(),mt)
        data[vi],im['mimeType']=cache[key]
    new=b'';off=0
    for v,d in zip(views,data):
        pad=(4-len(new)%4)%4;new+=b'\0'*pad;v['byteOffset']=len(new);v['byteLength']=len(d);new+=d
    j['buffers'][0]['byteLength']=len(new);wr(os.path.join(dst,os.path.basename(f)),j,new)
print('ok',sum(os.path.getsize(x) for x in glob.glob(dst+'/*.glb'))//1024//1024,'MB')
