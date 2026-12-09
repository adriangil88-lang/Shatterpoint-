# Lista de habilidades aún no implementadas (status != auto) tras fusionar abil_manual: python3 tools/todo_left.py
import json,collections
d=json.load(open('ui/data/game_data.json'));c=collections.Counter()
for n,u in d.items():
    for a in u['abilityImpl']:
        c[a.get('status')]+=1
        if a.get('status')!='auto':print(a['id'],a.get('status'),n[:24],a.get('kind'),a['text'][:110])
print(c)
