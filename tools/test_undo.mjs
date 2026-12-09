// structuredClone del estado para Deshacer / Repetir turno rival: debe ser determinista (mismos resultados tras clonar) y rápido.
import fs from 'fs';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
import {stable} from '/home/claude/work/ui/engine/net/hash.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const names=Object.keys(D).filter(n=>D[n].role&&D[n].stances.length&&D[n].stanceData[D[n].stances[0]]);
const stancesOf=d=>{const o={};for(const nm of d.stances){const k=nm.split('|').pop();if(d.stanceData[nm]&&(d.stanceData[nm].melee||d.stanceData[nm].ranged))o[k]=d.stanceData[nm];}return o;};
const U=n=>{const d=D[n];const ss=stancesOf(d);const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:d.tags||[],role:d.role,abilityImpl:d.abilityImpl||[]};};
let bad=0,n=0;
const mkG=seed=>{const T=k=>[0,1,2].map(j=>U(names[(seed*(5+k*3)+j*11)%names.length]));return startGame(newGame({seed,players:[{units:T(0),force:3},{units:T(1),force:3}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']],terrain:[]}));};
// Deshacer/Repetir reconstruyen el estado reproduciendo las acciones guardadas desde la semilla: debe dar EXACTAMENTE el mismo estado y el mismo rngState.
for(let seed=1;seed<=5;seed++){const g=mkG(seed),acts=[],snaps=[];let k=0;
 while(g.winner==null&&k++<900){const la=legalActions(g);if(!la.length)break;const a=la[(k*13+seed)%la.length];if(k%61===0)snaps.push([acts.length,stable(g),g.rngState]);acts.push(JSON.parse(JSON.stringify(a)));apply(g,a);}
 for(const [i,h,r] of snaps){const gg=mkG(seed);for(let j=0;j<i;j++)apply(gg,acts[j]);n++;if(stable(gg)!==h||gg.rngState!==r){bad++;console.log('DIVERGE seed',seed,'k',i);}}}
console.log('reconstrucciones',n,'divergencias',bad);process.exit(bad?1:0);
