// Ventaja «Covert Operations» (DOC18): personajes no Primarios de la escuadra a G3 (no G1) del primer personaje de la Unidad Primaria
import fs from 'fs';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
import * as Geo from '/home/claude/work/ui/engine/geometry.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const mk=(n,role,squad)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:1,tags:d.tags||[],role,squad,abilityImpl:d.abilityImpl||[],stances:ss,stance:ss[k0]};};
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
const run=(names)=>{
 const g=startGame(newGame({mode:'standard',seed:7,players:[{units:[mk('General Obi-Wan Kenobi','Primary',0),mk('Nossor Ri','Secondary',0),mk('B2 Battle Droids','Supporting',0)],force:3},{units:[mk('B1 Battle Droids','Primary',0)],force:3}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']],adv:[{unit:'Nossor Ri',names},null]}));
 let n=0,res=null;
 while(g.pending&&g.pending.type==='DEPLOY'&&n++<200){const la=legalActions(g);if(!la.length)break;const pd=g.pending;
  if(pd.phase==='primary'||pd.phase==='side'||pd.phase==='pick'||pd.phase==='stance'){apply(g,la[0]);continue;}
  const c=g.chars[pd.queue[0]],U=g.players[c.owner].units[c.unit];
  if(c.owner===0&&U.role!=='Primary'&&pd.anchor){const an=g.chars[pd.anchor];const ds=la.filter(a=>a.type==='DEPLOY').map(a=>Geo.gap({x:a.x,y:a.y,r:c.r},an));res=Math.max(res||0,...ds);}
  apply(g,la[0]);}
 return res;};
const r0=run([]),r1=run(['Covert Operations']);
T(r0!==null&&r0<=Geo.rangeMM(1)+1,'sin Ventaja: a G1 como máximo ('+(r0&&r0.toFixed(1))+' mm; G1='+Geo.rangeMM(1).toFixed(1)+')');
T(r1!==null&&r1>Geo.rangeMM(1)+5&&r1<=Geo.rangeMM(3)+1,'con Covert Operations: hasta G3 ('+(r1&&r1.toFixed(1))+' mm; G3='+Geo.rangeMM(3).toFixed(1)+')');
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
