// Ventaja «Deft»: gate previo a tiradas de misión (Slicing Spikes, Heightened Security, Blast Doors)
import {readFileSync} from 'fs';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
import * as OP from '/home/claude/work/ui/engine/ops.js';
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
const {missionRollN,deftGate}=OP;
T(typeof missionRollN==='function'&&typeof deftGate==='function','exports');
import {deftAdj} from '/home/claude/work/ui/engine/advantage.js';
const g={turn:3,deftSel:{k:'3:0',d:1},log:[]};T(deftAdj(g,0,3)===4&&!g.deftSel,'+1 dado');
g.deftSel={k:'3:0',d:-1};T(deftAdj(g,0,1)===1,'mínimo 1');
g.deftSel={k:'2:0',d:1};T(deftAdj(g,0,3)===3,'clave de otro turno no aplica');
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
