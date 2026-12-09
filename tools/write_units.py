import json,re,sys
def slug(s): return re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
def write(U):
    for n,st,du,tags,ab in U:
        d={"name":n,"stamina":st,"durability":du,"tags":tags,"abilities":[{"name":a,"kind":k,"force":f,"text":t} for a,k,f,t in ab]}
        json.dump(d,open(f'data/units/{slug(n)}.json','w'),indent=1,ensure_ascii=False)
