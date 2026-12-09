// FAQ 15: Obi-Wan «Patience» pone su carta en reserva; se revela Nossor Ri y usa «Opportunistic Usurper»:
// la carta de Obi-Wan va arriba/abajo del mazo y Nossor Ri se ACTIVA (sólo una carta de Orden puede ponerse en reserva por Turno)
import fs from 'fs';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,tags:d.tags||[],role:d.role,abilityImpl:d.abilityImpl||[],stances:ss,stance:ss[k0],squad:d.squad};};
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
const OBJ=[{id:'c',x:450,y:450,z:0,active:true,control:null}];
const g=startGame(newGame({seed:3,players:[{units:[mk('General Obi-Wan Kenobi'),mk('Nossor Ri'),mk('B1 Battle Droids')],force:3},{units:[mk('B2 Battle Droids')],force:3}],objectives:JSON.parse(JSON.stringify(OBJ)),objectiveSets:[['c']],terrain:[]}));
const P=g.players[0];const U=n=>Object.values(P.units).filter(u=>u.name===n);
const obi=U('General Obi-Wan Kenobi')[0],nos=U('Nossor Ri'),other=U('B1 Battle Droids')[0];
P.deck=P.deck.filter(c=>c.kind==='unit'&&c.unit!==obi.id&&c.unit!==nos[0].id&&c.unit!==other.id);
P.deck.unshift({kind:'unit',unit:nos[0].id}); // la siguiente carta será Nossor Ri
P.reserve={kind:'unit',unit:other.id};P.revealed={kind:'unit',unit:obi.id};P.reservedThisTurn=false;
g.active=0;g.pending={type:'REVEALED_UNIT',player:0,unit:obi.id};g.phase='revealed';
// 1) Patience: la carta en reserva sube/baja y la de Obi-Wan pasa a reserva (cuenta como la carta puesta en reserva este Turno)
console.log('deck antes',P.deck.map(c=>c.unit).join());apply(g,legalActions(g).find(a=>a.type==='SUBMERGE_BOTTOM'));console.log('tras Patience',P.reservedThisTurn,g.pending&&g.pending.type);
T(P.reserve&&P.reserve.unit===obi.id,'Obi-Wan en reserva');
let gd=0;while(g.pending&&g.pending.type!=='REVEALED_UNIT'&&gd++<20){const x=legalActions(g);const sk=x.find(a=>/SKIP|NO|DECLINE|PASS/.test(a.type))||x[0];apply(g,sk);} // efectos opcionales de Patience al ponerse en reservaT(P.reservedThisTurn===true,'se registra que ya se puso una carta en reserva este Turno');
console.log('pend',JSON.stringify(g.pending).slice(0,150),g.phase);T(g.pending.type==='REVEALED_UNIT'&&g.pending.unit===nos[0].id,'se revela la carta de Nossor Ri');
const la=legalActions(g);T(!la.some(a=>a.type==='PUT_IN_RESERVE'),'no se puede poner Nossor Ri en reserva por la vía normal (ya hay una puesta este Turno)');
T(la.some(a=>a.type==='SUBMERGE_BOTTOM'),'Opportunistic Usurper disponible con la carta de Obi-Wan en reserva');
// 2) Opportunistic Usurper: Obi-Wan al fondo del mazo; Nossor Ri se activa
const n0=P.deck.length;apply(g,legalActions(g).find(a=>a.type==='SUBMERGE_BOTTOM'));
T(P.deck.at(-1)&&P.deck.at(-1).unit===obi.id&&P.deck.length===n0+1,'la carta de Obi-Wan va abajo del Mazo de Órdenes');
T(P.reserve===null,'no queda ninguna carta en reserva (sólo 1 por Turno)');
T(g.pending&&g.pending.type==='ACTIVATION'&&g.pending.unit===nos[0].id,'Nossor Ri se activa: '+(g.pending&&g.pending.type+' '+g.pending.unit));
console.log(g.log.slice(-6).map(l=>l.text).join(' // ').slice(0,900));console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
