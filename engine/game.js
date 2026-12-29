import {fpay} from './fpay.js';
import {RNG} from './rng.js';
import {BT_CARDS,btDeckCards,GAMBIT} from './btactics.js';
import {applyStaticKeywords} from './abilities.js';
import {determineControl,controlledBy,resetObjectives,contesting} from './objectives.js';
import * as GeoG from './geometry.js';
import {legalActionsAct,applyAct,advanceTactic,tacticsFor,isEngaged,H,markT} from './actions.js';
import {reserveReact,gambitFlow} from './attack.js';
import {LEH,focusAura,purgeImmune,coverWhileEngaged,applyDamage,woundCheck,giveStatus,STATUS} from './effects.js';
import {rollAttack,rollDefense} from './dice.js';
import {MISSIONS,missionObjectives,applyMission} from './missions.js';
import {leLegal,leApply,leAfterActivation} from './le.js';
import {attachAdvantages,advTry,advLegal,advResolve,advSetupEnd} from './advantage.js';
import {startEndEffects,legalEnd,applyEnd,startVeersAtStart} from './endfx.js';
import {startDeploy,rollFirst,legalDeploy,applyDeploy,legalEffect,applyEffect,revealEffects,startActEffects,clearTempTags} from './deploy.js';
import {newMeter,addDominance,endOfTurnMeter,resetMeter,newMeterKO,addMomentum,removeMomentum,momFull,momAllFull,moveConf,koLegalSides,koQueue} from './meter.js';
import {refreshExempt} from './xc.js';
import {attachOwtf,owtfStart,owtfEndTurn,hasPart as owtfHasPart,cardInDeckOrReserve} from './owtf.js';
import {jailActEnd,jailSetupStart,jailCaptLegal,jailCaptApply} from './jailbreak.js';
import {jailLockedUp,jailCaptured,jailPost,jailReportStart,OPS,opObjectives,newOp,opTurnStart,opTurnEnd,deftGate,addCoreUnit,opLegal,opApply,sopOptions,sopApply,extStage2,mountedUnit,mountOptions} from './ops.js';
// Estado de partida serializable. Todas las decisiones llegan como acciones {type,...}; el motor es determinista.
// Coste en Fuerza de poner la carta de Orden en reserva (1; «gasta 1 menos» con capacidades de reducción)
// 456 (tag_swap): las etiquetas se recalculan desde las base mientras la Unidad con la capacidad siga en pie
// Regla 2097: la carta de Orden de una Unidad Derrotada se retira del juego estuviera donde estuviera (mazo, descarte o reserva) + sus Tácticas (Apéndice D)
// SWP01 «Becoming Defeated»: la carta de Orden de una Unidad Derrotada que está FUERA del Mazo de Órdenes (descarte, reserva, revelada) se retira del juego; la que está EN el mazo permanece
// y se retira cuando se revela (drawNext), de modo que la Renovación y la recuperación de Fuerza ocurren cuando toca (y el mazo oculto del rival coincide en ambos clientes).
export function purgeUnitCards(g,pl,U){const P=g.players[pl];if(!P||!U)return;
  for(const arr of [P.discard]){if(!arr)continue;for(let i=arr.length-1;i>=0;i--){const c=arr[i];if(c.kind==='unit'&&c.unit===U.id)(P.removed=P.removed||[]).push(arr.splice(i,1)[0]);}}
  if(P.reserve&&P.reserve.unit===U.id){(P.removed=P.removed||[]).push(P.reserve);P.reserve=null;}rmBT(P,U.id);}
function rmBT(P,id){for(let i=P.discard.length-1;i>=0;i--){const c=P.discard[i];if(c.kind==='bt'&&c.src===id)P.removed.push(P.discard.splice(i,1)[0]);}} // Apéndice D: Tácticas de una Unidad derrotada que estén fuera del mazo se retiran
export function recomputeTags(g,i){const P=g.players[i];const src=Object.values(P.units).find(u=>!u.defeated&&(u.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='tag_swap'));
  const sw=src?(src.abilityImpl.find(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='tag_swap').impl.pairs):[];
  for(const U of Object.values(P.units)){const base=U.baseTags||U.tags||[];const t=[...base];for(const [f,to] of sw)if(base.includes(f)&&!t.includes(to))t.push(to);U.tags=t;}}
const reserveCost=(P,u,g)=>{let c=1;if(!u)return c;const has=(U,t)=>(U.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&(ab.impl.type===t||(ab.impl.type==='multi'&&ab.impl.parts.some(x=>x.type===t))));
  if(has(u,'reserve_discount_self'))c--;
  for(const U of Object.values(P.units)){if(U.defeated)continue;for(const ab of (U.abilityImpl||[])){const i=ab.status==='auto'&&ab.impl&&ab.impl.type==='reserve_discount_tag'?ab.impl:null;if(i&&(u.tags||[]).includes(i.tag)){c--;}}}
  if(g){const opp=g.players[P===g.players[0]?1:0];for(const U of Object.values(opp.units)){if(U.defeated)continue;for(const ab of (U.abilityImpl||[]))if(ab.status==='auto'&&ab.impl&&ab.impl.type==='reserve_surcharge')c++;}}
  return Math.max(0,c);};
// §24 Puntos de acceso: lista [{id,x,y,z,group}]; los jugadores acuerdan las conexiones antes de la partida (mismo group = conectados).
// También se leen de terrain[i].access=[{dx,dy,z,group}] (posición relativa al centro de la pieza).
// Ingress Points (Core 2026 p.26): cada escalera del mapa conecta su base y su cima (modelo de 3,5 pulgadas de alto = 88,9 mm × escala)
export function ingressFromRender(render){const out=[],seen=new Set();for(const r of render||[]){if(!(/ingress/i.test(String(r.name||''))||r.asset==='O2C58990BF1_FA8A3'))continue;const k=[r.x,r.y,r.h].map(v=>Math.round(v*10)).join(',');if(seen.has(k))continue;seen.add(k);const gid='in_'+(r.guid||k),H=88.9*(r.sy||1);out.push({id:gid+'_b',x:r.x,y:r.y,z:r.h,group:gid},{id:gid+'_t',x:r.x,y:r.y,z:r.h+H,group:gid});}return out;}
function accessPoints(terrain,access){const out=(access||[]).map((a,i)=>({id:a.id||('a'+i),x:a.x,y:a.y,z:a.z||0,group:a.group}));
  (terrain||[]).forEach((te,ti)=>{for(const [k,a] of (te.access||[]).entries())out.push({id:`t${ti}_${k}`,x:(te.x||0)+(a.dx||0),y:(te.y||0)+(a.dy||0),z:a.z||0,group:a.group});});return out;}
export function newGame({seed,players,terrain,objectives,objectiveSets,viewer,privateSeed,mode,aggressor,access,mission,missionSets,op,opStage,adv,owtf}){
  // players: [{units:[{id,name,stamina,durability,chars:n}], force:n}, ...]
  objectives=objectives?JSON.parse(JSON.stringify(objectives)):objectives;terrain=terrain?JSON.parse(JSON.stringify(terrain)):terrain;
  const rng=new RNG(seed);
  const g={rngState:rng.s,turn:0,active:0,phase:'init',pending:null,log:[],meter:mode==='keyops'?newMeterKO():newMeter(),aggressor:mode==='keyops'?(aggressor||0):null,momQueue:[],winner:null,
    players:[0,1].map(i=>({deck:[],discard:[],reserve:null,removed:[],force:(f=>({max:f,cur:f}))((mode!=='keyops'&&(players[i].units||[]).some(u=>u.forcePts!=null))?(players[i].units||[]).reduce((t,u)=>t+(u.forcePts||0),0):players[i].force),units:{},reservedThisTurn:false,revealed:null})),
    current:null,chars:{},epoch:[0,0],drawIdx:[0,0],drawnLog:[],epochDecks:[],revealQueue:[],objectives:objectives||[],objectiveSets:objectiveSets||null,confIdx:0,terrain:terrain||[],access:accessPoints(terrain,access),activationEnded:false};GeoG.markRoofs(g.terrain,g.access);
  // Objetivos activos de la primera confrontación (el mod no trae cartas de Confrontación: secuencia de conjuntos del escenario)
  if(g.objectiveSets&&g.objectiveSets.length)for(const o of g.objectives)o.active=g.objectiveSets[0].includes(o.id);
  // Set de Misión clásico (§9): se baraja cada mazo de Confrontación por fase, se roba 1 de cada y se apilan (I arriba, III abajo)
  if(mission&&MISSIONS[mission]&&mode!=='keyops'){const M=MISSIONS[mission],r=new RNG((seed>>>0)^0x5bd1e995);
    g.objectives=missionObjectives(M);g.objectiveSets=null;
    g.mission={id:M.id,name:M.name,deck:M.phases.map(ph=>ph[r.int(ph.length)]),conf:0,map:0,needMap:null,roll:null};
    const mp=g.mission.deck[0].maps[0];for(const o of g.objectives)o.active=mp.active.includes(o.id);}
  g.mSeed=seed;if(missionSets&&missionSets.length===2&&MISSIONS[missionSets[0]]&&MISSIONS[missionSets[1]]&&mode!=='keyops'){g.missionSets=missionSets;if(missionSets[0]===missionSets[1]&&(!g.mission||g.mission.id!==MISSIONS[missionSets[0]].id))applyMission(g,missionSets[0],seed);}
  if(mode==='keyops'&&op&&OPS[op]){g.objectives=opObjectives(op);g.objectiveSets=null;g.op=newOp(op,opStage||1);if(op==='trigger')addCoreUnit(g,1-g.aggressor);if(op==='extract'){addCoreUnit(g,g.aggressor);if(g.op.stage===2){g.op.stage=1;g.op.stage=2;extStage2(g);}}if(op==='trigger'&&g.op.stage===2){const T=OPS[op];for(const o of g.objectives)o.active=!!T.dataports[o.id];}}
  // pp.334-335: si hay una parte de terreno bajo la ficha de Objetivo, se mueve a la mayor Elevación en que solapa completamente esa parte (las partes infranqueables no cuentan)
  for(const o of g.objectives||[]){const z=GeoG.groundZ({x:o.x,y:o.y,r:0},g.terrain||[]);if(z>(o.z||0))o.z=z;}
  players.forEach((pl,i)=>{
    for(const u of pl.units){g.players[i].units[u.id]={...u,stance:u.stance||null,damage:0,wounded:false,injuries:0,status:{},cover:0,defeated:false,characters:Array.from({length:u.chars||1},(_,k)=>({k,alive:true}))};}
    for(const u of pl.units)applyStaticKeywords(g.players[i].units[u.id],u.abilityImpl||[]);
    for(const u of pl.units){const ch=new Set();for(const ab of (u.abilityImpl||[])){const im=ab.status==='auto'&&ab.impl?(ab.impl.type==='multi'?ab.impl.parts.find(x=>x.type==='triggered'&&x.trigger==='end_setup'):(ab.impl.type==='triggered'&&ab.impl.trigger==='end_setup'?ab.impl:null)):null;const o=im&&im.ops&&im.ops.length===1&&im.ops[0].op==='choose_tags'?im.ops[0]:null;if(o)for(const c of o.choices)for(const t of c.tags)ch.add(t);} // Etiquetas que solo se tienen tras elegir al final de la preparación (Kallus, Boba Fett)
      g.players[i].units[u.id].baseTags=(u.tags||[]).filter(t=>!ch.has(t));if(ch.size)g.players[i].units[u.id].tags=[...g.players[i].units[u.id].baseTags];}recomputeTags(g,i); // 456
    for(const u of pl.units){if(u.positions&&u.positions.length)u.positions.forEach((pos,k)=>{g.chars[`${i}:${u.id}:${k}`]={id:`${i}:${u.id}:${k}`,owner:i,unit:u.id,x:pos.x,y:pos.y,z:pos.z||0,r:pos.r||(u.base||GeoG.CFG.baseDefault)/2,base:u.base||GeoG.CFG.baseDefault};});
      else{g.deploy=true;for(let k=0;k<(u.chars||1);k++)g.chars[`${i}:${u.id}:${k}`]={id:`${i}:${u.id}:${k}`,owner:i,unit:u.id,x:null,y:null,z:0,r:(u.base||GeoG.CFG.baseDefault)/2,base:u.base||GeoG.CFG.baseDefault,placed:false};}}
    const cards=pl.units.map(u=>({kind:'unit',unit:u.id}));cards.push({kind:'shatterpoint'});for(const bc of btDeckCards(pl))cards.push(bc);
    g.players[i].deck=cards;
  });
  attachAdvantages(g,adv);attachOwtf(g,owtf);
  const r=new RNG(seed);
  if(viewer===undefined){for(const p of g.players)r.shuffle(p.deck);}
  else{ // modo red: mazo propio barajado en privado; el del rival = entradas ocultas
    g.viewer=viewer;g.priv=new RNG(privateSeed);
    g.players.forEach((p,i)=>{if(i===viewer){g.priv.shuffle(p.deck);p.deck.forEach(c=>{c.salt=Math.floor(g.priv.next()*1e12).toString(36);});}
      else p.deck=p.deck.map(()=>({hidden:true}));});}
  for(const i of [0,1])newEpoch(g,i);
  g.rngState=r.s;priorityMark(g);
  g.phase='turn_start';return g;
}
// 229 (Greef Karga, «There Is One Job...»): antes de revelar la carta superior del mazo de Misión, elige al oponente: revela cartas de su Mazo de Órdenes
// hasta que salga una carta de Orden de Unidad; esa Unidad recibe una ficha de Objetivo Prioritario y el oponente baraja su Mazo de Órdenes.
function priorityMark(g){
  for(const pl of [0,1]){const G=Object.values(g.players[pl].units).find(U=>!U.defeated&&(U.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='priority_mark'));if(!G)continue;
    const opp=1-pl,P=g.players[opp];
    if(g.viewer!==undefined){g.prioQ=(g.prioQ||[]).concat([{pl,opp,greef:G.id}]);continue;} // en red: el dueño del mazo lo revela con la acción PRIO_REVEAL
    const seen=[];let found=null;
    while(P.deck.length){const c=P.deck.shift();seen.push(c);if(c.kind==='unit'&&P.units[c.unit]&&!P.units[c.unit].defeated){found=c;break;}}
    announce(g,`${G.name} («There Is One Job...»): el jugador ${opp+1} revela cartas de su Mazo de Órdenes hasta que sale una Unidad: ${seen.map(c=>c.kind==='unit'?P.units[c.unit].name:c.kind==='bt'?'Táctica de Batalla':'Punto de fractura').join(', ')||'ninguna'}.`);
    P.deck.push(...seen);const r=rngOf(g);r.shuffle(P.deck);save(g,r);
    if(g.viewer!==undefined)newEpoch(g,opp);
    if(found){const T=P.units[found.unit];T.priority=true;announce(g,`${T.name} recibe una ficha de Objetivo Prioritario y el Mazo de Órdenes se baraja.`);}
    else announce(g,'No hay Unidad en el Mazo de Órdenes: no se coloca ficha y se baraja el Mazo.');}}

