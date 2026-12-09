import fs from 'fs';
import {validateSquad,validateTeam,randomTeam} from '/home/claude/work/ui/engine/squad.js';
const info=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const sq=JSON.parse(fs.readFileSync('/home/claude/work/data/unit_squad.json'));
const I={};for(const n in info)I[n]={role:info[n].role,unique:info[n].unique,...(sq[n]||{})};
let r=0x1234;const rnd=()=>{r=(r*1103515245+12345)&0x7fffffff;return r/0x7fffffff};
let ok=0,bad=0;
for(let i=0;i<300;i++){const t=randomTeam(I,rnd);if(!t)continue;const e=validateTeam(t,I);if(e.length){bad++;console.log('equipo aleatorio inválido',e[0])}else ok++;
 // mutaciones: repetir unidad, cambiar rol, quitar unidad
 const q=t[0];const m1=validateSquad([q.names[0],q.names[0],q.names[2]],I,q.era);if(!m1.length){bad++;console.log('dup no detectado')}
 const m2=validateSquad([q.names[1],q.names[0],q.names[2]],I,q.era);if(!m2.length){bad++;console.log('rol no detectado')}
 const m3=validateSquad(q.names.slice(0,2),I,q.era);if(!m3.length){bad++;console.log('2 unidades no detectado')}
 const m4=validateTeam([q,q],I);if(!m4.length){bad++;console.log('equipo repetido no detectado')}
}
console.log('equipos válidos',ok,'fallos',bad);process.exit(bad?1:0);
