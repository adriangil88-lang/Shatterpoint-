// Ventajas con decisión opcional (superposición ADV_ASK): Stalwart y Fight to the Last
import fs from 'fs';
import {newGame,startGame,legalActions,apply} from '../ui/engine/game.js';
import {advTry} from '../ui/engine/advantage.js';
import {giveStatus,applyDamage} from '../ui/engine/effects.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const mk=(n,pos)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:pos.length,tags:d.tags||[],role:d.role,abilityImpl:d.abilityImpl||[],stances:ss,stance:ss[k0],positions:pos};};
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
const OBJ=[{id:'c',x:450,y:450,z:0,active:true,control:null}];
const mkGame=names=>startGame(newGame({seed:5,players:[{units:[mk('General Obi-Wan Kenobi',[{x:300,y:300}]),mk('Nossor Ri',[{x:350,y:300}]),mk('B2 Battle Droids',[{x:800,y:800}])],force:3},{units:[mk('B1 Battle Droids',[{x:450,y:480}])],force:3}],objectives:JSON.parse(JSON.stringify(OBJ)),objectiveSets:[['c']],terrain:[],adv:[{unit:'General Obi-Wan Kenobi',names},null]}));
// --- Stalwart
let g=mkGame(['Stalwart']);const V=g.players[0].units['General Obi-Wan Kenobi'],A=g.players[0].units['Nossor Ri'],Far=g.players[0].units['B2 Battle Droids'];
giveStatus(g,0,A.id,'PIN');T(!A.status.PIN&&g.advQ.length===1,'Stalwart: la condición queda en espera de decisión');
const pd0=g.pending;advTry(g);T(g.pending.type==='ADV_ASK'&&g.pending.player===0,'se abre la decisión ADV_ASK para el jugador de la Veterana');
T(legalActions(g).length===2&&legalActions(g).every(a=>a.type==='ADV_PICK'),'dos opciones: sí / no');
const d0=V.damage;apply(g,{type:'ADV_PICK',id:'yes'});
T(V.damage===d0+1&&!A.status.PIN,'sí: la Veterana sufre 1 de daño y la aliada NO gana la condición');T(g.pending===pd0||g.pending.type!=='ADV_ASK','se restaura el estado previo');
giveStatus(g,0,A.id,'EXPOSE');advTry(g);apply(g,{type:'ADV_PICK',id:'no'});T(A.status.EXPOSE===true&&V.damage===d0+1,'no: la aliada gana la condición y la Veterana no sufre daño');
giveStatus(g,0,Far.id,'PIN');T(Far.status.PIN===true&&!(g.advQ&&g.advQ.length),'fuera de G5: se aplica sin preguntar');
giveStatus(g,0,V.id,'PIN');T(V.status.PIN===true,'la propia Veterana no puede evitar su condición (es otra Unidad aliada)');
giveStatus(g,1,'B1 Battle Droids','PIN');T(g.players[1].units['B1 Battle Droids'].status.PIN===true,'Unidades enemigas: sin efecto');
// --- Fight to the Last
g=mkGame(['Fight to the Last']);const V2=g.players[0].units['General Obi-Wan Kenobi'],A2=g.players[0].units['Nossor Ri'];
A2.status.PIN=true;A2.status.EXPOSE=true;applyDamage(g,0,A2.id,A2.stamina);T(A2.wounded&&g.advQ.length===1,'FtL: al quedar Herida una aliada a G5 se abre decisión');advTry(g);
const o=legalActions(g);T(o.length===3&&o.some(a=>a.id==='yes:PIN')&&o.some(a=>a.id==='yes:EXPOSE')&&o.some(a=>a.id==='no'),'se elige qué condición quitar: '+o.map(a=>a.id));
apply(g,{type:'ADV_PICK',id:'yes:PIN'});
T(!A2.wounded&&A2.damage===0&&A2.injuries===1&&!A2.status.PIN&&A2.status.EXPOSE===true,'la aliada gana Lesión, pierde Herida, daño y UNA condición');T(V2.damage===2,'la Veterana sufre 2 de daño (tiene '+V2.damage+')');
// Veterana Herida: no se ofrece
g=mkGame(['Fight to the Last']);const V3=g.players[0].units['General Obi-Wan Kenobi'];V3.wounded=true;const A3=g.players[0].units['Nossor Ri'];applyDamage(g,0,A3.id,A3.stamina);T(!(g.advQ&&g.advQ.length),'FtL: si la Veterana está Herida no se ofrece');
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
