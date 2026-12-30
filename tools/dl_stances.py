import json,re,os,subprocess,concurrent.futures as cf
d=json.load(open('/mnt/user-data/uploads/3703820480.json'))
names=set(json.load(open('data/game_units.json')))
seen={};
def walk(o):
    if isinstance(o,dict):
        n=o.get('Nickname','')
        if n.endswith(' Stance') and o.get('CustomDeck'):
            u=n[:-7]
            for v in o['CustomDeck'].values(): seen.setdefault(u,(v['FaceURL'],v['BackURL']))
        for v in o.values(): walk(v)
    elif isinstance(o,list):
        for v in o: walk(v)
walk(d)
miss=[n for n in names if n not in seen];print(len(seen),'sin stance:',miss[:30])
jobs=[]
for u,(f,b) in seen.items():
    k=re.sub(r'[^\w]','_',u)
    jobs+= [(f'audit/stancecards/{k}__stA.png',f),(f'audit/stancecards/{k}__stB.png',b)]
def go(j):
    out,url=j
    if os.path.exists(out) and os.path.getsize(out)>1000: return 1
    r=subprocess.run(['curl','-s','-m','40','-o',out,'-w','%{http_code}',url],capture_output=True,text=True)
    return int(r.stdout=='200' and os.path.getsize(out)>1000)
with cf.ThreadPoolExecutor(8) as ex: res=list(ex.map(go,jobs))
print(sum(res),len(jobs))
json.dump({u:{'A':f,'B':b} for u,(f,b) in seen.items()},open('audit/stance_urls.json','w'),indent=0)
