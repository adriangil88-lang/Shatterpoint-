// Operator al convertir el Noise al terminar la Etapa I de Jail Break!
import fs from 'fs';
import {newGame,startGame,legalActions,apply} from '../engine/game.js';
import * as OP from '../engine/ops.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const mk=(n,pos)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:pos.length,tags:d.tags||[],role:d.role,abilityImpl:d.abilityImpl||[],stances:ss,stance:ss[k0],positions:pos,};};
const ns=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const T=(a)=>[0,1,2].map(j=>mk(ns[(a+j*7)%ns.length],[{x:100+j*60,y:100}]));
let ok=0,bad=0;const t=(c,m)=>{if(c)ok++;else{bad++;console.log('FALLO',m);}};
const A=T(3),B=T(40);
const g=startGame(newGame({mode:'keyops',op:'jailbreak',aggressor:0,seed:5,players:[{units:A,force:3},{units:B,force:3}],objectives:OP.opObjectives('jailbreak'),objectiveSets:[],terrain:[],adv:[null,{unit:B[0].id,names:['Operator']}]}));
for(const u of Object.values(g.players[0].units))u.captured=false;
g.op.stage=1;g.op.noise=['HIT','XP'];g.pending=null;
const r=OP.opTurnEnd(g,0);
t(r===true&&g.pending&&g.pending.then==='operator'&&g.pending.player===1,'Operator se ofrece al terminar la Etapa');
t(g.op.noise.length===0&&g.op.opCand&&g.op.opCand.length===3,'3 fichas candidatas (2 Noise + 1 extra)');
console.log(ok,'ok',bad,'fallos');