function newEpoch(g,p){g.epoch[p]++;g.drawIdx[p]=0;
  if(g.viewer!==undefined&&p===g.viewer)g.epochDecks.push({epoch:g.epoch[p],cards:g.players[p].deck.map(c=>({kind:c.kind,unit:c.unit,card:c.card,src:c.src,salt:c.salt}))});}
// 198 (Obi-Wan): cuando la carta de la Unidad se pone en reserva, un personaje puede curar 3 (el JUMP no está implementado)
function reserveHeal(g,p,unitId){const U=g.players[p].units[unitId];if(!U||U.defeated||U.wounded||!(U.damage>0))return;
  const ab=(U.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='submerge'&&x.impl.reserve_heal);if(!ab)return;
  const n=Math.min(ab.impl.reserve_heal,U.damage);U.damage-=n;announce(g,`${U.name} («${ab.name}»): su carta pasa a la reserva y se cura ${n} de daño.`);}
function reserveJump(g,p,unitId){const U=g.players[p].units[unitId];if(!U||U.defeated)return;const ab=(U.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='submerge'&&x.impl.reserve_heal);if(ab)g.jumpQ={p,unit:unitId,id:ab.id};}
const rngOf=g=>{const r=new RNG(1);r.s=g.rngState;return r;};
const save=(g,r)=>{g.rngState=r.s;};
const announce=(g,text)=>{g.log.push({t:'announce',text});};
export function renewDeck(g,p){
  const P=g.players[p];const r=rngOf(g);
  // FAQ 01/09/26: al Renovar el Mazo de Órdenes con una carta en reserva, esa carta también se baraja en el nuevo mazo
  if(P.reserve){P.discard.push({kind:P.reserve.kind||'unit',unit:P.reserve.unit,card:P.reserve.card,src:P.reserve.src});P.reserve=null;announce(g,'La carta de Orden en reserva se baraja en el nuevo Mazo de Órdenes.');}
  if(g.viewer===undefined){P.deck=r.shuffle([...P.discard,...P.deck]);}
  else if(p===g.viewer){P.deck=g.priv.shuffle([...P.discard,...P.deck].map(c=>({kind:c.kind,unit:c.unit,card:c.card,src:c.src,salt:Math.floor(g.priv.next()*1e12).toString(36)})));}
  else P.deck=[...P.discard,...P.deck].map(()=>({hidden:true}));
  P.discard=[];P.force.cur=P.force.max;save(g,r);newEpoch(g,p);
  announce(g,`Jugador ${p+1} renueva su mazo de Orden y su reserva de Fuerza.`);
}
// Paso 1: efectos de principio de turno (sin efectos aún) → paso 2: decisión del jugador activo.

const _nearInactive=(g,owner,unitId)=>{const inact=(g.objectives||[]).filter(o=>!o.active);if(!inact.length)return false;
  return Object.values(g.chars).some(c=>c.owner===owner&&c.unit===unitId&&!c.defeated&&c.placed!==false&&inact.some(o=>GeoG.gap(c,{x:o.x,y:o.y,r:0})<=GeoG.rangeMM(2)+1e-9));};
const _curTA=g=>{const c=g.mission&&g.mission.deck[g.mission.conf];return c&&c.ta||null;};
const SP_STRIKE={id:9811,name:'Calculated Strike',kind:'T',force:0,text:'At the start of a Unit\'s activation, if it is within [RANGE]2 of one or more Inactive objectives, each character in that Unit may [DASH]. Then, if no characters moved, characters in that Unit gain IMPACT [1] and SHARPSHOOTER [1] until the end of the Turn.',status:'auto',ssTemp:true,
  impl:{type:'triggered',trigger:'start_activation',ops:[{op:'move',who:{raw:'each character in this Unit',all:true,scope:'self',rel:null,unit:true,char:true,range:null,los:false,role:[],tags:[]},move:'run'},{op:'kw_if_none_moved',kw:{Impact:1,Sharpshooter:1}}]}};
function strikeGrant(g,p,unitId){const U=g.players[p].units[unitId];U.abilityImpl=(U.abilityImpl||[]).filter(x=>x.id!==9811);
  if(_curTA(g)==='strike'&&_nearInactive(g,p,unitId)){U.abilityImpl.push(JSON.parse(JSON.stringify(SP_STRIKE)));announce(g,`«Calculated Strike» (Ventaja Táctica): ${U.name} está a Alcance 2 de un objetivo Inactivo; al inicio de su activación cada personaje puede hacer DASH y, si ninguno se mueve, gana Impact 1 y Sharpshooter 1.`);}}
function turnReady(g){g.players[g.active].reservedThisTurn=false;g.players[g.active].revealed=null;g.current=null;toOrderChoice(g);}
export function beginTurn(g){g.ployNoAct=[];owtfStart(g,new RNG((g.rngState^0x9e3779b9)>>>0));
  g.used={}; // «Una unidad solo puede usar cada una de sus activas y reactivas un máximo de UNA vez por turno»
  if(g.meter.ko){const pa=g.active; // Momentum: al principio de cada turno, ANTES de revelar carta de Orden, el jugador activo añade un Momentum a su lado; si está lleno, al del oponente; si no hay casillas, no se añade
    if(addMomentum(g.meter,pa,g.log))announce(g,`Jugador ${pa+1} añade un Momentum a su lado.`);
    else if(addMomentum(g.meter,1-pa,g.log))announce(g,`Jugador ${pa+1} tiene su lado lleno: añade un Momentum al lado del oponente.`);
    else announce(g,'No hay casillas elegibles: no se añade Momentum.');}
  beginTurn2(g);
}
export function beginTurn2(g){
  if(g.op&&opTurnStart(g)==='wait')return;
  if(g.mission&&g.mission.conf===0&&!g.mission.map0&&g.mission.deck[0].maps.length>1&&g.mission.needMap==null){g.mission.map0=true;g.mission.needMap=g.active;g.mission.first=true;}
  if(g.mission&&g.mission.needMap!=null){const M=MISSIONS[g.mission.id],c=g.mission.deck[g.mission.conf];
    g.phase='map_choice';g.pending={type:'MAP_CHOICE',player:g.mission.needMap,card:c.name,img:c.img,maps:c.maps.map(m=>m.active)};
    announce(g,g.mission.first?`«${c.name}» (Seize the Initiative): el Primer Jugador (jugador ${g.mission.needMap+1}) elige cuál de los dos mapas se usa en esta Confrontación.`:`Confrontación «${c.name}»: el jugador ${g.mission.needMap+1}, que perdió la anterior, elige cuál de los mapas usar.`);g.mission.first=false;return;}
  // «Never Tell Me the Odds»: en la 2ª y 3ª confrontación, al principio de cada turno se tira un dado de defensa y se marca con una ficha de Objetivo prioritario el objetivo activo correspondiente
  if(g.mission&&g.mission.conf>=1&&MISSIONS[g.mission.id].prio!=='two'&&g.mission.deck[g.mission.conf].maps[g.mission.map].icons){const c=g.mission.deck[g.mission.conf],mp=c.maps[g.mission.map];const r=rngOf(g);const f=rollDefense(r,1)[0];save(g,r);
    const tgt=mp.icons&&(g.objectives||[]).find(o=>o.id===mp.icons[f]);
    g.mission.roll=f;const nm={BLOCK:'Bloqueo',XP:'Pericia',MISS:'Fallo'}[f];
    if(tgt&&!(g.objectives||[]).some(o=>o.priority&&Object.values(mp.icons).includes(o.id))){tgt.priority=true;announce(g,`Prioridades: dado de defensa ${nm}; el objetivo ${tgt.id} recibe la ficha de Objetivo prioritario.`);}
    else announce(g,`Prioridades: dado de defensa ${nm}; ya hay una ficha de Objetivo prioritario señalando uno de los objetivos indicados: no se mueve.`);}
  if(g.mission&&g.mission.conf>=1&&MISSIONS[g.mission.id].prio==='two'&&g.mission.deck[g.mission.conf].maps[g.mission.map].icons){
    const mp=g.mission.deck[g.mission.conf].maps[g.mission.map];
    if((g.objectives||[]).some(o=>o.priority&&o.active))announce(g,'Prioridades: ya hay fichas de Objetivo prioritario en el campo de batalla; no se tiran los dados.');
    else{const r=rngOf(g);const f=rollDefense(r,2);save(g,r);const nm={BLOCK:'Bloqueo',XP:'Pericia',MISS:'Fallo'};
      announce(g,`Prioridades: 2 dados de defensa → ${nm[f[0]]} y ${nm[f[1]]}.`);
      if(f[0]!==f[1]){for(const x of f){const o=g.objectives.find(q=>q.id===mp.icons[x]);if(o){o.priority=true;announce(g,`El objetivo ${o.id} recibe la ficha de Objetivo prioritario.`);}}}
      else{const o=g.objectives.find(q=>q.id===mp.icons[f[0]]);o.priority=true;announce(g,`El objetivo ${o.id} recibe la ficha de Objetivo prioritario.`);
        const el=g.objectives.filter(q=>q.active&&!q.priority);
        if(el.length>1){g.pending={type:'PRIO_PICK',player:1-g.active,options:el.map(q=>q.id)};g.phase='prio_pick';announce(g,`Resultados iguales: el jugador inactivo (jugador ${2-g.active}) elige otro objetivo elegible para la segunda ficha de Objetivo prioritario.`);return;}
        if(el.length===1){el[0].priority=true;announce(g,`El objetivo ${el[0].id} recibe la segunda ficha de Objetivo prioritario.`);}}}
    turnReady(g);return;}
  turnReady(g);
}
function toOrderChoice(g){
  if(g.prioQ&&g.prioQ.length){const q=g.prioQ[0];g.phase='prio';g.pending={type:'PRIO_REVEAL',player:q.opp,greef:q.greef};announce(g,`«There Is One Job...»: el jugador ${q.opp+1} debe revelar cartas de su Mazo de Órdenes hasta que salga una Unidad.`);return;}
  g.phase='choose_order';
  g.pending={type:'ORDER_CHOICE',player:g.active,canReserve:g.players[g.active].reserve!==null,deckEmpty:g.players[g.active].deck.length===0};
}
function decoyRef(g,q){return q.ref.startsWith('obj:')?(()=>{const o=(g.objectives||[]).find(x=>x.id===q.ref.slice(4));return{x:o.x,y:o.y,r:0};})():g.chars[q.ref];}
function decoyOk(g,q,x,y){const c=g.chars[q.id],ref=decoyRef(g,q),LV=GeoG.rangeMM(GeoG.CFG.levelDiff)+1e-9,d={x,y,r:c.r};d.z=GeoG.groundZ(d,g.terrain||[]);
  if(!(GeoG.inField(d)&&GeoG.gap(d,{x:ref.x,y:ref.y,r:ref.r||0})<=GeoG.rangeMM(1)+1e-9&&!(g.terrain||[]).some(t=>t.impassable&&GeoG.overlapsT(d,t))&&!GeoG.hangs(d,g.terrain||[])&&!Object.values(g.chars).some(o=>o.id!==c.id&&!o.defeated&&o.placed!==false&&Math.abs((o.z||0)-d.z)<=LV&&Math.hypot(o.x-d.x,o.y-d.y)<o.r+c.r)))return null;return d;}
