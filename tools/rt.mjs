// Utilidades comunes para los tests de reglas (tools/test_rules_*.mjs). Cada test llama R(id,cond,msg) con el id del registro (data/rules_ledger.json);
// al terminar, fin(archivo) escribe /tmp/ruleres/<archivo>.json con {ok:[ids],fail:[ids]}.
import fs from 'fs';
export const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
export {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
export const mk=(n,pos,over)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];
  return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:pos.length,tags:d.tags||[],role:d.role,abilityImpl:d.abilityImpl||[],stances:ss,stance:ss[k0],positions:pos,...(over||{})};};
export const OBJ=()=>[{id:'c',x:450,y:450,z:0,active:true,control:null},{id:'l',x:250,y:450,z:0,active:false,control:null},{id:'r',x:650,y:450,z:0,active:false,control:null}];
// partida clásica con dos equipos (listas de [nombre,[posiciones]]), terreno opcional
export function mkg({a=[['General Obi-Wan Kenobi',[{x:300,y:300}]],['Nossor Ri',[{x:350,y:300}]]],b=[['B1 Battle Droids',[{x:700,y:700}]],['B2 Battle Droids',[{x:750,y:700}]]],force=3,terrain=[],seed=5,extra={}}={}){
  return startGame(newGame({seed,players:[{units:a.map(u=>mk(u[0],u[1],u[2])),force},{units:b.map(u=>mk(u[0],u[1],u[2])),force}],objectives:OBJ(),objectiveSets:[['c']],terrain,...extra}));}
const ok=new Set(),bad=new Set();
export const R=(id,c,m)=>{if(c)ok.add(id);else{bad.add(id);console.log('FALLO',id,m||'');}};
export function fin(f){fs.mkdirSync('/tmp/ruleres',{recursive:true});const o={ok:[...ok].filter(i=>!bad.has(i)),fail:[...bad]};fs.writeFileSync('/tmp/ruleres/'+f+'.json',JSON.stringify(o));console.log(f+':',o.ok.length,'ok',o.fail.length,'fallos');process.exit(o.fail.length?1:0);}
export const act=(g,t,extra)=>{const la=legalActions(g);const a=la.find(x=>x.type===t&&(!extra||Object.entries(extra).every(([k,v])=>x[k]===v)));if(!a)throw new Error('no legal: '+t+' entre '+la.map(x=>x.type).join(','));apply(g,a);return a;};
