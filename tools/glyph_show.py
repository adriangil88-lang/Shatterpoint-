import json,re,sys
A=json.load(open('data/abilities_index.json'));C=json.load(open('cards_index.json'));d={c[0]:c[1:] for c in C}
D=json.load(open('ui/data/game_data.json'))
pat=re.compile(r'\[[A-Za-z/? ]*\?\]')
us=[]
for a in A:
    if pat.search(a['text']+a['name']) and a['unit'] not in us:us.append(a['unit'])
if len(sys.argv)<2:
    for i,u in enumerate(us):print(i,u)
    sys.exit()
for i in map(int,sys.argv[1:]):
    u=us[i];print('##',i,u)
    for k,v in d.items():
        if k.replace(' Card','')==u or k.startswith(u):print('  card:',v[0])
    ui=D.get(u,{}).get('abilityImpl',[])
    for a in A:
        if a['unit']==u and pat.search(a['text']+a['name']):
            m=[x for x in ui if x['name']==a['name']]
            print('  *',a['name'],'| UI:',(m[0].get('text','') if m else 'NO-UI')[:400])
