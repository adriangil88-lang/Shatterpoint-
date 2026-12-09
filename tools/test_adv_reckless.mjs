// Reckless en habilidades reactivas/postcombate (fpay) y Stalwart caducado
import fs from 'fs';
import {newGame,startGame,legalActions,apply} from '../ui/engine/game.js';
import {fpay} from '../ui/engine/fpay.js';
import {advTry} from '../ui/engine/advantage.js';
import {giveStatus} from '../ui/engine/effects.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const mk=(n,pos)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:pos.length,tags:d.tags||[],role:d.role,abilityImpl:d.abilityImpl||[],stances:ss,stance:ss[k0],positions:pos};};
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
const OBJ=[{id:'c',x:450,y:450,z:0,active:true,control:null}];
const mkGame=(adv)=>startGame(newGame({seed:5,mode:'keyops',op:'trigger',aggressor:0,players:[{units:[mk('General Obi-Wan Kenobi',[{x:300,y:300}]),mk('Nossor Ri',[{x:350,y:300}])],force:4},{units:[mk('B1 Battle Droids',[{x:700,y:700}])],force:3}],objectives:OBJ,objectiveSets:[],terrain:[],adv:[adv,null]}));
let g=mkGame({unit:'General Obi-Wan Kenobi',names:['Reckless']});
const P=g.players[0],U=P.units['General Obi-Wan Kenobi'];
if(!g.meter||!g.meter.ko){console.log('sin KO meter: test omitido');process.exit(0);}
const f0=P.force.cur;fpay(g,P,U,2);T(P.force.cur===f0-2&&g.advQ&&g.advQ.length===1,'Reckless: se paga la Fuerza y se abre decisión');advTry(g);
T(g.pending.type==='ADV_ASK'&&legalActions(g).length===2,'ventana ADV_ASK con 2 opciones');
apply(g,{type:'ADV_PICK',id:'yes'});T(P.force.cur===f0,'sí: se recupera la Fuerza (Momentum en su lugar)');
fpay(g,P,U,2);advTry(g);apply(g,{type:'ADV_PICK',id:'no'});T(P.force.cur===f0-2,'no: la Fuerza queda gastada');
P.force.cur=0;fpay(g,P,U,2);T(P.force.cur===0&&!(g.advQ&&g.advQ.length>1),'sin Fuerza: Momentum sin preguntar');
const Q=P.units['Nossor Ri'];const fq=P.force.cur=3;fpay(g,P,Q,1);T(P.force.cur===2&&!(g.advQ&&g.advQ.length),'otra Unidad sin Reckless: paga Fuerza normal');
// Stalwart caducado: la Veterana queda Herida antes de decidir → la condición se aplica
g=mkGame({unit:'General Obi-Wan Kenobi',names:['Stalwart']});const V=g.players[0].units['General Obi-Wan Kenobi'],A=g.players[0].units['Nossor Ri'];
giveStatus(g,0,A.id,'PIN');T(!A.status.PIN&&g.advQ.length===1,'Stalwart en espera');V.wounded=true;advTry(g);T(A.status.PIN===true,'Veterana Herida: la condición se aplica');
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
