import fs from 'fs';
import {Policy} from '/home/claude/work/ui/engine/ai/policy.js';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
import {MISSIONS} from '/home/claude/work/ui/engine/missions.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const pol=Policy.fromJSON(JSON.parse(fs.readFileSync('/home/claude/work/ui/data/policy.json')));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:d.abilityImpl};};
let f=0,ok=0,maps=0,closes=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
for(const mission of Object.keys(MISSIONS))for(let seed=1;seed<=12;seed++){
 const g=startGame(newGame({mission,seed,aggressor:0,players:[{units:[mk(names[0]),mk(names[5])],force:3},{units:[mk(names[9]),mk(names[14])],force:3}],objectives:[],terrain:[]}));
 let n=0,last=[0,0],lastConf=g.mission?g.mission.conf:0;
 while(g.winner==null&&n++<6000){const la=legalActions(g);if(!la.length)break;
  const pd=g.pending;
  if(pd&&pd.type==='MAP_CHOICE'&&g.mission.conf>0&&g.justClosed){g.justClosed=false;maps++;const loser=1-g.lastWinner;T(pd.player===loser,'423/931 elige el mapa el jugador que perdió la Pugna (elige '+pd.player+', ganó '+g.lastWinner+')');}
  const p=pd.player;const rq=pd.sub&&pd.sub.request;const ch=pol.choose(g,la,p,{request:rq,char:rq&&rq.char},Math.random,true);
  const before=[g.meter.claimed[0],g.meter.claimed[1]];apply(g,la[ch.idx]);
  for(const q of [0,1])if(g.meter.claimed[q]>before[q]&&g.winner==null){closes++;g.lastWinner=q;g.justClosed=true;
    T(g.meter.conf===0&&g.meter.dom[0].join()==='8'&&g.meter.dom[1].join()==='-8','421 Medidor reiniciado tras ganar la Pugna');
    T(g.objectives.every(o=>o.control==null),'421 se retiran todas las fichas de Control');
    T(g.mission.conf===lastConf+1,'se roba la siguiente Carta de Confrontación');lastConf=g.mission.conf;}}}
console.log(ok+' ok',f+' fallos','(cierres',closes,'elecciones de mapa tras Pugna',maps+')');process.exit(f?1:0);