function decoyOpts(g){const dp=g.pending&&g.pending.decoyPlace;if(!dp||!dp.queue.length)return[];const q=dp.queue[0],c=g.chars[q.id],ref=decoyRef(g,q),out=[],L=GeoG.rangeMM(1);
  for(const f of[0.05,0.2,0.35,0.5,0.65,0.8,0.95])for(let i=0;i<24;i++){const an=i*Math.PI/12,R=(ref.r||0)+c.r+L*f,x=Math.round((ref.x+Math.cos(an)*R)*10)/10,y=Math.round((ref.y+Math.sin(an)*R)*10)/10,d=decoyOk(g,q,x,y);
    if(d&&!out.some(o=>o.x===x&&o.y===y))out.push({type:'DECOY_PLACE',char:c.id,x,y,z:d.z});}
  // zonas estrechas (terreno, peanas): barrido fino por sectores de 30° y 3 distancias, para que «en cualquier sitio» no quede reducido a un muestreo
  for(let k=0;k<12;k++)for(const f of[0.15,0.5,0.9]){const R=(ref.r||0)+c.r+L*f;if(out.some(o=>{const a2=((Math.atan2(o.y-ref.y,o.x-ref.x)*180/Math.PI)+360)%360;return Math.floor(a2/30)===k&&Math.abs(Math.hypot(o.x-ref.x,o.y-ref.y)-R)<L*0.12;}))continue;
    for(let a2=k*30;a2<k*30+30;a2+=1){const an=a2*Math.PI/180,x=Math.round((ref.x+Math.cos(an)*R)*10)/10,y=Math.round((ref.y+Math.sin(an)*R)*10)/10,d=decoyOk(g,q,x,y);if(d){out.push({type:'DECOY_PLACE',char:c.id,x,y,z:d.z});break;}}}
  return out;}
function decoyAdvance(g,skip){const dp=g.pending.decoyPlace;while(dp.queue.length){if(skip){announce(g,'«Decoy»: no hay espacio libre suficiente para colocar a '+dp.queue[0].id+'.');}dp.queue.shift();skip=false;if(!dp.queue.length||decoyOpts(g).length)break;skip=true;}
  if(!dp.queue.length){delete g.pending.decoyPlace;g.pending.decoyDone=true;g.log.push({t:'announce',text:`Colocación de «Decoy» resuelta.`});}}
export function legalActions(g){refreshExempt(g);if(g.pending&&g.pending.type==='ADV_ASK')return advLegal(g.pending);
  const P=g.players[g.active];const pd=g.pending;if(!pd)return[];
  if(pd.type&&pd.type.startsWith('LE_'))return leLegal(g);
  if(pd.type==='PRIO_REVEAL')return[{type:'PRIO_REVEAL'}];
  if(pd.type==='MAP_CHOICE')return pd.maps.map((m,i)=>({type:'MAP_PICK',idx:i}));
  if(pd.type==='PRIO_PICK')return pd.options.map(id=>({type:'PRIO_PICK',id}));
  if(pd.type==='PLOY')return ployOptions(g,pd);
  if(pd.type==='STRUGGLE_REVEAL'){const po=g.players[pd.player],o=[{type:'STRUGGLE_NO'}];if(po.force.cur>=1)o.push({type:'STRUGGLE_FORCE'});if((g.meter.dom[pd.player]||[]).length)o.push({type:'STRUGGLE_MOM'});return o;}
  if(pd.type==='OPSOP')return pd.options.map(o=>({type:'OPSOP_PICK',id:o.id}));
  if(pd.type==='OPCORE'||pd.type==='OPCHOICE'||pd.type==='OPDASH'||pd.type==='OPAGENT')return opLegal(g);
  if(pd.type==='CHALLENGE')return[{type:'CHALLENGE_USE'},{type:'CHALLENGE_SKIP'}];
  if(pd.type==='ORDER_CHOICE'){
    const a=[];
    if(!pd.deckEmpty)a.push({type:'REVEAL'});
    if(P.reserve!==null&&(!pd.btNext||pd.canReserve))a.push({type:'TAKE_RESERVE'}); // si el mazo está vacío DEBE elegirla (p.38 2.A)
    // 195 (Luminara, Flow of the Force): puede mirar la carta superior de su Mazo de Órdenes antes de revelar o de elegir activar desde la reserva
    if(!pd.peeked&&P.deck.length>0&&Object.values(P.units).some(u=>!u.defeated&&(u.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&(ab.impl.type==='multi'?ab.impl.parts:[ab.impl]).some(q=>q.type==='peek_top'))))a.push({type:'PEEK_DECK'});
    if(pd.deckEmpty&&(P.reserve===null||(pd.btNext&&!pd.canReserve))){a.push({type:'REVEAL'});} // renovación al intentar revelar
    return a;}
  if(pd.type==='REVEALED_UNIT'){
    const a=[{type:'ACTIVATE'}];
    const ru0=P.revealed&&P.revealed.kind==='unit'&&P.units[P.revealed.unit];
    const noRes=ru0&&(ru0.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&(ab.impl.type==='multi'?ab.impl.parts:[ab.impl]).some(x=>x.type==='no_reserve'||(x.type==='no_reserve_injured'&&(ru0.injuries||0)>0)));
    if(!P.reservedThisTurn&&P.reserve===null&&P.force.cur>=reserveCost(P,P.units[P.revealed.unit],g)&&!noRes&&!P.noReserveNow){a.push({type:'PUT_IN_RESERVE'});
      const ru=P.revealed&&P.revealed.kind==='unit'&&P.units[P.revealed.unit];
      if(g.viewer===undefined&&ru&&(ru.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='reserve_bottom'))a.push({type:'PUT_BOTTOM'});}
    // 244 Sabacc Shift: la carta revelada tras Sabacc no puede ponerse en reserva, tampoco con Submerge/Patience/Opportunistic Usurper
    // 458 (Aqua Droids): al revelar su carta, si la carta en reserva es de otra Unidad aliada Aquatic, puede ponerla arriba o abajo del mazo y poner esta carta en reserva
    if(ru0&&!P.noReserveNow&&P.reserve&&P.reserve.kind==='unit'&&P.reserve.unit!==ru0.id&&(ru0.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='submerge')){
      const sub=ru0.abilityImpl.find(ab=>ab.impl&&ab.impl.type==='submerge').impl,RU=P.units[P.reserve.unit];if(RU&&!RU.defeated&&(sub.any_reserve||(RU.tags||[]).includes('Aquatic'))){a.push({type:'SUBMERGE_TOP'});a.push({type:'SUBMERGE_BOTTOM'});}}
    // 244 (Lando, Sabacc Shift): una vez por Turno, al revelar su carta, puede ganar una condición que no tenga
    {const sab=ru0&&(ru0.abilityImpl||[]).find(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='sabacc_shift');
     if(sab&&!((g.used&&g.used[g.active+':'+ru0.id+':'+sab.id])||0))for(const st of ['STRAIN','DISARM','EXPOSE','PIN'])if(!ru0.status[st])a.push({type:'SABACC',st});}
    return a;}
  if(pd.type==='SHATTERPOINT'&&pd.decoyPlace)return decoyOpts(g);
  if(pd.type==='SHATTERPOINT'){
    const a=Object.values(P.units).filter(u=>!u.defeated&&(!g.le||g.active!==0||u.cadre===g.le.cur)).map(u=>({type:'PICK_UNIT',unit:u.id})); // LE: la carta Shatterpoint de un cadre solo elige Unidades de su propio cadre
    if(g.owtf)for(const u of Object.values(P.units)){if(u.defeated||!owtfHasPart(u,'owtf_control')||!cardInDeckOrReserve(g,pd.player,u.id)||!P.deck.some(c=>c.kind==='unit'&&c.unit===u.id))continue;a.push({type:'OWTF_CONTROL',unit:u.id});}
    // 2026 Sabé «Decoy»: antes de elegir la Unidad a activar con la carta de Punto de fractura, puede elegir un objetivo Activo a ≤2 de ella y un personaje Primary Naboo aliado
    if(!pd.decoyDone)for(const D of Object.values(P.units)){if(D.defeated||!(D.abilityImpl||[]).some(x=>x.status==='auto'&&x.impl&&x.impl.type==='decoy'))continue;
      const dch=Object.values(g.chars).filter(c=>c.owner===g.active&&c.unit===D.id&&!c.defeated&&c.placed!==false);if(!dch.length)continue;
      for(const o of g.objectives||[]){if(!o.active||!dch.some(c=>GeoG.gap(c,{x:o.x,y:o.y,r:0})<=GeoG.rangeMM(2)+1e-9))continue;
        for(const c of Object.values(g.chars)){if(c.owner!==g.active||c.defeated||c.placed===false)continue;const V=P.units[c.unit];if(V.role!=='Primary'||!(V.tags||[]).includes('Naboo'))continue;
          a.push({type:'DECOY',unit:D.id,obj:o.id,char:c.id});}}}
    if(P.force.cur>=1)a.push({type:'SPEND_FORCE_REROLL'});
    if(g.mission){const cs=g.mission.deck[g.mission.conf];
      if(cs&&cs.ploy&&!pd.ployDone)return[{type:'PLOY_GO'},...a.filter(x=>x.type!=='PICK_UNIT')];
      if((g.ployNoAct||[]).length){const b=a.filter(x=>!(x.type==='PICK_UNIT'&&g.ployNoAct.includes(x.unit)));if(b.some(x=>x.type==='PICK_UNIT'))return b;}}
    return a;}
  if(pd.type==='HEDGED'){const o=[{type:'HEDGE_SKIP'}];
    for(const u of Object.values(g.players[pd.player].units))if(!u.defeated)for(const st of Object.keys(u.status))o.push({type:'HEDGE_ALLY',unit:u.id,st});
    for(const u of Object.values(g.players[1-pd.player].units))if(!u.defeated)for(const st of ['STRAIN','DISARM','EXPOSE','PIN'])if(!u.status[st])o.push({type:'HEDGE_ENEMY',unit:u.id,st});
    return o;}
  if(pd.type==='TIEFORCE')return[{type:'TIEFORCE_USE'},{type:'TIEFORCE_SKIP'}];
  if(pd.type==='MOMRED')return [...pd.options.map(o=>({type:'MOMRED_USE',unit:o.unit,id:o.ab})),{type:'MOMRED_SKIP'}];
  if(pd.type==='MOMENTUM'){const m=g.meter,cv=g.momSrc&&g.momSrc[0]&&g.momSrc[0].conv?g.momSrc[0]:null;
    if(cv){const ls=koLegalSides(g,pd.player,cv.mode).map(side=>({type:cv.mode==='add'?'MOM_ADD':'MOM_REMOVE',side}));return ls.length?ls:[{type:'MOM_SKIP'}];} // si otra resolución dejó el Medidor sin casillas legales, el efecto no se resuelve («no hay casillas elegibles»)
    const a=[{type:'MOM_SKIP'}];
    for(const side of [0,1]){if(!momFull(m,side))a.push({type:'MOM_ADD',side});
      if(m.dom[side].length&&!(pd.player===g.aggressor&&m.struggle))a.push({type:'MOM_REMOVE',side});} // (d) el Aggressor no retira Momentum con la ficha de Struggle en la casilla central
    return a;}
  if(pd.type==='DEPLOY')return legalDeploy(g);
  if(pd.type==='JCAP')return jailCaptLegal(g);
  if(pd.type==='EFFECT_OPT')return legalEffect(g);
  if(pd.type==='END_EFFECT')return legalEnd(g);
  if(pd.type==='REMOVE_STATUS')return pd.options.map(s=>({type:'PICK_STATUS',status:s}));
  if(pd.type==='KEEPCOVER')return[{type:'KEEPCOVER_YES'},{type:'KEEPCOVER_NO'}];
  if(pd.type==='ACTIVATION')return legalActionsAct(g);
  return[];
}
function btStart(g,p,c){const P=g.players[p];const def=BT_CARDS[c.card];P.discard.push(c);P.revealed=c;
  const src=P.units[c.src]&&!P.units[c.src].defeated?c.src:(Object.values(P.units).find(u=>!u.defeated)||{id:c.src}).id;
  announce(g,`Jugador ${p+1} revela una Táctica de Batalla: «${def.name}».`);announce(g,def.text);
  g.phase='activation';g.current=null;g.activationEnded=false;
  const ops=def.modes?[{op:'mode',options:def.modes.map(m=>({label:m.label,ops:m.ops}))}]:def.ops;
  g.pending={type:'ACTIVATION',player:p,unit:src,actionsUsed:[],abilUsed:{},tactics:[],bt:c.card,tac:{ab:{id:'bt:'+c.card,name:def.name,impl:{ops}},i:0,chosen:null}};
  advanceTactic(g,g.pending);}
H.veersStart=(g,p,U,ab,pd)=>startVeersAtStart(g,p,U,ab,pd);
H.btEnd=(g,pd)=>{const p=pd.player,P=g.players[p];announce(g,`Termina la Táctica de Batalla «${BT_CARDS[pd.bt].name}».`);
  g.phase='choose_order';P.revealed=null;g.current=null;g.activationEnded=false;
  g.pending={type:'ORDER_CHOICE',player:p,canReserve:P.reserve!==null&&!!pd.btAlt,btNext:true,deckEmpty:P.deck.length===0};};
function drawNext(g,p){
  const P=g.players[p];
  while(true){
    if(P.deck.length===0){ if(P.discard.length===0)return null; renewDeck(g,p); }
    let c=P.deck.shift();const ep=g.epoch[p],ix=g.drawIdx[p]++;
    if(c.hidden){if(!g.revealQueue.length)throw new Error('carta oculta sin revelar');c=g.revealQueue.shift();}
    g.drawnLog.push({p,epoch:ep,idx:ix,card:{kind:c.kind,unit:c.unit,card:c.card,src:c.src,salt:c.salt}});
    if(c.kind==='unit'&&P.units[c.unit].defeated){P.removed.push(c);announce(g,`La carta de Orden de la unidad derrotada ${P.units[c.unit].name} se retira de la partida.`);continue;}
    if(c.kind==='bt'&&P.units[c.src]&&P.units[c.src].defeated){P.removed.push(c);announce(g,`La Táctica de Batalla de la unidad derrotada ${P.units[c.src].name} se retira de la partida.`);continue;}
    return c;
  }
}
// §25 Resguardo: se pierde cuando un personaje de la unidad se traba con un enemigo; una unidad trabada no puede tener fichas de Resguardo
// coverWhileEngaged (effects.js)
function sweepCover(g){for(const pl of g.players)for(const U of Object.values(pl.units)){
  if(!U.cover||U.defeated)continue;if(coverWhileEngaged(g,g.players[0]===pl?0:1,U.id))continue;
  if(Object.values(g.chars).some(c=>c.unit===U.id&&c.owner===(g.players[0]===pl?0:1)&&!c.defeated&&isEngaged(g,c))){U.cover=0;announce(g,`${U.name} se traba con un enemigo: pierde sus fichas de Resguardo.`);}}}
