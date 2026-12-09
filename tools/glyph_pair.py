import json,sys,subprocess
D=json.load(open('ui/data/game_data.json'))
names=sys.argv[2:]
for n in names:
    print('##',n)
    for a in D[n]['abilityImpl']:print('  -',a['name'],'|',a.get('text','')[:260].replace('\n',' '))
subprocess.run(['python3','tools/glyph_mont.py',sys.argv[1]]+names)
