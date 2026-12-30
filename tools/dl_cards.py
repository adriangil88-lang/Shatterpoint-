import json,re,os,subprocess,concurrent.futures as cf
d=json.load(open('data/game_units.json'));jobs=[]
for k,u in d.items():
  for f in ('card','cardBack'):
    b=u[f].split('/')[-1]; m=re.match(r'httpssteamusercontentaakamaihdnetugc(\d+)([0-9A-F]{40})\.(\w+)$',b)
    key=re.sub(r'[^\w]','_',k)+'__'+f
    if m: jobs.append((key,f"https://steamusercontent-a.akamaihd.net/ugc/{m.group(1)}/{m.group(2)}/",m.group(3)))
    else: print('SKIP',k,f,b[:90])
def go(j):
  key,url,ext=j;out=f'audit/stancecards/{key}.{ext}'
  if os.path.exists(out) and os.path.getsize(out)>1000: return 1
  r=subprocess.run(['curl','-s','-m','40','-o',out,'-w','%{http_code}',url],capture_output=True,text=True)
  return int(r.stdout=='200' and os.path.getsize(out)>1000)
with cf.ThreadPoolExecutor(8) as ex: res=list(ex.map(go,jobs))
print(sum(res),len(jobs))