// 348 (IG-11, Victory Through Combat): estando Herido, cada vez que el jugador oponente gana un Momentum, si hay más personajes enemigos que otros aliados a Alcance 3, tira 1 dado de ataque por ficha de Herida/Lesión; con algún Fallo, cada personaje a Alcance 3 sufre 5 de daño y esta Unidad es Derrotada
function igCheck(g){
  if(!g.meter||!g.meter.ko||!g.log)return;
  if(g.igIdx===undefined){g.igIdx=g.log.length;return;}
  const L=g.log;
  for(;g.igIdx<L.length;g.igIdx++){const e=L[g.igIdx];if(!e||e.t!=='dominance')continue;
    const opp=e.p;
    // 396 (Jyn Erso, 2ª frase): una vez por Turno, cuando el jugador oponente gana Momentum, un personaje de esta Unidad puede curar 2 (daño primero, luego condiciones)
    for(const pl0 of [0,1]){if(pl0===opp)continue;
      for(const J of Object.values(g.players[pl0].units)){if(J.defeated)continue;
        const jab=(J.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='momentum_pay_heal');if(!jab)continue;
        const key=pl0+':'+J.id+':'+jab.id+'h';g.used=g.used||{};if(g.used[key])continue;
        if(!(J.damage>0&&!J.wounded)&&!Object.keys(J.status).length)continue;
        g.used[key]=1;let h=2;const d=J.wounded?0:Math.min(h,J.damage);if(d>0){J.damage-=d;h-=d;}
        for(const st of Object.keys(J.status)){if(h<=0)break;delete J.status[st];h--;}
        announce(g,`${J.name} («${jab.name}»): el rival gana Momentum; un personaje cura 2 (daño primero, luego condiciones).`);}}
    for(const pl of [0,1]){if(pl===opp)continue;
      for(const U of Object.values(g.players[pl].units)){
        if(U.defeated||!U.wounded||!(U.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='wounded_momentum_blast'))continue;
        const ab=U.abilityImpl.find(x=>x.impl&&x.impl.type==='wounded_momentum_blast'),R=ab.impl.range||3;
        const mine=Object.values(g.chars).filter(c=>c.owner===pl&&c.unit===U.id&&!c.defeated);if(!mine.length)continue;
        const near=Object.values(g.chars).filter(c=>!c.defeated&&mine.some(m=>GeoG.inRange(m,c,R)));
        const enemies=near.filter(c=>c.owner!==pl).length,allies=near.filter(c=>c.owner===pl&&c.unit!==U.id).length;
        if(!(enemies>allies))continue;
        const n=(U.wounded?1:0)+(U.injuries||0);const r=rngOf(g);const f=rollAttack(r,n);save(g,r);
        announce(g,`${U.name} («${ab.name}»): el rival gana un Momentum; tira ${n} dado(s) de ataque (${f.join(', ')}).`);
        if(!f.includes('MISS'))continue;
        announce(g,`${U.name}: la tirada contiene Fallo; cada personaje de la Unidad puede hacer DASH y luego cada personaje a Alcance ${R} sufre 5 de daño; después la Unidad es Derrotada.`);
        const q={p:pl,unit:U.id,id:ab.id,kind:'ig_dash',dash:mine.map(c=>c.id),R};
        if(g.pending&&g.pending.type==='EFFECT_OPT')g.pending.queue.push(q);
        else if(g.pending){g.resume=g.pending;g.pending={type:'EFFECT_OPT',player:pl,queue:[q]};}
        else igBlast(g,q);}}}
}
function igBlast(g,q){const pl=q.p,U=g.players[pl].units[q.unit],R=q.R;
  const mine=Object.values(g.chars).filter(c=>c.owner===pl&&c.unit===U.id&&!c.defeated);
  const near=Object.values(g.chars).filter(c=>!c.defeated&&(c.unit===U.id&&c.owner===pl?false:mine.some(m=>GeoG.inRange(m,c,R))));
  const hit=[...mine,...near.filter(c=>!mine.includes(c))].filter(c=>mine.some(m=>c===m||GeoG.inRange(m,c,R)));
  announce(g,`${U.name} («Victory Through Combat is Impossible...»): cada personaje a Alcance ${R} sufre 5 de daño.`);
  for(const c of hit){if(!c.defeated)applyDamage(g,c.owner,c.unit,5);}
  U.defeated=true;for(const c of Object.values(g.chars))if(c.owner===pl&&c.unit===U.id)c.defeated=true;announce(g,`${U.name} es derrotada.`);if(g.le&&LEH.defeated)LEH.defeated(g,pl,U);recomputeTags(g,pl);
  purgeUnitCards(g,pl,U);}
H.igBlast=igBlast;

function gambitTry(g){const q=g.gambitQ;if(!q||!g.pending||g.pending.type!=='ACTIVATION'||g.pending.sub)return;
  g.gambitQ=null;const gen=gambitFlow(g,q.owner,q.unit),rq=gen.next().value;
  if(rq){g.pending.sub={action:'RES_REACT',queue:['r'],flow:gen,request:rq};g.pending.activePlayer=g.pending.player;g.pending.player=rq.player;}}
// 967-980 (ACTIVACION, paso 2): al empezar la activación se resuelve A) Herida→Lesión, B) fichas de Resguardo, C) capacidades tácticas, D) efectos de jugador (empezando por el jugador activo) y E) los que no son de ningún jugador; los efectos «cuando una Unidad empieza su activación» (D) se ponen en cola DESPUÉS de A, B y C, no al revelar la carta.
function startFxHook(g){const pd=g.pending;if(!pd||pd.type!=='ACTIVATION'||pd.startFx||pd.sub||(pd.tactics&&pd.tactics.length)||(pd.actionsUsed&&pd.actionsUsed.length))return;
  const P=g.players[pd.player];if(!P||P.startFxFor!==g.turn+':'+pd.unit)return;P.startFxFor=null;pd.startFx=true;
  const q=startActEffects(g,pd.player);if(q.length){g.resume=g.pending;g.pending={type:'EFFECT_OPT',player:pd.player,queue:q};announce(g,'Efectos de jugador al inicio de la activación (tras Herida/Lesión, Resguardo y capacidades tácticas).');}}
