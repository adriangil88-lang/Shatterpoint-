import fs from 'fs';
import {Policy} from '/home/claude/work/ui/engine/ai/policy.js';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
import {randomTeam,validateTeam} from '/home/claude/work/ui/engine/squad.js';
globalThis.D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const pol=Policy.fromJSON(JSON.parse(fs.readFileSync('/home/claude/work/ui/data/policy.json')));
const src=fs.readFileSync('/home/claude/work/tools/_tko_mk.mjs','utf8').split('\n');eval(src.find(l=>l.startsWith('const mk=')).replace('const mk=','globalThis.mk='));
const info={};for(const[n,v] of Object.entries(D)){const d=v,sd=d.stanceData&&d.stances.length&&d.stanceData[d.stances[0]];if(!sd||!(sd.melee||sd.ranged)||!d.role)continue;info[n]={role:d.role,points:d.squad.points,kind:d.squad.kind,eras:d.squad.eras,unique:d.unique};}
let s=11;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
const OBJ=[{id:'c',x:450,y:450,z:0,active:true,control:null},{id:'l',x:250,y:450,z:0,active:false,control:null},{id:'r',x:650,y:450,z:0,active:false,control:null}];
const MAPS=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/maps/index.json')).filter(e=>e.terrain>0).map(e=>JSON.parse(fs.readFileSync('/home/claude/work/ui/data/maps/m'+String(e.id).padStart(3,'0')+'.json')).terrain);let tot={games:0,win:0,stuck:0,picks:0,units:0,bad:0};
for(const mode of [undefined])for(let seed=1;seed<=30;seed++){
 const T=[randomTeam(info,rnd),randomTeam(info,rnd)];if(!T[0]||!T[1]){tot.bad++;continue;}if(validateTeam(T[0],info).length)tot.bad++;
 const pl=T.map(t=>({units:t.flatMap((q,k)=>q.names.map(n=>({...mk(n),squad:k}))),force:3}));
 const g=startGame(newGame({mode,aggressor:seed%2,seed,players:pl,mission:'ss',terrain:MAPS[seed%MAPS.length]}));
 tot.units+=Object.keys(g.players[0].units).length;
 let n=0;while(g.winner==null&&n++<8000){const la=legalActions(g);if(!la.length){tot.stuck++;console.log('STUCK',JSON.stringify(g.pending).slice(0,300));break;}
  if(la[0].type==='DEPLOY_SQUAD')tot.picks++;
  const p=g.pending.player;const rq=g.pending.sub&&g.pending.sub.request;const ch=pol.choose(g,la,p,{request:rq,char:rq&&rq.char},Math.random,true);apply(g,la[ch.idx]);if(g.mission&&g.mission.conf>=1){const pr=(g.objectives||[]).filter(o=>o.priority);if(pr.length){tot.prioSeen=(tot.prioSeen||0)+1;if(pr.length>2||pr.some(o=>!g.objectives.find(x=>x.id===o.id)))tot.badPrio=(tot.badPrio||0)+1;}}}
 tot.games++;tot.ss=(tot.ss||0)+(g.log||[]).filter(l=>JSON.stringify(l).includes('hasta el final del Turno')).length;tot.ph=Math.max(tot.ph||0,g.mission?g.mission.conf:-1);if(g.winner!=null)tot.win++;}
console.log(tot);
