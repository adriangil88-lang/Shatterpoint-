import fs from 'fs';
import {Policy} from '../engine/ai/policy.js';
import {newGame} from '../engine/game.js';
import {playGame} from '../engine/ai/selfplay.js';
const D=JSON.parse(fs.readFileSync('ui/data/game_data.json'));
const names=Object.keys(D).filter(n=>D[n].role&&D[n].stances.length&&D[n].stanceData[D[n].stances[0]]);
const TERR=JSON.parse(fs.readFileSync('data/terrain_default.json'));
const N=+process.argv[2]||2000;
let s=7;const rng=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
const stancesOf=d=>{const o={};for(const nm of d.stances){const k=nm.split('|').pop();if(d.stanceData[nm]&&(d.stanceData[nm].melee||d.stanceData[nm].ranged))o[k]=d.stanceData[nm];/* posturas placeholder sin datos: no se ofrecen */}return o;};
const U=n=>{const d=D[n];const ss=stancesOf(d);const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:d.tags||[],role:d.role||null,abilityImpl:d.abilityImpl};};
import {randomTeam} from '../engine/squad.js';
const INFO={};for(const n of names){const d=D[n];INFO[n]={role:d.role,points:d.squad.points,kind:d.squad.kind,eras:d.squad.eras,unique:d.unique};}
let TEAMS=null;
const mk=seed=>{const T=TEAMS||[randomTeam(INFO,rng),randomTeam(INFO,rng)];
  const pl=T.map(t=>({units:t.flatMap((q,k)=>q.names.map(n=>({...U(n),squad:k}))),force:3}));
  return newGame({seed,players:pl,objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null},{id:'l',x:250,y:450,z:0,active:false,control:null},{id:'r',x:650,y:450,z:0,active:false,control:null}],objectiveSets:[['c'],['l','r'],['c']],terrain:TERR});};
const pol=fs.existsSync('ui/data/policy.json')?Policy.fromJSON(JSON.parse(fs.readFileSync('ui/data/policy.json'))):new Policy();
const ev=n=>{let w=0,l=0;for(let i=0;i<n;i++){const r=playGame({mk,policies:[pol,null],seed:900000+i,rng,learn:false});if(r.score>0)w++;else if(r.score<0)l++;}return w+'/'+l;};
console.log('antes',pol.games,ev(40));
const t0=Date.now();globalThis.__x=1;
for(let i=0;i<N;i++){const T0=pol.squads.choose(INFO,rng,[]),nm0=T0.flatMap(q=>q.names);const T1=pol.squads.choose(INFO,rng,nm0),nm1=T1.flatMap(q=>q.names);TEAMS=[T0,T1];const r=playGame({mk,policies:[pol,pol],seed:i+pol.games,rng});TEAMS=null;const res=r.score>0?1:r.score<0?0:0.5;pol.squads.observe(nm0,nm1,INFO,res);pol.squads.observe(nm1,nm0,INFO,1-res);if(i%500==499)console.log(i+1,Date.now()-t0,'ms',ev(40));}
fs.writeFileSync('ui/data/policy.json',JSON.stringify(pol.toJSON()));console.log('guardado',pol.games);