export function apply(g,act){const r=applyCore(g,act);startFxHook(g);return r;}
function applyCore(g,act){if(g.igIdx===undefined&&g.log)g.igIdx=g.log.length;
  const mb=g.meter&&g.meter.dom?[g.meter.dom[0].length,g.meter.dom[1].length]:null;
  const r=apply0(g,act);
  if(mb){for(const q of [0,1]){if(g.meter.dom[q].length>mb[q]){const o=1-q;
    for(const U of Object.values(g.players[o].units)){if(U.defeated||!(U.abilityImpl||[]).some(x=>x.status==='auto'&&x.impl&&x.impl.type==='opp_momentum_react'))continue;g.gambitQ={owner:o,unit:U.id};}}}}
  if(g.gambitQ)gambitTry(g);
  if(g.advQ&&g.advQ.length)advTry(g);
  if(g.pending&&g.pending.type==='ACTIVATION'&&g.pending.ploy&&!g.pending.sub)ployNext(g);
if(g.jbRepDone&&!g.pending){const ru=g.jbRepDone;g.jbRepDone=null;startActivation(g,ru);}if(g.jbSlipQ||(g.op&&g.op.id==='jailbreak'))jailPost(g);igCheck(g);if(g.chars&&g.players[0].units){sweepCover(g);for(const i of [0,1])recomputeTags(g,i);purgeImmune(g);}return r;}
function apply0(g,act){
  if(g.pending&&g.pending.type&&g.pending.type.startsWith('LE_')){if(!leLegal(g).some(a=>a.type===act.type&&Object.entries(a).every(([k,v])=>act[k]===v)))throw new Error('Acción ilegal '+JSON.stringify(act));return leApply(g,act);}
  if(g.pending&&g.pending.type==='ADV_ASK')return advResolve(g,act);
  if(g.pending&&g.pending.type==='KEEPCOVER'){const pd=g.pending;if(!legalActions(g).some(x=>x.type===act.type))throw new Error('Acción ilegal '+JSON.stringify(act));
    const u=g.players[pd.player].units[pd.unit];g.pending=null;
    if(act.type==='KEEPCOVER_YES'){u.coverKept=true;announce(g,`${u.name} conserva ${pd.n>1?pd.n+' fichas de Resguardo':'su ficha de Resguardo'} durante esta activación; las retirará todas al final de la activación.`);}
    else{u.cover=0;announce(g,`${u.name} retira su Resguardo al inicio de la activación.`);}
    enterActivation(g,pd.unit);return g;}
  if(g.pending&&g.pending.type==='PRIO_PICK'){const pd=g.pending;if(act.type!=='PRIO_PICK'||!pd.options.includes(act.id))throw new Error('Acción ilegal');g.objectives.find(o=>o.id===act.id).priority=true;announce(g,`El jugador ${pd.player+1} elige el objetivo ${act.id}: recibe la segunda ficha de Objetivo prioritario.`);g.pending=null;turnReady(g);return g;}
  if(g.pending&&(g.pending.type==='STRUGGLE_REVEAL'||g.pending.type==='PLOY'||(g.pending.type==='SHATTERPOINT'&&act.type==='PLOY_GO'))){if(!legalActions(g).some(x=>JSON.stringify(x)===JSON.stringify(act)))throw new Error('Acción ilegal '+JSON.stringify(act));return ployApply(g,act);}
  if(g.pending&&g.pending.type==='MAP_CHOICE'){const pd=g.pending;if(act.type!=='MAP_PICK'||!(act.idx>=0&&act.idx<pd.maps.length))throw new Error('Acción ilegal');
    g.mission.map=act.idx;g.mission.needMap=null;const mp=g.mission.deck[g.mission.conf].maps[act.idx];for(const o of g.objectives)o.active=mp.active.includes(o.id);
    announce(g,`Jugador ${pd.player+1} elige el mapa ${act.idx+1} de «${pd.card}»: objetivos activos ${mp.active.join(', ')}.`);g.pending=null;beginTurn(g);return g;}
  if(g.pending&&g.pending.type==='OPSOP'){const pd=g.pending;if(!pd.options.some(o=>o.id===act.id)||act.type!=='OPSOP_PICK')throw new Error('Acción ilegal');g.pending=null;g.op.resume=null;sopApply(g,pd.player,act.id);if(g.pending)g.op.resume='cover:'+pd.unit;else coverStep(g,pd.unit);return g;}
  if(g.pending&&(g.pending.type==='OPCORE'||g.pending.type==='OPCHOICE'||g.pending.type==='OPDASH'||g.pending.type==='OPAGENT')){const la=legalActions(g);if(!la.some(x=>x.type===act.type&&(act.id===undefined||x.id===act.id)&&(act.char===undefined||x.char===act.char)&&(act.gen===undefined||x.gen===act.gen)&&(act.kind===undefined||x.kind===act.kind)&&(act.dest===undefined||(x.dest&&Math.abs(x.dest.x-act.dest.x)<1e-6&&Math.abs(x.dest.y-act.dest.y)<1e-6))))throw new Error('Acción ilegal '+JSON.stringify(act));
    const sig=opApply(g,act);if(g.winner!=null)return g;if(!g.pending&&!g.jbRepDone){if(sig==='begin')beginTurn2(g);else if(sig==='setup')beginTurn(g);else if(sig==='endact')endActivation(g);else if(typeof sig==='string'&&sig.startsWith('helper:')){const hid=sig.slice(7);g.current=hid;enterActivation(g,hid);g.pending.actionsUsed=['X'];g.pending.sliceUsed=false;}else if(typeof sig==='string'&&sig.startsWith('cover:'))coverStep(g,sig.slice(6));else endActivation2(g);}return g;}
  if(g.pending&&g.pending.type==='CHALLENGE'){const pd=g.pending;if(!legalActions(g).some(x=>x.type===act.type))throw new Error('Acción ilegal '+JSON.stringify(act));
    g.chAsked=g.turn;g.pending=null;
    if(act.type==='CHALLENGE_USE'){const P=g.players[pd.player];P.force.cur-=1;const r=moveConf(g.meter,pd.player,1,g.log);if(r&&r.win!==undefined)g.pendingWin=r.win;
      announce(g,`Challenging the Odds: el jugador ${pd.player+1} gasta 1 Fuerza y mueve la ficha de Confrontación una casilla hacia sus Predominio.`);}
    endActivation2(g);return g;}
  if(g.pending&&g.pending.type==='TIEFORCE'){const pd=g.pending;if(!legalActions(g).some(x=>x.type===act.type))throw new Error('Acción ilegal '+JSON.stringify(act));
    g.tieAsked=g.tieAsked||{};g.tieAsked[g.turn+':'+pd.obj+':'+pd.unit]=1;g.pending=null;
    if(act.type==='TIEFORCE_USE'){const P=g.players[pd.player],o=(g.objectives||[]).find(x=>x.id===pd.obj),U=P.units[pd.unit];P.force.cur-=1;
      if(o&&o.control===1-pd.player){o.control=null;announce(g,`${U.name}: gasta 1 Fuerza por el empate en el objetivo ${o.id}; se retira la ficha de Control del oponente.`);}
      else{announce(g,`${U.name}: gasta 1 Fuerza por el empate en el objetivo ${pd.obj}; no había ficha de Control del oponente que retirar y el jugador ${pd.player+1} gana un Momentum.`);if(g.meter.ko)addMomentum(g.meter,pd.player,g.log);else addDominance(g.meter,pd.player,g.log);}}
    endActivation2(g);return g;}
  if(g.pending&&g.pending.type==='HEDGED'){const pd=g.pending,p0=pd.player;
    if(!legalActions(g).some(x=>x.type===act.type&&x.unit===act.unit&&x.st===act.st))throw new Error('Acción ilegal '+JSON.stringify(act));
    if(act.type==='HEDGE_ALLY'){const u=g.players[p0].units[act.unit];delete u.status[act.st];announce(g,`${u.name} retira ${STATUS[act.st]||act.st} («Hedged Bets»).`);}
    else if(act.type==='HEDGE_ENEMY'){const u=g.players[1-p0].units[act.unit];giveStatus(g,1-p0,u.id,act.st);announce(g,`${u.name} gana ${STATUS[act.st]||act.st} («Hedged Bets»).`);}
    pd.left--;if(pd.left<=0||act.type==='HEDGE_SKIP'){g.pending=null;hedgedEnd(g,p0);}
    return g;}
  if(g.pending&&g.pending.type==='MOMRED'){const pd=g.pending;if(!legalActions(g).some(x=>x.type===act.type&&x.unit===act.unit))throw new Error('Acción ilegal '+JSON.stringify(act));
    const src=g.momSrc[0];g.pending=null;
    if(act.type==='MOMRED_USE'){const o=pd.options.find(x=>x.unit===act.unit),P=g.players[pd.player];fpay(g,P,P.units[o.unit],o.cost);announce(g,`${P.units[o.unit].name} usa «${o.name}» (coste ${o.cost} de Fuerza): el rival gana un Momentum menos.`);g.momQueue.shift();g.momSrc.shift();}
    else src.asked=true;
    endActivation(g);return g;}
  if(g.pending&&g.pending.type==='MOMENTUM'){const q=g.momQueue,who=g.pending.player;
    if(!legalActions(g).some(a=>a.type===act.type&&a.side===act.side))throw new Error('Acción ilegal '+JSON.stringify(act));
    if(act.type==='MOM_ADD'){addMomentum(g.meter,act.side,g.log);announce(g,`Jugador ${who+1} añade un Momentum al lado del jugador ${act.side+1}.`);}
    else if(act.type==='MOM_REMOVE'){removeMomentum(g.meter,act.side,g.log);announce(g,`Jugador ${who+1} retira un Momentum del lado del jugador ${act.side+1}.`);}
    else announce(g,`Jugador ${who+1} no modifica el Momentum.`);
    q.shift();if(g.momSrc)g.momSrc.shift();g.pending=null;endActivation(g);return g;}
  if(g.pending&&g.pending.type==='END_EFFECT'){applyEnd(g,act);if(!g.pending){if(g.resumeAct){g.pending=g.resumeAct;g.resumeAct=null;}else endActivation2(g);}return g;}
  if(g.pending&&g.pending.type==='EFFECT_OPT'){applyEffect(g,act);if(!g.pending&&!advSetupEnd(g))beginTurn(g);return g;}
  if(g.pending&&g.pending.type==='DEPLOY'){const tr=g.op&&g.op.trans;applyDeploy(g,act);if(!g.pending&&g.jbRepDone)return g;if(!g.pending){if(tr||(g.op&&g.op.stage2Turn===g.turn&&g.op.id==='jailbreak'))endActivation2(g);else beginTurn(g);}return g;}
  if(g.pending&&g.pending.type==='JCAP'){jailCaptApply(g,act);if(!g.pending)beginTurn(g);return g;}
  g.revealQueue=act.cards?[...act.cards]:[];
  if(g.pending&&g.pending.type==='PRIO_REVEAL'){refreshExempt(g);
    if(act.type!=='PRIO_REVEAL')throw new Error('Acción ilegal');
    const q=g.prioQ.shift(),opp=q.opp,P=g.players[opp],G=g.players[q.pl].units[q.greef];const seen=[];let found=null;
    while(P.deck.length){let c=P.deck.shift();const ep=g.epoch[opp],ix=g.drawIdx[opp]++;
      if(c.hidden){if(!g.revealQueue.length)throw new Error('carta oculta sin revelar');c=g.revealQueue.shift();}
      g.drawnLog.push({p:opp,epoch:ep,idx:ix,card:{kind:c.kind,unit:c.unit,card:c.card,src:c.src,salt:c.salt}});seen.push(c);
      if(c.kind==='unit'&&P.units[c.unit]&&!P.units[c.unit].defeated){found=c;break;}}
    announce(g,`${G.name} («There Is One Job...»): el jugador ${opp+1} revela: ${seen.map(c=>c.kind==='unit'?P.units[c.unit].name:c.kind==='bt'?'Táctica de Batalla':'Punto de fractura').join(', ')||'ninguna carta'}.`);
    if(opp===g.viewer){P.deck=g.priv.shuffle([...P.deck,...seen.map(c=>({kind:c.kind,unit:c.unit,card:c.card,src:c.src,salt:Math.floor(g.priv.next()*1e12).toString(36)}))]);}
    else P.deck=[...P.deck,...seen.map(()=>({hidden:true}))];
    newEpoch(g,opp);
    if(found){const T=P.units[found.unit];T.priority=true;announce(g,`${T.name} recibe una ficha de Objetivo Prioritario y el Mazo de Órdenes se baraja.`);}
    else announce(g,'No hay Unidad en el Mazo de Órdenes: no se coloca ficha y se baraja el Mazo.');
    g.pending=null;toOrderChoice(g);return g;}
  const ok=legalActions(g).some(a=>a.type===act.type&&(a.unit===undefined||a.unit===act.unit)&&(act.type!=='ACTION'||a.action===act.action)&&(act.type!=='ATTACK'||(a.kind===act.kind&&a.target===act.target&&!!a.fort===!!act.fort)));
  if(!ok)throw new Error('Acción ilegal '+JSON.stringify(act));
  if(g.pending&&g.pending.type==='ACTIVATION'&&act.type!=='END_ACTIVATION'){applyAct(g,act);return g;}
  const p=g.active,P=g.players[p];let revealedNow=false;
  switch(act.type){
    case'PEEK_DECK':{g.pending.peeked=true;const top=P.deck[0];P.peek=top&&!top.hidden&&top.kind==='unit'?{unit:top.unit,n:g.turn}:(top&&!top.hidden?{unit:null,n:g.turn,sp:true}:null);
      const lu=Object.values(P.units).find(u=>!u.defeated&&(u.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&(ab.impl.type==='multi'?ab.impl.parts:[ab.impl]).some(q=>q.type==='peek_top')));
      announce(g,`${lu.name} («Flow of the Force»): el jugador ${p+1} mira la carta superior de su Mazo de Órdenes.`);return g;}
    case'TAKE_RESERVE':{P.peek=null;const c=P.reserve;P.reserve=null;P.discard.push(c);startActivation(g,c.unit);
      if(g.pending&&g.pending.type==='ACTIVATION'&&!g.pending.sub){const gen=reserveReact(g,1-p,p,c.unit),rq=gen.next().value;if(rq){g.pending.sub={action:'RES_REACT',queue:['r'],flow:gen,request:rq};g.pending.activePlayer=g.pending.player;g.pending.player=rq.player;}}break;}
    case'REVEAL':{revealedNow=true;P.noReserveNow=false;P.peek=null;const c=drawNext(g,p);if(!c)throw new Error('sin cartas');P.revealed=c;
      if(c.kind==='bt'){btStart(g,p,c);}else if(c.kind==='shatterpoint'){P.discard.push(c);g.pending={type:'SHATTERPOINT',player:p};g.phase='shatterpoint';}
      else{g.pending={type:'REVEALED_UNIT',player:p,unit:c.unit};g.phase='revealed';}break;}
    case'PUT_IN_RESERVE':case'PUT_BOTTOM':{revealedNow=true;const rc0=reserveCost(P,P.units[P.revealed.unit],g);P.force.cur-=rc0;const bottom=act.type==='PUT_BOTTOM';if(bottom)P.deck.push({kind:P.revealed.kind,unit:P.revealed.unit});else P.reserve=P.revealed;P.reservedThisTurn=true;if(!bottom){const T=Object.values(P.units).find(x=>!x.defeated&&(x.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='reserve_discount_tag'&&(P.units[P.revealed.unit].tags||[]).includes(ab.impl.tag)));if(T)g.thrawnRes={p,thrawn:T.id,res:P.revealed.unit,id:(T.abilityImpl.find(ab=>ab.impl&&ab.impl.type==='reserve_discount_tag')||{}).id};}announce(g,`Jugador ${p+1} gasta ${rc0} de Fuerza y pone ${bottom?'al fondo de su mazo de Órdenes':'en reserva'} la carta de ${P.units[P.revealed.unit].name}.`);
      if(!bottom&&P.reserve){reserveHeal(g,p,P.reserve.unit);reserveJump(g,p,P.reserve.unit);}
      const c=drawNext(g,p);P.revealed=c;
      if(c.kind==='bt'){btStart(g,p,c);}else if(c.kind==='shatterpoint'){ // la carta siguiente no puede ser en reserva; se resuelve como Punto de fractura
        P.discard.push(c);g.pending={type:'SHATTERPOINT',player:p};g.phase='shatterpoint';}
      else if(c.kind==='unit'&&P.reserve&&P.reserve.kind==='unit'&&P.reserve.unit!==c.unit&&(P.units[c.unit].abilityImpl||[]).some(x=>x.status==='auto'&&x.impl&&x.impl.type==='submerge')){g.pending={type:'REVEALED_UNIT',player:p,unit:c.unit};g.phase='revealed';} // FAQ 15: la carta revelada tras «Patience» puede usar su propia habilidad de reserva (no puede ir a reserva: ya hay una este Turno)
      else{P.discard.push(c);startActivation(g,c.unit);}break;}
    case'SABACC':{revealedNow=true;const ru=P.units[P.revealed.unit],ab=ru.abilityImpl.find(x=>x.impl&&x.impl.type==='sabacc_shift');
      markT(g,p,ru.id,ab);giveStatus(g,p,ru.id,act.st);P.force.cur=Math.min(P.force.max,P.force.cur+2);
      announce(g,`${ru.name} («${ab.name}»): gana ${STATUS[act.st]||act.st}, recupera 2 de Fuerza y su carta de Orden se baraja en el Mazo de Órdenes; se revela la siguiente carta (no puede ponerse en reserva).`);
      shuffleIn(g,p,P.revealed);const c=drawNext(g,p);P.revealed=c;P.noReserveNow=true;
      if(c.kind==='bt'){btStart(g,p,c);}else if(c.kind==='shatterpoint'){P.discard.push(c);g.pending={type:'SHATTERPOINT',player:p};g.phase='shatterpoint';}
      else{g.pending={type:'REVEALED_UNIT',player:p,unit:c.unit};g.phase='revealed';}break;}
    case'SUBMERGE_TOP':case'SUBMERGE_BOTTOM':{revealedNow=true;const rc=P.reserve,top=act.type==='SUBMERGE_TOP',ab=(P.units[P.revealed.unit].abilityImpl||[]).find(x=>x.impl&&x.impl.type==='submerge');
      if(top)P.deck.unshift({kind:rc.kind,unit:rc.unit});else P.deck.push({kind:rc.kind,unit:rc.unit});
      if(P.reservedThisTurn){ // FAQ 15 (Obi-Wan «Patience» + Nossor Ri «Opportunistic Usurper»): sólo una carta de Orden puede ponerse en reserva por Turno → la Unidad se activa en lugar de pasar a reserva
        P.reserve=null;announce(g,`${P.units[P.revealed.unit].name} («${ab.name}»): la carta en reserva de ${P.units[rc.unit].name} va ${top?'arriba':'abajo'} del mazo de Órdenes; como ya se puso una carta en reserva este Turno, ${P.units[P.revealed.unit].name} se activa.`);
        const rv=P.revealed;P.discard.push(rv);startActivation(g,rv.unit);break;}
      P.reserve=P.revealed;P.reservedThisTurn=true;
      announce(g,`${P.units[P.revealed.unit].name} («${ab.name}»): la carta en reserva de ${P.units[rc.unit].name} va ${top?'arriba':'abajo'} del mazo de Órdenes y la carta de esta Unidad pasa a la reserva.`);
      reserveHeal(g,p,P.reserve.unit);reserveJump(g,p,P.reserve.unit);
      const c=drawNext(g,p);P.revealed=c;
      if(c.kind==='bt'){btStart(g,p,c);}else if(c.kind==='shatterpoint'){P.discard.push(c);g.pending={type:'SHATTERPOINT',player:p};g.phase='shatterpoint';}
      else if(c.kind==='unit'&&P.reserve&&P.reserve.kind==='unit'&&P.reserve.unit!==c.unit&&(P.units[c.unit].abilityImpl||[]).some(x=>x.status==='auto'&&x.impl&&x.impl.type==='submerge')){g.pending={type:'REVEALED_UNIT',player:p,unit:c.unit};g.phase='revealed';} // FAQ 15: la carta revelada tras «Patience» puede usar su propia habilidad (ya hay una carta puesta en reserva este Turno: no puede ir a reserva)
      else{P.discard.push(c);startActivation(g,c.unit);}break;}
    case'ACTIVATE':{P.noReserveNow=false;P.discard.push(P.revealed);startActivation(g,P.revealed.unit);break;}
    case'OWTF_CONTROL':{const i=P.deck.findIndex(c=>c.kind==='unit'&&c.unit===act.unit);if(i<0)throw new Error('Acción ilegal');const c=P.deck.splice(i,1)[0];P.revealed=c;
      const r=new RNG((g.rngState^0x51ed270b)>>>0);for(let k=P.deck.length-1;k>0;k--){const j=r.int(k+1);[P.deck[k],P.deck[j]]=[P.deck[j],P.deck[k]];}
      announce(g,`${P.units[act.unit].name} («Control»): se busca su Carta de Orden en el Mazo de Órdenes y se revela en lugar de la Carta de Punto de fractura; se baraja el Mazo de Órdenes.`);
      g.pending={type:'REVEALED_UNIT',player:p,unit:c.unit};g.phase='revealed';break;}
    case'PICK_UNIT':{ // 447: «cuando una Unidad aliada Rebel Alliance es elegida para activarse con una carta de Punto de fractura, sus personajes tienen Impact 2 y Sharpshooter 2 hasta el final del Turno»
      const UA=P.units[act.unit];
      if((UA.tags||[]).includes('Rebel Alliance')&&Object.values(P.units).some(h=>!h.defeated&&(h.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='multi'&&ab.impl.parts.some(q=>q.type==='shatter_kw')))){
        const kwN=(()=>{for(const h of Object.values(P.units))for(const ab of (h.abilityImpl||[]))if(ab.impl&&ab.impl.type==='multi'){const q=ab.impl.parts.find(q=>q.type==='shatter_kw');if(q)return q.Impact||1;}return 1;})(); // 2026: Impact [1] y Sharpshooter [1]
        UA.tempKw=UA.tempKw||[];for(const k of ['Impact','Sharpshooter']){UA.kwArg[k]=(UA.kwArg[k]||0)+kwN;UA.tempKw.push([k,kwN]);}
        announce(g,`${UA.name} se activa con una carta de Punto de fractura: sus personajes tienen Impact ${kwN} y Sharpshooter ${kwN} hasta el final del Turno.`);}
      if(g.mission){const cs=g.mission.deck[g.mission.conf];if(cs&&cs.ssAbility){UA.abilityImpl=(UA.abilityImpl||[]).filter(x=>!x.ssTemp);UA.abilityImpl.push(JSON.parse(JSON.stringify(cs.ssAbility)));
        announce(g,`«${g.mission.name||'Sabotage Showdown'}»: ${UA.name} gana la habilidad «${cs.ssAbility.name}» de la carta «${cs.name}» hasta el final del Turno.`);}}
      startActivation(g,act.unit);
      shatterPickEffects(g,p,act.unit,false);
      break;}
    case'DECOY':{const D=P.units[act.unit],o=(g.objectives||[]).find(x=>x.id===act.obj),pc=g.chars[act.char];
      // 1096-1100 (MOV-COLOCAR): el objeto se coloca EN CUALQUIER SITIO dentro del alcance indicado, medido desde el objeto de referencia; elige el jugador (no el motor)
      announce(g,`${D.name} («Decoy»): se elige el objetivo ${o.id} y a ${P.units[pc.unit].name}; los personajes de ${D.name} se colocan a Alcance 1 de él y después él se coloca a Alcance 1 del objetivo. El jugador elige dónde.`);
      const mv=Object.values(g.chars).filter(c=>c.owner===g.active&&c.unit===D.id&&!c.defeated&&c.placed!==false&&c.id!==pc.id).map(c=>c.id);
      g.pending.decoyPlace={queue:[...mv.map(id=>({id,ref:pc.id})),{id:pc.id,ref:'obj:'+o.id}]};
      if(!decoyOpts(g).length)decoyAdvance(g,true);
      break;}
    case'DECOY_PLACE':{const q=g.pending.decoyPlace&&g.pending.decoyPlace.queue[0];if(!q||act.char!==q.id)throw new Error('colocación de Decoy fuera de orden');
      const ok=decoyOk(g,q,act.x,act.y);if(!ok)throw new Error('colocación de Decoy ilegal (fuera de alcance 1 o sin hueco)');
      const c=g.chars[q.id];c.x=act.x;c.y=act.y;c.z=ok.z;decoyAdvance(g,false);break;}
    case'SPEND_FORCE_REROLL':{revealedNow=true; // alternativa del Punto de fractura (p.22): 1 Fuerza, REVELA la siguiente carta del mazo y LUEGO devuelve la de Punto de fractura al mazo y baraja
      P.force.cur-=1;const sp=P.discard.pop();
      let c=(P.deck.length||P.discard.length)?drawNext(g,p):null;
      shuffleIn(g,p,sp);
      if(!c)c=drawNext(g,p);
      P.revealed=c;
      if(c.kind==='bt'){btStart(g,p,c);}else if(c.kind==='shatterpoint'){P.discard.push(c);g.pending={type:'SHATTERPOINT',player:p};}
      else{P.discard.push(c);announce(g,`Jugador ${p+1} activa obligatoriamente ${P.units[c.unit].name}.`);startActivation(g,c.unit);}break;}
    case'PICK_STATUS':{const u=P.units[g.pending.unit];delete u.status[act.status];announce(g,`Se retira el estado ${act.status}.`);coverStep(g,g.pending.unit);break;}
    case'END_ACTIVATION':endActivation(g);break;
  }
  if(revealedNow&&P.revealed&&P.revealed.kind==='unit')P.startFxFor=g.turn+':'+P.revealed.unit;
  if(revealedNow&&g.pending&&g.pending.type!=='EFFECT_OPT'){const q=[...(g.jumpQ?[{p:g.jumpQ.p,unit:g.jumpQ.unit,id:g.jumpQ.id,kind:'reserve_jump'}]:[]),...revealEffects(g,p)];g.jumpQ=null;if(q.length){g.resume=g.pending;g.pending={type:'EFFECT_OPT',player:p,queue:q};announce(g,'Has revelado una carta de Orden: efectos de las unidades.');}}
  // El libro no cubre el caso: sin unidades en pie no hay a quién activar → el turno pasa (con aviso) y el rival sigue.
  if(g.pending&&g.pending.type==='SHATTERPOINT'&&!Object.values(g.players[g.pending.player].units).some(u=>!u.defeated)){
    announce(g,`Jugador ${g.pending.player+1} no tiene unidades que activar: su turno pasa.`);g.current=null;endActivation(g);}
  return g;
}
// Efectos de «cuando una Unidad aliada es elegida para activarse con una carta de Punto de fractura» (Hera «We Have Hope», Mace Windu «Shatterpoint»).
// Se resuelven al abrirse la activación (pending ACTIVATION sin sub). Si startActivation dejó otro pending antes (Herida con varios estados, Resguardo, etc.), se aplazan a enterActivation (auditoría 34).
function shatterPickEffects(g,p,unitId,deferred){
  const P=g.players[p],UA=P.units[unitId];
  if(!(g.pending&&g.pending.type==='ACTIVATION'&&!g.pending.sub)){if(!deferred)g.shatterDef={p,unit:unitId};return;}
  g.shatterDef=null;
      // 175 (Mace Windu, Shatterpoint): antes de que la Unidad elegida se active, efecto según la Postura activa de Mace
      {const M=Object.values(P.units).find(h=>!h.defeated&&(h.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='shatter_stance_effect'));
       if(M&&g.pending&&g.pending.type==='ACTIVATION'&&!g.pending.sub){const mc=Object.values(g.chars).filter(c=>c.owner===p&&c.unit===M.id&&!c.defeated).map(c=>c.id),sn=M.stance&&M.stance.stance;
        if(mc.length&&sn==='Form VII Vaapad'){announce(g,`${M.name} («Shatterpoint»): antes de activar a ${UA.name}, un personaje de ${M.name} puede hacer DASH y luego un ataque de 5 dados.`);
          g.pending.sub={action:'MOVE',queue:mc,kinds:['run'],tactic:true,reaction:true,onePick:true,thenAttack:{dice:5,meleeOnly:false,sameTargets:false,maxRange:null,atkUnit:M.id}};}
        else if(mc.length&&sn==='Jedi Master'){P.force.cur=Math.min(P.force.max,P.force.cur+2);announce(g,`${M.name} («Shatterpoint»): antes de activar a ${UA.name}, recupera 2 de Fuerza y un personaje de ${M.name} puede curar 3.`);
          if(M.damage>0||Object.keys(M.status).length)g.pending.sub={action:'TACTIC_HEAL',queue:[M.id,M.id,M.id],seq:['any','any','any'],seqI:0,dmgN:1};}}}
      // 468 (Hera): si fue elegida para activarse con una carta de Punto de fractura, resuelve el efecto sin gastar Momentum
      {const UAh=P.units[unitId],hab=(UAh.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='we_have_hope');
       if(hab&&g.pending&&g.pending.type==='ACTIVATION'){g.resume=g.pending;g.pending={type:'EFFECT_OPT',player:p,queue:[{p,unit:UAh.id,id:hab.id,kind:'hope',stage:'use',free:true}]};announce(g,`${UAh.name} se activa con una carta de Punto de fractura: puede resolver «${hab.name}» sin gastar Momentum.`);}}
}
function enterActivation(g,unitId){
  {const bb=g.btBuff,Ua=g.players[g.active].units[unitId];
   if(bb&&bb.pending&&bb.owner===g.active&&Ua){bb.pending=false;
     if(bb.kind==='gambit'){Ua.abilityImpl=[...(Ua.abilityImpl||[]),{...GAMBIT}];announce(g,`${Ua.name} gana «Apuesta temeraria» durante esta activación.`);}
     else{bb.active=true;bb.unit=unitId;}}}
  g.actWoundedEnemy=false;g.actAttacked=false;g.actWoundedRoles=[];for(const c of Object.values(g.chars)){c.bonusAtk=0;c.bonusExpose=false;}g.pending={type:'ACTIVATION',player:g.active,unit:unitId,actionsUsed:[],abilUsed:{},tactics:tacticsFor(g,g.active,unitId).map(a=>a.id)};
  if(g.shatterDef&&g.shatterDef.unit===unitId&&g.shatterDef.p===g.active){const d=g.shatterDef;g.shatterDef=null;shatterPickEffects(g,d.p,unitId,true);}}
