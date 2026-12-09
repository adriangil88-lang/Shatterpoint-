import sys;sys.path.insert(0,"tools")
from stances_add import *
add({
"T series|B": {"stance":None,"placeholder":True,"_nota":"imagen B = Dark Rage de Lord Maul (relleno del mod)"},
"Trench|B": {"stance":None,"placeholder":True,"_nota":"imagen B = Dark Rage de Lord Maul (relleno del mod)"},
"HL-87, Assassin Droids|A": F("Elimination Protocols",R(5,6,4,"Blaster Rifle",[["1-3","HIT,HIT"],["4+","CRIT"]]),ML(6,5,"Electrostaff",[["1-2","HIT,HIT"],["3","CRIT"],["4+","CRIT,HIT"]]),"Durasteel Plate",[["1-3","BLOCK,o?>BLOCK,HIT?"],["4+","BLOCK,BLOCK,o?>BLOCK,HIT?"]],
 T(["a1","a2"],{"a1":[0,0,"DASH"],"a2":[0,1,"DASH+D1"],"a3":[1,2,"MOVE+D2"],"a4":[1,3,"D1"],"a5":[2,0,"HEAL?+D1"],"a6":[2,1,"EXPOSE"]})),
})
