# Genera ui/assets_hq: para cada GLB de ui/assets/{models,maps} busca su versión de MÁXIMA calidad (más grande) en glb/ y /tmp/aud/*
# (sin diezmar, texturas originales) y la copia con la misma ruta relativa. Las texturas T*.jpg/png de tapetes se copian tal cual.
import os,glob,shutil,collections
R='/home/claude/work';U=R+'/ui';H=U+'/assets_hq'
src=collections.defaultdict(list)
for d in [R+'/glb/units',R+'/glb/units_children',R+'/glb/units_old']+glob.glob('/tmp/aud/*'):
    for f in glob.glob(d+'/**/*.glb',recursive=True):src[os.path.basename(f)].append(f)
n=0;tot=0;miss=[];same=0
for sub in('models','maps'):
    os.makedirs(f'{H}/{sub}',exist_ok=True)
    for f in glob.glob(f'{U}/assets/{sub}/*'):
        b=os.path.basename(f);o=f'{H}/{sub}/{b}'
        if b.endswith('.glb'):
            c=src.get(b)
            if not c:miss.append(b);continue
            best=max(c,key=os.path.getsize)
            if os.path.getsize(best)<=os.path.getsize(f):same+=1;continue
            shutil.copyfile(best,o);n+=1;tot+=os.path.getsize(best)
print('HQ GLB:',n,'(',tot//1048576,'MB ) sin mejora:',same,'sin fuente:',len(miss))
open(R+'/data/hq_missing.txt','w').write('\n'.join(miss))
