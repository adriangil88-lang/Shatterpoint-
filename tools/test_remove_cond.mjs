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
 const g=startGame(newGame({seed,players:[{units:[mk(T),mk(others[seed%20]),mk(others[(seed+3)%20])].filter((u,i,a)=>a.findIndex(x=>x.id===u.id)===i),force:3},{units:[mk(others[(seed+9)%20])],force:3}],objectives:JSON.parse(JSON.stringify(OBJ)),objectiveSets:[['c']],terrain:[]}));
 let n=0;while(g.winner==null&&n++<3000&&!found){
  if(g.deployed&&g.pending&&g.pending.type!=='EFFECT_OPT')for(const u of Object.values(g.players[0].units))if(u.id!==T)u.status.STRAIN=true;
  const la=legalActions(g);if(!la.length)break;
  if(g.pending.type==='EFFECT_OPT'&&g.pending.queue[0].kind==='remove_cond'){found=1;console.log('seed',seed,'acciones',la.map(a=>a.type+(a.status||'')).join('|'));apply(g,la.find(a=>a.type==='EFFECT_USE'));const q=g.pending&&g.pending.queue&&g.pending.queue[0];console.log(g.log.slice(-3).map(l=>l.text).join(' // ').slice(0,500));break;}
  const p=g.pending.player;const rq=g.pending.sub&&g.pending.sub.request;const ch=pol.choose(g,la,p,{request:rq,char:rq&&rq.char},Math.random,true);apply(g,la[ch.idx]);}}
console.log('found',found);
