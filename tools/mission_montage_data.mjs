import {MISSIONS} from '/home/claude/work/ui/engine/missions.js';
const out={};for(const [id,M] of Object.entries(MISSIONS))out[id]={pos:M.pos,phases:M.phases.map(ph=>ph.map(c=>({name:c.name,img:c.img||null,maps:c.maps.map(m=>({active:m.active,icons:m.icons||null}))})))};
console.log(JSON.stringify(out));
