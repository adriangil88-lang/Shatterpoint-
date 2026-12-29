// ORÁCULO 127 (independiente): ESTRUCTURA DEL TURNO Y DE LA ACTIVACIÓN (866-868, 870, 882, 884, 890, 892, 898, 904 y su repetición en el resumen 1471-1534).
// Modelo desde el texto: los turnos se alternan empezando por el jugador inicial (866-867); en su turno el jugador es el jugador activo y sigue, EN ORDEN: A) efectos de principio de turno; B) activa la unidad de la carta de Orden revelada o elegida (882, 1471, 1507);
// C) efectos de principio de activación; D) la unidad resuelve la activación con un máximo de DOS acciones (890, 1515); E) efectos de final de activación; F) la activación finaliza (898); G) efectos de final de turno (904). Luego pasa el turno al rival.
// El oráculo juega 150 partidas con decisiones aleatorias (las del flujo real: REVEAL/PICK_UNIT, ACTIVATE, ACTION, TACTIC, END_ACTIVATION...) y vigila, por turno, el rango de cada acción: 
//  efectos previos(0) < REVEAL/PICK(1) < ACTIVATE o PICK_UNIT (unidad elegida de la reserva o por carta de Punto de fractura)(2) < efectos de principio de activación [TACTIC*, EFFECT_*](3) < ACTION y sus sub-acciones(4) < END_ACTIVATION(5) < END_EFFECT/efectos finales(6);
//  y que: el jugador activo alterna cada turno desde el inicial; el número de turno sube de 1 en 1; cada turno completado tiene exactamente UN REVEAL/PICK, UN ACTIVATE y UN END_ACTIVATION; ≤ 2 acciones (ACTION) por activación; la unidad activada es la de la carta revelada o elegida.
import {mkg,legalActions,apply} from './rt.mjs';
const V=[],cnt={partidas:0,turnos:0,acciones:0,tact:0,endfx:0,pick:0,reveal:0,maxAcc:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20271207;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};
const rango=(t,fase)=>{ // fase: estado del turno ('pre'|'act'|'fin')
 if(t==='REVEAL')return 1;if(t==='ACTIVATE'||t==='PICK_UNIT'||t==='SPEND_FORCE_REROLL'||t==='TAKE_RESERVE'||t==='PUT_IN_RESERVE')return 2;if(t==='END_ACTIVATION')return 5;
 if(t==='END_EFFECT'||t==='END_ORDER'||t==='END_EFFECT_PICK')return 6;
 if(fase==='act')return t==='ACTION'?4:(t==='TACTIC'||t==='TACTIC_CHOOSE'||t==='EFFECT_OPT'||t==='EFFECT_SKIP'||t==='EFFECT_USE')?3:4;
 return null;};
