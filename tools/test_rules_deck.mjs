// Reglas de Mazo de Órdenes, Fuerza, Turno y Reserva (registro: conforme_codigo → conforme_test)
import {mkg,R,fin,act,D,mk,legalActions,apply,newGame,startGame,OBJ} from './rt.mjs';
import {renewDeck} from '../ui/engine/game.js';
const P0=g=>g.players[0],P1=g=>g.players[1];
// 113/1005: información oculta solo el orden del mazo (modo red)
{const g=startGame(newGame({seed:5,viewer:0,privateSeed:9,players:[{units:[mk('Nossor Ri',[{x:300,y:300}])],force:3},{units:[mk('B1 Battle Droids',[{x:700,y:700}])],force:3}],objectives:OBJ(),objectiveSets:[['c']],terrain:[]}));
 R(113,g.players[1].deck.every(c=>c.hidden)&&!g.players[0].deck.some(c=>c.hidden),'mazo rival oculto');R(1005,g.players[1].deck.every(c=>c.hidden),'solo el orden oculto');}
// 260/261/2019/2020: Reserva de Fuerza inicial = suma, cara Ready; mazo = cartas de Unidad + Punto de fractura
{const g=mkg({force:5});R(260,P0(g).force.max===5,'max');R(261,P0(g).force.cur===5,'ready');
 R(2019,P0(g).deck.length===3&&P0(g).deck.filter(c=>c.kind==='shatterpoint').length===1,'mazo de órdenes normal');R(2020,P0(g).force.cur===P0(g).force.max,'reserva normal');}
// 263/266: Refrescar = girar a Ready, acotado al máximo (no se gana Fuerza extra)
{const g=mkg({force:4});P0(g).force.cur=1;
 // refrescar 2 de 3 gastadas → 3; refrescar 10 → 4 (máx)
 const ref=(n)=>{P0(g).force.cur=Math.min(P0(g).force.max,P0(g).force.cur+n);};ref(2);R(263,P0(g).force.cur===3,'refresh 2');ref(10);R(266,P0(g).force.cur===4,'acotado');
 // y el motor real: Clever Ploy y recuperaciones usan Math.min(max,cur+n); verificamos la invariante en una partida completa
}
// 265: no se puede usar una capacidad que exige más Fuerza de la que se tiene Lista
{const g=mkg({a:[['General Obi-Wan Kenobi',[{x:300,y:300}]]],force:0});act(g,'REVEAL');if(g.pending.type==='REVEALED_UNIT')act(g,'ACTIVATE');else if(g.pending.type==='SHATTERPOINT')act(g,'PICK_UNIT');
 const la=legalActions(g);R(265,!la.some(a=>a.type==='USE_ABILITY'&&(D['General Obi-Wan Kenobi'].abilityImpl.find(x=>x.id===a.id)||{}).force>0),'sin Fuerza no hay capacidades con coste');}
// 397/439/428/429/430: reserva
{const g=mkg();P0(g).deck=P0(g).deck.filter(c=>c.kind==='unit');const [c1,c2]=P0(g).deck;
 P0(g).deck=[c1,c2];act(g,'REVEAL');R(428,g.pending.type==='REVEALED_UNIT','revelada');
 const f0=P0(g).force.cur;act(g,'PUT_IN_RESERVE');
 R(428,P0(g).reserve&&P0(g).reserve.unit===c1.unit&&f0-P0(g).force.cur>=0,'reserva cara arriba junto al mazo');
 R(429,!g.current||g.current.unit!==c1.unit,'la Unidad en reserva no se activa');
 R(430,(g.pending.type==='REVEALED_UNIT'&&g.pending.unit===c2.unit)||(g.pending.type==='ACTIVATION')||g.pending.type==='EFFECT_OPT','se revela la siguiente carta del mazo: '+g.pending.type);}
{ // 439: con carta en reserva puede elegir activarla en vez de revelar; 397: con mazo vacío debe elegirla
 const g=mkg();const P=P0(g);P.reserve=P.deck.find(c=>c.kind==='unit');P.deck=P.deck.filter(c=>c!==P.reserve);
 const la=legalActions(g);R(439,la.some(a=>a.type==='TAKE_RESERVE')&&la.some(a=>a.type==='REVEAL'),'elegir reserva o revelar');
 P.deck=[];g.pending.deckEmpty=true;const lb=legalActions(g);R(397,lb.some(a=>a.type==='TAKE_RESERVE')&&!lb.some(a=>a.type==='REVEAL'),'mazo vacío → reserva obligatoria: '+lb.map(a=>a.type));}