export function startActivation(g,unitId){
  const P=g.players[g.active],u=P.units[unitId];strikeGrant(g,g.active,unitId);
  if(jailCaptured(g,u)){jailLockedUp(g,unitId);return;}
  if(g.op&&g.op.id==='jailbreak'&&g.op.stage===1&&u.offDuty){jailReportStart(g,unitId);return;}
  g.current=unitId;g.phase='activation';g.activationEnded=false;
  // Paso 4 (p.39 act.2): si herida → Lesión, quita daño y un estado; quita Resguardo.
  if(u.wounded){u.wounded=false;u.injuries+=1;u.damage=0;
    const st=Object.keys(u.status);
    announce(g,`${u.name}: la ficha de Herida pasa a Lesión y se retira todo el daño.`);
    if(st.length===1){delete u.status[st[0]];announce(g,`Se retira el estado ${st[0]}.`);}
    else if(st.length>1){g.pending={type:'REMOVE_STATUS',player:g.active,unit:unitId,options:st};}
  }
  if(!g.pending||g.pending.type!=='REMOVE_STATUS')coverStep(g,unitId);
}
// Paso 2.B de la activación: retirar todas las fichas de Resguardo. 27 (Baylan Skoll, innata): al inicio de la activación de OTRA Unidad aliada,
// cuando fuera a retirar su Resguardo, puede elegir no hacerlo; si no lo retira, al final de esa activación retira todas sus fichas.
function coverStep(g,unitId){
  const p=g.active,u=g.players[p].units[unitId];
  if(g.op&&g.op.id==='extract'&&g.op.stage===2&&mountedUnit(g,p,unitId)&&g.mountAsk!==g.turn+':'+unitId){g.mountAsk=g.turn+':'+unitId;g.pending={type:'OPCHOICE',player:p,then:'mount',unit:unitId,options:mountOptions()};announce(g,`${u.name} es Infantería Montada: al inicio de su activación debe Desembarcar o dar Fuego de cobertura.`);return;}
  if(g.op&&g.op.id==='trigger'&&g.sopFor!==g.turn){g.sopFor=g.turn;const so=sopOptions(g,p);if(so.length){g.pending={type:'OPSOP',player:p,unit:unitId,options:so};announce(g,'Strength of Purpose: antes de activar la Unidad, elige quitar un Momentum de un lado o dar un Morale Boost a una Unidad aliada.');return;}}
  if(u&&u.cover>0){
    const kp=Object.values(g.players[p].units).find(V=>!V.defeated&&V.id!==unitId&&(V.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&(ab.impl.type==='multi'?ab.impl.parts:[ab.impl]).some(i=>i.type==='cover_keep')));
    if(kp){g.pending={type:'KEEPCOVER',player:p,unit:unitId,src:kp.id,n:u.cover};announce(g,`${u.name} va a retirar su Resguardo al inicio de la activación; ${kp.name} («Impatience for Victory Will Guarantee Defeat») permite elegir no retirarlo.`);return;}
  }
  if(u)u.cover=0;
  enterActivation(g,unitId);
}
H.shuffleIn=(g,p,card)=>shuffleIn(g,p,card);
function shuffleIn(g,p,card){const P=g.players[p];
  if(g.viewer===undefined){P.deck.push({kind:card.kind,unit:card.unit,card:card.card,src:card.src});const r=rngOf(g);r.shuffle(P.deck);save(g,r);}
  else if(p===g.viewer){P.deck.push({kind:card.kind,unit:card.unit,card:card.card,src:card.src,salt:Math.floor(g.priv.next()*1e12).toString(36)});g.priv.shuffle(P.deck);}
  else P.deck.push({hidden:true});
  if(g.viewer!==undefined)newEpoch(g,p);}