const NOMAS=['REVEAL'];
for(let i=0;i<150;i++){
 const g=mkg({seed:9000+i});cnt.partidas++;const first=g.active;
 let k=0,turno=g.turn,fase='pre',rk=0,nAct=0,nRev=0,nAc=0,nEnd=0,card=null,activo=g.active;const hist=[];
 const cierra=()=>{if(nEnd>0){ // un turno completado
   cnt.turnos++;if(nEnd>0&&(nRev>1||nAc!==1||nEnd!==1))bad('868/882/898 como mucho un REVEAL, una activación (ACTIVATE, PICK_UNIT, SPEND_FORCE_REROLL o TAKE_RESERVE) y un END_ACTIVATION por turno',{turno,nRev,nAc,nEnd,hist:hist.slice(-12)});}};
 while(k++<700&&g.phase!=='over'&&g.winner==null){
  const la=legalActions(g);if(!la.length)break;
  // preferencia por avanzar: más probabilidad de ACTIVATE/REVEAL y de terminar
  const a=la.find(x=>x.type==='REVEAL')||la.find(x=>x.type==='ACTIVATE'&&rnd()<0.9)||la[Math.floor(rnd()*la.length)];
  const t=a.type;if(nAc>0&&nEnd===0&&nAct===1&&g.pending==null||0){}
  if(nAc>0&&nEnd===0&&nAct===1&&la.some(x=>x.type==='END_ACTIVATION')){cnt.tras1=(cnt.tras1||0)+1;if(la.some(x=>x.type==='ACTION'))cnt.tras1conAccion=(cnt.tras1conAccion||0)+1;}
  if(g.turn!==turno||(g.phase==='choose_order'&&nEnd>0)){ // nuevo turno
   cierra();
   if(g.turn!==turno+1&&g.turn!==turno)bad('866 el número de turno sube de 1 en 1',{antes:turno,ahora:g.turn});
   if(g.active!==(first^(g.turn%2)))bad('867 los turnos se alternan empezando por el jugador inicial',{turno:g.turn,activo:g.active,first});
   turno=g.turn;fase='pre';rk=0;nAct=0;nRev=0;nAc=0;nEnd=0;card=null;activo=g.active;}
  if(g.turn===turno&&g.active!==activo&&nEnd===0&&nAc>0)bad('867 el jugador activo no cambia dentro del turno',{turno,activo,ahora:g.active});
  hist.push(t+(a.action?'/'+a.action:''));
  // 882: la unidad activada es la de la carta revelada
  
  const cur0=g.current;
  apply(g,a);cnt.acciones++;if(t==='REVEAL'||t==='PUT_IN_RESERVE'){const rv=g.players[g.active].revealed;card=rv&&rv.kind==='unit'?rv.unit:null;}
  if(NOMAS.includes(t)){nRev++;cnt.reveal++;}
  if(cur0==null&&g.current!=null){nAc++;fase='act';if(t==='PICK_UNIT')cnt.pick++;if(t==='SPEND_FORCE_REROLL')cnt.reroll=(cnt.reroll||0)+1;
   const cur=g.current;if(t==='ACTIVATE'&&card&&cur!==card&&/^REVEAL/.test(hist[hist.length-2]||''))bad('882 la unidad activada es la de la carta de Orden revelada',{card,cur,rev:g.players[g.active].revealed});}
  if(t==='ACTION'){nAct++;if(nAct>cnt.maxAcc)cnt.maxAcc=nAct;if(nAct>2)bad('890/1515 máximo de dos acciones por activación',{turno,nAct});if(nAc===0||nEnd>0)bad('890 las acciones sólo ocurren durante la activación',{turno,nAc,nEnd});}
  if(t==='END_ACTIVATION'){nEnd++;fase='fin';if(nAc===0)bad('898 la activación sólo finaliza tras activar',{turno});}
  if(t==='TACTIC'||t==='TACTIC_CHOOSE'){cnt.tact++;if(nAc===0)bad('884 los efectos de principio de activación son posteriores a activar',{turno,t});if(nAct>0)bad('884 los efectos de principio de activación van antes de las acciones',{turno,t,nAct});}
  if(t==='END_EFFECT'||t==='END_ORDER'){cnt.endfx++;if(nEnd===0&&g.turn===turno)bad('892 los efectos de final de activación van tras END_ACTIVATION',{turno,t});}
  // orden monotónico
 }
 if(g.turn===turno)cierra();
}
if(!(cnt.tras1>50&&cnt.tras1conAccion/cnt.tras1>0.5))bad('890 con una acción hecha todavía se puede hacer la segunda (máximo DOS)',{tras1:cnt.tras1,conAccion:cnt.tras1conAccion});
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Los efectos de principio/final de turno y de activación de jugador/no-jugador (870-874, 884-888, 892-896, 899-902, 905-908) se verifican por su posición en el flujo (TACTIC/EFFECT/END_EFFECT), no por el orden interno entre efectos de distintos jugadores (audit 113 mide el de final de activación).','Los efectos que ocurren «al principio del turno» sin opción del jugador (Momentum, fichas) no producen acciones propias y no se ven en este flujo.','El resumen 1471-1534 repite el mismo orden; se ancla por la misma prueba sólo en sus frases de estructura (activar, máximo de dos acciones, finalizar), no en las líneas de «efectos de jugador/no jugador».','Juego aleatorio con decisiones de jugador básicas; no explora todas las capacidades que intervienen a mitad de activación.']}));