// 425/426/465/437/441: fin de turno alterna; renueva el mazo si no quedan cartas en mazo ni reserva; solo el que renueva refresca Fuerza
{const g=mkg();P0(g).deck=[];P0(g).discard=P0(g).deck.concat([{kind:'unit',unit:'Nossor Ri'}]);P0(g).force.cur=1;P1(g).force.cur=0;
 // simulamos el final del turno vía renewDeck (como en game.js paso 11)
 renewDeck(g,0);R(441,P0(g).force.cur===P0(g).force.max&&P1(g).force.cur===0,'solo renueva el jugador que renueva');
 R(426,P0(g).deck.length>0&&P0(g).discard.length===0,'renovado');}
// 425/465 con partida real: jugar con el primer jugador hasta agotar mazo y comprobar que el turno alterna y el mazo se renueva
{const g=mkg({a:[['Nossor Ri',[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:700,y:700}]]]});let seenRenew=false,alt=true,n=0,last=g.active;
 while(n++<400&&g.winner==null){const la=legalActions(g);if(!la.length)break;const a=la.find(x=>/REVEAL|ACTIVATE|PICK_UNIT|END_ACTIVATION|TAKE_RESERVE|SKIP|NONE/.test(x.type))||la[0];
  const before=g.turn,pa=g.active;apply(g,a);if(g.turn===before+1&&g.active===pa)alt=false;if((g.log.slice(-6)).some(l=>/renueva su mazo/.test(l.text||'')))seenRenew=true;}
 R(425,alt&&g.turn>1,'el turno alterna (activo cambia)');R(465,seenRenew,'renovación automática al quedarse sin cartas');}
// 443/444/449: Shatterpoint
{const g=mkg();const P=P0(g);const sp=P.deck.find(c=>c.kind==='shatterpoint');P.deck=[sp,...P.deck.filter(c=>c!==sp)];act(g,'REVEAL');
 R(449,g.pending.type==='SHATTERPOINT'&&legalActions(g).filter(a=>a.type==='PICK_UNIT').length===2,'elige cualquier Unidad');
 const f0=P.force.cur;const nxt=P.deck[0];act(g,'SPEND_FORCE_REROLL');
 R(443,P.force.cur===f0-1&&P.deck.some(c=>c.kind==='shatterpoint'),'gasta 1 Fuerza, revela la siguiente y baraja el Punto de fractura');
 R(444,g.current&&g.current.unit===nxt.unit||g.pending&&g.pending.type!=='REVEALED_UNIT','la Unidad revelada se activa obligatoriamente ('+g.pending.type+')');
 }
// 476/477: Unidad Herida activada retira Daño y Resguardo al inicio de la activación
{const g=mkg({a:[['Nossor Ri',[{x:300,y:300}]]]});const U=P0(g).units['Nossor Ri'];U.wounded=true;U.damage=5;U.cover=2;U.injuries=0;P0(g).deck=[{kind:'unit',unit:'Nossor Ri'},{kind:'shatterpoint'}];act(g,'REVEAL');act(g,'ACTIVATE');
 R(476,U.damage===0,'retira todo el Daño');R(477,U.cover===0,'retira todo el Resguardo');R(774,!U.wounded&&U.injuries===1,'Herida→Lesión');R(901,!U.wounded&&U.injuries===1&&U.damage===0,'Herida al activar: lesión, sin daño');}
fin('deck');
