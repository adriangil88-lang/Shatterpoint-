import sys;sys.path.insert(0,"tools")
from stances_add import *
LR=lambda d:d.update(_lowres=True) or d
add({
"Count Dooku, Separatist Leader|A": F("Form II Makashi",R(4,6,5,"Force Lightning",[["1-3","HIT,XP"],["4+","CRIT,HIT,XP"]]),ML(7,7,"Lightsaber",[["1-2","CRIT,CRIT"],["3-4","CRIT,CRIT,HIT"],["5+","CRIT,CRIT,CRIT"]]),"Duelist Training",[["1-2","BLOCK,o?>BLOCK"],["3+","BLOCK,o?>BLOCK,o?>BLOCK"]],
 T(["a1","a2"],{"a1":[0,0,"DASH+D1"],"a2":[2,0,"MOVE+D1"],"a3":[0,1,"DASH+D2"],"a4":[1,1,"D1"],"a5":[1,2,"D1"],"a6":[2,2,"EXPOSE+D1"],"a7":[0,3,"DASH+D1"],"a8":[1,4,"MOVE+D2"],"a9":[2,3,"?drop"]})),
"Count Dooku, Separatist Leader|B": F("Force Mastery",R(4,8,6,"Force Lightning",[["1-2","CRIT,XP"],["3-4","CRIT,CRIT,XP"],["5+","CRIT,CRIT,CRIT,XP"]]),ML(6,6,"Lightsaber",[["1-3","CRIT,CRIT"],["4+","CRIT,CRIT,HIT"]]),"Duelist Training",[["1-2","BLOCK"],["3-4","BLOCK,BLOCK"],["5+","BLOCK,BLOCK,BLOCK"]],
 T(["a1"],{"a1":[1,0,"D2"],"a2":[0,1,"HEAL?+HEAL?"],"a3":[0,2,"DASH+D1"],"a4":[0,3,"MOVE+D1"],"a5":[1,4,"D2"],"a6":[2,1,"JUMP?+D1"],"a7":[2,2,"?drop"],"a8":[2,3,"EXPOSE+D1"]})),
"212th Clone Troopers|A": LR(F("Bullseye Training",R(5,6,5,"DC-15 Blaster Rifle",[["1","o?>HIT,CRIT"],["2-3","CRIT,o?>HIT,CRIT"],["4+","CRIT,CRIT"]]),ML(4,4,"Bash",[["1-2","HIT"],["3+","HIT,HIT"]]),"Phase II Clone Armor",[["1-2","BLOCK"],["3+","BLOCK,BLOCK"]],
 T(["a1"],{"a1":[0,0,"D1"],"a2":[0,1,"DASH+D1"],"a3":[0,2,"EXPOSE"],"a4":[0,3,"D3"]}))),
"CC-2224 Clone Commander Cody|A": LR(F("Concentrated Firepower",R(5,6,4,"DC-15 Blaster Rifle",[["1","CRIT,XP"],["2-3","CRIT,HIT,XP"],["4+","CRIT,XP,XP"]]),ML(6,4,"DC-17 Blaster Pistols",[["1","HIT"],["2","CRIT"],["3+","CRIT,HIT"]]),"Phase II Clone Armor",[["1-2","BLOCK"],["3+","BLOCK,BLOCK"]],
 T(["a1"],{"a1":[1,0,"D1"],"a2":[1,1,"DASH+D1"],"a3":[0,2,"DASH+D1"],"a4":[0,3,"DASH+D2"],"a5":[0,4,"DROP"],"a6":[1,2,"D1"],"a7":[1,3,"D1+?"],"a8":[1,4,"D1"],"a9":[1,5,"D1"]}))),
"General Obi-Wan Kenobi|A": F("Form IV Ataru",None,ML(7,6,"Lightsaber",[["1","HIT"],["2-3","CRIT,HIT"],["4+","CRIT,CRIT,HIT,HIT"]]),"Clone Armor",[["1-2","BLOCK,o?>BLOCK"],["3+","BLOCK,BLOCK,o?>BLOCK"]],
 T(["a1"],{"a1":[1,0,"DASH+D2"],"a2":[2,0,"JUMP?+D1"],"a3":[0,1,"D1"],"a4":[1,1,"EXPOSE+D2"],"a5":[1,2,"DASH+D1"],"a6":[1,3,"DASH+D1"],"a7":[1,4,"DASH+D1"],"a8":[2,2,"D1"],"a9":[2,3,"JUMP?+D1"]})),
"General Obi-Wan Kenobi|B": F("Form III Soresu",None,ML(5,6,"Lightsaber",[["1-2","CRIT"],["3","CRIT,CRIT"],["4+","CRIT,CRIT,CRIT"]]),"Clone Armor",[["1-2","BLOCK,BLOCK"],["3+","BLOCK,BLOCK,MOVE?"]],
 T(["a1"],{"a1":[1,0,"MOVE+D2"],"a2":[0,1,"?drop"],"a3":[0,2,"HEAL?+HEAL?"],"a4":[0,3,"JUMP?+D1"],"a5":[1,1,"DASH+D1"],"a6":[1,2,"HEAL?+HEAL?"],"a7":[1,3,"DASH+D1"],"a8":[2,2,"JUMP?+D1"],"a9":[2,3,"MOVE+D1"]})),
"501st Clone Troopers|A": LR(F("Advanced Combat Training",R(5,7,5,"DC-15A Blaster",[["1-2","CRIT"],["3+","CRIT,HIT"]]),ML(5,4,"Bash",[["1-2","HIT"],["3+","HIT,HIT"]]),"Phase II Clone Armor",[["1-2","BLOCK"],["3+","BLOCK,BLOCK"]],
 T(["a1"],{"a1":[0,0,"DASH+D1"],"a2":[0,1,"DASH+D1"],"a3":[0,2,"D1"],"a4":[0,3,"JUMP?"],"a5":[0,4,"D1"],"a6":[1,2,"MOVE+D1"]}))),
"501st Clone Troopers|B": F("Advanced Combat Training",R(5,7,5,"DC-15A Blaster",[["1-3","HIT"],["4+","CRIT"]]),ML(5,4,"Bash",[["1+","HIT"]]),"Phase II Clone Armor",[["1-2","BLOCK"],["3+","BLOCK,BLOCK"]],
 T(["a1"],{"a1":[1,0,"DASH+D1"],"a2":[1,1,"D1"],"a3":[1,2,"D1"],"a4":[1,3,"MOVE+D1"],"a5":[0,2,"DASH"],"a6":[0,3,"MOVE"]})),
"CC-7567 Captain Rex|A": F("Tactical Supremacy",R(5,7,5,"DC-17 Blaster Pistols",[["1-2","HIT,HIT"],["3-4","CRIT,CRIT"],["5+","CRIT,CRIT,HIT"]]),ML(7,5,"DC-17 Blaster Pistols",[["1-2","HIT,HIT"],["3-4","CRIT,CRIT"],["5+","CRIT,CRIT,HIT"]]),"Phase II Clone Armor",[["1-2","BLOCK"],["3+","BLOCK,BLOCK"]],
 T(["a1","a2"],{"a1":[0,0,"D2"],"a2":[2,0,"DASH+D1"],"a3":[0,1,"D1"],"a4":[0,2,"EXPOSE+D1"],"a5":[0,3,"DASH+D1"],"a6":[1,4,"MOVE+D1"],"a7":[2,1,"DASH+D1"],"a8":[2,2,"HEAL?+HEAL?"],"a9":[2,3,"DASH+D1"]})),
"General Anakin Skywalker|A": F("Form V Djem So",R(4,6,5,"Force Crush",[["1","CRIT"],["3","CRIT,DASH?"],["4+","CRIT,HIT,DASH?"]]),ML(8,5,"Lightsaber",[["1","CRIT"],["2-3","CRIT,CRIT"],["4+","CRIT,CRIT,CRIT"]]),"Defensive Form",[["1-2","BLOCK,o?>HIT"],["3+","BLOCK,BLOCK,o?>HIT"]],
 T(["a1"],{"a1":[1,0,"D2"],"a2":[1,1,"D1"],"a3":[1,2,"?drop+D2"],"a4":[0,3,"JUMP?+D1"],"a5":[1,4,"DASH+D1"],"a6":[1,5,"MOVE+D2"],"a7":[2,3,"DASH+D1"]})),
"General Anakin Skywalker|B": F("Form V Shien",None,ML(7,6,"Lightsaber",[["1","HIT"],["2-3","CRIT,HIT"],["4+","CRIT,CRIT,HIT"]]),"Defensive Form",[["1","BLOCK,o?>HIT"],["2-3","BLOCK,BLOCK,o?>HIT"],["4+","BLOCK,BLOCK,BLOCK,o?>HIT"]],
 T(["a1"],{"a1":[1,0,"DASH+D2"],"a2":[0,1,"JUMP?+D1"],"a3":[0,2,"HEAL?+D1"],"a4":[0,3,"HEAL?+HEAL?"],"a5":[0,4,"?drop"],"a6":[2,1,"DASH+D1"],"a7":[2,2,"DASH+D1"],"a8":[2,3,"MOVE+D2"],"a9":[2,4,"?weapon+D1"]})),
"Clan Kryze Mandalorians|A": F("Skirmish Tactics",R(4,6,5,"Westar-35 Blaster Pistols",[["1-2","HIT"],["3-4","CRIT,HIT"],["5+","CRIT,CRIT,HIT"]]),ML(5,4,"Gauntlet Vibroblade",[["1-2","HIT"],["3+","CRIT,CRIT"]]),"Beskar Armor",[["1","BLOCK"],["2+","BLOCK,BLOCK"]],
 T(["a1","a2"],{"a1":[0,0,"DASH+DASH+D1"],"a2":[2,0,"DASH+D1"],"a3":[1,1,"DASH+D1"],"a4":[0,2,"?weapon"],"a5":[2,2,"EXPOSE"],"a6":[1,3,"DASH+D1"],"a7":[1,4,"D1"]})),
})
