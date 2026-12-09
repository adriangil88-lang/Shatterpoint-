// Regla 326: el Primer Jugador elige el Set de Misión entre los de los strike teams (DEPLOY_MSET)
import fs from 'fs';
import {newGame,startGame,legalActions,apply} from '../engine/game.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const TERR=JSON.parse(fs.readFileSync('/home/claude/work/data/terrain_default.json'));
const stancesOf=d=>{const o={};for(const nm of d.stances){const k=nm.split('|').pop();if(d.stanceData[nm]&&(d.stanceData[nm].melee||d.stanceData[nm].ranged))o[k]=d.stanceData[nm];}return o;};
const UU=(n,sq)=>{const d=D[n],ss=stancesOf(d),k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:d.tags||[],role:d.role,abilityImpl:d.abilityImpl||[],squad:sq};};
const names=Object.keys(D).filter(n=>D[n].role&&Object.keys(stancesOf(D[n])).length);
let ok=0,bad=0;const t=(c,m)=>{if(c)ok++;else{bad++;console.log('FALLO',m);}};
const OBJ=()=>[{id:'c',x:450,y:450,z:0,active:true,control:null}];
const mk=(sets,seed)=>startGame(newGame({seed,players:[{units:[UU(names[1],0),UU(names[5],0)],force:3},{units:[UU(names[9],0),UU(names[13],0)],force:3}],objectives:OBJ(),objectiveSets:[['c']],terrain:TERR,mission:sets[0],missionSets:sets}));
{const g=mk(['ss','fc'],11);const la=legalActions(g);
 t(g.pending.type==='DEPLOY'&&g.pending.phase==='mset'&&la.length===2&&la.every(a=>a.type==='DEPLOY_MSET'),'el Primer Jugador elige entre 2 sets distintos');
 t(la.every(a=>g.pending.player===g.first),'decide el Primer Jugador');
 const fc=la.find(a=>a.id==='fc');apply(g,fc);
 t(g.mission.id===(g.mission.id)&&/First Contact/i.test(g.mission.name)&&g.pending.phase==='side','set elegido aplicado y se pasa a elegir lado');}
{const g=mk(['sp','sp'],12);t(g.pending.phase==='side'&&g.mission.id,'mismo set en ambos equipos: no hay elección');}
console.log(ok,'ok',bad,'fallos');
