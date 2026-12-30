// ORÁCULO 151 (independiente): CIERRE DE LÍMITES — todo lo que antes quedaba «sin datos / descriptivo» se comprueba aquí (guardas de datos + estructura de misiones + victoria de misión).
// A) 267-269: Set de Misión = carta de Misión + TODAS sus cartas de Confrontación; la misión se compone de varias confrontaciones. Estructura de cada set del motor: nombre, posiciones de objetivos, ≥3 fases (se pueden reclamar a lo sumo 3 confrontaciones antes de que alguien llegue a 2), cada carta con nombre, ≥1 mapa y mapas con objetivos activos que existen en el mapa de la misión.
// B) 272: la meta es ganar confrontaciones para completar la misión: con victorias forzadas [0,0] [1,1] [0,1,0] [1,0,1] en cada set, la partida sigue tras la 1ª reclamada (avanza una carta) y termina exactamente cuando un jugador reclama la 2ª, ganando él.
// C) Guardas de datos (los «no hay datos» de 870-874, 904-908, 873/887/895/901, 1210, 1218, 1225, 429, 424): si los datos cambian y aparece un caso, esta prueba FALLA y obliga a escribir su comprobación.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
import {MISSIONS} from '../ui/engine/missions.js';
const V=[],cnt={sets:0,cartas:0,partidas:0,fase1:0,fin:0,guardas:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
// ---- A ----
const ids=Object.keys(MISSIONS);if(ids.length<5)bad('267 hay 5 sets de misión',{ids});
for(const id of ids){const M=MISSIONS[id];cnt.sets++;
 if(!M.name||!M.pos||!Object.keys(M.pos).length)bad('267-268 el set tiene carta de Misión (nombre y fichas de Objetivo)',{id});
 if(!Array.isArray(M.phases)||M.phases.length<3)bad('269 la misión se compone de varias confrontaciones (≥3 fases)',{id,n:(M.phases||[]).length});
 for(const [pi,ph] of (M.phases||[]).entries()){if(!ph.length)bad('268 cada fase tiene cartas de Confrontación',{id,pi});
  for(const c of ph){cnt.cartas++;if(!c.name||!c.maps||!c.maps.length)bad('268 cada carta de Confrontación tiene nombre y mapa',{id,pi,c:c.name});
   for(const m of c.maps||[]){if(!m.active||!m.active.length||m.active.some(o=>!(o in M.pos)))bad('268 los objetivos activos de cada mapa existen en el set',{id,pi,card:c.name,active:m.active});}}}}
// ---- B ----
const secuencias=[[0,0],[1,1],[0,1,0],[1,0,1]];
for(const id of ids.filter(i=>MISSIONS[i]))for(const seq of secuencias)for(const sd of [1,2]){
 let g;try{g=mkg({seed:5100+sd,extra:{mission:id}});}catch(e){bad('272 se puede crear la partida de cada set',{id,e:String(e).slice(0,80)});continue;}
 if(!g.mission){bad('272 la partida lleva la misión del set',{id});continue;}
 cnt.partidas++;let ganado=[0,0],cut=false;
 for(let r=0;r<seq.length&&!cut;r++){
  const w=seq[r];const prevOver=g.winner!=null;if(prevOver)break;
  const c0=g.mission.conf;g.pendingWin=w;
  {let q=0;while(q++<40&&g.pending&&g.pending.type==='MAP_CHOICE'){const la=legalActions(g);apply(g,la.find(x=>x.type==='MAP_PICK')||la[0]);}}
  {const P=g.players[g.active],u=Object.values(P.units).find(x=>!x.defeated);P.deck=[{kind:'unit',unit:u.id},{kind:'shatterpoint'}];}
  {const la=legalActions(g);if(la.some(x=>x.type==='REVEAL'))act(g,'REVEAL');}skipFx(g);{const la=legalActions(g);if(la.some(x=>x.type==='ACTIVATE'))act(g,'ACTIVATE');}skipFx(g);
  const claimed0=g.meter.claimed[w];let k=0;
  while(g.winner==null&&k++<80&&g.meter.claimed[w]===claimed0){const la=legalActions(g);if(!la.length)break;
   if(g.pending&&g.pending.type==='MAP_CHOICE'){apply(g,la.find(x=>x.type==='MAP_PICK')||la[0]);continue;}
   apply(g,la.find(x=>x.type==='END_ACTIVATION')||la.find(x=>/SKIP|PASS/.test(x.type))||la[0]);skipFx(g);}
  if(g.meter.claimed[w]!==claimed0+1&&g.winner==null){bad('272 al ganar una confrontación se reclama',{id,seq,r});cut=true;continue;}
  ganado[w]++;
  if(ganado[w]<2){ // la misión no ha terminado
   if(g.winner!=null||g.phase==='over')bad('272 la partida NO termina con una sola confrontación ganada',{id,seq,r,winner:g.winner});
   else if(g.mission.conf!==c0+1)bad('269 al reclamar una confrontación se pasa a la siguiente carta de Confrontación',{id,seq,c0,conf:g.mission.conf});
   else cnt.fase1++;}
  else{ // 2ª reclamada: misión completada por w
   if(g.winner!==w||g.phase!=='over')bad('272 quien gana 2 confrontaciones completa la misión y gana la partida',{id,seq,r,winner:g.winner,phase:g.phase});else cnt.fin++;cut=true;}
 }
}
// ---- C ----
const G=(c,ok,o)=>{cnt.guardas++;if(!ok)bad('guarda de datos: '+c,o);};
let nTurnTr=0,nQuitaDados=0,nAtkTarg=0,nUfuera=0,nTfuera=0,nRnum=0,nRfalse=0;const rfalse=[];
for(const n in D)for(const a of D[n].abilityImpl||[]){const tr=a.impl&&(a.impl.trigger||a.impl.event);if(/^(start|end)_turn$/.test(tr||'')||/(start|end)_of_turn/.test(tr||''))nTurnTr++;
 if(a.status==='auto'&&/remove[^.]{0,40}\b(attack|defense|defence)\b[^.]{0,20}\bdice\b|\bremove[^.]{0,20}\bdice\b from the (attack|defense) roll/i.test(a.text||''))nQuitaDados++;
 if(a.impl&&a.impl.event==='targeted'&&a.impl.as!=='defender')nAtkTarg++;
 if(a.kind==='U'&&D[n].role!=='Primary')nUfuera++;
 if(a.kind==='R'){if(typeof a.force==='number')nRnum++;else{nRfalse++;rfalse.push(n+':'+a.name);}}}
G('870-874/904-908: ninguna capacidad se activa al principio/final de TURNO',nTurnTr===0,{nTurnTr});
G('1218/1225: ninguna capacidad automática quita dados de la tirada de ataque/defensa',nQuitaDados===0,{nQuitaDados});
G('1210: ninguna reactiva «targeted» es del atacante',nAtkTarg===0,{nAtkTarg});
G('429: las capacidades de identidad (U) son exclusivas de unidades principales',nUfuera===0,{nUfuera});
G('424/429: tipos de capacidad = A,R,I,T,U',Object.values(D).every(u=>(u.abilityImpl||[]).every(a=>'ARITU'.includes(a.kind))),{});
// 420 RESUELTA (auditoría 178): el reglamento dice «las activas y reactivas siempre tienen un coste en Fuerza, aunque sea cero»; las 18 reactivas con force:false NO imprimen icono de coste en su carta (revisadas a ojo las 17 cartas: Riposte, Deflect, Coordinated Fire…) = coste 0; la excepción es Dooku «Surely You Can Do Better» (coste variable 1-3 en el propio texto, impl force_hit_to_miss).
const RF18=['212th Clone Troopers','501st Clone Troopers','Ahsoka Tano, Jedi No More','Asajj Ventress, Sith Assassin','Bo-Katan Kryze','Clan Kryze Mandalorians','Count Dooku, Separatist Leader','Darth Vader, Jedi Hunter','Darth Vader, Jedi Hunter','Gar Saxon, Merciless Commander','General Anakin Skywalker','HK-87 Assassin Droids','MagnaGuard','Mandalorian Super Commandos','Mother Talzin','Naboo Royal Handmaidens','Nightsister Acolytes','Shin Hati, Eager Apprentice'];
G('420: las 18 reactivas sin coste numérico son exactamente las 18 cuya carta no imprime coste (0) o tiene coste variable en el texto (Dooku)',nRfalse===18&&JSON.stringify(rfalse.map(x=>x.split(':')[0]).sort())===JSON.stringify(RF18.slice().sort()),{nRfalse,rfalse});
G('420: ninguna de esas reactivas, salvo Dooku, menciona [FORCE] como coste en su texto',Object.keys(D).every(n=>(D[n].abilityImpl||[]).every(a=>!(a.kind==='R'&&a.force===false&&n!=='Count Dooku, Separatist Leader'&&/spend[^.]{0,20}\[FORCE\]/i.test(a.text||'')))),{});
console.log(JSON.stringify({cnt,reactivasSinCosteNumerico:rfalse,violaciones:V.length,V,limites:['Las guardas de datos NO prueban comportamiento: certifican que no hay ningún caso que probar; si los datos cambian, fallan y obligan a escribir la comprobación.','Victoria forzada con pendingWin (como oracle114); la victoria por recorrido de la ficha la mide oracle20.','420 resuelta: las 18 reactivas con force:false no imprimen coste en la carta (coste 0 «aunque sea cero», regla 693-694) salvo Dooku (variable 1-3 en el texto); el motor las trata como coste 0.','Sin medir: partidas reales (no hay registros), dispositivo real, gestos táctiles, rendimiento 3D.','Sentencias físicas (796-805, 843: colocación de terreno y carta junto al campo) y definiciones (307-320, 442, 531, 669-676, 713) no tienen comportamiento medible; sólo se declaran.']}));
