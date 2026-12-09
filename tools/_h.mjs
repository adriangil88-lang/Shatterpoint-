// Autoaprendizaje KO: dos políticas (Agresor / Centinela) que se entrenan jugando entre sí en las 3 operaciones.
import fs from 'fs';
import {Policy} from '/home/claude/work/ui/engine/ai/policy.js';
import {featuresOf,TYPES} from '/home/claude/work/ui/engine/ai/features.js';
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
const prog=g=>{const ag=g.aggressor;let v=0;for(const o of g.objectives||[]){if(o.control===ag)v+=0.15;else if(o.control===1-ag)v-=0.15;}v+=0.12*filled(g)+0.3*((g.op&&g.op.stage)||0);v+=0.005*(g.turn||0)*0;
  const dm=p=>Object.values(g.players[p].units).reduce((s,u)=>s+u.damage*0.02+(u.wounded?0.3:0)+u.injuries*0.3,0);return v+dm(1-ag)-dm(ag);};
function play(opn,seed,pols,learn){const g=mkGame(opn,seed),ag=g.aggressor;const rec=[[],[]],rew=[[],[]];let n=0;
  while(g.winner==null&&n++<MAXS){const la=legalActions(g);if(!la.length)break;const pd=g.pending,p=pd.player,role=p===ag?0:1,pol=pols[role];const pr0=prog(g);let a;
    if(!pol)a=la[Math.floor(rng()*la.length)];else{const rq=pd.sub&&pd.sub.request;const ch=pol.choose(g,la,p,{request:rq,char:rq&&rq.char},rng,learn);a=la[ch.idx];if(ch.record){rec[role].push(ch.record);rew[role].push(0);}}
    apply(g,a);if(learn){const d=prog(g)-pr0;for(const r of [0,1])if(rew[r].length&&pols[r])rew[r][rew[r].length-1]+=(r===0?d:-d)*0.5;}}
  const w=g.winner,sc=w==null?Math.max(-0.5,Math.min(0.5,prog(g)*0.1)):(w===ag?1:-1);
  if(learn)for(const r of [0,1]){if(!rec[r].length||!pols[r])continue;const R=r===0?sc:-sc;rew[r][rew[r].length-1]+=R;const G=[];let acc=0;for(let t=rew[r].length-1;t>=0;t--){acc=rew[r][t]+0.995*acc;G[t]=acc;}pols[r].update(rec[r],G);}
  return w==null?'none':w===ag?'agr':'sen';}

const o=TYPES.length;
// agente heurístico: prefiere acercarse a objetivos / atacar; el resto al azar
const heur=(g,la,p,ag)=>{const rq=g.pending.sub&&g.pending.sub.request;let best=null,bs=-1e9;for(const a of la){const f=featuresOf(g,a,p,{request:rq,char:rq&&rq.char});let sc=rng()*0.05;
  if(a.type==='MOVE_CHAR'||a.type==='PERSONAL_MOVE')sc+=3*f[o+1]+2*f[o+2]+(p===ag?0.5:0)*f[o];
  if(a.type==='ATTACK')sc+=1+f[o+3];if(a.type==='END_ACTIVATION'||a.type==='SKIP_CHAR')sc-=0.5;if(/^OPCORE_ATTACK|OPAGENT_MOVE|OPDASH_MOVE/.test(a.type))sc+=2;
  if(sc>bs){bs=sc;best=a;}}return best;};
const OPS=['trigger','extract','jailbreak'];
import * as FKO from '/home/claude/work/ui/engine/ai/features_ko.js';
const J=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/policy_ko.json'));const LA=Policy.fromJSON(J.aggressor,FKO);
const MODE=process.argv[4]||'heur';
for(const opn of OPS){const res={agr:0,sen:0,none:0};const prog=[];
 for(let i=0;i<30;i++){const g=mkGame(opn,9000+i),ag=g.aggressor;let n=0,mx=0,oc=0,core=0,ctl=0;while(g.winner==null&&n++<MAXS){const la=legalActions(g);if(!la.length)break;const p=g.pending.player;{let a;if(p!==ag)a=la[Math.floor(rng()*la.length)];else if(MODE==='heur')a=heur(g,la,p,ag);else if(MODE==='learn'){const rq=g.pending.sub&&g.pending.sub.request;a=la[LA.best(g,la,p,{request:rq,char:rq&&rq.char}).idx];}else a=la[Math.floor(rng()*la.length)];apply(g,a);}mx=Math.max(mx,filled(g)+10*((g.op&&g.op.stage)||0));if(g.pending&&g.pending.type==='OPCORE')oc++;core=Math.max(core,(g.op&&g.op.core)||0);ctl=Math.max(ctl,(g.objectives||[]).filter(x=>x.control===ag).length);}
  res[g.winner==null?'none':g.winner===ag?'agr':'sen']++;prog.push(core+10*((g.op&&g.op.stage)||0)+filled(g));}
 console.log(MODE,opn,JSON.stringify(res),'progreso medio',(prog.reduce((a,b)=>a+b,0)/prog.length).toFixed(1));}
