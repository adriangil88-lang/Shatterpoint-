import {addDominance,koQueue} from './meter.js';
import {advStalwart,advFtl} from './advantage.js';
import * as Geo from './geometry.js';
import {contesting} from './objectives.js';
import {gainCover} from './cover.js';
import * as GeoE from './geometry.js';
const rangeMM2=GeoE.rangeMM(2),gapAgent=(c,o)=>GeoE.gap(c,{x:o.x,y:o.y,r:o.r});
const announce=(g,t)=>g.log.push({t:'announce',text:t});
export const STATUS={STRAIN:'Extenuado',DISARM:'Desarmado',EXPOSE:'Expuesto',PIN:'Inmovilizado'};
// Daño a unidades (§22). Herida: daño>=Vigor → ficha de Herida y el ADVERSARIO recibe 1 Predominio. Heridas no sufren daño.
export const LEH={};
export function applyDamage(g,owner,unitId,n,opts){
  const u=g.players[owner].units[unitId];if(!n||u.wounded||u.defeated)return null;
  if(u.captured&&!(opts&&opts.press)){announce(g,`${u.name} está Captured: no sufre daño.`);return null;} // «no sufren Daño salvo por Press for Information»
  u.damage+=n;announce(g,`${u.name} sufre ${n} de daño (${u.damage}/${u.stamina}).`);
  return woundCheck(g,owner,unitId,u);
}
// SWP01 «Becoming Wounded» (765): con Daño ≥ Aguante la Unidad queda Herida inmediatamente (también tras retirar Daño: p. ej. «This Wasn't the Plan» con más Daño que Aguante+3)
export function woundCheck(g,owner,unitId,u){
  if(u.damage>=u.stamina&&!u.wounded&&!u.defeated){u.wounded=true;announce(g,`${u.name} queda Herida.`);if(g.le&&LEH.wounded)LEH.wounded(g,owner,unitId,u);
    if(g.op&&g.op.id==='extract'&&g.op.stage===1&&g.objectives.some(o=>o.kind==='agent'&&Object.values(g.chars).some(c=>c.owner===owner&&c.unit===unitId&&!c.defeated&&gapAgent(c,o)<=rangeMM2+1e-9)))(g.op.q=g.op.q||[]).push({k:'agentw',p:1-owner});
    if(g.meter.ko&&g.op&&g.op.id==='trigger'&&u.role==='Supporting')announce(g,'Target the Leaders: al quedar Herida una Unidad de Apoyo, el oponente no añade ni retira Momentum.');
    else if(g.meter.ko){(g.momQueue=g.momQueue||[]).push(1-owner);(g.momSrc=g.momSrc||[]).push({owner,unit:unitId});} // Key Operations: el jugador oponente PUEDE añadir o retirar un Momentum de cualquier lado (se resuelve al final de la activación)
    else if(!g.le){const r=addDominance(g.meter,1-owner,g.log);
    if(r&&r.win!==undefined)g.pendingWin=r.win;}
    {const V=g.adv&&g.adv[1-owner];if(V&&V.names.includes('Run Out the Clock')&&!V.used.rotc&&g.meter.ko&&g.active===1-owner){V.used.rotc=true;announce(g,`${g.players[1-owner].units[V.unit].name} («Run Out the Clock»): primera vez que una Unidad aliada Hiere a una Unidad enemiga; añade un Momentum adicional al Struggle Tracker.`);koQueue(g,1-owner,'gain');}} // Ventaja «Run Out the Clock» (DOC18)
    if(g.current!==null&&g.current!==undefined&&g.active===1-owner){g.actWoundedEnemy=true;(g.actWoundedRoles=g.actWoundedRoles||[]).push(u.role);} // la unidad activa Hirió a una unidad enemiga
    if(g.current===unitId&&g.active===owner)g.activationEnded=true; // su activación finaliza inmediatamente
    advFtl(g,owner,unitId); // Ventaja «Fight to the Last»
    {const V=g.adv&&g.adv[1-owner];if(V&&V.names.includes('Remorseless')&&g.active===1-owner&&g.current===V.unit){(g.advQ=g.advQ||[]).push({kind:'remorseless',player:1-owner,holder:V.unit,unit:V.unit});}} // Ventaja «Remorseless»
  }
  return u;
}
// Recibir estado (§23): si ya lo tiene, sufre 1 de daño en su lugar. Inmunidad: u.immune[estado].
// Auras de Inmunidad {status, tag?, range, needs_focus?}: Unidades aliadas dentro de Rango de un personaje de la Unidad con la capacidad
const impls_=ab=>ab.impl&&ab.impl.type==='multi'?ab.impl.parts:(ab.impl?[ab.impl]:[]);
// Condición sobre la carta de Orden de la Unidad que emite el aura: 'in_deck_or_reserve' | 'not_in_deck' (solo datos públicos)
function cardCond(g,owner,V,c){const P=g.players[owner];const out=(P.revealed&&P.revealed.unit===V.id)||P.discard.some(x=>x.unit===V.id)||(P.removed||[]).some(x=>x.unit===V.id);
  return c==='in_deck_or_reserve'?!out:c==='not_in_deck'?out:true;}