// Efectos de final de activación sin elección (paso 4 de la activación)
function endActivationEffects(g,p,u){
  if(_curTA(g)==='refresh'&&_nearInactive(g,p,u.id)){const Pp=g.players[p],add=Math.min(1,Pp.force.max-Pp.force.cur);Pp.force.cur+=add;announce(g,`«Neutral Zone» (Ventaja Táctica): ${u.name} termina su activación a Alcance 2 de un objetivo Inactivo; refresca ${add} de Fuerza.`);}
  if(u.coverKept){u.coverKept=false;if(u.cover>0){const n=u.cover;u.cover=0;announce(g,`${u.name}: fin de la activación; retira ${n>1?'todas sus fichas de Resguardo':'su ficha de Resguardo'} («Impatience for Victory Will Guarantee Defeat»).`);}}
  for(const ab of (u.abilityImpl||[]))if(ab.status==='auto'&&ab.impl&&ab.impl.type==='triggered'&&ab.impl.trigger==='end_activation'&&(ab.impl.ops||[]).some(o=>o.op==='shuffle_card_if_no_wound')){
    const P=g.players[p];const inDeck=P.deck.some(c=>c.unit===u.id)||(P.reserve&&P.reserve.unit===u.id);
    if(!g.actWoundedEnemy&&!inDeck){const i=P.discard.findIndex(c=>c.kind==='unit'&&c.unit===u.id);
      if(i>=0){const card=P.discard.splice(i,1)[0];shuffleIn(g,p,card);announce(g,`${u.name} («${ab.name}»): ningún personaje de la unidad Hirió a una unidad enemiga en esta activación; su carta de Orden se baraja en el mazo de Orden.`);}}}}
function momReducers(g,src){ // Krennic (id 5): otra Unidad aliada que NO está Herida, con Fuerza suficiente
  const out=[];if(!src)return out;const P=g.players[src.owner];
  for(const u of Object.values(P.units)){if(u.defeated||u.wounded||u.id===src.unit)continue;
    for(const ab of (u.abilityImpl||[]))if(ab.status==='auto'&&ab.impl&&ab.impl.type==='reduce_opp_momentum'&&P.force.cur>=(ab.force||0))out.push({unit:u.id,ab:ab.id,cost:ab.force||0,name:ab.name});}
  return out;}
function endActivation(g){
  g.activationEnded=false;
  for(const c of Object.values(g.chars))if(c.focus)c.focus=false; // SWP01 455: el dado de Concentración vale para el siguiente ataque de «esta activación»; no pasa a la siguiente
  for(const pl of g.players)for(const Ux of Object.values(pl.units))if(Ux.nextAtkBonus)Ux.nextAtkBonus=null;
  // Ventaja «Reset the Clock» (DOC18): al final del primer Turno del Aggressor, retira un Momentum del Struggle Tracker (cada Turno tiene una activación: se pone en cola al terminarla)
  if(g.meter&&g.meter.ko&&g.active===g.aggressor&&!g.aggFirstDone){g.aggFirstDone=true;const V=g.adv&&g.adv[g.aggressor];
    if(V&&V.names.includes('Reset the Clock')){announce(g,`${g.players[g.aggressor].units[V.unit].name} («Reset the Clock»): al final del primer Turno del Aggressor, retira un Momentum del Struggle Tracker.`);koQueue(g,g.aggressor,'gain');}}
  // Ventaja «Friends in High Places» (DOC23): al final de la activación de la Unidad Veterana, decisión (cola ADV_ASK)
  if(g.adv&&g.current!=null&&g.activeEndSeen!==g.turn+':'+g.current){g.activeEndSeen=g.turn+':'+g.current;for(const pp of [0,1]){const V=g.adv[pp];if(V&&V.names.includes('Friends in High Places')&&V.unit===g.current&&g.active===pp)(g.advQ=g.advQ||[]).push({kind:'friends',player:pp,holder:V.unit,unit:V.unit});}}
  // Ventaja «Provide Intel» (DOC23): al final de cada uno de tus Turnos, si un personaje de la Unidad disputa un objetivo Activo, pon 1 ficha de Fuerza en su Carta de Unidad; con 3 o más, retíralas y añade o retira 1 Momentum (a tu elección)
  if(g.adv&&g.active!=null&&g.intelDone!==g.turn+':'+g.active){g.intelDone=g.turn+':'+g.active;const V=g.adv[g.active];
    if(V&&V.names.includes('Provide Intel')){const U=g.players[g.active].units[V.unit];
      if(U&&!U.defeated&&(g.objectives||[]).some(o=>o.active&&contesting(g,o)[g.active].some(c=>c.unit===V.unit&&!c.defeated))){U.intelTok=(U.intelTok||0)+1;announce(g,`${U.name} («Provide Intel»): pone una ficha de Fuerza en su Carta de Unidad (${U.intelTok}).`);
        if(U.intelTok>=3&&g.meter&&g.meter.ko){U.intelTok=0;announce(g,`${U.name} («Provide Intel»): retira las fichas y el jugador ${g.active+1} puede añadir o retirar 1 Momentum.`);(g.momQueue=g.momQueue||[]).push(g.active);(g.momSrc=g.momSrc||[]).push({asked:true,kind:'intel'});}}}}
  if(g.momQueue&&g.momQueue.length&&g.momSrc&&g.momSrc[0]&&!g.momSrc[0].asked){const rs=momReducers(g,g.momSrc[0]);
    if(rs.length){g.pending={type:'MOMRED',player:g.momSrc[0].owner,options:rs};announce(g,`Una unidad aliada quedó Herida: puedes usar «${rs[0].name}» para que el rival gane un Momentum menos.`);return;}
    g.momSrc[0].asked=true;}
  while(g.momQueue&&g.momQueue.length&&g.momSrc&&g.momSrc[0]&&g.momSrc[0].conv&&!koLegalSides(g,g.momQueue[0],g.momSrc[0].mode).length){g.momQueue.shift();g.momSrc.shift();} // sin casillas legales: no se resuelve
  if(g.momQueue&&g.momQueue.length){const cv=g.momSrc&&g.momSrc[0]&&g.momSrc[0].conv?g.momSrc[0]:null;g.pending={type:'MOMENTUM',player:g.momQueue[0]};announce(g,cv?`Key Operations: el jugador ${g.momQueue[0]+1} debe ${cv.mode==='add'?'añadir':'retirar'} 1 Momentum ${cv.mode==='add'?'a':'de'} cualquier lado del Medidor.`:`Una unidad quedó Herida: el jugador ${g.momQueue[0]+1} puede añadir o retirar un Momentum de cualquier lado.`);return;}
  const p=g.active,P=g.players[p],u=P.units[g.current];
  if(u&&!u.defeated)endActivationEffects(g,p,u);
  if(u&&!u.defeated)jailActEnd(g,p,u);
  if(u&&startEndEffects(g,p,u))return;
  endActivation2(g);
}
// 499 (Baze y Chirrut): al determinar el control de un objetivo Activo que TODOS los personajes de la Unidad disputan, si hay empate, puede gastar 1 Fuerza
function tieForce(g){
  for(const o of g.objectives||[]){if(!o.active)continue;
    const cs=contesting(g,o),lvl=q=>cs[q].filter(c=>Math.abs(c.z-o.z)<=GeoG.rangeMM(GeoG.CFG.levelDiff)).length;let a=lvl(0),b=lvl(1);if(a===0&&b===0){a=cs[0].length;b=cs[1].length;}
    if(!(a===b&&a>0))continue;
    for(const q of [0,1]){const P=g.players[q];if(P.force.cur<1)continue;
      for(const U of Object.values(P.units)){if(U.defeated||!(U.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='tie_force'))continue;
        const mine=Object.values(g.chars).filter(c=>c.owner===q&&c.unit===U.id&&!c.defeated);if(!mine.length||!mine.every(c=>cs[q].some(x=>x.id===c.id)))continue;
        if((g.tieAsked||{})[g.turn+':'+o.id+':'+U.id])continue;return{p:q,o,u:U};}}}
  return null;}
function endActivation2(g){
  {const bb=g.btBuff;if(bb&&!bb.pending){if(bb.kind==='gambit'){for(const pl of g.players)for(const Ux of Object.values(pl.units))if((Ux.abilityImpl||[]).some(a=>a.id==='bt_gambit'))Ux.abilityImpl=Ux.abilityImpl.filter(a=>a.id!=='bt_gambit');}
    else if(bb.strain&&bb.unit&&g.players[bb.owner].units[bb.unit]&&!g.players[bb.owner].units[bb.unit].defeated){announce(g,`«Vuelve su fuerza contra ellos»: ${g.players[bb.owner].units[bb.unit].name} gana ${STATUS.STRAIN}.`);giveStatus(g,bb.owner,bb.unit,'STRAIN');}
    g.btBuff=null;}}

  const p=g.active,P=g.players[p],u=P.units[g.current];
  if(g.mission&&g.chAsked!==g.turn&&g.actWoundedEnemy&&!g.meter.ko){const c=g.mission.deck[g.mission.conf],Ux=u;
    if(Ux&&!Ux.defeated&&Ux.role===c.challenging&&P.force.cur>=1){g.pending={type:'CHALLENGE',player:p,unit:Ux.id};announce(g,`${Ux.name} («Challenging the Odds» — ${c.challenging}) Hirió a una Unidad enemiga: puedes gastar 1 Fuerza para mover la ficha de Confrontación una casilla hacia tus Predominio.`);return;}}
  {const tq=tieForce(g);if(tq){g.pending={type:'TIEFORCE',player:tq.p,obj:tq.o.id,unit:tq.u.id};announce(g,`${tq.u.name} («Baze y Chirrut»): empate en el objetivo ${tq.o.id}; el jugador ${tq.p+1} puede gastar 1 Fuerza para retirar la ficha de Control del oponente.`);return;}}
  // Paso 8/9: control de objetivos (módulo objetivos pendiente), movimiento del medidor
  const first=g.turn===0;
  determineControl(g,g.log);
  for(const c of Object.values(g.chars))delete c.contestObj;
  clearTempTags(g);
  for(const pl of g.players)for(const Ux of Object.values(pl.units))if(Ux.tempKwNames&&Ux.tempKwNames.length){Ux.keywords=(Ux.keywords||[]).filter(k=>!Ux.tempKwNames.includes(k));Ux.tempKwNames=[];}
  for(const pl of g.players)for(const Ux of Object.values(pl.units))if((Ux.abilityImpl||[]).some(x=>x.ssTemp))Ux.abilityImpl=Ux.abilityImpl.filter(x=>!x.ssTemp);
  for(const pl of g.players)for(const Ux of Object.values(pl.units))if(Ux.tempKw&&Ux.tempKw.length){for(const [k,n] of Ux.tempKw)Ux.kwArg[k]=Math.max(0,(Ux.kwArg[k]||0)-n);Ux.tempKw=[];}
  let res=null;
  if(g.meter.ko){ // Key Operations: no hay movimiento de la ficha de Confrontación
    if(p!==g.aggressor&&momAllFull(g.meter)&&!g.meter.struggle){g.meter.struggle=true;announce(g,'Todas las casillas de Momentum están llenas: la ficha de Struggle se coloca en la casilla central.');}
    if(g.op&&deftGate(g,p))return;
    if(g.op&&opTurnEnd(g,p))return;
    delete g.deftSel;
    if(p===g.aggressor&&momAllFull(g.meter)&&g.winner==null){announce(g,'Countdown: el Aggressor no ha ganado y todas las casillas están llenas; gana el Sentinel.');g.winner=1-g.aggressor;g.phase='over';g.pending=null;return;}}
  else if(g.le){res=null;}
  else{const two=g.mission&&MISSIONS[g.mission.id].prio==='two',mk=(g.objectives||[]).filter(o=>o.priority&&o.active);
    const pri=g.mission&&(two?(mk.length>=2&&mk.every(o=>o.control===p)):mk.some(o=>o.control===p));
    if(pri)announce(g,'Controlas un objetivo activo con ficha de Objetivo prioritario: la ficha de Confrontación se mueve una casilla adicional.');
    res=endOfTurnMeter(g.meter,p,controlledBy(g,p)+(pri&&!first?1:0),first,g.log);
    if(!two||pri)for(const o of g.objectives||[])delete o.priority;}
  if(g.pendingWin!==undefined){res={win:g.pendingWin};g.pendingWin=undefined;}
  if(res&&res.win!==undefined){g.meter.claimed[res.win]++;announce(g,`Jugador ${res.win+1} gana la confrontación (${g.meter.claimed[res.win]}/2).`);
    if(g.meter.claimed[res.win]>=2){g.winner=res.win;g.phase='over';g.pending=null;return;}
    focusAura(g,1-res.win);
    // 445 (Cassian): cuando un jugador reclama una Carta de Lucha, tira 3 dados de ataque; cada Unidad enemiga que dispute un objetivo activo sufre 1 de daño por HIT y CRIT
    for(const pl of [0,1])for(const Ux of Object.values(g.players[pl].units)){if(Ux.defeated||res.win===pl||!(Ux.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='struggle_blast'))continue; // 2026: sólo cuando OTRO jugador reclama la Carta de Lucha
      const ab=Ux.abilityImpl.find(ab=>ab.impl&&ab.impl.type==='struggle_blast');const r=rngOf(g);const f=rollAttack(r,ab.impl.dice);save(g,r);const n=f.filter(x=>x==='HIT'||x==='XP').length; // DOC50 v1.4: «por cada [STRIKE] y [EXPERTISE]» (no CRIT)
      announce(g,`${Ux.name} («${ab.name}»): tira ${ab.impl.dice} dados de ataque (${f.join(', ')}); ${n} HIT/CRIT.`);
      if(n>0){const hit=new Set();for(const o of (g.objectives||[]).filter(o=>o.active!==false)){const c=contesting(g,o);for(const q of c[1-pl])hit.add(q.unit+'|'+(1-pl));}
        for(const k of hit){const [uid,ow]=k.split('|');applyDamage(g,+ow,uid,n);}}}
    resetMeter(g.meter);resetObjectives(g);
    priorityMark(g);
    if(g.mission){g.mission.conf++;g.confIdx++;const c=g.mission.deck[g.mission.conf];g.mission.map=0;
      if(c.maps.length>1){g.mission.needMap=1-res.win;announce(g,`Nueva confrontación: «${c.name}» (fase ${g.mission.conf+1}).`);}
      else{for(const o of g.objectives)o.active=c.maps[0].active.includes(o.id);announce(g,`Nueva confrontación: «${c.name}»; objetivos activos ${c.maps[0].active.join(', ')}.`);}}
    else if(g.objectiveSets&&g.objectiveSets.length){g.confIdx++;const set=g.objectiveSets[g.confIdx%g.objectiveSets.length];for(const o of g.objectives)o.active=set.includes(o.id);
      announce(g,`Nueva confrontación: objetivos activos ${set.join(', ')}.`);}}
  if(g.mission&&MISSIONS[g.mission.id].reveal&&g.mission.conf>=1&&!(res&&res.win!==undefined)&&!g.meter.ko&&g.winner==null&&controlledBy(g,p)>=3){
    const opp=1-p,po=g.players[opp];
    if(po.force.cur>=1||(g.meter.dom[opp]||[]).length>0){g.pending={type:'STRUGGLE_REVEAL',player:opp,active:p,unit:u&&u.id};g.phase='struggle_reveal';
      announce(g,`«First Contact»: el jugador ${p+1} controla ${controlledBy(g,p)} objetivos Activos y nadie ha ganado la Confrontación: el jugador ${opp+1} puede gastar 1 Fuerza o 1 Momentum para revelar al azar otra Carta de Confrontación apartada de la misma Fase.`);return;}}
  endTail(g,p,u);}
