import fs from 'fs';
import {Policy} from '/home/claude/work/ui/engine/ai/policy.js';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const pol=Policy.fromJSON(JSON.parse(fs.readFileSync('/home/claude/work/ui/data/policy.json')));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:d.abilityImpl};};
const OBJ=[{id:'c',x:450,y:450,z:0,active:true,control:null},{id:'l',x:250,y:450,z:0,active:false,control:null},{id:'r',x:650,y:450,z:0,active:false,control:null}];


const T=process.argv[2];let found=0;
for(let seed=1;seed<=300&&!found;seed++){
 const others=names.filter(n=>n!==T);
 const g=startGame(newGame({seed,players:[{units:[mk(T),mk(others[seed%20])],force:3},{units:[mk(others[(seed+9)%20])],force:3}].map(p=>p),objectives:JSON.parse(JSON.stringify(OBJ)),objectiveSets:[['c']],terrain:[]}));
 let n=0;while(g.winner==null&&n++<3000&&!found){const la=legalActions(g);if(!la.length)break;
  const pr=g.players[g.pending.player];
  const u=g.pending.type==='REVEALED_UNIT'&&pr.revealed&&pr.revealed.unit===T?la.find(a=>a.type==='PUT_IN_RESERVE'):null;
  if(u){found=1;const pl=g.pending.player,f0=g.players[pl].force.cur;apply(g,u);console.log('fuerza',f0,'->',g.players[pl].force.cur);console.log(g.log.slice(-2).map(l=>l.text).join(' // '));break;}
  const p=g.pending.player;const rq=g.pending.sub&&g.pending.sub.request;const ch=pol.choose(g,la,p,{request:rq,char:rq&&rq.char},Math.random,true);apply(g,la[ch.idx]);}}
console.log('found',found);