export function isImmune(g,owner,u,st){return !!((u.immune&&u.immune[st])||auraImmune(g,owner,u,st));}
function auraImmune(g,owner,u,st){
  const mine=Object.values(g.chars).filter(c=>c.owner===owner&&c.unit===u.id&&!c.defeated);if(!mine.length)return false;
  for(const V of Object.values(g.players[owner].units)){if(V.defeated)continue;
    for(const ab of (V.abilityImpl||[])){if(ab.status!=='auto')continue;for(const i of impls_(ab)){if(i.type!=='aura_immunity'||i.status!==st)continue;
      if(i.tag&&!(i.self&&V.id===u.id)&&!(u.tags||[]).includes(i.tag))continue;
      if(i.needs_focus&&!((u.cover||0)>0))continue;
      if(i.src_not_wounded&&V.wounded)continue;
      if(i.card&&!cardCond(g,owner,V,i.card))continue;
      if(i.char_contesting&&!mine.some(m=>(g.objectives||[]).some(o=>o.active&&contesting(g,o)[owner].some(c=>c.id===m.id))))continue;
      if(i.self&&V.id===u.id)return true;
      if(Object.values(g.chars).some(x=>x.owner===owner&&x.unit===V.id&&!x.defeated&&mine.some(m=>Geo.inRange(x,m,i.range))))return true;}}}
  return false;}
export function giveStatus(g,owner,unitId,st,bypass){
  const u=g.players[owner].units[unitId];
  if((u.immune&&u.immune[st])||auraImmune(g,owner,u,st)){announce(g,`${u.name} es inmune a ${STATUS[st]}.`);
    const ih=(u.abilityImpl||[]).find(ab=>ab.status==='auto'&&ab.impl&&(ab.impl.type==='multi'?ab.impl.parts:[ab.impl]).some(i=>i.type==='immune_heal'&&i.status===st));
    if(ih&&!u.defeated){if(u.damage>0&&!u.wounded){u.damage=Math.max(0,u.damage-1);announce(g,`${u.name} («${ih.name}»): un personaje se cura en su lugar y retira 1 de daño.`);}else{const k=Object.keys(u.status)[0];if(k){delete u.status[k];announce(g,`${u.name} («${ih.name}»): un personaje se cura en su lugar y retira ${STATUS[k]||k}.`);}}}
    return;}
  if(u.status[st]){announce(g,`${u.name} ya tiene ${STATUS[st]}: sufre 1 de daño en su lugar.`);applyDamage(g,owner,unitId,1);return;}
  if(!bypass&&advStalwart(g,owner,unitId,st))return; // Ventaja «Stalwart»: la decisión se pide en ADV_ASK (superposición)
  u.status[st]=true;announce(g,`${u.name} recibe ${STATUS[st]}.`);
  statusHeal(g,owner,u);
}
// 159 Rex: tras ganar un estado una Unidad aliada Clone Trooper a Alcance 3, un personaje de esa Unidad se cura (retira 1 de daño)
function statusHeal(g,owner,u){
  const P=g.players[owner];if(u.defeated||u.wounded||!(u.damage>0)||!(u.tags||[]).includes('Clone Trooper'))return;
  const mine=Object.values(g.chars).filter(c=>!c.defeated&&c.owner===owner&&c.unit===u.id);
  for(const R of Object.values(P.units)){if(R.defeated)continue;
    const ab=(R.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='status_heal_ally');if(!ab)continue;
    const rc=Object.values(g.chars).filter(c=>!c.defeated&&c.owner===owner&&c.unit===R.id);
    if(!rc.some(r=>mine.some(m=>Geo.inRange(r,m,ab.impl.range))))continue;
    u.damage=Math.max(0,u.damage-1);announce(g,`${R.name} («${ab.name}»): un personaje de ${u.name} se cura y retira 1 de daño.`);return;}
}

