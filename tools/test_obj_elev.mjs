import fs from 'fs';
import {newGame} from '/home/claude/work/ui/engine/game.js';
import {MISSIONS} from '/home/claude/work/ui/engine/missions.js';
import * as G from '/home/claude/work/ui/engine/geometry.js';
let ok=0,f=0,over=0;const T=(c,m)=>{if(!c){f++;if(f<6)console.log('FALLO',m);}else ok++;};
const mk=(i)=>({id:'u'+i,name:'U'+i,stamina:6,stances:{a:{melee:{atk:2,def:2}}},stance:{melee:{atk:2,def:2}},role:'Primary',chars:1});
for(const file of fs.readdirSync('/home/claude/work/data/maps').filter(x=>x.endsWith('.json'))){const m=JSON.parse(fs.readFileSync('/home/claude/work/data/maps/'+file));
 for(const id of Object.keys(MISSIONS)){const g=newGame({mode:'standard',seed:1,mission:id,terrain:m.terrain||[],players:[{units:[mk(1)],force:3},{units:[mk(2)],force:3}]});
  for(const o of g.objectives){const z=G.groundZ({x:o.x,y:o.y,r:0},m.terrain||[]);if(z>0)over++;T(Math.abs((o.z||0)-z)<1e-9,file+' '+id+' '+o.id+' z='+o.z+' esperado '+z);}}}
console.log(ok+' ok',f+' fallos','(objetivos sobre terreno:',over+')');process.exit(f?1:0);