function endTail(g,p,u){const P=g.players[p];
  // Paso 10: derrota
  if(u&&u.injuries>=u.durability){u.defeated=true;for(const c of Object.values(g.chars))if(c.owner===p&&c.unit===u.id)c.defeated=true;announce(g,`${u.name} es derrotada.`);if(g.le&&LEH.defeated)LEH.defeated(g,p,u);recomputeTags(g,g.players[0].units[u.id]===u?0:1);
    purgeUnitCards(g,p,u);}
  // Paso 11: renovar si no quedan cartas en mazo ni reserva
  if(P.deck.length===0&&P.reserve===null&&!(g.le&&p===1)){
    // 243 (Lando, Hedged Bets): antes de renovar el Mazo de Órdenes, elige una Unidad por cada Fuerza lista
    const hb=Object.values(P.units).find(h=>!h.defeated&&(h.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='hedged_bets'));
    if(hb&&P.force.cur>0){g.pending={type:'HEDGED',player:p,left:P.force.cur,unit:hb.id};g.phase='hedged';announce(g,`${hb.name} («Hedged Bets»): antes de renovar el Mazo de Órdenes, elige una Unidad por cada Fuerza lista (${P.force.cur}).`);return;}
    renewDeck(g,p);}
  owtfEndTurn(g,p,new RNG((g.rngState^(g.turn*2654435761))>>>0));if(g.le){leAfterActivation(g,p,u);return;}g.turn++;g.active=1-p;beginTurn(g);
}

// ===== «First Contact»: Clever Ploy y revelado de Cartas de Confrontación apartadas =====
const _chars=(g,o,u)=>Object.values(g.chars).filter(c=>c.owner===o&&c.unit===u&&!c.defeated&&c.placed!==false);
function _ployAlive(g,p){return Object.values(g.players[p].units).filter(u=>!u.defeated);}
function ployOptions(g,pd){const p=pd.player,P=g.players[p],k=pd.kind,c=g.mission.deck[g.mission.conf];
  if(pd.stage==='cond')return[...Object.keys(g.players[p].units[pd.unit].status).map(st=>({type:'PLOY_COND',st})),{type:'PLOY_COND',st:null}];
  if(k==='c3'){const o=[{type:'PLOY_REFRESH'}];
    for(const u of _ployAlive(g,p))if(_chars(g,p,u.id).length)o.push({type:'PLOY_DASH',unit:u.id});
    if(P.reserve==null)for(const u of _ployAlive(g,p))if(P.deck.some(d=>d.kind==='unit'&&d.unit===u.id))o.push({type:'PLOY_SEARCH',unit:u.id});
    return o;}
  if(k==='move')return _ployAlive(g,p).filter(u=>u.role===c.ploy.role&&_chars(g,p,u.id).length).map(u=>({type:'PLOY_MOVE',unit:u.id}));
  if(k==='heal3')return _ployAlive(g,p).map(u=>({type:'PLOY_HEAL',unit:u.id}));
  if(k==='inj')return _ployAlive(g,p).filter(u=>u.injuries>0).map(u=>({type:'PLOY_INJ',unit:u.id}));
  if(k==='obj')return[{type:'PLOY_SKIP'},...(g.objectives||[]).filter(o=>o.active).map(o=>({type:'PLOY_OBJ',id:o.id}))];
  return[];}
function ployStep(g){const Y=g.ploy;
  if(Y.i>=2){const c=g.mission.deck[g.mission.conf];
    if(c.ploy.kind==='obj'){for(const id of Y.objs){const o=g.objectives.find(x=>x.id===id);if(o){o.control=null;announce(g,`Clever Ploy: se retiran las fichas de Control del objetivo ${id}.`);}}}
    g.pending=Y.ret;g.phase='shatterpoint';g.ploy=null;return;}
  const p=Y.order[Y.i],c=g.mission.deck[g.mission.conf],k=c.ploy.kind;
  const pd={type:'PLOY',player:p,kind:k,stage:'main'};
  let o=ployOptions(g,pd);
  if(k==='inj'&&!o.length){const P=g.players[p];const add=Math.min(2,P.force.max-P.force.cur);P.force.cur+=add;announce(g,`Clever Ploy «${c.name}»: el jugador ${p+1} no tiene Unidades Heridas (Injured) y no retira ninguna ficha: refresca ${add} de Fuerza.`);Y.i++;return ployStep(g);}
  if(!o.length||(k==='obj'&&o.length===1)){announce(g,`Clever Ploy «${c.name}»: el jugador ${p+1} no tiene nada que elegir.`);Y.i++;return ployStep(g);}
  g.pending=pd;g.phase='ploy';announce(g,`Clever Ploy «${c.name}» (jugador ${p+1}): ${c.ploy.text}`);}
function ployNext(g){g.ploy.i++;ployStep(g);}
function _ployMoveSub(g,p,unit,kinds,one){const ids=_chars(g,p,unit).map(c=>c.id);
  g.pending={type:'ACTIVATION',player:p,unit,ploy:true,sub:{action:'MOVE',queue:ids,...(kinds?{kinds}:{}),tactic:true,reaction:true,...(one?{onePick:true}:{})}};g.phase='activation';}
function _ployBlock(g,p,unit){if(p===g.active){g.ployNoAct=g.ployNoAct||[];g.ployNoAct.push(unit);}}
function ployApply(g,act){const pd=g.pending;
  if(act.type==='PLOY_GO'){pd.ployDone=true;g.ploy={order:[g.active,1-g.active],i:0,ret:pd,objs:[]};announce(g,`No se baraja la carta de Punto de fractura: se resuelve el Clever Ploy de «${g.mission.deck[g.mission.conf].name}», empezando por el jugador activo.`);ployStep(g);return g;}
  if(act.type==='STRUGGLE_NO'||act.type==='STRUGGLE_FORCE'||act.type==='STRUGGLE_MOM'){
    const opp=pd.player,Pp=g.players[opp],p=pd.active,u=pd.unit?g.players[p].units[pd.unit]:null;g.pending=null;
    if(act.type!=='STRUGGLE_NO'){
      if(act.type==='STRUGGLE_FORCE')Pp.force.cur-=1;else removeMomentum(g.meter,opp,g.log);
      const M=MISSIONS[g.mission.id],cur=g.mission.deck[g.mission.conf],pool=M.phases[g.mission.conf].filter(x=>x!==cur);
      const r=rngOf(g);const nc=pool[r.int(pool.length)];save(g,r);
      g.mission.deck[g.mission.conf]=nc;g.mission.map=0;
      announce(g,`El jugador ${opp+1} gasta ${act.type==='STRUGGLE_FORCE'?'1 Fuerza':'1 Momentum'} y revela al azar «${nc.name}»: es la nueva Carta de Confrontación Activa (el Marcador de Confrontación y las fichas de Control se mantienen).`);
      if(nc.maps.length>1){g.mission.needMap=opp;}
      else{for(const o of g.objectives)o.active=nc.maps[0].active.includes(o.id);announce(g,`Objetivos activos ${nc.maps[0].active.join(', ')}.`);}}
    endTail(g,p,u);return g;}
  const Y=g.ploy,p=pd.player,P=g.players[p],c=g.mission.deck[g.mission.conf];
  switch(act.type){
    case'PLOY_REFRESH':{const add=Math.min(2,P.force.max-P.force.cur);P.force.cur+=add;announce(g,`Jugador ${p+1} refresca ${add} de Fuerza.`);ployNext(g);break;}
    case'PLOY_DASH':{announce(g,`${P.units[act.unit].name}: un personaje puede hacer DASH; la Unidad no se activa este Turno.`);_ployBlock(g,p,act.unit);_ployMoveSub(g,p,act.unit,['run'],true);break;}
    case'PLOY_MOVE':{announce(g,`${P.units[act.unit].name}: cada personaje puede hacer MOVE; la Unidad no se activa este Turno.`);_ployBlock(g,p,act.unit);_ployMoveSub(g,p,act.unit,null,false);break;}
    case'PLOY_SEARCH':{const i=P.deck.findIndex(d=>d.kind==='unit'&&d.unit===act.unit);const [d]=P.deck.splice(i,1);P.reserve=d;
      if(g.viewer===undefined){const r=rngOf(g);r.shuffle(P.deck);save(g,r);}else if(p===g.viewer)g.priv.shuffle(P.deck);
      announce(g,`Jugador ${p+1} busca en su Mazo de Órdenes la carta de ${P.units[act.unit].name} y la pone en reserva (la Unidad no se activa este Turno); baraja el Mazo.`);_ployBlock(g,p,act.unit);ployNext(g);break;}
    case'PLOY_HEAL':{const u=P.units[act.unit];const w=u.wounded;u.wounded=false;const d=Math.min(3,u.damage||0);u.damage=(u.damage||0)-d;
      announce(g,`${u.name}: retira ${w?'su ficha de Herida, ':''}${d} de daño.`);woundCheck(g,p,act.unit,u);
      if(Object.keys(u.status).length){g.pending={type:'PLOY',player:p,kind:'heal3',stage:'cond',unit:act.unit};}else ployNext(g);break;}
    case'PLOY_COND':{if(act.st){delete P.units[pd.unit].status[act.st];announce(g,`${P.units[pd.unit].name}: retira la condición ${act.st}.`);}ployNext(g);break;}
    case'PLOY_INJ':{const u=P.units[act.unit];u.injuries--;announce(g,`${u.name}: retira una ficha de Lesión.`);ployNext(g);break;}
    case'PLOY_OBJ':{Y.objs.push(act.id);announce(g,`Jugador ${p+1} elige el objetivo ${act.id}.`);ployNext(g);break;}
    case'PLOY_SKIP':{announce(g,`Jugador ${p+1} no elige ningún objetivo.`);ployNext(g);break;}
    default:throw new Error('Acción ilegal');}
  return g;}
function hedgedEnd(g,p){renewDeck(g,p);owtfEndTurn(g,p,new RNG((g.rngState^(g.turn*2654435761))>>>0));g.turn++;g.active=1-p;beginTurn(g);}
export function startGame(g){
  if(g.op&&g.op.id==='jailbreak'&&g.op.stage===1&&!g.jailDone){g.jailDone=true;jailSetupStart(g);if(!g.pending)beginTurn(g);return g;}
  if(g.deploy){const r=rngOf(g);const first=g.meter.ko?g.aggressor:rollFirst(g,r);save(g,r);startDeploy(g,first);return g;}
  beginTurn(g);return g;}
