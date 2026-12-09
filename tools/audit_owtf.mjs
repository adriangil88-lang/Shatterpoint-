// Evalúa la IA autoaprendida en los tres niveles de la UI (Fácil=40% jugada aleatoria, Normal=muestreo de la política, Difícil=mejor jugada) contra el azar y entre sí.
import fs from 'fs';
import {Policy} from '../engine/ai/policy.js';
import {newGame} from '../engine/game.js';
import {playGame} from '../engine/ai/selfplay.js';
import {randomTeam} from '../engine/squad.js';
const D=JSON.parse(fs.readFileSync('ui/data/game_data.json'));
const names=Object.keys(D).filter(n=>D[n].role&&D[n].stances.length&&D[n].stanceData[D[n].stances[0]]);
const TERR=JSON.parse(fs.readFileSync('data/terrain_default.json'));
const N=+process.argv[2]||60;
let s=11;const rng=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
const stancesOf=d=>{const o={};for(const nm of d.stances){const k=nm.split('|').pop();if(d.stanceData[nm]&&(d.stanceData[nm].melee||d.stanceData[nm].ranged))o[k]=d.stanceData[nm];}return o;};
const src=fs.readFileSync('tools/train.mjs','utf8');
const U=n=>{const d=D[n];const ss=stancesOf(d);const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:d.tags||[],role:d.role,abilityImpl:d.abilityImpl||[]};};
const INFO={};for(const n of names){const d=D[n];INFO[n]={role:d.role,points:d.squad.points,kind:d.squad.kind,eras:d.squad.eras,unique:d.unique};}
let TEAMS=null;
const OBJ=()=>[{id:'c',x:450,y:450,z:0,active:true,control:null},{id:'l',x:250,y:450,z:0,active:false,control:null},{id:'r',x:650,y:450,z:0,active:false,control:null}];
const OWT=true;const mk=seed=>{const T=TEAMS;const pl=T.map(t=>({units:t.flatMap((q,k)=>q.names.map(n=>({...U(n),squad:k}))),force:3}));const rs=Math.floor(rng()*6),RES=['Compassion','Control','Calm','Passion','Malice','Hate'];const mkc=i=>{const r=RES[(rs+i*3)%6];return{side:['Compassion','Control','Calm'].includes(r)?'light':'dark',resonance:r,code:true};};return newGame({seed,players:pl,objectives:OBJ(),objectiveSets:[['c']],terrain:TERR,owtf:[mkc(0),mkc(1)]});};
const base=Policy.fromJSON(JSON.parse(fs.readFileSync('ui/data/policy.json')));
const level=(lv)=>{const P=Policy.fromJSON(JSON.parse(fs.readFileSync('ui/data/policy.json')));const ch=P.choose.bind(P);
  P.choose=(g,acts,p,ctx,r,learn)=>{if(lv==='easy'&&acts.length>1&&Math.random()<0.4)return{idx:Math.floor(Math.random()*acts.length),record:null};
    if(lv==='hard'){return{idx:P.best(g,acts,p,ctx).idx,record:null};}return ch(g,acts,p,ctx,r,false);};return P;};
const match=(A,B,n)=>{let w=0,l=0,d=0;for(let i=0;i<n;i++){const T0=randomTeam(INFO,rng),T1=randomTeam(INFO,rng);TEAMS=i%2?[T1,T0]:[T0,T1];const pol=i%2?[B,A]:[A,B];const r=playGame({mk,policies:pol,seed:700000+i,rng,learn:false});const sc=i%2?-r.score:r.score;if(sc>0)w++;else if(sc<0)l++;else d++;}return `${w}V/${l}D/${d}E`;};
const L={easy:level('easy'),normal:level('normal'),hard:level('hard')};
console.log('OWTF (resonancias + código) · partidas',N);for(const k of ['easy','normal','hard'])console.log(k,'vs azar:',match(L[k],null,N));console.log('hard vs easy:',match(L.hard,L.easy,N));
