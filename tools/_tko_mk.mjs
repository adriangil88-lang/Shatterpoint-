import fs from 'fs';
import {Policy} from '/home/claude/work/ui/engine/ai/policy.js';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const pol=Policy.fromJSON(JSON.parse(fs.readFileSync('/home/claude/work/ui/data/policy.json')));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,base:d.base||40,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:d.abilityImpl};};
const OBJ=[{id:'c',x:450,y:450,z:0,active:true,control:null},{id:'l',x:250,y:450,z:0,active:false,control:null},{id:'r',x:650,y:450,z:0,active:false,control:null}];
let tot={games:0,conf:0,win:0,stuck:0,rot:0};
for(let seed=1;seed<=60;seed++){
 let s=seed*7919;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};const pick=()=>names[Math.floor(rnd()*names.length)];
 const g=startGame(newGame({mode:'keyops',aggressor:seed%2,seed,players:[{units:[mk(pick()),mk(pick()),mk(pick())].filter((u,i,a)=>a.findIndex(x=>x.id===u.id)===i),force:3},{units:[mk(pick()),mk(pick())].filter((u,i,a)=>a.findIndex(x=>x.id===u.id)===i),force:3}],objectives:JSON.parse(JSON.stringify(OBJ)),objectiveSets:[['c'],['l','r'],['c']],terrain:[]}));
 let n=0;while(g.winner==null&&n++<6000){const la=legalActions(g);if(!la.length){tot.stuck++;console.log("STUCK",JSON.stringify(g.pending).slice(0,600),g.log.slice(-3).map(l=>l.text).join(" // "));break;}const p=g.pending.player;const rq=g.pending.sub&&g.pending.sub.request;const ch=pol.choose(g,la,p,{request:rq,char:rq&&rq.char},Math.random,true);apply(g,la[ch.idx]);}
 tot.games++;tot.react=(tot.react||0)+(JSON.stringify(g.log).match(/usa la reactiva/g)||[]).length;if(g.winner!==null)tot.win++;const t=JSON.stringify(g.log);tot.conf+=(t.match(/Countdown|Momentum/g)||[]).length;tot.rot+=(t.match(/Nueva confrontaci/g)||[]).length;}
console.log(tot);


