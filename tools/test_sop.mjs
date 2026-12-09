import fs from 'fs';
import {Policy} from '/home/claude/work/ui/engine/ai/policy.js';
import {newGame,startGame} from '/home/claude/work/ui/engine/game.js';
import * as OP from '/home/claude/work/ui/engine/ops.js';
import {addMomentum} from '/home/claude/work/ui/engine/meter.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:d.abilityImpl};};

const mkg=(seed,stage)=>{const g=startGame(newGame({mode:'keyops',op:'trigger',aggressor:0,seed,players:[{units:[mk(names[0]),mk(names[5])],force:3},{units:[mk(names[9]),mk(names[14])],force:3}],objectives:OP.opObjectives('trigger'),objectiveSets:[],terrain:[]}));g.op=g.op||OP.newOp('trigger',stage||1);g.op.stage=stage||1;return g;};
import {legalActions,apply} from '/home/claude/work/ui/engine/game.js';
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
// 2026: al elegir Unidad con la carta de Punto de fractura, ANTES de que se active, se ofrece Strength of Purpose (1 vez por turno)
let nsop=0,partidas=0;
for(let seed=1;seed<=25;seed++){const g=mkg(seed,1);partidas++;let step=0,actedThisTurn=0,lastTurn=-1,sopTurn=new Set();
 const rnd=(()=>{let s=seed*7919;return()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};})();
 while(g.winner==null&&g.phase!=='over'&&step++<1500&&g.pending!==undefined){
  const la=legalActions(g);if(!la.length)break;
  if(g.turn!==lastTurn){lastTurn=g.turn;actedThisTurn=0;}
  if(g.pending&&g.pending.type==='OPSOP'){nsop++;T(actedThisTurn===0,'2026 seed '+seed+': OPSOP aparece antes de cualquier acción de la Unidad (actions='+actedThisTurn+')');
    T(!sopTurn.has(g.turn),'2026 seed '+seed+': solo una vez por turno');sopTurn.add(g.turn);}
  const a=la[Math.floor(rnd()*la.length)];
  if(/^(MOVE_CHAR|ATTACK|ACTION|PICK_ACTION|TARGET_PICK)/.test(a.type)||a.type==='ACT')actedThisTurn++;
  try{apply(g,a);}catch(e){break;}}}
T(nsop>0,'se observó Strength of Purpose en alguna partida (n='+nsop+')');
console.log('sop',ok+' ok',f+' fallos',partidas+' partidas');process.exit(f?1:0);
