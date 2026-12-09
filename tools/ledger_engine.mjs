import fs from 'fs';
import {Policy} from '/home/claude/work/ui/engine/ai/policy.js';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const pol=Policy.fromJSON(JSON.parse(fs.readFileSync('/home/claude/work/ui/data/policy.json')));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:d.abilityImpl};};
const OBJ=[{id:'c',x:450,y:450,z:0,active:true,control:null},{id:'l',x:250,y:450,z:0,active:false,control:null},{id:'r',x:650,y:450,z:0,active:false,control:null}];
const K=+process.argv[2]||12,only=process.argv[3];const res={};let crashes=0;
for(const T of names){ if(only&&T!==only)continue;
 const ab=D[T].abilityImpl;const seen=new Set(),nm=Object.fromEntries(ab.map(a=>[a.name.toLowerCase(),a.id]));
 for(let seed=1;seed<=K;seed++){
  try{
  const other=names.filter(n=>n!==T)[seed%20];
  const g=startGame(newGame({seed:seed*31+7,players:[{units:[mk(T),mk(other)],force:3},{units:[mk(names[seed%names.length]),mk(names[(seed+7)%names.length])].filter((u,i,a)=>a.findIndex(x=>x.id===u.id)===i&&u.id!==T&&u.id!==other),force:3}],objectives:JSON.parse(JSON.stringify(OBJ)),objectiveSets:[['c']],terrain:[]}));
  let n=0,ll=0;while(g.winner==null&&n++<1500){const la=legalActions(g);if(!la.length)break;
   for(const a of la)if(a.id!=null&&(a.type==='USE_ABILITY'||a.type==='REACT_USE'||a.type==='TACTIC'))seen.add(a.id);
   for(;ll<g.log.length;ll++){const t=(g.log[ll].text||'').toLowerCase();for(const k in nm)if(t.includes(k))seen.add(nm[k]);}
   const p=g.pending.player;const rq=g.pending.sub&&g.pending.sub.request;const ch=pol.choose(g,la,p,{request:rq,char:rq&&rq.char},Math.random,true);apply(g,la[ch.idx]);}
  }catch(e){crashes++;}
 }
 res[T]=ab.map(a=>({id:a.id,name:a.name,kind:a.kind,ok:seen.has(a.id)}));
}
fs.writeFileSync('/tmp/ledger_engine.json',JSON.stringify(res));
let t=0,o=0;for(const T in res)for(const a of res[T]){t++;if(a.ok)o++}
console.log('habilidades',t,'ejercitadas',o,(100*o/t).toFixed(1)+'%','crashes',crashes);