// 27 (Baylan Skoll): «Tras la Preparación y cada vez que un jugador rival reclama una Carta de Lucha, cada Unidad aliada gana [Resguardo]» (icono de arco = Resguardo, hoja p.40)
export function focusAura(g,owner){
  const P=g.players[owner];
  const src=Object.values(P.units).find(U=>!U.defeated&&(U.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&(ab.impl.type==='multi'?ab.impl.parts:[ab.impl]).some(i=>i.type==='cover_aura')));
  if(!src)return;
  announce(g,`«${(src.abilityImpl.find(ab=>ab.impl&&(ab.impl.type==='multi'?ab.impl.parts:[ab.impl]).some(i=>i.type==='cover_aura'))||{}).name}» (${src.name}): cada Unidad aliada del jugador ${owner+1} gana una ficha de Resguardo.`);
  for(const U of Object.values(P.units))if(!U.defeated)gainCover(g,owner,U.id);
}

// §23 Extenuado: «cuando un personaje de la unidad se mueva, ataque, realice una acción o use una capacidad activa o reactiva, tras resolver el efecto la unidad sufre 3 de daño; luego pierde el estado»
// SWP01 799-800: la Unidad Inmovilizada que fuera a avanzar/correr/trepar/saltar NO se mueve y pierde la condición (true = el movimiento no se hace)
export function movePinned(g,ch){const u=g.players[ch.owner].units[ch.unit];if(!u||!u.status||!u.status.PIN)return false;delete u.status.PIN;announce(g,`${u.name} está Inmovilizado: no se mueve y pierde el estado.`);return true;}
export function payStrain(g,owner,unitId){
  const u=g.players[owner].units[unitId];if(!u||!u.status.STRAIN)return;
  delete u.status.STRAIN;announce(g,`${u.name} (Extenuado) sufre 3 de daño.`);applyDamage(g,owner,unitId,3);
}

// §26 Inmunidad: si la unidad ya tiene el estado y adquiere Inmunidad, lo retira
export function purgeImmune(g){for(const o of [0,1])for(const u of Object.values(g.players[o].units)){if(u.defeated)continue;
  for(const st of Object.keys(u.status)){if((u.immune&&u.immune[st])||auraImmune(g,o,u,st)){delete u.status[st];announce(g,`${u.name} adquiere Inmunidad: retira ${STATUS[st]}.`);}}}}

export const coverWhileEngaged=(g,owner,unitId)=>Object.values(g.players[owner].units).some(U=>!U.defeated&&(U.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&(ab.impl.type==='multi'?ab.impl.parts:[ab.impl]).some(q=>q.type==='cover_engaged'&&(!q.self_only||U.id===unitId)||(q.cover_engaged_tag&&((g.players[owner].units[unitId]||{}).tags||[]).includes(q.cover_engaged_tag))))); // 199: las Unidades aliadas no pierden el Resguardo al trabarse

// §23 Extenuado (frase 1332) para flujos fuera del modo estándar: Unidades Extenuadas que usan la capacidad elegida en una REACTION
export function strainOwners(g,req,id){if(!req||req.type!=='REACTION')return null;const own=[];for(const U of Object.values(g.players[req.player].units))if(!U.defeated&&U.status&&U.status.STRAIN&&(U.abilityImpl||[]).some(ab=>ab.status==='auto'&&String(ab.id)===String(id)))own.push(U.id);return own.length?{p:req.player,units:own}:null;}
export function strainFlush(g,sp,r){if(sp&&(r.done||(r.value&&r.value.type==='REACTION')))for(const u of sp.units)payStrain(g,sp.p,u);}
