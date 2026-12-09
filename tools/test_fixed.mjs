import fs from 'fs';
import {Policy} from '/home/claude/work/ui/engine/ai/policy.js';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const pol=Policy.fromJSON(JSON.parse(fs.readFileSync('/home/claude/work/ui/data/policy.json')));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:d.abilityImpl};};
const OBJ=[{id:'c',x:450,y:450,z:0,active:true,control:null},{id:'l',x:250,y:450,z:0,active:false,control:null},{id:'r',x:650,y:450,z:0,active:false,control:null}];


const T=process.argv[2];const NAME=process.argv[3];let found=0,wins=0;
for(let seed=1;seed<=400&&!found;seed++){
 const other=names.filter(n=>n!==T)[seed%20];
 const g=startGame(newGame({seed,players:[{units:[mk(T),mk(other)],force:3},{units:[mk(names[seed%names.length]),mk(names[(seed+7)%names.length])].filter((u,i,a)=>a.findIndex(x=>x.id===u.id)===i&&u.id!==T&&u.id!==other),force:3}],objectives:JSON.parse(JSON.stringify(OBJ)),objectiveSets:[['c']],terrain:[]}));
 let n=0;while(g.winner==null&&n++<3000){const la=legalActions(g);if(!la.length)break;
  const pm=la.filter(a=>(process.argv[4]!=='fixed'&&a.type==='PERSONAL_MOVE'&&a.char)||(process.argv[4]==='fixed'&&a.type==='ATTACK'&&g.pending.sub&&g.pending.sub.fixedAtk));
  if(pm.length&&(process.argv[4]==='fixed'||JSON.stringify(g.log.slice(-6)).includes(NAME))){found=1;console.log(JSON.stringify(g.pending.sub).slice(0,300));console.log('seed',seed,'opciones',pm.length,'fixed',g.pending.sub&&g.pending.sub.fixedAtk,'ref',JSON.stringify(g.pending.sub.ref));apply(g,pm[0]);console.log(g.log.slice(-3).map(l=>l.text).join(' // ').slice(0,400));break;}
  const p=g.pending.player;const rq=g.pending.sub&&g.pending.sub.request;const ch=pol.choose(g,la,p,{request:rq,char:rq&&rq.char},Math.random,true);apply(g,la[ch.idx]);}}
console.log('found',found);
