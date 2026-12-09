import json,sys
from PIL import Image
items=json.load(open('stance_items.json'))
def crop(prefix,face,out):
    for it in items:
        if it[0].startswith(prefix) and it[1]==face: p=it[2]
    im=Image.open(p);w,h=im.size
    c=im.crop((int(w*0.02),int(h*0.04),int(w*0.70),int(h*0.58)));c=c.resize((1100,int(c.height*1100/c.width)),Image.LANCZOS);c.save(out);print(out,c.size)
if __name__=='__main__':crop(sys.argv[1],sys.argv[2],sys.argv[3])
