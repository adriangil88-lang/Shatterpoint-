import json,sys
from PIL import Image
items=json.load(open('stance_items.json'))
def crop(name,face,out,y0=0.575,y1=0.885):
    p=None
    for it in items:
        if it[0]==name and it[1]==face: p=it[2]
    im=Image.open(p);w,h=im.size
    c=im.crop((0,int(h*y0),w,int(h*y1)));c=c.resize((1100,int(c.height*1100/c.width)),Image.LANCZOS);c.save(out);print(out,c.size)
if __name__=='__main__':crop(sys.argv[1],sys.argv[2],sys.argv[3],*(float(x) for x in sys.argv[4:6]))
