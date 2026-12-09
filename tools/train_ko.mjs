// Autoaprendizaje KO: dos políticas (Agresor / Centinela) que se entrenan jugando entre sí en las 3 operaciones.
import fs from 'fs';
import {Policy} from '/home/claude/work/ui/engine/ai/policy.js';
import * as FKO from '/home/claude/work/ui/engine/ai/features_ko.js';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
import * as OP from '/home/claude/work/ui/engine/ops.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const N=+process.argv[2]||150,MAXS=+process.argv[3]||2500;
let s0=11;const rng=()=>{s0=(s0*1664525+1013904223)>>>0;return s0/4294967296;};
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:d.abilityImpl};};
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mkGame=(opn,seed)=>{const ag=seed%2;const mkT=k=>[0,1,2].map(j=>mk(names[(seed*(3+k*8)+j*7+k)%names.length]));const Ta=mkT(0),Tb=mkT(1);const teams=ag===0?[Ta,Tb]:[Tb,Ta];
  return startGame(newGame({mode:'keyops',op:opn,aggressor:ag,seed,players:[{units:teams[0],force:3},{units:teams[1],force:3}],objectives:OP.opObjectives(opn),objectiveSets:[],terrain:[],adv:[null,null]}));};
const filled=g=>{const o=g.op||{};let n=0;if(o.chain)n+=o.chain.filter(c=>c.filled).length;if(o.code)for(const row of o.code)n+=row.filter(c=>c.filled).length;return n;};
// progreso desde el punto de vista del Agresor (+ bueno para él)
const prog=g=>{const ag=g.aggressor;let v=0;for(const o of g.objectives||[]){if(o.control===ag)v+=0.15;else if(o.control===1-ag)v-=0.15;}v+=0.12*filled(g)+0.3*((g.op&&g.op.stage)||0)+0.1*((g.op&&g.op.core)||0)+0.05*((g.op&&g.op.code)?g.op.code.reduce((s,r)=>s+r.filter(c=>c.filled).length,0):0);{const ob=g.objectives||[];if(g.op&&g.op.id==='extract')v+=0.3*(ob.filter(o=>o.kind==='clamp').length-ob.filter(o=>o.kind==='clamp'&&o.active).length);const ag0=ob.find(o=>o.id==='agent'),sh=g.op&&g.op.ship?ob.find(o=>o.id===g.op.ship):null;if(ag0&&sh)v+=0.8*(1-Math.hypot(ag0.x-sh.x,ag0.y-sh.y)/900);if(ag0&&!sh){const cl=ob.filter(o=>o.kind==='clamp'&&o.active);if(cl.length)v+=0.5*(1-Math.min(...cl.map(o=>Math.hypot(ag0.x-o.x,ag0.y-o.y)))/900);}}v+=0.005*(g.turn||0)*0;
  if(g.op&&g.op.id==='jailbreak'){const fd=g.op.fieldDmg||{};v+=0.03*Object.values(fd).reduce((s,x)=>s+x,0);if(g.op.stage===1)v-=0.25*Object.values(g.players[ag].units).filter(u=>u.captured).length;}
  const dm=p=>Object.values(g.players[p].units).reduce((s,u)=>s+u.damage*0.02+(u.wounded?0.3:0)+u.injuries*0.3,0);return v+dm(1-ag)-dm(ag);};
function play(opn,seed,pols,learn){const g=mkGame(opn,seed),ag=g.aggressor;const rec=[[],[]],rew=[[],[]];let n=0;
  while(g.winner==null&&n++<MAXS){const la=legalActions(g);if(!la.length)break;const pd=g.pending,p=pd.player,role=p===ag?0:1,pol=pols[role];const pr0=prog(g);let a;
    if(!pol)a=la[Math.floor(rng()*la.length)];else{const rq=pd.sub&&pd.sub.request;const ch=learn?pol.choose(g,la,p,{request:rq,char:rq&&rq.char},rng,true):pol.best(g,la,p,{request:rq,char:rq&&rq.char});a=la[ch.idx];if(ch.record){rec[role].push(ch.record);rew[role].push(0);}}
    apply(g,a);if(learn){const d=prog(g)-pr0;for(const r of [0,1])if(rew[r].length&&pols[r])rew[r][rew[r].length-1]+=(r===0?d:-d)*0.5;}}
  const w=g.winner,sc=w==null?Math.max(-0.5,Math.min(0.5,prog(g)*0.1)):(w===ag?1:-1);
  if(learn)for(const r of [0,1]){if(!rec[r].length||!pols[r])continue;const R=r===0?sc:-sc;rew[r][rew[r].length-1]+=R;const G=[];let acc=0;for(let t=rew[r].length-1;t>=0;t--){acc=rew[r][t]+0.995*acc;G[t]=acc;}pols[r].update(rec[r],G);}
  return w==null?'none':w===ag?'agr':'sen';}
let PA=new Policy(FKO),PS=new Policy(FKO);
try{const J=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/policy_ko.json'));PA=Policy.fromJSON(J.aggressor,FKO);PS=Policy.fromJSON(J.sentinel,FKO);}catch(e){}
const OPS=['trigger','extract','jailbreak'];const TRAIN_OPS=(process.env.TRAIN_OPS||'trigger,extract,jailbreak').split(',');
const ev=(A,S,tag,n=30)=>{const r={};for(const o of OPS){r[o]={agr:0,sen:0,none:0};for(let i=0;i<n;i++)r[o][play(o,9000+i,[A,S],false)]++;}console.log(tag,JSON.stringify(r));};
ev(null,null,'azar vs azar');ev(PA,PS,'antes');
const t0=Date.now();for(let i=0;i<N;i++){play(TRAIN_OPS[i%TRAIN_OPS.length],100+i,[PA,PS],true);if(i%30===29){fs.writeFileSync('/home/claude/work/ui/data/policy_ko.json',JSON.stringify({aggressor:PA.toJSON(),sentinel:PS.toJSON()}));}}
fs.writeFileSync('/home/claude/work/ui/data/policy_ko.json',JSON.stringify({aggressor:PA.toJSON(),sentinel:PS.toJSON()}));
console.log('entrenadas',N,'partidas en',Math.round((Date.now()-t0)/1000),'s');ev(PA,PS,'después');ev(PA,null,'agresor IA vs azar');ev(null,PS,'azar vs centinela IA');
