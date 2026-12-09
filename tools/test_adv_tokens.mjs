import fs from 'fs';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
import * as Geo from '/home/claude/work/ui/engine/geometry.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const mk=(n,role,squad)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:1,tags:d.tags||[],role,squad,abilityImpl:d.abilityImpl||[],stances:ss,stance:ss[k0]};};
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
const run=(names)=>{
 const g=startGame(newGame({mode:'standard',seed:7,players:[{units:[mk('General Obi-Wan Kenobi','Primary',0),mk('Nossor Ri','Secondary',0)],force:3},{units:[mk('B1 Battle Droids','Primary',0)],force:3}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']],adv:[{unit:'Nossor Ri',names},null]}));
 let n=0;
 while(g.pending&&g.pending.type==='DEPLOY'&&n++<200){const la=legalActions(g);if(!la.length)break;apply(g,la[0]);}
 let m=0;const seen=[];
 while(g.pending&&g.pending.type==='EFFECT_OPT'&&m++<10){const la=legalActions(g);seen.push(g.pending.queue[0].kind+':'+la.length);if(!la.length)break;apply(g,la[0]);}
 return {g,seen,n,m};};
let r=run(['Fortified Position']);
T((r.g.advTokens||[]).length===1&&r.g.advTokens[0].kind==='fort','Fortified: 1 ficha ('+JSON.stringify(r.seen)+')');
r=run(['Escape Lines']);
T((r.g.advTokens||[]).length===2&&r.g.access.filter(a=>a.esc).length===2,'Escape: 2 fichas emparejadas '+JSON.stringify(r.seen));
if(r.g.advTokens.length===2){const [a,b]=r.g.advTokens;T(Math.hypot(a.x-b.x,a.y-b.y)<=Geo.rangeMM(5)+1e-6,'a G5 entre sí');T(a.pair===b.pair,'mismo par');}
{const {accessDests}=await import('/home/claude/work/ui/engine/actions.js');
 const g=r.g,[a,b]=g.advTokens;const en=Object.values(g.chars).find(c=>c.owner===1);en.x=a.x+en.r+5;en.y=a.y;en.z=a.z;
 const dd=accessDests(g,en);T(dd.length>0&&dd.every(d=>d.point===b.id),'enemigo cerca de Escape Line tiene destino en la gemela ('+dd.length+')');
 const al=Object.values(g.chars).find(c=>c.owner===0);al.x=a.x+al.r+5;al.y=a.y;al.z=a.z;T(accessDests(g,al).length>0,'aliado también puede usarla');}
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
