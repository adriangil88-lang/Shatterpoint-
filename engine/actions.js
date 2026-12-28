import * as Geo from './geometry.js';
import {jailAdvance,jailAbility,jailMoved} from './jailbreak.js';
import {sliceOptions,sliceApply,pressOptions,pressApply,jailGuard} from './ops.js';
import {attackFlow,moveEndReact,targetedDmgOrJump,condGain} from './attack.js';
import {pushChar,pushDest} from './push.js';
import {RNG} from './rng.js';
import {rollAttack,rollDefense} from './dice.js';
import {fpay,fok} from './fpay.js';
import {addMomentum,addDominance,removeMomentum,koQueue,koCanSpend} from './meter.js';
import {focusDice,stanceKwArg} from './abilities.js';
import {hasPart,condKw} from './cond.js';
import {fortReady,fortStance,EMPLACED} from './advantage.js';
import {applyDamage,giveStatus,STATUS,payStrain,coverWhileEngaged} from './effects.js';
import {contesting,keepsControl} from './objectives.js';
import {xc,xcA,strainDisc,coverDisc} from './xc.js';
import {gainCover,canGainCover,loseAllCover} from './cover.js';
export const H={}; // enlaces con game.js (shuffleIn) para evitar importación circular
const GeoEng=(a,b,t)=>Geo.engagedWith(a,b,t);
const announce=(g,t)=>g.log.push({t:'announce',text:t});
// FAQ 2026 / Core p.22: «Units may only make each action once per activation»; una acción concedida por un efecto no cuenta como una de las dos, pero tampoco se puede repetir.
const focusAvail=(pd,uid)=>!(pd&&pd.type==='ACTIVATION'&&pd.unit===uid&&((pd.actionsUsed||[]).includes('FOCUS')||(pd.freeActs&&pd.freeActs.FOCUS)));
const focusGate=(g,pd,uid)=>{if(focusAvail(pd,uid)){if(pd&&pd.type==='ACTIVATION'&&pd.unit===uid){pd.freeActs=pd.freeActs||{};pd.freeActs.FOCUS=true;}return true;}
  g.log.push({t:'announce',text:'La Unidad ya ha realizado la acción de Concentración en esta activación: no puede hacerla de nuevo (FAQ: una acción concedida no se salta la regla de una vez por activación).'});return false;};
export const ACTIONS=['MOVE','FOCUS','COMBAT','ABILITY','RECOVER','COVER'];
// Personajes: g.chars[id]={id,owner,unit,x,y,z,r}. g.terrain=[...]
const chars=g=>Object.values(g.chars||{});
const enemyEngaging=(g,c)=>(c.mounted||c.hidden)?[]:chars(g).filter(o=>!o.defeated&&o.placed!==false&&!o.mounted&&!o.hidden&&o.owner!==c.owner&&!g.players[o.owner].units[o.unit].wounded&&Geo.engagedWith(c,o,g.terrain||[]));
export const isEngaged=(g,c)=>enemyEngaging(g,c).length>0;
const unitChars=(g,owner,unit)=>chars(g).filter(c=>c.owner===owner&&c.unit===unit);
export function candidates(c,kind){const L=Geo.moveReach(c,kind);const out=[];
  for(const f of [0.5,1])for(let i=0;i<16;i++){const a=i*Math.PI/8;out.push({x:c.x+Math.cos(a)*L*f,y:c.y+Math.sin(a)*L*f});}return out;}
export const usedT=(g,o,u,ab)=>((g.used&&g.used[o+':'+u+':'+ab.id])||0)>=((ab.impl&&ab.impl.times)||1);
// 173 «Una vez por Turno, cuando una Unidad Jedi aliada usa una capacidad [ACTIVE] o [REACTIVE], si está a alcance 3 de una Unidad aliada Herida, reduce su coste en [FORCE]1» (se devuelve 1 de Fuerza al pagar)
function jediDiscount(g,o,u,ab){
  if(ab.kind!=='A'&&ab.kind!=='R')return;const P=g.players[o],U=P.units[u];if(!U||!(U.tags||[]).includes('Jedi'))return;
  const paid=(ab.force?+ab.force:0)+xcA(ab,U);if(paid<1)return;
  const mine=chars(g).filter(c=>c.owner===o&&c.unit===u&&!c.defeated);
  const near=Object.values(P.units).some(W=>!W.defeated&&W.id!==u&&W.wounded&&chars(g).some(c=>c.owner===o&&c.unit===W.id&&!c.defeated&&mine.some(m=>Geo.inRange(m,c,3))));
  if(!near)return;
  for(const H of Object.values(P.units)){if(H.defeated)continue;
    const hab=(H.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='multi'&&x.impl.parts.some(q=>q.type==='cost_discount'));if(!hab)continue;
    const k=o+':'+H.id+':'+hab.id+'d';if((g.used&&g.used[k])||0)continue;
    g.used=g.used||{};g.used[k]=1;P.force.cur=Math.min(P.force.max,P.force.cur+1);announce(g,`${H.name} («${hab.name}»): el coste de la capacidad de ${U.name} se reduce en 1 de Fuerza.`);return;}
}
// 7 (Krennic) «Mientras no esté Herida, en Postura Arrogance, reduce en 1 el coste de la primera capacidad [ACTIVE] o [REACTIVE] que use cada Turno»
function stanceDiscount(g,o,u,ab){
  if(ab.kind!=='A'&&ab.kind!=='R')return;const P=g.players[o],U=P.units[u];if(!U||U.wounded)return;
  const hab=(U.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.first_discount_stance);if(!hab)return;const part={stance:hab.impl.first_discount_stance};
  if((U.stance&&U.stance.stance)!==part.stance)return;
  const paid=(ab.force?+ab.force:0)+xcA(ab,U);const k=o+':'+u+':stdisc';g.used=g.used||{};
  if(g.used[k])return;g.used[k]=1;if(paid<1)return;
  P.force.cur=Math.min(P.force.max,P.force.cur+1);announce(g,`${U.name} (Postura ${part.stance}): el coste de «${ab.name}» se reduce en 1 de Fuerza (primera capacidad Activa/Reactiva del Turno).`);}
// noPay: la capacidad no costó Fuerza (efecto «sin pagar su Fuerza», Momentum, daño): un descuento de coste no puede devolver Fuerza que nunca se gastó
export const markT=(g,o,u,ab,noPay)=>{g.used=g.used||{};const k=o+':'+u+':'+ab.id;g.used[k]=(g.used[k]||0)+1;if(noPay)return;jediDiscount(g,o,u,ab);stanceDiscount(g,o,u,ab);};
function grantMelee(g,p,pd){const q=unitChars(g,p,pd.unit).map(c=>c.id);if(q.length)pd.sub={action:'COMBAT',queue:q,onePick:true,meleeOnly:true,reaction:true};}
function allyNear(g,p,pd,op){const mine=unitChars(g,p,pd.unit);
  return mine.some(c=>chars(g).some(o=>o.id!==c.id&&o.owner===p&&!o.defeated&&(g.players[p].units[o.unit].tags||[]).some(t=>(op.tags||[]).includes(t))&&Geo.inRange(c,o,op.if_ally_within)));}
// «Mientras la carta de Orden de esta Unidad esté en el mazo de Órdenes o en reserva, sus personajes no pueden ser objetivo de ataques a distancia»
export function noRanged(g,o){const P=g.players[o.owner],U=P.units[o.unit];
  if((U.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='no_ranged_near_ewok')&&Object.values(P.units).some(W=>!W.defeated&&!W.wounded&&W.id!==U.id&&(W.tags||[]).includes('Ewok')&&chars(g).some(x=>x.owner===o.owner&&x.unit===W.id&&!x.defeated&&Geo.inRange(x,o,3))))return true;
  if(!(U.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&(ab.impl.type==='no_ranged_in_deck'||(ab.impl.type==='submerge'&&ab.impl.no_ranged))))return false;
  return P.deck.some(c=>c.unit===U.id)||!!(P.reserve&&P.reserve.unit===U.id);}
// 278 «Cuando un personaje enemigo Enzarzado con esta Unidad hace [ADVANCE] o [DASH]…: si ya no está Enzarzado con ningún personaje de esta Unidad, su Unidad sufre [DAMAGE]2»
function leaveSnap(g,c){const out=[];g.players.forEach((P,oi)=>{if(oi===c.owner)return;for(const U of Object.values(P.units)){if(U.defeated)continue;
  if(!(U.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='leave_engage_damage'))continue;
  if(chars(g).some(o=>o.owner===oi&&o.unit===U.id&&!o.defeated&&Geo.engagedWith(c,o,g.terrain||[])))out.push({U,oi});}});return out;}
function leaveCheck(g,c,snap){for(const {U,oi} of snap){const ab=(U.abilityImpl||[]).find(a=>a.impl&&a.impl.type==='leave_engage_damage');
  if(chars(g).some(o=>o.owner===oi&&o.unit===U.id&&!o.defeated&&Geo.engagedWith(c,o,g.terrain||[])))continue;
  const MU=g.players[c.owner].units[c.unit];announce(g,`${U.name} («${ab.name}»): ${MU.name} deja de estar Enzarzado tras mover y sufre 2 de daño.`);applyDamage(g,c.owner,c.unit,ab.impl.n||2);}}
const stanceFocusAb=U=>(U.abilityImpl||[]).find(ab=>ab.status==='auto'&&ab.impl&&(ab.impl.type==='multi'?ab.impl.parts.some(q=>q.type==='stance_change_focus'):ab.impl.type==='stance_change_focus'));
const askStanceFocus=(g,p,pd,U)=>{const ab=stanceFocusAb(U);if(!ab||pd.sub)return;pd.sub={action:'STANCE_FOCUS',queue:[],abName:ab.name};};
// 138: «Tras hacer una acción de recuperar esta Unidad, cada otra Unidad aliada a Alcance 3 puede retirar 1 daño o 1 condición»
function recoverAllyHeal(g,p,pd,U){
  for(const ab of (U.abilityImpl||[])){if(ab.status!=='auto'||!ab.impl)continue;
    for(const i of (ab.impl.type==='multi'?ab.impl.parts:[ab.impl])){if(i.type!=='recover_ally_heal')continue;
      const mine=unitChars(g,p,U.id),ids=Object.values(g.players[p].units).filter(V=>!V.defeated&&V.id!==U.id&&(V.damage>0&&!V.wounded||Object.keys(V.status).length)&&unitChars(g,p,V.id).some(c=>mine.some(m=>Geo.inRange(m,c,i.range)))).map(V=>V.id);
      if(ids.length){announce(g,`${U.name} («${ab.name}»): cada otra Unidad aliada a Alcance ${i.range} puede retirar 1 daño o 1 condición.`);pd.sub={action:'TACTIC_HEAL',queue:ids};return;}}}
}
// 132 (B1): innata «Después de que una Unidad aliada [tag] haga una acción de combate, elige uno de los personajes objetivo a Alcance N de todos los personajes de esta Unidad, si es posible; gana X o Y»
function innateCombatAfter(g,p,pd,A){
  if(!(g.actTargets&&g.actTargets.length))return false;pd.innateDone=pd.innateDone||{};
  for(const U2 of Object.values(g.players[p].units)){if(U2.defeated)continue;const mine=unitChars(g,p,U2.id);if(!mine.length)continue;
    const ab=(U2.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='ally_combat_status');if(!ab)continue;const i=ab.impl;
    const tok=`${g.turn}:${pd.unit}:${pd.actionsUsed.length}:${U2.id}`;if(pd.innateDone[tok])continue;
    if(i.ally_tag&&!(A.tags||[]).includes(i.ally_tag))continue;
    pd.innateDone[tok]=1;
    const tg=g.actTargets.map(id=>g.chars[id]).filter(c=>c&&!c.defeated&&c.owner!==p&&mine.every(h=>Geo.inRange(h,c,i.range)));
    if(!tg.length)continue;
    announce(g,`${U2.name} («${ab.name}»): se activa tras la acción de combate de ${A.name}.`);
    const gen=(function*(){let T=tg[0];
      if(tg.length>1){const c=yield{type:'TARGET_CHOICE',player:p,kind:'char',options:tg.map(o=>({id:o.id,label:g.players[o.owner].units[o.unit].name}))};T=tg.find(o=>o.id===(c&&c.id))||tg[0];}
      const TU=g.players[T.owner].units[T.unit];let st=i.statuses[0];
      if(i.statuses.length>1){const c3=yield{type:'TARGET_CHOICE',player:p,kind:'status',options:i.statuses.map(x=>({id:x,label:STATUS[x]||x}))};if(i.statuses.includes(c3&&c3.id))st=c3.id;}
      announce(g,`«${ab.name}»: ${TU.name} gana ${STATUS[st]||st}.`);giveStatus(g,T.owner,T.unit,st);})();
    const rq=gen.next().value;if(!rq)continue;
    pd.sub={action:'RES_REACT',queue:['r'],flow:gen,request:rq,rechain:A.id};return true;}
  return false;}
function afterEvent(g,p,pd,U,event){
  if(event==='after_combat_action'&&innateCombatAfter(g,p,pd,U))return;
  const cost=ab=>(ab.force||0)+xcA(ab,U);
  pd.abilUsed=pd.abilUsed||{};
  const opts=(U.abilityImpl||[]).filter(ab=>ab.status!=='todo'&&ab.impl&&ab.impl.type==='reactive'&&ab.impl.event===event&&!usedT(g,p,pd.unit,ab)&&g.players[p].force.cur>=cost(ab)&&ab.impl.ops.every(op=>(op.op!=='focus_action'||allyNear(g,p,pd,op))&&(op.op!=='attack_fixed'||(g.lastAtkTarget&&g.lastAtkTarget.owner!==p))&&(op.op!=='attack_same'||(g.actTargets&&g.actTargets.length))));
  if(opts.length){pd.sub={action:'AFTER_COMBAT',options:opts.map(o=>o.id),queue:[]};return;}
  if(event==='after_combat_action')allyAfter(g,p,pd);}
function allyAfter(g,p,pd){
  if(!(g.actTargets&&g.actTargets.length))return;
  const A=g.players[p].units[pd.unit],P=g.players[p],opts=[];
  for(const U2 of Object.values(P.units)){if(U2.defeated||!unitChars(g,p,U2.id).length)continue;
    for(const ab of (U2.abilityImpl||[])){if(ab.status==='todo'||!ab.impl||ab.impl.type!=='reactive'||ab.impl.event!=='ally_combat_after'||usedT(g,p,U2.id,ab))continue;
      if(P.force.cur<(ab.force||0)+xcA(ab,U2))continue;const i=ab.impl;
      if(!(i.ally_any||[]).some(f=>(!f.tag||(A.tags||[]).includes(f.tag))&&(!f.role||A.role===f.role)))continue;
      if(i.exclude_self&&U2.id===pd.unit)continue;
      if(i.src_not_wounded&&U2.wounded)continue;
      if(i.not_engaged&&unitChars(g,p,U2.id).some(h=>chars(g).some(o=>o.owner!==p&&!o.defeated&&GeoEng(h,o,g.terrain||[]))))continue;
      if(i.range!=null&&!(unitChars(g,p,U2.id).some(h=>unitChars(g,p,pd.unit).some(a=>Geo.inRange(h,a,i.range)))))continue;
      opts.push({u:U2.id,id:ab.id});}}
  if(opts.length)pd.sub={action:'ALLY_AFTER',options:opts,queue:[]};}
export function openStanceChange(g,pd){pd.sub={action:'STANCE',queue:[]};}
// 70/225: «cuando un personaje fuera a [ADVANCE], puede en su lugar [REPOSITION]» (225: sufre 2 de daño): un personaje Enzarzado puede avanzar
export const engAdv=U=>{for(const ab of (U.abilityImpl||[]))if(ab.status==='auto'&&ab.impl)for(const i of (ab.impl.type==='multi'?ab.impl.parts:[ab.impl]))if(i.type==='engaged_advance')return{dmg:i.dmg||0,name:ab.name};return null;};
const climbEngOk=(g,c)=>{const Uc=g.players[c.owner].units[c.unit];return (Uc.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='climb_engaged')||Object.values(g.players[c.owner].units).some(V=>!V.defeated&&V.stance&&(V.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&(ab.impl.type==='multi'?ab.impl.parts:[ab.impl]).some(i=>i.type==='aura_climb_engaged'&&V.stance.stance===i.src_stance&&(Uc.tags||[]).includes(i.tag)&&Object.values(g.chars).some(x=>x.owner===c.owner&&x.unit===V.id&&!x.defeated&&Geo.inRange(x,c,i.range)))));};
const advEngOk=(g,c)=>!!(engAdv(g.players[c.owner].units[c.unit])||((c.owner===1&&g.le&&g.le.effects&&g.le.effects.redeployAbility)?1:0));
// 502/505/550/558/615/616: un personaje Trabado con una Unidad no Herida que fuera a avanzar [X] corre [H] en su lugar y no puede trepar [U] (también cuando el avance/trepada lo concede una capacidad)
export const engageFix=(g,c,kind)=>{if(!isEngaged(g,c))return kind;if(kind==='advance'&&!advEngOk(g,c))return'run';return kind;};
export function moveKinds(g,c){ // §16: trabado con unidad no herida → corre en vez de avanzar; no puede trepar
  const eng=isEngaged(g,c);const Uc=g.players[c.owner].units[c.unit];const cl=(Uc.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='climb_engaged');const cl2=!cl&&Object.values(g.players[c.owner].units).some(V=>!V.defeated&&V.stance&&(V.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&(ab.impl.type==='multi'?ab.impl.parts:[ab.impl]).some(i=>i.type==='aura_climb_engaged'&&V.stance.stance===i.src_stance&&(Uc.tags||[]).includes(i.tag)&&Object.values(g.chars).some(x=>x.owner===c.owner&&x.unit===V.id&&!x.defeated&&Geo.inRange(x,c,i.range)))));
  const ea=eng?(engAdv(Uc)||((c.owner===1&&g.le&&g.le.effects&&g.le.effects.redeployAbility)?{dmg:0,name:'Redeploy'}:null)):null;const k=eng?((cl||cl2)?['run','climb']:['run']).concat(ea?['advance']:[]):['advance','run','climb'];return k;} // 947: la acción de Movimiento sólo ofrece avanzar, correr o trepar; Saltar [T] sólo lo conceden efectos/capacidades (auditoría 93: antes ofrecía «jump» siempre, y Trabado permitía subir de nivel)
// Capacidades Activas (J): en cualquier momento de la activación; coste de Fuerza = coste + 1 por Herida y por Lesión; si no hay fichas, no se puede.
const abFull=(U,ab)=>(ab.force||0)+xcA(ab,U);
function covVariants(g,p,U,id,base){const ab=U&&(U.abilityImpl||[]).find(x=>x.id===id);if(!ab)return[base];const fu=abFull(U,ab),md=coverDisc(U,fu),o=[base];for(let n=1;n<=md;n++)if(fok(g,g.players[p],U,fu-n))o.push({...base,cov:n});return o;}
function coverPay(g,U,full,req){const n=Math.min(Math.max(0,req||0),coverDisc(U,full));if(n>0){U.cover-=n;announce(g,`${U.name} («Impatience»): retira ${n} ficha${n>1?'s':''} de Resguardo para reducir el coste en ${n} de Fuerza.`);}return full-n;}
export function abilityCost(U,ab){const c=(ab.force||0)+xcA(ab,U);return c-strainDisc(U,c);}
// 360 (Lord Maul, Sustained By Rage): si no está Herida, al gastar Fuerza para usar una capacidad puede sufrir DAÑO igual al coste en su lugar
export const ragePay=(U,ab)=>!U.wounded&&abilityCost(U,ab)>0&&(U.abilityImpl||[]).some(x=>x.status==='auto'&&x.impl&&(x.impl.type==='multi'?x.impl.parts:[x.impl]).some(q=>q.type==='pay_force_with_damage'));
// 396 (Jyn Erso, Time to Fight Is Now): una Unidad aliada Rebel Alliance sin Fuerza lista suficiente para una capacidad puede gastar 1 Momentum en su lugar
export const momPay=(g,p,U,ab)=>{const P=g.players[p];if(!g.meter||!g.meter.ko||!koCanSpend(g,p))return false;
  if((U.advs||[]).includes('Reckless')&&abilityCost(U,ab)>0)return true; // Ventaja «Reckless» (DOC18): al gastar Fuerza para usar una capacidad, puede añadir un Momentum al Struggle Tracker en su lugar (voluntario, aunque haya Fuerza)
  if(!(U.tags||[]).includes('Rebel Alliance'))return false;
  const c=abilityCost(U,ab);if(!(c>0)||P.force.cur>=c)return false;
  return Object.values(P.units).some(J=>!J.defeated&&(J.abilityImpl||[]).some(x=>x.status==='auto'&&x.impl&&x.impl.type==='momentum_pay_heal'));};
export function usableAbilities(g,p,pd,U,free){
  const P=g.players[p],out=[];pd.abilUsed=pd.abilUsed||{};
  for(const ab of (U.abilityImpl||[])){
    if(ab.kind!=='A'||ab.status==='todo'||!ab.impl||(ab.impl.type!=='move_all'&&ab.impl.type!=='active_ops'))continue;
    if(ab.impl.action&&(pd.actionsUsed.length>=2||pd.actionsUsed.includes('ABILITY')))continue; // «Acción:» gasta una acción
    if((pd.abilUsed[ab.id]||0)>=(ab.impl.times||1)||usedT(g,p,pd.unit,ab))continue;
    if(!free&&P.force.cur<abilityCost(U,ab)&&!ragePay(U,ab)&&!momPay(g,p,U,ab))continue;
    out.push(ab);}
  return out;}
// ---- Tácticas / efectos de «principio de la activación» (trigger start_activation) ----
const TAC_OPS=new Set(['roll_dash_or_status','kw_if_none_moved','dash_unit_stored','dash_self_if_stored_tag','veers','move_both_toward','move_branch_card','shuffle_reserve_chosen','momentum_roll','choose_enemy_contesting','enemy_dash_away','status_by_contest','choose_own_char','choose_ally_char','heal_stored','dash_stored','choose','move','gain_focus','heal_or_cond','remove_all_dmg_cond','refresh_force','heal_self','refresh_fixed','focus_if_near','damage','heal_force','focus_units','heal_units','heal_chosen','damage_if_moved','gain_cover_chosen','attack_own','own_moved','choose_near_own','push','focus_chosen_if_near','choose_contesting_enemy','choose_obj','status','transfer_conds','choose_contesting_enemy','roll_damage','temp_kw','roll_def_branch','pull','cond_chosen','gain_cover_chosen','roll_status','roll_damage','dash_chosen_char','attack_chosen_char','focus_or_cond_chosen','if_allies_only','choose_pair','damage_self_cond','dash_chosen_char','chosen_status_choice','mode','attack_chosen_unit_char']),TAC_MOVES=new Set(['run','advance','jump','climb','reposition']);
const tagsOf=u=>u.tags||[];
const ROLES=new Set(['Primary','Secondary','Supporting']);
function selOk(sel){return sel&&(sel.role||[]).every(r=>ROLES.has(r));}
// reglas 2078/2079 (856): al inicio de la activación primero los efectos de jugador (Tácticas de la Unidad); los efectos que no son de jugador (reglas especiales del Mission Set, ssTemp) después
const tacOrder=(U,ids)=>{const mis=id=>((U.abilityImpl||[]).find(x=>x.id===id)||{}).ssTemp;const own=ids.filter(id=>!mis(id));return own.length?own:ids;};
export {tacOrder};
export function tacticsFor(g,p,unitId){
  const U=g.players[p].units[unitId];
  return (U.abilityImpl||[]).filter(a=>a.status!=='todo'&&a.impl&&a.impl.type==='triggered'&&a.impl.trigger==='start_activation'&&a.impl.ops.length&&
    a.impl.ops.every(o=>TAC_OPS.has(o.op)&&(o.op!=='move'||(TAC_MOVES.has(o.move)&&selOk(o.who)&&(o.who.scope==='self'||o.who.scope==='chosen'||/chosen/i.test(o.who.raw||'')||o.who.all||o.one)))&&(o.op!=='choose'||selOk(o.what))&&(o.op!=='gain_focus'||!o.who||o.who.scope==='self'||o.who.scope==='chosen')&&
      (o.op!=='refresh_force'||/Active objective controlled by another player/.test(o.per||''))&&
      (o.op!=='remove_all_dmg_cond'||o.who.raw==='if it does not have [STRAIN], it')&&
      (o.op!=='heal_or_cond'||(selOk(o.who)&&o.who.unit&&o.who.all&&o.who.rel==='allied'&&o.who.range!=null&&o.dmg===1))));
}
// «A or an B»: el texto del selector con alternativas se interpreta alternativa a alternativa (cada una con sus propias etiquetas/rol); los datos aplanan etiquetas y roles y se perdía la unión.
const ALTS=new WeakMap();   // caché FUERA del selector: escribir _alts en los datos alteraba el estado serializado/hasheado (desincronía de Deshacer/Repetir y de PvP)
function selAlts(sel){
  if(ALTS.has(sel))return ALTS.get(sel);const raw=sel.raw||'';let res=null;
  if((/ or (?:an?|another|this) /i.test(raw)||(sel.tags||[]).some(t=>/ (?:Primary|Secondary|Supporting)$/.test(t)))&&!/Engaged|\bLOS\b|of (?:two|that)/i.test(raw)){
    res=raw.split(/ or (?=(?:an?|another|this)\b)/i).map(part=>{part=part.trim();
      if(/^this Unit$/i.test(part)||/^a character in this Unit$/i.test(part))return {self:true};
      let body=part.replace(/^(?:another|an?)\s+/i,'').replace(/^(?:allied|enemy)\s+/i,'').replace(/\b(?:character|Unit)s?\b.*$/i,'');
      const roles=['Primary','Secondary','Supporting'].filter(r=>new RegExp('\\b'+r+'\\b').test(body));
      body=body.replace(/\b(?:Primary|Secondary|Supporting)\b/g,'').trim();
      return {self:false,roles,tagsAny:body?body.split(/ or /).map(t=>t.trim()).filter(Boolean):[]};});
    if(res.some(a=>!a.self&&!a.tagsAny.length&&!a.roles.length))res=null;}
  ALTS.set(sel,res);return res;}
function chooseOptions(g,p,unitId,sel,refChar){
  const out=[],me=refChar?[refChar]:unitChars(g,p,unitId);
  const rel=sel.rel==='allied'||sel.rel==='other'?'ally':sel.rel==='enemy'?'enemy':'any';
  const anotherSelf=/\banother\b/i.test(sel.raw||'');
  const seen=new Set();
  for(const c of chars(g)){
    const U=g.players[c.owner].units[c.unit];if(U.defeated)continue;
    if(rel==='ally'&&c.owner!==p)continue;if(rel==='enemy'&&c.owner===p)continue;
    if(sel.this_unit&&!(c.owner===p&&c.unit===unitId))continue;
    if(anotherSelf&&c.owner===p&&c.unit===unitId&&sel.unit)continue;
    if(anotherSelf&&c.owner===p&&c.unit===unitId&&!sel.unit&&c.id===me[0]?.id&&me.length===1)continue;
    const isSelf=/^this Unit or\b/i.test(sel.raw||'')&&c.owner===p&&c.unit===unitId;
    const alts=selAlts(sel);
    if(alts&&!alts.some(a=>a.self?(c.owner===p&&c.unit===unitId):((!a.roles.length||a.roles.includes(U.role))&&(!a.tagsAny.length||a.tagsAny.some(t=>tagsOf(U).includes(t))))))continue;
    if(!alts&&!isSelf&&sel.tags&&sel.tags.length&&!sel.tags.every(t=>tagsOf(U).includes(t)))continue;
    if(sel.not_wounded&&U.wounded)continue;
    if(sel.engaged_other&&!(c.owner===p&&c.unit===unitId)&&!isEngaged(g,c))continue;
    if(!alts&&!isSelf&&sel.tags_any&&!sel.tags_any.some(t=>tagsOf(U).includes(t)))continue;
    if(!alts&&!isSelf&&sel.role&&sel.role.length&&!sel.role.includes(U.role))continue; // unidad con rol desconocido no coincide
    if(sel.near_allies&&chars(g).filter(x=>x.owner===p&&!x.defeated&&(g.players[p].units[x.unit].tags||[]).includes(sel.near_allies.tag)&&Geo.inRange(x,c,sel.near_allies.range)).length<sel.near_allies.min)continue;
    if(sel.range!=null&&!me.some(m=>Geo.inRange(m,c,sel.range)&&(!sel.los||Geo.hasLOS(m,c,g.terrain||[]))))continue;
    if(sel.unit){const k=c.owner+':'+c.unit;if(seen.has(k))continue;seen.add(k);out.push({kind:'unit',owner:c.owner,unit:c.unit,id:k});}
    else out.push({kind:'char',id:c.id});}
  return out;}
// «Cuando un personaje fuera a ganar una condición, puede en su lugar…» (cond_replace) también vale para condiciones de Tácticas: true si queda una reacción pendiente (la Táctica se reanuda después)
function giveCondT(g,pd,list){const gen=(function*(){for(const x of list)yield* condGain(g,x.own,x.un,x.st);})(),rq=gen.next().value;
  if(rq){pd.sub={action:'RES_REACT',queue:['r'],flow:gen,request:rq,tactic:true};pd.activePlayer=pd.player;pd.player=rq.player;return true;}return false;}
export function advanceTactic(g,pd){advanceTactic0(g,pd);if(pd.bt&&!pd.tac&&!pd.sub&&g.pending===pd&&!pd.btDone){pd.btDone=true;H.btEnd(g,pd);}}
function advanceTactic0(g,pd){
  const t=pd.tac;const ab=t.ab;const p=pd.player,U=g.players[p].units[pd.unit];
  while(t.i<ab.impl.ops.length){
    const op=ab.impl.ops[t.i++];if(op.if_stance&&((U.stance||{}).stance)!==op.if_stance)continue;
    if(op.op==='choose'){if(op.if_not_engaged&&unitChars(g,p,pd.unit).some(h=>isEngaged(g,h))){t.chosen=null;announce(g,`«${ab.name}»: hay personajes Enzarzados en la Unidad; no se aplica.`);continue;}const opts=chooseOptions(g,p,pd.unit,op.what,op.what.of_prev&&t.chosen&&t.chosen.kind==='char'?g.chars[t.chosen.id]:null);
      if(!opts.length){announce(g,`«${ab.name}»: no hay objetivo válido.`);pd.tac=null;return;}
      pd.sub={action:'TACTIC_CHOOSE',options:opts,queue:[],store:op.store||null};return;}
    if(op.op==='veers'){pd.tac=null;if(!H.veersStart(g,p,U,ab,pd))announce(g,`«${ab.name}»: no hay objetivos.`);return;}
    if(op.op==='damage_up_to'){const opts=chooseOptions(g,p,pd.unit,op.what);
      if(!opts.length){announce(g,`«${ab.name}»: no hay objetivo válido.`);pd.tac=null;return;}
      pd.sub={action:'TACTIC_CHOOSE',options:opts,queue:[],multi:{left:op.count,n:op.n,picked:[]}};return;}
    if(op.op==='dash_one_track'){const ids=unitChars(g,p,pd.unit).map(c=>c.id);if(!ids.length)continue;t.mover=null;
      pd.sub={action:'MOVE',queue:ids,kinds:['run'],tactic:true,reaction:true,onePick:true,track:'mover'};return;}
    if(op.op==='heal_tag_chars'||op.op==='dash_tag_chars'){const mine=unitChars(g,p,pd.unit);
      const cs=chars(g).filter(c=>c.owner===p&&!c.defeated&&(g.players[p].units[c.unit].tags||[]).includes(op.tag)&&mine.some(m=>Geo.inRange(m,c,op.range)));
      if(!cs.length){continue;}
      if(op.op==='heal_tag_chars'){const ids=cs.map(c=>c.unit);pd.sub={action:'TACTIC_HEAL',queue:ids};return;}
      pd.sub={action:'MOVE',queue:cs.map(c=>c.id),kinds:['run'],tactic:true,reaction:true,byChar:true};return;}
    if(op.op==='dash_chosen_char'){const c0=t.chosen&&t.chosen.kind==='char'?g.chars[t.chosen.id]:null;if(!c0||c0.defeated)continue;
      pd.sub={action:'MOVE',queue:[c0.id],kinds:['run'],tactic:true,reaction:true,onePick:true,forced:!op.optional};return;}
    if(op.op==='dash_chosen_unit'){const ch0=t.chosen;if(!ch0||ch0.kind!=='unit')continue;const ids=unitChars(g,ch0.owner,ch0.unit).map(c=>c.id);if(!ids.length)continue;
      pd.sub={action:'MOVE',queue:ids,kinds:['run'],tactic:true,reaction:true,onePick:true};return;}
    if(op.op==='dash_chosen_unit_all'){const ch0=t.chosen;if(!ch0||ch0.kind!=='unit')continue;const ids=unitChars(g,ch0.owner,ch0.unit).map(c=>c.id);if(!ids.length)continue;
      pd.sub={action:'MOVE',queue:ids,kinds:['run'],tactic:true,reaction:true};return;}
    if(op.op==='roll_dash_or_status'){const ch0=t.chosen;if(!ch0||ch0.kind!=='char')continue;const cc=g.chars[ch0.id];if(!cc||cc.defeated)continue;
      const r=new RNG(1);r.s=g.rngState;const f=rollAttack(r,1)[0];g.rngState=r.s;announce(g,`«${ab.name}»: tirada de 1 dado de ataque → ${f}.`);
      if(f==='HIT'||f==='CRIT'){announce(g,`«${ab.name}»: el personaje elegido hace DASH y tú resuelves ese movimiento.`);pd.sub={action:'MOVE',queue:[cc.id],kinds:['run'],tactic:true,reaction:true,onePick:true};return;}
      const own=cc.owner,un=cc.unit;
      const gen=(function*(){const c=yield{type:'TARGET_CHOICE',player:p,kind:'choice',options:op.statuses.map(x=>({id:x,label:STATUS[x]}))};const st=op.statuses.includes(c&&c.id)?c.id:op.statuses[0];announce(g,`«${ab.name}»: ${g.players[own].units[un].name} recibe ${STATUS[st]}.`);giveStatus(g,own,un,st);})();
      const rq=gen.next().value;if(rq){pd.sub={action:'RES_REACT',queue:['r'],flow:gen,request:rq,tactic:true};return;}continue;}
    if(op.op==='chosen_status_choice'){const ch0=t.chosen;if(!ch0)continue;const own=ch0.kind==='unit'?ch0.owner:g.chars[ch0.id].owner,un=ch0.kind==='unit'?ch0.unit:g.chars[ch0.id].unit;
      const gen=(function*(){const c=yield{type:'TARGET_CHOICE',player:p,kind:'choice',options:op.statuses.map(x=>({id:x,label:STATUS[x]}))};const st=op.statuses.includes(c&&c.id)?c.id:op.statuses[0];announce(g,`«${ab.name}»: ${g.players[own].units[un].name} recibe ${STATUS[st]}.`);giveStatus(g,own,un,st);})();
      const rq=gen.next().value;if(rq){pd.sub={action:'RES_REACT',queue:['r'],flow:gen,request:rq,tactic:true};return;}continue;}
    if(op.op==='chosen_unit_status'){const ch0=t.chosen;if(ch0&&ch0.kind==='unit'&&giveCondT(g,pd,op.statuses.map(st=>({own:ch0.owner,un:ch0.unit,st}))))return;continue;}
    if(op.op==='choose_engaged_foe'&&op.any_unit){const mine=op.of_chosen&&t.chosen&&t.chosen.kind==='unit'?unitChars(g,t.chosen.owner,t.chosen.unit):unitChars(g,p,pd.unit);const fl=chars(g).filter(c=>c.owner!==p&&!c.defeated&&mine.some(m=>GeoEng(m,c,g.terrain||[])));
      if(!fl.length){announce(g,`«${ab.name}»: ningún personaje enemigo está Enzarzado con esta Unidad.`);pd.tac=null;return;}
      if(fl.length===1){t.foeo={kind:'char',id:fl[0].id};announce(g,`«${ab.name}»: personaje enemigo elegido.`);continue;}
      pd.sub={action:'TACTIC_CHOOSE',options:fl.map(c=>({kind:'char',id:c.id})),queue:[],store:'foeo'};return;}
    if(op.op==='choose_engaged_foe'){const m0=t.mover&&g.chars[t.mover];if(!m0||m0.defeated){announce(g,`«${ab.name}»: el personaje no se movió.`);pd.tac=null;return;}
      const fl=chars(g).filter(c=>c.owner!==p&&!c.defeated&&GeoEng(m0,c,g.terrain||[]));
      if(!fl.length){announce(g,`«${ab.name}»: el personaje no está Enzarzado con ningún personaje enemigo.`);pd.tac=null;return;}
      if(fl.length===1){t.foeo={kind:'char',id:fl[0].id};announce(g,`«${ab.name}»: personaje enemigo elegido.`);continue;}
      pd.sub={action:'TACTIC_CHOOSE',options:fl.map(c=>({kind:'char',id:c.id})),queue:[],store:'foeo'};return;}
    if(op.op==='foe_dash'){const f0=t.foeo&&g.chars[t.foeo.id];if(!f0||f0.defeated)continue;
      pd.sub={action:'MOVE',queue:[f0.id],kinds:['run'],tactic:true,reaction:true,onePick:true,decider:1-p};return;}
    if(op.op==='foe_status'){const f0=t.foeo&&g.chars[t.foeo.id];if(!f0||f0.defeated)continue;
      if(op.status){if(giveCondT(g,pd,[{own:f0.owner,un:f0.unit,st:op.status}]))return;continue;}
      const still=unitChars(g,p,pd.unit).some(c=>GeoEng(c,f0,g.terrain||[]));
      if(giveCondT(g,pd,[{own:f0.owner,un:f0.unit,st:still?'EXPOSE':'DISARM'}]))return;continue;}
    if(op.op==='enemy_dash_contesting'){const ob=t.chosen&&t.chosen.kind==='obj'?(g.objectives||[]).find(o=>o.id===t.chosen.obj):null;if(!ob)continue;
      const ids=contesting(g,ob)[1-p].map(c=>c.id).filter(id=>g.chars[id]&&!g.chars[id].defeated);
      if(!ids.length){announce(g,`«${ab.name}»: ningún personaje enemigo disputa el objetivo.`);continue;}
      announce(g,`«${ab.name}»: cada personaje enemigo que disputa el objetivo puede hacer [DASH].`);
      pd.sub={action:'MOVE',queue:ids,kinds:['run'],tactic:true,reaction:true,decider:1-p};return;}
    if(op.op==='dash_attack_toward_obj'){const ob=t.chosen&&t.chosen.kind==='obj'?(g.objectives||[]).find(o=>o.id===t.chosen.obj):null;if(!ob)continue;
      const ids=unitChars(g,p,pd.unit).map(c=>c.id);if(!ids.length)continue;
      pd.sub={action:'MOVE',queue:ids,kinds:['run'],tactic:true,reaction:true,onePick:true,toward:'chosen',towardPos:{x:ob.x,y:ob.y},thenAttack:{dice:op.dice}};return;}
    if(op.op==='bt_pair'){const mine=chars(g).filter(c=>c.owner===p&&!c.defeated&&chars(g).some(e=>e.owner!==p&&!e.defeated&&GeoEng(c,e,g.terrain||[])));
      if(!mine.length){announce(g,`«${ab.name}»: no hay personaje aliado Enzarzado con un enemigo.`);pd.tac=null;return;}
      pd.sub={action:'TACTIC_CHOOSE',into:'own',options:mine.map(c=>({kind:'char',id:c.id})),queue:[],pairRange:'eng'};return;}
    if(op.op==='bt_own_damage'){const own=t.own&&g.chars[t.own.id];if(own){announce(g,`«${ab.name}»: ${g.players[own.owner].units[own.unit].name} sufre ${op.n} de daño.`);applyDamage(g,own.owner,own.unit,op.n);}continue;}
    if(op.op==='bt_flag'){pd.btAlt=true;continue;}
    if(op.op==='area_dmg_cover'){const ob=t.chosen&&t.chosen.kind==='obj'?(g.objectives||[]).find(o=>o.id===t.chosen.obj):null;if(!ob)continue;
      const L=Geo.rangeMM(op.range),seen=new Set();
      for(const c of chars(g).filter(c=>!c.defeated&&Geo.gap(c,{x:ob.x,y:ob.y,r:0})<=L+1e-9)){const k=c.owner+':'+c.unit;if(seen.has(k))continue;seen.add(k);
        const U2=g.players[c.owner].units[c.unit];if(U2.defeated)continue;
        announce(g,`«${ab.name}»: ${U2.name} sufre ${op.n} de daño y retira todas sus fichas de Resguardo.`);U2.cover=0;applyDamage(g,c.owner,c.unit,op.n);}
      continue;}
    if(op.op==='bt_strain_chosen'){const ch0=t.chosen;if(!ch0)continue;const own=ch0.kind==='unit'?ch0.owner:g.chars[ch0.id].owner,un=ch0.kind==='unit'?ch0.unit:g.chars[ch0.id].unit;
      announce(g,`«${ab.name}»: ${g.players[own].units[un].name} gana ${STATUS.STRAIN}.`);giveStatus(g,own,un,'STRAIN');continue;}
    if(op.op==='bt_cover_chosen'){const ch0=t.chosen;if(!ch0||ch0.kind!=='unit')continue;const U3=g.players[ch0.owner].units[ch0.unit];U3.cover=0;announce(g,`«${ab.name}»: ${U3.name} pierde todas sus fichas de Resguardo.`);continue;}
    if(op.op==='bt_gs2b'){const ch0=t.chosen,foe=t.foe;if(!ch0||ch0.kind!=='unit'||!foe)continue; // t.foe = personaje enemigo elegido
      pd.sub={action:'TACTIC_MODE',modes:[{id:'yes',label:'Sí: la Unidad sufre 2 de daño y cada personaje puede hacer DASH hacia el enemigo',ops:[{op:'bt_gs2b_do'}]},{id:'no',label:'No',ops:[]}],queue:[]};return;}
    if(op.op==='bt_gs2b_do'){const ch0=t.chosen,foe=t.foe;const fc=foe&&g.chars[foe.id];if(!ch0||!fc)continue;const U3=g.players[ch0.owner].units[ch0.unit];
      const can2=!U3.wounded&&!U3.defeated&&!(U3.captured);
      if(!can2){announce(g,`«${ab.name}»: ${U3.name} no puede sufrir daño (Herida, derrotada o Captured): no se cumple «si lo hace», no hay DASH.`);continue;}
      announce(g,`«${ab.name}»: ${U3.name} sufre 2 de daño.`);applyDamage(g,ch0.owner,ch0.unit,2);
      const ids=unitChars(g,ch0.owner,ch0.unit).map(c=>c.id);if(!ids.length)continue;
      pd.sub={action:'MOVE',queue:ids,kinds:['run'],tactic:true,reaction:true,toward:'chosen',towardPos:{x:fc.x,y:fc.y},byChar:true};return;}
    if(op.op==='bt_xp_buff'){g.btBuff={owner:p,kind:'xp_swap',used:false,pending:true};announce(g,`«${ab.name}»: durante la activación de la siguiente Unidad, el primer ataque de un personaje Galactic Empire contra un objetivo que disputa un objetivo Activo podrá convertir cada XP de defensa en un XP de ataque.`);continue;}
    if(op.op==='bt_grant_gambit'){g.btBuff={owner:p,kind:'gambit',pending:true};announce(g,`«${ab.name}»: la siguiente Unidad aliada que se active gana «Apuesta temeraria».`);continue;}
    if(op.op==='bt_traps'){const ob=t.chosen&&t.chosen.kind==='obj'?(g.objectives||[]).find(o=>o.id===t.chosen.obj):null;if(!ob)continue;
      const r0=new RNG(1);r0.s=g.rngState;const face=rollAttack(r0,1)[0];g.rngState=r0.s;announce(g,`«${ab.name}»: tirada de 1 dado de ataque → ${face}.`);
      const foes=contesting(g,ob)[1-p].slice();const units=[...new Set(foes.map(c=>c.unit))];
      const pin=face==='CRIT'||face==='XP'||face==='MISS',dmgU=face==='XP'||face==='HIT',push=face==='CRIT';
      if(!foes.length){announce(g,`«${ab.name}»: ningún personaje enemigo disputa el objetivo.`);continue;}
      if(face==='MISS'||face==='XP'||face==='CRIT'){for(const u of units){if(face==='MISS'){}giveStatus(g,1-p,u,'PIN');announce(g,`«${ab.name}»: ${g.players[1-p].units[u].name} gana ${STATUS.PIN}.`);}}
      if(push){for(const c of foes){if(!g.chars[c.id]||c.defeated)continue;pushChar(g,c,{x:ob.x,y:ob.y,r:0},2,'away');announce(g,`«${ab.name}»: se empuja a un personaje de ${g.players[1-p].units[c.unit].name} alcance 2 alejándolo del objetivo.`);applyDamage(g,1-p,c.unit,2);}}
      else if(face==='HIT'){for(const c of foes){announce(g,`«${ab.name}»: ${g.players[1-p].units[c.unit].name} sufre 2 de daño.`);applyDamage(g,1-p,c.unit,2);}}
      else if(face==='XP'){for(const u of units){announce(g,`«${ab.name}»: ${g.players[1-p].units[u].name} sufre 2 de daño.`);applyDamage(g,1-p,u,2);}}
      continue;}
    if(op.op==='area_dash'){const ob=t.chosen&&t.chosen.kind==='obj'?(g.objectives||[]).find(o=>o.id===t.chosen.obj):null;if(!ob)continue;
      const L=Geo.rangeMM(op.range);const inA=chars(g).filter(c=>!c.defeated&&Geo.gap(c,{x:ob.x,y:ob.y,r:0})<=L+1e-9&&(!op.allied||c.owner===p));
      if(op.focus){{const us=new Set(inA.filter(c=>c.owner===p).map(c=>c.unit));for(const u of us)gainCover(g,p,u,1,ab.name);}if(false)announce(g,`«${ab.name}»: `);}
      if(!inA.length)continue;
      announce(g,`«${ab.name}»: cada personaje a alcance ${op.range} del objetivo puede hacer [DASH] (decide su jugador).`);
      pd.sub={action:'MOVE',queue:inA.map(c=>c.id),kinds:['run'],tactic:true,reaction:true,byChar:true};return;}
    if(op.op==='area_dmg_unfocus'){const ob=t.chosen&&t.chosen.kind==='obj'?(g.objectives||[]).find(o=>o.id===t.chosen.obj):null;if(!ob)continue;
      const L=Geo.rangeMM(op.range),seen=new Set();let nDm=op.n;
      if(op.roll_dice){const r=new RNG(1);r.s=g.rngState;const faces=rollAttack(r,op.roll_dice);g.rngState=r.s;nDm=faces.filter(f=>op.count.includes(f)).length;announce(g,`«${ab.name}»: tirada de ${op.roll_dice} dados de ataque → ${faces.join(', ')} (${nDm} resultado${nDm===1?'':'s'} que cuentan).`);if(nDm<1)continue;}
      for(const c of chars(g).filter(c=>!c.defeated&&Geo.gap(c,{x:ob.x,y:ob.y,r:0})<=L+1e-9)){const k=c.owner+':'+c.unit;if(seen.has(k))continue;seen.add(k);
        const U2=g.players[c.owner].units[c.unit];if(U2.defeated)continue;
        announce(g,`«${ab.name}»: ${U2.name} sufre ${nDm} de daño y pierde todo su Resguardo.`);applyDamage(g,c.owner,c.unit,nDm);
        loseAllCover(g,c.owner,c.unit);}
      continue;}
    if(op.op==='reposition_toward_obj'){const ob=t.obj2&&(g.objectives||[]).find(o=>o.id===t.obj2.obj),ch0=t.chosen;if(!ob||!ch0||ch0.kind!=='unit')continue;
      const ids=unitChars(g,ch0.owner,ch0.unit).map(c=>c.id);if(!ids.length)continue;
      pd.sub={action:'MOVE',queue:ids,kinds:['advance'],tactic:true,reaction:true,onePick:true,toward:'chosen',towardPos:{x:ob.x,y:ob.y}};return;}
    if(op.op==='damage_chosen'){const ch0=t.chosen;if(!ch0||ch0.kind!=='unit')continue;const T0=g.players[ch0.owner].units[ch0.unit];const w0=T0.wounded;
      announce(g,`«${ab.name}»: ${T0.name} sufre ${op.n} de daño.`);applyDamage(g,ch0.owner,ch0.unit,op.n);t.woundedNow=!w0&&T0.wounded;continue;}
    if(op.op==='restore_chosen'){const ch0=t.chosen;if(!ch0||ch0.kind!=='unit')continue;const T0=g.players[ch0.owner].units[ch0.unit];
      if(op.if_wounds&&!t.woundedNow)continue;
      pd.sub={action:'RESTORE',queue:[],own:ch0.owner,un:ch0.unit,stage:'ask',injured:op.injured_always?'always':'if_did'};return;}
    if(op.op==='cond_chosen'){const ch0=t.chosen;const c0=ch0&&ch0.kind==='char'?g.chars[ch0.id]:null;if(!c0||!Object.keys(g.players[c0.owner].units[c0.unit].status).length)continue;
      pd.sub={action:'RESTORE',queue:[],own:c0.owner,un:c0.unit,stage:'condonly'};return;}
    if(op.op==='focus_or_cond_chosen'){const ch0=t.chosen;const c0=ch0&&ch0.kind==='char'?g.chars[ch0.id]:null;if(!c0)continue;
      pd.sub={action:'RESTORE',queue:[],own:c0.owner,un:c0.unit,stage:'fc',charId:c0.id};return;}
    if(op.op==='dash_attack_same'){const c0=t.chosen&&t.chosen.kind==='char'?g.chars[t.chosen.id]:null;if(!c0)continue;
      pd.sub={action:'MOVE',queue:[c0.id],kinds:['run'],tactic:true,reaction:true,onePick:true,thenAttack:{dice:op.dice,meleeOnly:false,sameTargets:true,maxRange:op.range,atkUnit:c0.unit}};return;}
    if(op.op==='move_toward_chosen_char'){const c0=t.chosen&&t.chosen.kind==='char'?g.chars[t.chosen.id]:null;if(!c0||c0.defeated)continue;t.tgtChar=c0.id;
      const ids=unitChars(g,p,pd.unit).map(c=>c.id);if(!ids.length)continue;
      pd.sub={action:'MOVE',queue:ids,kinds:op.kinds,tactic:true,reaction:true,toward:'chosen',towardPos:{x:c0.x,y:c0.y}};return;}
    if(op.op==='engaged_status_both'){const c0=t.tgtChar&&g.chars[t.tgtChar];if(!c0||c0.defeated)continue;
      if(unitChars(g,p,pd.unit).some(m=>Geo.engagedWith(m,c0,g.terrain||[]))){if(giveCondT(g,pd,op.statuses.flatMap(st=>[{own:p,un:pd.unit,st},{own:c0.owner,un:c0.unit,st}])))return;}
      else announce(g,`«${ab.name}»: ningún personaje de la Unidad quedó Enzarzado con el personaje elegido.`);continue;}
    if(op.op==='attack_chosen_unit_char'){const ch0=t.chosen;if(!ch0||ch0.kind!=='unit')continue;const ids=unitChars(g,ch0.owner,ch0.unit).map(c=>c.id);if(!ids.length)continue;
      pd.sub={action:'COMBAT',queue:ids,onePick:true,reaction:true,tactic:true,fixedAtk:op.dice,atkUnit:ch0.unit};return;}
    if(op.op==='attack_own'){const ids=unitChars(g,p,pd.unit).map(c=>c.id);if(!ids.length)continue;pd.sub={action:'COMBAT',queue:ids,onePick:true,reaction:true,tactic:true,fixedAtk:op.dice,targetRole:op.target_role||null,atkUnit:pd.unit};return;}
    if(op.op==='dash_unit_all'){const ids=unitChars(g,p,pd.unit).map(c=>c.id);if(!ids.length)continue;pd.sub={action:'MOVE',queue:ids,kinds:['run'],tactic:true,reaction:true};return;}
    if(op.op==='reposition_one'){const ids=unitChars(g,p,pd.unit).map(c=>c.id);if(!ids.length)continue;pd.sub={action:'MOVE',queue:ids,kinds:['advance'],tactic:true,reaction:true,onePick:true};return;}
    if(op.op==='area_status_enemy_units'){const mine=unitChars(g,p,pd.unit);const seen=new Set();const lst=[];
      for(const c of chars(g)){if(c.owner===p||c.defeated)continue;const k=c.owner+':'+c.unit;if(seen.has(k))continue;
        const uc=chars(g).filter(x=>x.owner===c.owner&&x.unit===c.unit);
        if(!uc.some(x=>mine.some(m=>Geo.inRange(m,x,op.range))))continue;seen.add(k);
        const eng=uc.some(x=>chars(g).some(o=>o.owner!==x.owner&&!o.defeated&&Geo.engagedWith(x,o,g.terrain||[])));
        const st=eng?op.engaged:op.free;announce(g,`«${ab.name}»: ${g.players[c.owner].units[c.unit].name} ${eng?'está':'no está'} Enzarzada y recibe ${STATUS[st]}.`);lst.push({own:c.owner,un:c.unit,st});}
      if(giveCondT(g,pd,lst))return;continue;}
    if(op.op==='strip_focus_or_expose'){const ch0=t.chosen;if(!ch0||ch0.kind!=='unit')continue;const uc=chars(g).filter(x=>x.owner===ch0.owner&&x.unit===ch0.unit);
      const had=(g.players[ch0.owner].units[ch0.unit].cover||0)>0;if(had)loseAllCover(g,ch0.owner,ch0.unit);
      if(had)announce(g,`«${ab.name}»: ${g.players[ch0.owner].units[ch0.unit].name} pierde todo su Resguardo.`);else if(giveCondT(g,pd,[{own:ch0.owner,un:ch0.unit,st:'EXPOSE'}]))return;continue;}
    if(op.op==='dash_or_climb_one'){const ids=unitChars(g,p,pd.unit).map(c=>c.id);if(!ids.length)continue;t.mover=null;pd.sub={action:'MOVE',queue:ids,kinds:['run','climb'],tactic:true,reaction:true,onePick:true,track:'mover'};return;}
    if(op.op==='focus_both_if_spy'){const ch0=t.chosen;if(!ch0||ch0.kind!=='unit')continue;const CU=g.players[ch0.owner].units[ch0.unit];
      if((CU.tags||[]).includes('Spy')){gainCover(g,p,pd.unit,1,ab.name);gainCover(g,ch0.owner,ch0.unit,1,ab.name);}continue;}
    if(op.op==='attack_own_ranged'){const ids=unitChars(g,p,pd.unit).map(c=>c.id);if(!ids.length)continue;pd.sub={action:'COMBAT',queue:ids,onePick:true,reaction:true,tactic:true,rangedOnly:true};return;}
    if(op.op==='attack_chosen_char'){const c0=t.chosen&&t.chosen.kind==='char'?g.chars[t.chosen.id]:null;if(!c0||c0.defeated)continue;
      pd.sub={action:'COMBAT',queue:[c0.id],onePick:true,reaction:true,tactic:true,fixedAtk:op.dice,atkUnit:c0.unit};return;}
    if(op.op==='choose_tag_char_engaged'){const fl=chars(g).filter(c=>c.owner===p&&!c.defeated&&!(g.players[p].units[c.unit].id===pd.unit&&false)&&!unitChars(g,p,pd.unit).some(m=>m.id===c.id)&&(g.players[p].units[c.unit].tags||[]).includes(op.tag)&&unitChars(g,p,pd.unit).some(m=>Geo.gap(m,c)<=Geo.rangeMM(op.range)+1e-9)&&chars(g).some(o=>o.owner!==p&&!o.defeated&&Geo.engagedWith(c,o,g.terrain||[])));
      if(!fl.length){announce(g,`«${ab.name}»: no hay personaje válido.`);pd.tac=null;return;}
      pd.sub={action:'TACTIC_CHOOSE',options:fl.map(c=>({kind:'char',id:c.id})),queue:[],store:'ca'};return;}
    if(op.op==='choose_enemy_engaged_stored'){const c0=t.ca&&g.chars[t.ca.id],fl=c0?chars(g).filter(o=>o.owner!==p&&!o.defeated&&Geo.engagedWith(c0,o,g.terrain||[])):[];
      if(!fl.length){pd.tac=null;return;}pd.sub={action:'TACTIC_CHOOSE',options:fl.map(c=>({kind:'char',id:c.id})),queue:[],store:'cb'};return;}
    if(op.op==='move_stored_away'){const c0=t.ca&&g.chars[t.ca.id],e0=t.cb&&g.chars[t.cb.id];if(!c0||!e0)continue;
      pd.sub={action:'MOVE',queue:[c0.id],kinds:['advance'],tactic:true,reaction:true,onePick:true,toward:'away',towardPos:{x:e0.x,y:e0.y}};return;}
    if(op.op==='focus_stored'){const c0=t[op.key]&&g.chars[t[op.key].id];if(c0&&!c0.defeated)gainCover(g,c0.owner,c0.unit,1,ab.name);continue;}
    if(op.op==='status_stored'){const c0=t[op.key]&&g.chars[t[op.key].id];if(c0&&!c0.defeated&&giveCondT(g,pd,[{own:c0.owner,un:c0.unit,st:op.status}]))return;continue;}
    if(op.op==='dash_stored_toward'){const c0=t[op.key]&&g.chars[t[op.key].id],c1=t[op.to]&&g.chars[t[op.to].id];if(!c0||!c1||c0.defeated||c1.defeated)continue;
      pd.sub={action:'MOVE',queue:[c0.id],kinds:['run'],tactic:true,reaction:true,onePick:true,toward:'chosen',towardPos:{x:c1.x,y:c1.y}};return;}
    if(op.op==='choose_own_char'){const fl=unitChars(g,p,pd.unit);if(!fl.length){pd.tac=null;return;}
      pd.sub={action:'TACTIC_CHOOSE',options:fl.map(c=>({kind:'char',id:c.id})),queue:[],store:'ca'};return;}
    if(op.op==='choose_ally_char'){const a0=t.ca&&t.ca.id,fl=chars(g).filter(c=>c.owner===p&&!c.defeated&&c.id!==a0);
      if(!fl.length){announce(g,`«${ab.name}»: no hay otro personaje aliado.`);pd.tac=null;return;}
      pd.sub={action:'TACTIC_CHOOSE',options:fl.map(c=>({kind:'char',id:c.id})),queue:[],store:'cb'};return;}
    if(op.op==='heal_stored'){const c0=t[op.key]&&g.chars[t[op.key].id];if(!c0||c0.defeated)continue;pd.sub={action:'TACTIC_HEAL',queue:[c0.unit]};return;}
    if(op.op==='dash_self_if_stored_tag'){const us=t[op.key];const V=us&&g.players[us.owner].units[us.unit];if(!V||!(V.tags||[]).includes(op.tag))continue;const ids=unitChars(g,p,pd.unit).map(c=>c.id);if(!ids.length)continue;
      announce(g,`«${ab.name}»: la Unidad elegida era ${op.tag}; cada personaje de esta Unidad puede hacer [DASH].`);pd.sub={action:'MOVE',queue:ids,kinds:['run'],tactic:true,reaction:true};return;}
    if(op.op==='dash_unit_stored'){const us=t[op.key];const ids=us?unitChars(g,us.owner,us.unit).map(c=>c.id):[];if(!ids.length)continue;
      announce(g,`«${ab.name}»: cada personaje de la Unidad elegida puede hacer [DASH].`);pd.sub={action:'MOVE',queue:ids,kinds:['run'],tactic:true,reaction:true};return;}
    if(op.op==='dash_stored'){const c0=t[op.key]&&g.chars[t[op.key].id];if(!c0||c0.defeated)continue;
      pd.sub={action:'MOVE',queue:[c0.id],kinds:['run'],tactic:true,reaction:true,onePick:true};return;}
    if(op.op==='mode'){if(op.if_has_cond&&!Object.keys(U.status).length)continue;pd.sub={action:'TACTIC_MODE',modes:op.options.map((m,i)=>({id:'m'+i,label:m.label,ops:m.ops})),queue:[]};return;}
    if(op.op==='dash_attack_own'){const ids=unitChars(g,p,pd.unit).map(c=>c.id);if(!ids.length)continue;
      pd.sub={action:'MOVE',queue:ids,kinds:['run'],tactic:true,reaction:true,onePick:true,thenAttack:{dice:op.dice,meleeOnly:!!op.melee,sameTargets:false,maxRange:null,atkUnit:pd.unit}};return;}
    if(op.op==='dash_attack_free'){const c0=t.chosen&&t.chosen.kind==='char'?g.chars[t.chosen.id]:null;if(!c0||c0.defeated)continue;
      pd.sub={action:'MOVE',queue:[c0.id],kinds:['run'],tactic:true,reaction:true,onePick:true,thenAttack:{dice:op.dice,meleeOnly:!!op.melee,thenAdvance:!!op.adv,sameTargets:false,maxRange:null,atkUnit:c0.unit,contestingOnly:!!op.contesting}};return;}
    if(op.op==='kw_if_none_moved'){const moved=unitChars(g,p,pd.unit).some(c=>t.snap&&t.snap[c.id]!==undefined&&t.snap[c.id]!==c.x+','+c.y);
      if(moved){announce(g,`«${ab.name}»: algún personaje se movió; no se ganan palabras clave.`);continue;}
      U.tempKw=U.tempKw||[];for(const k of Object.keys(op.kw)){U.kwArg[k]=(U.kwArg[k]||0)+op.kw[k];U.tempKw.push([k,op.kw[k]]);}announce(g,`«${ab.name}»: ningún personaje se movió; los personajes de ${U.name} tienen ${Object.entries(op.kw).map(([k,v])=>k+' '+v).join(' y ')} hasta el final del Turno.`);continue;}
    if(op.op==='temp_kw'){U.tempKw=U.tempKw||[];for(const k of Object.keys(op.kw)){U.kwArg[k]=(U.kwArg[k]||0)+op.kw[k];U.tempKw.push([k,op.kw[k]]);}announce(g,`«${ab.name}»: los personajes de ${U.name} tienen ${Object.entries(op.kw).map(([k,v])=>k+' '+v).join(' y ')} hasta el final del Turno.`);continue;}
    if(op.op==='clear_chosen'){const ch0=t.chosen;if(!ch0||ch0.kind!=='unit')continue;const T0=g.players[ch0.owner].units[ch0.unit];
      if(!T0.wounded)T0.damage=0;T0.status={};announce(g,`«${ab.name}»: ${T0.name} retira ${T0.wounded?'':'todo su daño y '}todas sus condiciones.`);continue;}
    if(op.op==='damage_self_cond'){pd.sub={action:'RESTORE',queue:[],own:p,un:pd.unit,stage:'ask',mode:'dmgcond',injured:'never'};return;}
    if(op.op==='dash_focus_attack'){const c0=t.chosen&&t.chosen.kind==='char'?g.chars[t.chosen.id]:null;if(!c0)continue;
      pd.sub={action:'MOVE',queue:[c0.id],kinds:['run'],tactic:true,reaction:true,onePick:true,toward:op.toward||null,thenAttack:{dice:op.dice,meleeOnly:false,focus:true,atkUnit:c0.unit}};return;}
    if(op.op==='deck_branch'){const ch0=t.chosen;if(!ch0||ch0.kind!=='unit')continue;const P2=g.players[ch0.owner];
      const ids=unitChars(g,ch0.owner,ch0.unit).map(c=>c.id);if(!ids.length)continue;
      if(P2.deck.some(c=>c.unit===ch0.unit)){announce(g,`«${ab.name}»: la carta de ${P2.units[ch0.unit].name} está en el mazo de Órdenes; cada personaje puede hacer [DASH].`);
        pd.sub={action:'MOVE',queue:ids,kinds:['run'],reaction:true};return;}
      announce(g,`«${ab.name}»: la carta de ${P2.units[ch0.unit].name} no está en el mazo de Órdenes; un personaje puede atacar con 5 dados.`);
      pd.sub={action:'COMBAT',queue:ids,onePick:true,reaction:true,fixedAtk:op.dice,atkUnit:ch0.unit};return;}
    if(op.op==='refresh_force'){const P=g.players[p];const n=(g.objectives||[]).filter(o=>o.active&&o.control!=null&&o.control!==p).length*(op.n||1);
      const add=Math.min(n,P.force.max-P.force.cur);P.force.cur+=add;announce(g,`${U.name}: recupera ${add} de Fuerza (${n} calculados; objetivos activos controlados por el rival).`);continue;}
    if(op.op==='focus_if_near'){if(!unitChars(g,p,pd.unit).some(m=>chars(g).some(o=>o.owner!==p&&!o.defeated&&Geo.inRange(m,o,op.range))))continue;if(!focusGate(g,pd,pd.unit))continue;for(const c of unitChars(g,p,pd.unit))c.focus=true;announce(g,`${U.name}: hay enemigos a Alcance ${op.range}; realiza inmediatamente una acción de Concentración.`);if(op.cover)gainCover(g,p,pd.unit,1,ab.name);continue;}
    if(op.op==='refresh_fixed'){if(op.if_injured&&!(U.injuries>0))continue;if(op.if_no_strain&&U.status.STRAIN){announce(g,`${U.name} tiene Extenuado: no recupera Fuerza ni se aplica el resto del efecto.`);continue;}const P=g.players[p];const add=Math.min(op.n||1,P.force.max-P.force.cur);P.force.cur+=add;announce(g,`${U.name}: recupera ${add} de Fuerza.`);continue;}
    if(op.op==='heal_self'){if(op.if_no_strain&&U.status.STRAIN)continue;if(op.if_near&&!t.near)continue;const seq0=op.per_char?Array(unitChars(g,p,pd.unit).length).fill('any'):op.seq;if(!(U.damage>0)&&!Object.keys(U.status).length)continue;pd.sub={action:'TACTIC_HEAL',queue:seq0.map(()=>U.id),seq:seq0,seqI:0,dmgN:op.dmg||1};return;}
    if(op.op==='remove_all_dmg_cond'){if(U.status.STRAIN){announce(g,`${U.name} tiene Extenuado: la capacidad no tiene efecto.`);continue;}
      if(!U.wounded)U.damage=0;U.status={};announce(g,`${U.name} retira ${U.wounded?'':'todo su daño y '}todas sus condiciones.`);continue;}
    if(op.op==='heal_or_cond'){const ids=chooseOptions(g,p,pd.unit,op.who).filter(o=>o.owner===p).map(o=>o.unit);
      if(!ids.length)continue;pd.sub={action:'TACTIC_HEAL',queue:ids};return;}
    if(op.op==='choose_obj'){const mine=op.from_stored?(t[op.from_stored]?unitChars(g,t[op.from_stored].owner,t[op.from_stored].unit):[]):op.from_tag?chars(g).filter(c=>c.owner===p&&!c.defeated&&(g.players[p].units[c.unit].tags||[]).includes(op.from_tag)):unitChars(g,p,pd.unit);
      const opts=(g.objectives||[]).filter(o=>(!op.active||o.active)&&(op.range==null||mine.some(c=>Geo.gap(c,{x:o.x,y:o.y,r:0})<=Geo.rangeMM(op.range)+1e-9))&&(!op.opp_control||(o.active&&o.control!=null&&o.control!==p))&&(!op.not_mine||o.control!==p)).map(o=>({kind:'obj',id:'obj:'+o.id,obj:o.id}));
      if(!opts.length){announce(g,`«${ab.name}»: no hay objetivo válido.`);pd.tac=null;return;}
      pd.sub={action:'TACTIC_CHOOSE',options:opts,queue:[],store:op.store||null};return;}
    if(op.op==='remove_focus'){if(!((U.cover||0)>0)){announce(g,`«${ab.name}»: la Unidad no tiene Resguardo que retirar.`);pd.tac=null;pd.sub=null;return;}
      U.cover--;announce(g,`«${ab.name}»: ${U.name} retira una ficha de Resguardo.`);continue;}
    if(op.op==='remove_control'){const o=(g.objectives||[]).find(x=>x.id===(t.chosen&&t.chosen.obj));if(o&&o.control!==null&&keepsControl(g,contesting(g,o),o.control)){announce(g,`«${ab.name}»: el objetivo ${o.id} no puede perder su ficha de Control (capacidad del rival).`);}else if(o){o.control=null;announce(g,`«${ab.name}»: se retira la ficha de Control del rival del objetivo ${o.id}.`);}continue;}
    if(op.op==='area_damage'){const ch=t.chosen;if(!ch)continue;
      const ctr=ch.kind==='obj'?(g.objectives||[]).find(o=>o.id===ch.obj):g.chars[ch.id];
      const r=new RNG(1);r.s=g.rngState;const faces=rollAttack(r,op.dice);g.rngState=r.s;
      const n=faces.filter(f=>op.count.includes(f)).length;
      announce(g,`«${ab.name}»: tirada de ${op.dice} dados de ataque → ${faces.join(', ')} (${n} resultado${n===1?'':'s'} que cuentan).`);
      if(n>0){const seen=new Set();for(const c of chars(g)){const U2=g.players[c.owner].units[c.unit];const k=c.owner+':'+c.unit;
        if(U2.defeated||seen.has(k))continue;
        const hitIt=chars(g).some(x=>x.owner===c.owner&&x.unit===c.unit&&Geo.gap(x,{x:ctr.x,y:ctr.y,r:ch.kind==='obj'?0:ctr.r})<=Geo.rangeMM(op.range)+1e-9);
        if(hitIt){seen.add(k);announce(g,`«${ab.name}»: ${U2.name} sufre ${n} de daño.`);applyDamage(g,c.owner,c.unit,n);}}}
      continue;}
    if(op.op==='temp_kw'){U.tempKw=U.tempKw||[];for(const k of Object.keys(op.kw)){U.kwArg[k]=(U.kwArg[k]||0)+op.kw[k];U.tempKw.push([k,op.kw[k]]);}announce(g,`«${ab.name}»: los personajes de ${U.name} tienen ${Object.entries(op.kw).map(([k,v])=>k+' '+v).join(' y ')} hasta el final del Turno.`);continue;}
    if(op.op==='roll_def_branch'){const r=new RNG(1);r.s=g.rngState;const f=rollDefense(r,1)[0];g.rngState=r.s;announce(g,`«${ab.name}»: tirada de 1 dado de defensa → ${f}.`);
      const sub=op.branches[f]||[];if(sub.length){const all=ab.impl.ops;t.ab={...ab,impl:{...ab.impl,ops:[...all.slice(0,t.i),...sub,...all.slice(t.i)]}};advanceTactic(g,pd);return;}continue;}
    if(op.op==='roll_status'){const ch=t.chosen;if(!ch)continue;const r=new RNG(1);r.s=g.rngState;const faces=rollDefense(r,op.dice);g.rngState=r.s;
      const sts=[...new Set(faces.map(f=>op.map[f]).filter(Boolean))];announce(g,`«${ab.name}»: tirada de ${op.dice} dados de defensa → ${faces.join(', ')}.`);
      if(!sts.length){announce(g,`«${ab.name}»: ningún resultado aplicable.`);continue;}
      if(giveCondT(g,pd,sts.map(st=>({own:ch.owner,un:ch.unit,st}))))return;continue;}
    // 371 (Bodhi Rook): objetivo Activo controlado por ti que disputa un personaje de la Unidad y sin enemigos disputándolo: tirada de 3 dados salvo que el rival gaste 1 Momentum; 1 Momentum por CRIT
    if(op.op==='momentum_roll'){const mine=unitChars(g,p,pd.unit);
      const ob=(g.objectives||[]).find(o=>o.active&&o.control===p&&contesting(g,o)[p].some(c=>mine.some(m=>m.id===c.id))&&!contesting(g,o)[1-p].length);
      if(!ob){announce(g,`«${ab.name}»: no se cumple la condición (objetivo Activo que controlas, disputado por esta Unidad y sin enemigos disputándolo).`);continue;}
      const doRoll=()=>{const r=new RNG(1);r.s=g.rngState;const faces=rollAttack(r,op.dice);g.rngState=r.s;const n=faces.filter(f=>f==='XP').length;
        announce(g,`«${ab.name}»: tirada de ${op.dice} dados de ataque → ${faces.join(', ')}; ganas ${n} Momentum.`);for(let k=0;k<n;k++){if(g.meter.ko)koQueue(g,p,'gain');else addDominance(g.meter,p,g.log);}};
      if(g.meter.ko&&g.meter.dom[1-p].length>0){
        const gen=(function*(){const c=yield{type:'TARGET_CHOICE',player:1-p,kind:'choice',options:[{id:'no',label:'No gastar Momentum: se hace la tirada'},{id:'spend',label:'Gastar 1 Momentum para impedir la tirada'}]};
          if(c&&c.id==='spend'){removeMomentum(g.meter,1-p,g.log);announce(g,`«${ab.name}»: el rival gasta 1 Momentum; no se hace la tirada.`);}else doRoll();})();
        const rq=gen.next().value;if(rq){pd.sub={action:'RES_REACT',queue:['r'],flow:gen,request:rq,tactic:true};return;}continue;}
      doRoll();continue;}
    // 367 (Hondo): si la carta de Orden de la Unidad elegida está en reserva, puedes gastar 1 Fuerza para barajarla en su mazo
    if(op.op==='shuffle_reserve_chosen'){const ch=t.chosen;if(!ch||ch.kind!=='unit')continue;const Po=g.players[ch.owner],Tu=Po.units[ch.unit];
      if(!Po.reserve||Po.reserve.unit!==ch.unit)continue;if(g.players[p].force.cur<(op.cost||1)){announce(g,`«${ab.name}»: la carta de ${Tu.name} está en reserva, pero no tienes Fuerza para barajarla.`);continue;}
      const gen=(function*(){const c=yield{type:'TARGET_CHOICE',player:p,kind:'choice',options:[{id:'no',label:'No'},{id:'yes',label:`Gastar ${op.cost||1} Fuerza: barajar la carta de Orden de ${Tu.name} en su mazo`}]};
        if(c&&c.id==='yes'){g.players[p].force.cur-=(op.cost||1);const card=Po.reserve;Po.reserve=null;H.shuffleIn(g,ch.owner,card);announce(g,`«${ab.name}»: gastas ${op.cost||1} Fuerza; la carta de Orden de ${Tu.name} se baraja en el mazo de su jugador.`);}})();
      const rq=gen.next().value;if(rq){pd.sub={action:'RES_REACT',queue:['r'],flow:gen,request:rq,tactic:true};return;}continue;}
    if(op.op==='roll_damage'){let ch=t.chosen;if(!ch)continue;if(ch.kind==='char'){const cc=g.chars[ch.id];if(!cc)continue;ch={...ch,owner:cc.owner,unit:cc.unit};}const T=g.players[ch.owner].units[ch.unit];
      const r=new RNG(1);r.s=g.rngState;const faces=rollAttack(r,op.dice);g.rngState=r.s;
      const n=faces.filter(f=>op.count.includes(f)).length;
      announce(g,`«${ab.name}»: tirada de ${op.dice} dados de ataque → ${faces.join(', ')} (${n} resultado${n===1?'':'s'} que cuentan).`);
      const before=T.damage,wasW=T.wounded;if(n>0)applyDamage(g,ch.owner,ch.unit,n);if(op.momentum_if_wounded&&!wasW&&T.wounded){announce(g,`«${ab.name}»: ${T.name} queda Herida por este efecto; ganas un Momentum adicional.`);if(g.meter.ko)addMomentum(g.meter,p,g.log);else addDominance(g.meter,p,g.log);}
      if(op.status_if_tag&&T.damage>before&&(T.tags||[]).includes(op.status_if_tag.tag)){giveStatus(g,ch.owner,ch.unit,op.status_if_tag.status);}if(op.anger_if_none&&T.damage===before&&pd.unit&&g.players[p].units[pd.unit]){const A0=g.players[p].units[pd.unit];A0.anger=(A0.anger||0)+1;announce(g,`«${ab.name}»: ${A0.name} gana 1 Anger.`);}if(op.status_if_damaged&&T.damage>before){giveStatus(g,ch.owner,ch.unit,op.status_if_damaged);announce(g,`«${ab.name}»: ${T.name} gana ${STATUS[op.status_if_damaged]}.`);}
      continue;}
    if(op.op==='if_allies_only'){const mine=unitChars(g,p,pd.unit);const bad=Object.values(g.players[p].units).filter(V=>!V.defeated&&V.id!==pd.unit&&unitChars(g,p,V.id).some(c=>mine.some(m=>Geo.inRange(m,c,op.range)))&&!(op.tags_any||[]).some(tg=>(V.tags||[]).includes(tg)));
      if(bad.length){announce(g,`«${ab.name}»: hay Unidades aliadas a Alcance ${op.range} que no son ${op.tags_any.join(', ')}; no se aplica el resto.`);t.i=ab.impl.ops.length;}continue;}
    if(op.op==='choose_pair'){let mine=unitChars(g,p,pd.unit);
      if(op.engaged)mine=mine.filter(m=>chars(g).some(c=>c.owner!==p&&!c.defeated&&GeoEng(m,c,g.terrain||[])));
      else mine=mine.filter(m=>chars(g).some(c=>c.owner!==p&&!c.defeated&&!g.players[c.owner].units[c.unit].defeated&&Geo.inRange(m,c,op.range)));   // «Elige un personaje de esta Unidad y un personaje enemigo a Alcance N de ese personaje»: el PAR debe existir; no se ofrece un aliado sin enemigo a ese alcance (auditoría 57)
      if(!mine.length){announce(g,`«${ab.name}»: no hay personaje válido.`);pd.tac=null;return;}
      pd.sub={action:'TACTIC_CHOOSE',into:'own',options:mine.map(c=>({kind:'char',id:c.id})),queue:[],pairRange:op.engaged?'eng':op.range};return;}
    if(op.op==='self_status'){if(giveCondT(g,pd,op.statuses.map(st=>({own:p,un:pd.unit,st}))))return;continue;}
    if(op.op==='push_own'){const own=t.own&&g.chars[t.own.id],tg=t.chosen&&g.chars[t.chosen.id];if(own&&tg){abPush(g,own,tg,op.n,op.dir);announce(g,`«${ab.name}»: ${U.name} es ${op.dir==='toward'?'atraído':'empujado'} ${op.n} de alcance.`);}continue;}
    if(op.op==='free_focus'){if(!focusGate(g,pd,pd.unit))continue;for(const c of unitChars(g,p,pd.unit))c.focus=true;focusCover(g,U);announce(g,`«${ab.name}»: ${U.name} hace una acción de Concentración.`);continue;}
    if(op.op==='choose_own'){const mine=unitChars(g,p,pd.unit);
      if(!mine.length){pd.tac=null;return;}
      pd.sub={action:'TACTIC_CHOOSE',into:'own',options:mine.map(c=>({kind:'char',id:c.id})),queue:[],solo:true};return;}
    if(op.op==='push_area'){const ctr=t.own&&g.chars[t.own.id];if(!ctr)continue;
      const L=Geo.rangeMM(op.range);let n=0;
      for(const c of chars(g).filter(c=>c.id!==ctr.id&&!c.defeated&&Geo.gap(c,ctr)<=L+1e-9)){abPush(g,c,ctr,op.n,'away');n++;}
      announce(g,`«${ab.name}»: ${n} personaje${n===1?'':'s'} empujado${n===1?'':'s'} ${op.n} de alcance.`);continue;}
    if(op.op==='focus_chosen_if_near'){const ch=t.chosen,cc=ch&&ch.kind==='char'?g.chars[ch.id]:null;t.near=false;if(!cc)continue;
      if(!unitChars(g,p,pd.unit).some(m=>Geo.inRange(m,cc,op.range))){announce(g,`«${ab.name}»: ningún personaje acabó a Alcance ${op.range} del personaje elegido.`);continue;}
      t.near=true;const V=g.players[cc.owner].units[cc.unit];gainCover(g,cc.owner,cc.unit,1,ab.name);continue;}
    // 203 (Cad Bane): enemigo a Alcance N que dispute un objetivo Activo (si disputa varios, una opción por objetivo)
    if(op.op==='choose_enemy_contesting'){const mine=unitChars(g,p,pd.unit),opts=[];
      for(const c of chars(g)){if(c.owner===p||c.defeated||!mine.some(m=>Geo.inRange(m,c,op.range)))continue;
        let k=0;for(const ob of (g.objectives||[])){if(!ob.active||!contesting(g,ob)[c.owner].some(x=>x.id===c.id))continue;opts.push({kind:'char',id:k?c.id+'#'+ob.id:c.id,cid:c.id,obj:ob.id,owner:c.owner,unit:c.unit});k++;}}
      t.chosen=null;if(!opts.length){announce(g,`«${ab.name}»: no hay personajes enemigos a Alcance ${op.range} que disputen un objetivo Activo.`);continue;}
      pd.sub={action:'TACTIC_CHOOSE',options:opts,queue:[],store:null};return;}
    if(op.op==='enemy_dash_away'){const o0=t.chosen&&t.chosen.cid!==undefined?t.chosen:null;if(!o0)continue;const c0=g.chars[o0.cid],ob=(g.objectives||[]).find(x=>x.id===o0.obj);if(!c0||c0.defeated||!ob)continue;
      announce(g,`«${ab.name}»: ${g.players[c0.owner].units[c0.unit].name} puede hacer DASH alejándose del objetivo.`);
      pd.sub={action:'MOVE',queue:[c0.id],kinds:['run'],tactic:true,reaction:true,onePick:true,byChar:true,toward:'away',towardPos:{x:ob.x,y:ob.y}};return;}
    if(op.op==='status_by_contest'){const o0=t.chosen&&t.chosen.cid!==undefined?t.chosen:null;if(!o0)continue;const c0=g.chars[o0.cid],ob=(g.objectives||[]).find(x=>x.id===o0.obj);if(!c0||c0.defeated||!ob)continue;
      const still=contesting(g,ob)[c0.owner].some(x=>x.id===c0.id);
      if(still){giveStatus(g,c0.owner,c0.unit,'EXPOSE');giveStatus(g,c0.owner,c0.unit,'STRAIN');}else giveStatus(g,c0.owner,c0.unit,'DISARM');continue;}
    if(op.op==='choose_contesting_enemy'){const ob=t.chosen&&t.chosen.kind==='obj'&&(g.objectives||[]).find(o=>o.id===t.chosen.obj);if(!ob){continue;}
      const mine=unitChars(g,p,pd.unit),cont=new Set(contesting(g,ob)[1-p].map(c=>c.id));
      const fl=chars(g).filter(c=>c.owner!==p&&!c.defeated&&cont.has(c.id)&&mine.some(m=>Geo.inRange(m,c,op.range)));
      if(!fl.length){t.chosen=null;announce(g,`«${ab.name}»: no hay personajes enemigos a Alcance ${op.range} que disputen el objetivo.`);continue;}
      if(op.unit){const seen=new Set(),uo=[];for(const c of fl){const k=c.owner+':'+c.unit;if(seen.has(k))continue;seen.add(k);uo.push({kind:'unit',owner:c.owner,unit:c.unit,id:k});}pd.sub={action:'TACTIC_CHOOSE',options:uo,queue:[],store:null};return;}
      pd.sub={action:'TACTIC_CHOOSE',options:fl.map(c=>({kind:'char',id:c.id})),queue:[],store:null};return;}
    if(op.op==='own_moved'){const mv=unitChars(g,p,pd.unit).find(c=>t.snap&&t.snap[c.id]!==undefined&&t.snap[c.id]!==c.x+','+c.y);if(!mv){t.own=null;continue;}t.own={kind:'char',id:mv.id};continue;}
    if(op.op==='choose_near_own'){const o0=t.own&&g.chars[t.own.id];if(!o0){continue;}
      const fl=chars(g).filter(c=>c.owner!==p&&!c.defeated&&Geo.gap(o0,c)<=Geo.rangeMM(op.range)+1e-9);
      if(!fl.length){t.chosen=null;announce(g,`«${ab.name}»: no hay personajes enemigos a Alcance ${op.range}.`);continue;}
      pd.sub={action:'TACTIC_CHOOSE',options:fl.map(c=>({kind:'char',id:c.id})),queue:[],store:null};return;}
    if(op.op==='push'){const own=t.own&&g.chars[t.own.id],tg=t.chosen&&g.chars[t.chosen.id];
      if(own&&tg){abPush(g,tg,own,op.n,op.dir);announce(g,`«${ab.name}»: ${g.players[tg.owner].units[tg.unit].name} es ${op.dir==='toward'?'atraído':'empujado'} ${op.n} de alcance.`);}continue;}
    if(op.op==='status'||op.op==='damage'||op.op==='focus_to'){const ch=t.chosen;if(!ch)continue;
      const own=ch.kind==='unit'?ch.owner:g.chars[ch.id].owner,un=ch.kind==='unit'?ch.unit:g.chars[ch.id].unit,T=g.players[own].units[un];
      if(op.op==='damage'){announce(g,`«${ab.name}»: ${T.name} sufre ${op.n} de daño${op.strip_focus?' y pierde toda su Concentración':''}.`);applyDamage(g,own,un,op.n);if(op.strip_focus)loseAllCover(g,own,un);continue;}
      if(op.op==='focus_to'){gainCover(g,own,un,1,ab.name);continue;}
      if(op.mode==='or'){pd.sub={action:'STATUS_PICK',options:op.statuses,own,un,queue:[]};return;}
      for(const st of op.statuses){giveStatus(g,own,un,st);announce(g,`«${ab.name}»: ${T.name} gana ${STATUS[st]||st}.`);}continue;}
    if(op.op==='gain_focus'){
      if(op.who&&op.who.scope==='chosen'){const ch=t.chosen;if(!ch)continue;const cc=ch.kind==='unit'?null:g.chars[ch.id];const own=ch.kind==='unit'?ch.owner:cc.owner,un=ch.kind==='unit'?ch.unit:cc.unit,T=g.players[own].units[un];
        if(op.if_chosen_tag&&!(T.tags||[]).includes(op.if_chosen_tag))continue;
        gainCover(g,own,un,1,ab.name);continue;}
      gainCover(g,p,pd.unit,1,ab.name);continue;}
    if(op.op==='gain_cover_self'){gainCover(g,p,pd.unit,1,ab.name);continue;}
    if(op.op==='focus_units'){for(const V of Object.values(g.players[p].units)){if(V.defeated||!(op.tags||[]).every(x=>(V.tags||[]).includes(x)))continue;gainCover(g,p,V.id,1,ab.name);}continue;}
    if(op.op==='heal_units'){const ids=Object.values(g.players[p].units).filter(V=>!V.defeated&&(op.tags||[]).every(x=>(V.tags||[]).includes(x))&&(V.damage>0||Object.keys(V.status).length)).map(V=>V.id);if(!ids.length)continue;pd.sub={action:'TACTIC_HEAL',queue:ids,seq:ids.map(()=>'any'),seqI:0,dmgN:op.dmg||1};return;}
    if(op.op==='gain_cover_chosen'){const ch=t.chosen;if(!ch)continue;const cc=ch.kind==='unit'?null:g.chars[ch.id];const own=ch.kind==='unit'?ch.owner:cc.owner,un=ch.kind==='unit'?ch.unit:cc.unit;
      gainCover(g,own,un,1,ab.name);continue;}
    if(op.op==='heal_chosen'){const ch=t.chosen;if(!ch)continue;const cc=ch.kind==='unit'?null:g.chars[ch.id];const hu=ch.kind==='unit'?ch.unit:cc&&cc.unit,ho=ch.kind==='unit'?ch.owner:cc&&cc.owner;if(hu==null)continue;const V=g.players[ho].units[hu];if(!V||(!(V.damage>0)&&!Object.keys(V.status).length))continue;
      const nH=op.n||1;pd.sub={action:'TACTIC_HEAL',queue:Array(nH).fill(hu),seq:op.n?Array(nH).fill('any'):op.seq,seqI:0,dmgN:1};return;}
    if(op.op==='damage_if_moved'){const ch=t.chosen;if(!ch||ch.kind!=='unit'||!t.snap)continue;const V=g.players[ch.owner].units[ch.unit];
      const moved=unitChars(g,ch.owner,ch.unit).some(c=>t.snap[c.id]!==undefined&&t.snap[c.id]!==c.x+','+c.y);
      if(!moved){announce(g,`«${ab.name}»: ningún personaje avanzó; no sufre daño.`);continue;}announce(g,`«${ab.name}»: ${V.name} sufre ${op.n} de daño.`);applyDamage(g,ch.owner,ch.unit,op.n);continue;}
    if(op.op==='transfer_conds'){const ch0=t.chosen;const sts=Object.keys(U.status);if(!sts.length)continue;
      if(ch0&&ch0.kind==='unit'&&ch0.owner===p&&ch0.unit===pd.unit){announce(g,`«${ab.name}»: la Unidad elegida es la propia; sin efecto.`);continue;}
      for(const k of sts)delete U.status[k];announce(g,`«${ab.name}»: ${U.name} retira todas sus condiciones (${sts.join(', ')}).`);
      if(ch0&&ch0.kind==='unit'){announce(g,`«${ab.name}»: la Unidad elegida gana cada condición retirada.`);if(giveCondT(g,pd,sts.map(st=>({own:ch0.owner,un:ch0.unit,st}))))return;}
      continue;}
    if(op.op==='heal_force'){const n=op.injured_only?(U.injuries||0):(U.wounded?1:0)+(U.injuries||0);if(!n)continue;pd.sub={action:'TACTIC_HEAL',queue:Array(n).fill(U.id),seq:Array(n).fill('any'),seqI:0,dmgN:1,forceOpt:!op.injured_only};return;}
    if(op.op==='focus_if_engaged'){const mine=unitChars(g,p,pd.unit);if(mine.some(c=>isEngaged(g,c))){if(!focusGate(g,pd,pd.unit))continue;for(const c of mine)c.focus=true;announce(g,`«${ab.name}»: ${U.name} hace inmediatamente una acción de concentración.`);}continue;}
    if(op.op==='move_both_toward'){const en=t[op.store]&&t[op.store].kind==='char'?g.chars[t[op.store].id]:null;if(!en||en.defeated)continue;
      const chU=t.chosen&&t.chosen.kind==='unit'?unitChars(g,t.chosen.owner,t.chosen.unit).map(c=>c.id):[];
      const ids=[...unitChars(g,p,pd.unit).map(c=>c.id),...chU].filter((x,i,arr)=>arr.indexOf(x)===i&&g.chars[x]);
      t.snap=Object.fromEntries(ids.map(id=>[id,g.chars[id].x+','+g.chars[id].y]));
      pd.sub={action:'MOVE',queue:ids,kinds:['run'],tactic:true,toward:'chosen',towardPos:{x:en.x,y:en.y}};return;}
    if(op.op==='move_branch_card'){const ch0=t.chosen&&t.chosen.kind==='char'?g.chars[t.chosen.id]:null;if(!ch0)continue;
      const P0=g.players[ch0.owner],CU=P0.units[ch0.unit];const inDeck=P0.deck.some(c=>c.unit===CU.id)||!!(P0.reserve&&P0.reserve.unit===CU.id);
      const kind=inDeck?'advance':'run';announce(g,`«${ab.name}»: la carta de Orden de ${CU.name} ${inDeck?'está':'no está'} en el mazo de Órdenes o en reserva: ${inDeck?'ADVANCE':'DASH'}.`);
      const ids=[...unitChars(g,p,pd.unit).map(c=>c.id),ch0.id].filter((x,i,arr)=>arr.indexOf(x)===i&&g.chars[x]);
      t.snap=Object.fromEntries(ids.map(id=>[id,g.chars[id].x+','+g.chars[id].y]));
      pd.sub={action:'MOVE',queue:ids,kinds:[kind],tactic:true};return;}
    if(op.op==='move'){if(op.if_no_strain&&U.status.STRAIN)continue;if(op.if_chosen_allied&&!(t.chosen&&(t.chosen.kind==='unit'?t.chosen.owner:(g.chars[t.chosen.id]||{}).owner)===p))continue;
      const chU=t.chosen&&(t.chosen.kind==='unit'?g.players[t.chosen.owner].units[t.chosen.unit]:(t.chosen.kind==='char'&&g.chars[t.chosen.id]?g.players[g.chars[t.chosen.id].owner].units[g.chars[t.chosen.id].unit]:null));
      if(op.if_chosen_tag&&!(chU&&(chU.tags||[]).includes(op.if_chosen_tag)))continue;if(op.if_chosen_tags_any&&!(chU&&op.if_chosen_tags_any.some(tg=>(chU.tags||[]).includes(tg))))continue;
      let ids=[];
      if(!op.who)ids=unitChars(g,p,pd.unit).map(c=>c.id);
      else if(op.who.scope==='self')ids=unitChars(g,p,pd.unit).map(c=>c.id);
      else if(op.who.scope==='filter'&&!/chosen/i.test(op.who.raw||'')){ // «cada personaje aliado … dentro de alcance N»
        for(const o of chooseOptions(g,p,pd.unit,{...op.who,unit:false}))ids.push(o.id);}
      else if(t.chosen){ids=t.chosen.kind==='unit'?unitChars(g,t.chosen.owner,t.chosen.unit).map(c=>c.id):[t.chosen.id];
        }
      ids=ids.filter(id=>g.chars[id]);
      if(!ids.length)continue;
      t.snap=Object.fromEntries(ids.map(id=>[id,g.chars[id].x+','+g.chars[id].y]));
      const kinds=[op.move==='reposition'?'advance':op.move];if(op.alt_if_chosen_tag&&chU&&(op.alt_if_chosen_tag.tags||[op.alt_if_chosen_tag.tag]).some(tg=>(chU.tags||[]).includes(tg)))kinds.push(op.alt_if_chosen_tag.move);if(op.alt_if_chosen_damage&&chU&&chU.damage>0)kinds.push(op.alt_if_chosen_damage.move);
      const tp=op.toward==='chosen'&&t.chosen?(t.chosen.kind==='obj'?(g.objectives||[]).find(o=>o.id===t.chosen.obj):t.chosen.kind==='unit'?unitChars(g,t.chosen.owner,t.chosen.unit)[0]:g.chars[t.chosen.id]):null;
      const one1=!!op.one||(t.chosen&&t.chosen.kind==='unit'&&!(op.who&&op.who.all));
      pd.sub={action:'MOVE',queue:ids,kinds,tactic:true,toward:op.toward||null,towardPos:tp?{x:tp.x,y:tp.y}:null,onePick:one1,bonus:op.bonus_dice||0,bonusExpose:!!op.expose_if_block,bonusContest:!!op.if_contesting};return;}
  }
  if(t.active)payStrain(g,p,pd.unit);
  pd.tac=null;pd.sub=null;
}
const auraCover=(g,tg)=>{ // auras de Resguardo [1]: {roles?, tag?, range} respecto a un personaje de la Unidad con la capacidad
  {const mc=g.mission&&g.mission.deck[g.mission.conf];if(mc&&mc.ta==='cover'&&(g.objectives||[]).some(o=>!o.active&&Geo.gap(tg,{x:o.x,y:o.y,r:0})<=Geo.rangeMM(2)+1e-9))return 1;} // «Defensive Positions» (Strategic Positions)
  const TU=g.players[tg.owner].units[tg.unit];
  for(const U of Object.values(g.players[tg.owner].units)){if(U.defeated)continue;
    for(const ab of (U.abilityImpl||[])){if(ab.status!=='auto'||!ab.impl||ab.impl.type!=='aura_cover')continue;const i=ab.impl;
      if(i.roles&&!i.roles.includes(TU.role))continue;if(i.tag&&!(TU.tags||[]).includes(i.tag))continue;
      if(chars(g).some(x=>x.owner===tg.owner&&x.unit===U.id&&!x.defeated&&Geo.inRange(x,tg,i.range||2)))return 1;}}
  return 0;};
const abPush=(g,ch,o,n,mode)=>{const U=g.players[ch.owner].units[ch.unit];if((U.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='no_push_by_abilities')){announce(g,`${U.name} no puede ser empujado ni atraído por capacidades.`);return;}return pushChar(g,ch,o,n,mode);};
const shieldBlocked=(g,ch,o)=>{ // «mientras esta Unidad no esté Herida, los personajes enemigos Enzarzados con uno de sus personajes no pueden apuntar con ataques a personajes aliados Primarios o Secundarios»
  const OU=g.players[o.owner].units[o.unit];if(OU.role!=='Primary'&&OU.role!=='Secondary')return false;
  for(const U of Object.values(g.players[o.owner].units)){if(U.defeated||U.wounded)continue;
    if(!(U.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='shield_pm'))continue;
    if(chars(g).some(x=>x.owner===o.owner&&x.unit===U.id&&!x.defeated&&Geo.engagedWith(ch,x,g.terrain||[])))return true;}
  return false;};
// §16 «Hacia o alejándose»: plantilla de movimiento girada 90° con la articulación sobre la línea que une los centros y ambos lados tangentes a la peana;
// «hacia»: articulación en el lado opuesto al objetivo (brazos abiertos hacia él); «alejándose»: articulación en el lado del objetivo (brazos abiertos en sentido contrario).
// El personaje puede moverse en cualquier dirección que no cruce los brazos: el destino debe caer dentro de la cuña de 90° (±45°) de esa plantilla.
export const wedgeOk=(ch,d,tp,away)=>{
  let ux=tp.x-ch.x,uy=tp.y-ch.y;const m=Math.hypot(ux,uy);if(m<1e-9)return true;ux/=m;uy/=m;if(away){ux=-ux;uy=-uy;}
  const off=(ch.r||0)*Math.SQRT2;const ax=ch.x-ux*off,ay=ch.y-uy*off;       // articulación detrás del personaje respecto al sentido de movimiento
  const vx=d.x-ax,vy=d.y-ay,vm=Math.hypot(vx,vy);if(vm<1e-9)return true;
  return (vx*ux+vy*uy)/vm>=Math.SQRT1_2-1e-9;};
const nearestOf=(ch,t)=>t.reduce((b,o)=>!b||Math.hypot(o.x-ch.x,o.y-ch.y)<Math.hypot(b.x-ch.x,b.y-ch.y)?o:b,null);
export const towardOk=(g,ch,d,toward,tpos)=>{
  if(toward==='away'){if(!tpos)return true;return wedgeOk(ch,d,tpos,true);}
  if(toward==='chosen'){if(!tpos)return true;return wedgeOk(ch,d,tpos,false);}
  if(toward&&typeof toward==='object'){const t=toward.chars.map(i=>g.chars[i]).filter(o=>o&&!o.defeated);if(!t.length)return true;return wedgeOk(ch,d,nearestOf(ch,t),false);}
  if(!toward)return true;const t=/objective/i.test(toward)?(g.objectives||[]).filter(o=>o.active).map(o=>({x:o.x,y:o.y,r:0})):chars(g).filter(o=>o.owner!==ch.owner);
  if(!t.length)return true;return wedgeOk(ch,d,nearestOf(ch,t),false);};

// §24 Puntos de acceso: al terminar un avance/trepar/correr/saltar a alcance 1 de un punto de acceso, puede usarlo: se coloca a alcance 1 de otro punto conectado y su movimiento termina.
export function accessDests(g,ch){const L=Geo.rangeMM(1),pts=g.access||[],out=[];
  const near=pts.filter(a=>Math.hypot(a.x-ch.x,a.y-ch.y)-ch.r<=L+1e-9&&Math.abs((a.z||0)-(ch.z||0))<=Geo.rangeMM(Geo.CFG.levelDiff)+1e-9);
  for(const from of near)for(const to of pts){if(to===from||to.group==null||to.group!==from.group||(!from.esc&&Math.abs((to.z||0)-(ch.z||0))<=Geo.rangeMM(Geo.CFG.levelDiff)+1e-9))continue; // p.37: el personaje debe quedar a una Elevación distinta
    for(const rk of [1,L/2,L])for(let i=0;i<12;i++){const ang=i*Math.PI/6,rr=Math.max(1,ch.r)+rk,d={x:to.x+Math.cos(ang)*rr,y:to.y+Math.sin(ang)*rr,z:to.z};
      const LV=Geo.rangeMM(Geo.CFG.levelDiff)+1e-9,dd={...ch,...d},roof=(g.terrain||[]).find(t=>t.roof&&Geo.inside(dd,t)&&Math.abs(t.top-to.z)<=LV);if(roof)d.z=roof.top;
      if(Geo.inField(dd)&&(roof||Math.abs(Geo.groundZ(dd,g.terrain||[])-to.z)<=LV)&&!(g.terrain||[]).some(t=>t.impassable&&t!==roof&&Geo.overlapsT(dd,t))&&!chars(g).some(o=>o.id!==ch.id&&Math.abs(o.z-d.z)<=LV&&Math.hypot(o.x-d.x,o.y-d.y)<o.r+ch.r)&&!out.some(q=>q.point===to.id&&Math.hypot(q.x-d.x,q.y-d.y)<1e-6))out.push({point:to.id,from:from.id,x:d.x,y:d.y,z:d.z});}}
  return out;}
export function legalActionsAct(g){
  const pd=g.pending,p=pd.activePlayer??pd.player,U=g.players[p].units[pd.unit];const a=[];
  if(g.activationEnded&&!(pd.sub&&pd.sub.flow))return[{type:'END_ACTIVATION'}];
  if(pd.sub){ // sub-estado: resolviendo una acción personaje a personaje
    const s=pd.sub;
    if(s.flow)return flowOptions(g,s);
    if(s.access)return[{type:'ACCESS_SKIP'},...s.access.dests.map(d=>({type:'ACCESS_USE',point:d.point,dest:{x:d.x,y:d.y,z:d.z}}))];
    if(s.action==='STATUS_PICK')return s.options.map(st=>({type:'TACTIC_STATUS',st}));
    if(s.action==='ALLY_AFTER')return[{type:'ALLY_SKIP'},...s.options.flatMap(o=>covVariants(g,p,g.players[p].units[o.u],o.id,{type:'ALLY_USE',u:o.u,id:o.id}))];
    if(s.action==='PAY_FOCUS')return[{type:'PAYFOCUS_NO'},{type:'PAYFOCUS_YES'}];
    if(s.action==='COVFOC')return[{type:'COVFOC_NONE'},...(s.canCover?[{type:'COVFOC_COVER'}]:[]),...(focusAvail(pd,pd.unit)?[{type:'COVFOC_FOCUS'}]:[])];
    if(s.action==='AFTER_COMBAT')return[{type:'AFTER_SKIP'},...s.options.flatMap(id=>covVariants(g,p,U,id,{type:'AFTER_USE',id}))];
    if(s.action==='STANCE')return Object.keys(U.stances).filter(k=>k!==U.stanceKey).map(k=>({type:'CHANGE_STANCE',key:k})).concat([{type:'SKIP_CHAR'}]);
    if(s.action==='STANCE_FOCUS')return[...(focusAvail(pd,pd.unit)?[{type:'STANCE_FOCUS',yes:true}]:[]),{type:'STANCE_FOCUS',yes:false}];
    if(s.action==='TACTIC_MODE')return s.modes.map(m=>({type:'TACTIC_MODE',id:m.id,label:m.label}));
    if(s.action==='TACTIC_CHOOSE')return s.options.map(o=>({type:'TACTIC_CHOOSE',id:o.id})).concat(s.multi?[{type:'TACTIC_DONE'}]:[]);
    if(false)return s.options.map(o=>({type:'TACTIC_CHOOSE',id:o.id}));
    if(s.action==='RESTORE'){const T=g.players[s.own].units[s.un];
      if(s.stage==='ask')return[{type:'RESTORE_ANS',what:'yes'},{type:'RESTORE_ANS',what:'no'}];
      if(s.stage==='fc')return[{type:'RESTORE_COND',what:'__focus'},...Object.keys(T.status).map(st=>({type:'RESTORE_COND',what:st}))];
      return Object.keys(T.status).map(st=>({type:'RESTORE_COND',what:st}));}
    if(s.action==='TACTIC_HEAL'){const T=g.players[p].units[s.queue[0]];const o=[{type:'TACTIC_SKIP'}];const sk=s.seq?s.seq[s.seqI||0]:'any';if(s.repoOpt)o.push({type:'TACTIC_HEAL',what:'__repo'});else{if(sk!=='status'&&T.damage>0&&!T.wounded)o.push({type:'TACTIC_HEAL',what:'damage'});if(sk!=='damage')for(const st of Object.keys(T.status))o.push({type:'TACTIC_HEAL',what:st});}if(s.forceOpt&&g.players[p].force.cur<g.players[p].force.max)o.push({type:'TACTIC_HEAL',what:'__force'});if(s.coverOpt&&canGainCover(g,p,T.id))o.push({type:'TACTIC_HEAL',what:'__cover'});return o;}
    const ch=g.chars[s.queue[0]];
    if(!ch)return[{type:'SKIP_CHAR'}];
    const out=[{type:'SKIP_CHAR'}];
    if(s.action==='MOVE'&&!ch.mounted&&!ch.frozen){for(const kind of expandKinds(g,ch,s.kinds||moveKinds(g,ch))){let n0=0;const tryC=d=>{const r=Geo.canMoveTo(ch,d,kind==='advance'||kind==='run'?kind:'free',chars(g),g.terrain||[]);
        if(r.ok&&towardOk(g,ch,r.dest||d,s.toward,s.towardPos)){out.push({type:'MOVE_CHAR',kind,dest:d});n0++;}};
        for(const d of candidates(ch,kind))tryC(d);
        // Muestreo de reserva (auditoría 40): si el muestreo base no halla ningún destino legal de este tipo (esquinas entre edificios, huecos estrechos) se busca con una rejilla fina para no omitir un movimiento legal
        if(!n0){const L=Geo.moveReach(ch,kind);let best=null;for(let rr=L*0.25;rr<=L+1e-9&&!best;rr+=L*0.125)for(let i=0;i<48&&!best;i++){const a=i*Math.PI/24;const d={x:ch.x+Math.cos(a)*rr,y:ch.y+Math.sin(a)*rr};const r=Geo.canMoveTo(ch,d,kind==='advance'||kind==='run'?kind:'free',chars(g),g.terrain||[]);if(r.ok&&towardOk(g,ch,r.dest||d,s.toward,s.towardPos))best=d;}
          if(best)out.push({type:'MOVE_CHAR',kind,dest:best});}}}
    if(s.action==='MOVE'&&!s.ability&&hasPart(U,'advance_heal')&&expandKinds(g,ch,s.kinds||moveKinds(g,ch)).includes('advance')){if(U.damage>0&&!U.wounded)out.push({type:'HEAL_CHAR',what:'damage',instead:true});for(const st of Object.keys(U.status))out.push({type:'HEAL_CHAR',what:st,instead:true});}
    if(s.action==='MOVE'&&s.forced&&out.length>1)out.shift();
    if(s.action==='COMBAT'){const AU=s.atkUnit!==undefined?g.players[p].units[s.atkUnit]:U,st=AU.stance;
      const ox=(s.rangeFrom&&g.chars[s.rangeFrom])||ch;
      for(const ab of (AU.abilityImpl||[]).filter(x=>x.status==='auto'&&x.impl&&x.impl.type==='combat_boost')){const c0=(ab.force||0)+xcA(ab,AU);
        if(!s.boost&&!s.attacked&&!s.reaction&&s.fixedAtk==null&&fok(g,g.players[p],AU,c0)&&!usedT(g,p,AU.id,ab))out.push({type:'COMBAT_BOOST',id:ab.id});}
      {const ab=(AU.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='range_from_ally'),c382=ab?(ab.force||0)+xcA(ab,AU):0;
       if(ab&&!s.rangeFrom&&st.ranged&&!isEngaged(g,ch)&&fok(g,g.players[p],AU,c382)&&!usedT(g,p,AU.id,ab)&&!s.fixedAtk)
         for(const al of chars(g).filter(c=>c.owner===p&&!c.defeated&&c.id!==ch.id&&Geo.inRange(ch,c,ab.impl.range)&&Geo.hasLOS(ch,c,g.terrain||[])))out.push({type:'RANGE_FROM',char:al.id});}
      for(const o of chars(g).filter(o=>!o.defeated&&!o.mounted&&!o.hidden&&o.owner!==p&&!shieldBlocked(g,ch,o)&&(!s.targetRole||g.players[o.owner].units[o.unit].role===s.targetRole)&&(!s.contestingOnly||(g.objectives||[]).some(ob=>ob.active&&contesting(g,ob)[o.owner].some(c=>c.id===o.id)))&&(!s.scope||(s.maxRange&&!(Geo.inRange(ch,o,s.maxRange)&&Geo.hasLOS(ch,o,g.terrain||[]))?false:s.scope==='same_chars'?(s.refChars||[]).includes(o.id):(!s.ref||(s.scope==='different_unit'?(o.owner!==s.ref.owner||o.unit!==s.ref.unit):(o.owner===s.ref.owner&&o.unit===s.ref.unit))))))){
        if(!s.rangedOnly&&st.melee&&Geo.engagedWith(ch,o,g.terrain||[]))out.push({type:'ATTACK',kind:'melee',target:o.id});
        if(!s.meleeOnly&&st.ranged&&!jailGuard(g,p)&&!isEngaged(g,ch)&&!noRanged(g,o)&&Geo.inRange(ox,o,st.ranged.range)&&Geo.hasLOS(ox,o,g.terrain||[]))out.push({type:'ATTACK',kind:'ranged',target:o.id});
        if(!s.attacked&&!s.reaction&&s.fixedAtk==null&&s.atkUnit===undefined&&!s.meleeOnly&&!jailGuard(g,p)&&!isEngaged(g,ch)&&!noRanged(g,o)&&fortReady(g,p,ch)&&Geo.inRange(ox,o,EMPLACED.range)&&Geo.hasLOS(ox,o,g.terrain||[]))out.push({type:'ATTACK',kind:'ranged',target:o.id,fort:true,label:'Ataque con Fortified Position (7 dados, G5)'});}}
    if(s.action==='RECOVER'){ if(U.damage>0&&!U.wounded)out.push({type:'HEAL_CHAR',what:'damage'});
      for(const st of Object.keys(U.status))out.push({type:'HEAL_CHAR',what:st});}
    if(s.action==='COVER'){ // «Take Cover»: el personaje PUEDE ser Empujado Alcance 1 (512-515, 538): la peana se detiene al tocar terreno/personajes de nivel ≥ o el borde del campo; también puede quedarse
      const seen=new Set();for(let i=0;i<8;i++){const a=i*Math.PI/4,d=pushDest(g,ch,Math.cos(a),Math.sin(a),1);const k=Math.round(d.x*10)+','+Math.round(d.y*10);if(seen.has(k))continue;seen.add(k);
        if(Math.hypot(d.x-ch.x,d.y-ch.y)<1e-6)continue;out.push({type:'COVER_CHAR',dest:{x:d.x,y:d.y}});}
      out.push({type:'COVER_CHAR',dest:{x:ch.x,y:ch.y}});}
    // 990 (MULTI-PERSONAJE): «en un orden determinado por el jugador que controla la unidad»: antes de resolver su acción, el jugador elige qué personaje la resuelve primero (una vez por personaje; el elegido pasa a ser el primero de la cola)
    if(!s.ordered&&!s.tactic&&!s.reaction&&!s.ability&&['MOVE','FOCUS','COMBAT','RECOVER','COVER'].includes(s.action)&&s.queue.length>1&&s.queue.every(id=>g.chars[id]&&g.chars[id].owner===ch.owner&&g.chars[id].unit===ch.unit))for(const id of s.queue.slice(1))out.push({type:'CHAR_FIRST',char:id});
    return out;}
  if(pd.tactics&&pd.tactics.length)return tacOrder(U,pd.tactics).map(id=>({type:'TACTIC',id})).concat(!pd.flipped&&U.stances&&Object.keys(U.stances).length>1?Object.keys(U.stances).filter(k=>k!==U.stanceKey).map(k=>({type:'FLIP',key:k})):[]);
  if(pd.freeActive){const fab=usableAbilities(g,p,pd,U,true).find(x=>x.id===pd.freeActive);if(fab)return[{type:'USE_ABILITY',id:fab.id,free:true}];pd.freeActive=null;}
  const out=[{type:'END_ACTIVATION'}];
  out.push(...sliceOptions(g,p,pd.unit),...pressOptions(g,p,pd.unit));
  for(const ab of usableAbilities(g,p,pd,U)){const cst=abilityCost(U,ab);
    {const fu=abFull(U,ab),md=coverDisc(U,fu);for(let n=0;n<=md;n++)if(g.players[p].force.cur>=fu-n)out.push(n?{type:'USE_ABILITY',id:ab.id,cov:n}:{type:'USE_ABILITY',id:ab.id});}
    if(ragePay(U,ab))out.push({type:'USE_ABILITY',id:ab.id,pay:'damage'});
    if(momPay(g,p,U,ab))out.push({type:'USE_ABILITY',id:ab.id,pay:'momentum'});}
  const leOff=g.le&&g.le.effects&&g.le.effects.offensive&&p===1&&pd.unit===g.le.legend.id; // LE «On the Offensive»: hasta 2 combates y una acción adicional que debe ser de combate
  const skulk=(U.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&(ab.impl.type==='multi'?ab.impl.parts:[ab.impl]).some(i=>i.type==='extra_action_cover')); // Ventaja «Skulk»: una acción adicional que debe ser Take Cover (COVER)
  const okAc=ac=>{if(ac==='ABILITY')return false;if(leOff&&pd.actionsUsed.length>=2&&ac!=='COMBAT')return false;if(skulk&&pd.actionsUsed.length>=2&&ac!=='COVER')return false;if(!pd.actionsUsed.includes(ac))return true;
    return ac==='COMBAT'&&pd.actionsUsed.filter(x=>x==='COMBAT').length<2&&(leOff||(U.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='double_combat'));};
  if(pd.actionsUsed.length<(leOff||skulk?3:2))for(const ac of ACTIONS)if(okAc(ac))out.push({type:'ACTION',action:ac});
  if(!pd.flipped&&U.stances&&Object.keys(U.stances).length>1)for(const k of Object.keys(U.stances))if(k!==U.stanceKey)out.push({type:'FLIP',key:k});
  return out;
}
export function flowOptions(g,s){const rq=s.request;
  if(rq.type==='TREE_OPTION')return[...rq.options.map(o=>({type:'TREE_PICK',id:o.id})),...(rq.canStop?[{type:'TREE_PICK',id:'stop'}]:[])]; // §17: puede dejar de avanzar aunque queden éxitos
  if(rq.type==='MODIFY_ROLLS')return[{type:'MODIFY_PASS'}];
  if(rq.type==='DISPLACE_CHOICE')return[{type:'DISPLACE_YES'},{type:'DISPLACE_NO'}];
  if(rq.type==='DISPLACE_DIR')return rq.degs.map(o=>({type:'DISPLACE_ANGLE',deg:o.deg,dest:o.dest})); // 1087-1091: el jugador elige la dirección dentro del semiplano
  if(rq.type==='STANCE_CHOICE')return rq.options.map(k=>({type:'CHANGE_STANCE',key:k}));
  if(rq.type==='TARGET_CHOICE')return rq.options.map(o=>({type:'TARGET_PICK',id:o.id}));
  if(rq.type==='REACTION')return[{type:'REACT_SKIP'},...rq.options.map(id=>({type:'REACT_USE',id}))];
  if(rq.type==='PERSONAL'){const ch=g.chars[rq.char],out=[{type:'PERSONAL_SKIP'}],t=rq.token;
    const KM={ADVANCE:'advance',DASH:'run',CLIMB:'climb',JUMP:'jump',REPOSITION:'advance'};
    for(const cid of (rq.chars||[rq.char])){const c1=g.chars[cid];if(!c1)continue;const toks=[t,...(rq.tokens||[])];if(rq.alt&&(g.players[c1.owner].units[c1.unit].tags||[]).includes(rq.alt.tag))toks.push(rq.alt.token);if((toks.includes('ADVANCE')||toks.includes('DASH'))&&!toks.includes('CLIMB')&&condKw(g,c1.owner,g.players[c1.owner].units[c1.unit],c1.id,'Scale'))toks.push('CLIMB'); // Escalar (945): al ir a avanzar o correr, en lugar de eso puede trepar
      for(const tk of toks){let kind=KM[tk];if(tk==='ADVANCE')kind=engageFix(g,c1,kind);if(tk==='CLIMB'&&isEngaged(g,c1)&&!climbEngOk(g,c1))continue;if(kind)for(const d of candidates(c1,kind)){const r=Geo.canMoveTo(c1,d,kind==='advance'||kind==='run'?kind:'free',chars(g),g.terrain||[]);if(r.ok&&(!rq.toward||towardOk(g,c1,r.dest||d,rq.toward,null))&&(!rq.notEngaged||!chars(g).some(o=>o.owner!==c1.owner&&!o.defeated&&!g.players[o.owner].units[o.unit].wounded&&GeoEng({...c1,x:(r.dest||d).x,y:(r.dest||d).y},o,g.terrain||[]))))out.push({type:'PERSONAL_MOVE',kind,dest:d,char:cid});}}}
    if(t==='HEAL'||(rq.tokens||[]).includes('HEAL'))for(const cid of (rq.chars||[rq.char])){const c1=g.chars[cid];if(!c1)continue;const U=g.players[c1.owner].units[c1.unit];if(U.damage>0&&!U.wounded)out.push({type:'PERSONAL_HEAL',what:'damage',char:cid});for(const st of Object.keys(U.status))out.push({type:'PERSONAL_HEAL',what:st,char:cid});}
      // Curación (§ efectos personales): también puede curar a OTRA Unidad aliada con un personaje dentro de Alcance 2 (3 con «Padawan Learners») del personaje que cura
      if(t==='HEAL'||(rq.tokens||[]).includes('HEAL')){const act0=g.chars[rq.char||(rq.chars||[])[0]],rg=rq.healRange||2,seenU=new Set((rq.chars||[rq.char]).map(x=>g.chars[x]&&g.chars[x].unit));
       if(act0)for(const x of chars(g)){if(x.owner!==act0.owner||x.defeated||seenU.has(x.unit)||!Geo.inRange(act0,x,rg))continue;seenU.add(x.unit);const U3=g.players[x.owner].units[x.unit];
         if(U3.damage>0&&!U3.wounded)out.push({type:'PERSONAL_HEAL',what:'damage',char:x.id});for(const st of Object.keys(U3.status))out.push({type:'PERSONAL_HEAL',what:st,char:x.id});}}
    // Efecto personal ACTIVE (libro p.32): si es la activación de la Unidad, puede usar una capacidad Activa sin pagar su Fuerza (se resuelve tras los efectos dirigidos y el daño)
    if(t==='ACTIVE'||(rq.tokens||[]).includes('ACTIVE')){const pd0=g.pending,c0=g.chars[rq.char];
      if(pd0&&pd0.type==='ACTIVATION'&&c0&&rq.player===pd0.player&&c0.unit===pd0.unit)for(const ab of usableAbilities(g,rq.player,pd0,g.players[rq.player].units[pd0.unit],true))out.push({type:'PERSONAL_ACTIVE',id:ab.id});}
    return out;}
  return[];}
export function applyAct(g,act){
  const pd=g.pending;
  if(pd.activePlayer!==undefined){pd.player=pd.activePlayer;delete pd.activePlayer;} // vuelve el jugador activo tras una decisión del rival (reacción)
  applyAct0(g,act);
  const q=g.pending;
  if(q&&q.type==='ACTIVATION'&&q.sub&&q.sub.flow&&q.sub.request&&q.sub.request.player!==undefined&&q.sub.request.player!==q.player){q.activePlayer=q.player;q.player=q.sub.request.player;}
  else if(q&&q.type==='ACTIVATION'&&q.sub&&q.sub.byChar&&q.sub.queue&&q.sub.queue.length&&g.chars[q.sub.queue[0]]&&g.chars[q.sub.queue[0]].owner!==q.player){q.activePlayer=q.player;q.player=g.chars[q.sub.queue[0]].owner;}
  else if(q&&q.type==='ACTIVATION'&&q.sub&&q.sub.decider!==undefined&&q.sub.queue&&q.sub.queue.length&&q.sub.decider!==q.player){q.activePlayer=q.player;q.player=q.sub.decider;}
}
function applyAct0(g,act){
  const pd=g.pending,p=pd.player,U=g.players[p].units[pd.unit];
  if(act.type==='ACTION'){g.lastAtkTarget=null;g.actTargets=[];
    pd.actionsUsed.push(act.action);
    const q=unitChars(g,p,pd.unit).map(c=>c.id);
    if(act.action==='FOCUS'){for(const id of q)g.chars[id].focus=true;payStrain(g,p,pd.unit);announce(g,`${U.name}: Concentración (+1 dado de ataque en el siguiente ataque de cada personaje).`);focusCover(g,U);if(hasPart(U,'focus_dash_heal')&&q.length){announce(g,`${U.name}: tras la acción de Concentración, un personaje puede hacer DASH y curar 2.`);pd.sub={action:'MOVE',queue:q.slice(),kinds:['run'],reaction:true,fdash:true,fheal:2,onePick:true};return;}
    if(hasPart(U,'focus_dash')&&q.length){announce(g,`${U.name}: al hacer una acción de Concentración, cada personaje puede hacer DASH.`);pd.sub={action:'MOVE',queue:q.slice(),kinds:['run'],reaction:true,fdash:true};return;}afterEvent(g,p,pd,U,'after_focus_action');return;}
    pd.sub={action:act.action,queue:q};
    if(!q.length)pd.sub=null;return;}
  if(act.type==='TACTIC'){
    const ab=(U.abilityImpl||[]).find(x=>x.id===act.id);pd.tactics=pd.tactics.filter(x=>x!==act.id);
    announce(g,`${U.name} resuelve su capacidad táctica «${ab.name}»: ${ab.text}`);pd.tac={ab,i:0,chosen:null};advanceTactic(g,pd);return;}
  if(act.type==='RESTORE_ANS'||act.type==='RESTORE_COND'){const sb=pd.sub,T=g.players[sb.own].units[sb.un];
    const fin=(did)=>{if(did||sb.injured==='always'){T.injuries+=1;announce(g,`${T.name} gana un token de Lesión.`);}pd.sub=null;advanceTactic(g,pd);};
    if(act.type==='RESTORE_ANS'){
      if(act.what==='no'){fin(false);return;}
      if(sb.mode==='dmgcond'){announce(g,`${T.name} sufre 1 de daño.`);applyDamage(g,sb.own,sb.un,1);const st0=Object.keys(T.status);if(st0.length>1){sb.stage='cond';return;}if(st0.length===1){delete T.status[st0[0]];announce(g,`${T.name} retira ${st0[0]}.`);}fin(true);return;}
      if(T.wounded){T.wounded=false;announce(g,`${T.name} retira su token de Herida.`);}
      if(T.damage>0){T.damage=0;announce(g,`${T.name} retira todo su daño.`);}
      const st=Object.keys(T.status);
      if(st.length>1){sb.stage='cond';return;}
      if(st.length===1){delete T.status[st[0]];announce(g,`${T.name} retira ${st[0]}.`);}
      fin(true);return;}
    if(sb.stage==='condonly'){delete T.status[act.what];announce(g,`${T.name} retira ${act.what}.`);pd.sub=null;advanceTactic(g,pd);return;}
    if(sb.stage==='fc'){if(act.what==='__focus'){gainCover(g,sb.own,sb.un,1,'Resguardo');}else{delete T.status[act.what];announce(g,`${T.name} retira ${act.what}.`);}pd.sub=null;advanceTactic(g,pd);return;}
    delete T.status[act.what];announce(g,`${T.name} retira ${act.what}.`);fin(true);return;}
  if(act.type==='TACTIC_HEAL'||act.type==='TACTIC_SKIP'){const T=g.players[p].units[pd.sub.queue[0]];
    if(act.type==='TACTIC_HEAL'&&act.what==='__repo'){const aa0=pd.sub.afterAtk,ids0=unitChars(g,p,T.id).map(c=>c.id);announce(g,`${T.name}: un personaje puede hacer un Reposicionamiento y luego un ataque de ${aa0.dice} dados.`);pd.sub={action:'MOVE',queue:ids0,kinds:['advance'],tactic:true,reaction:true,onePick:true,thenAttack:{dice:aa0.dice,meleeOnly:false,sameTargets:true,maxRange:aa0.range,atkUnit:T.id}};return;}
    if(act.type==='TACTIC_HEAL'&&act.what==='__force'){g.players[p].force.cur=Math.min(g.players[p].force.max,g.players[p].force.cur+1);announce(g,`${T.name}: recupera 1 de Fuerza.`);}else if(act.type==='TACTIC_HEAL'&&act.what==='__cover'){gainCover(g,p,T.id);}else if(act.type==='TACTIC_HEAL'){if(act.what==='damage'){const dn=pd.sub.dmgN||1;if(T.wounded)throw new Error('Una Unidad Herida no puede perder Daño');T.damage=Math.max(0,T.damage-dn);announce(g,`${T.name} retira ${dn} de daño.`);}else{delete T.status[act.what];announce(g,`${T.name} retira ${act.what}.`);}}
    {const aa=pd.sub.afterAtk;pd.sub.seqI=(pd.sub.seqI||0)+1;pd.sub.queue.shift();if(!pd.sub.queue.length){pd.sub=null;if(aa){const ids=unitChars(g,p,aa.unit).map(c=>c.id);announce(g,`${g.players[p].units[aa.unit].name}: ese personaje puede hacer un ataque de ${aa.dice} dados contra uno de los mismos personajes enemigos a Alcance ${aa.range} y LOS.`);pd.sub={action:'COMBAT',queue:ids,onePick:true,reaction:true,tactic:true,fixedAtk:aa.dice,scope:'same_chars',maxRange:aa.range,refChars:[...(g.actTargets||[])]};return;}if(pd.tac)advanceTactic(g,pd);}}return;}
  if(act.type==='FLIP'){U.stance=U.stances[act.key];U.stanceKey=act.key;pd.flipped=true;announce(g,`${U.name} da la vuelta a su carta de Postura: nueva Postura activa «${act.key}».`);askStanceFocus(g,p,pd,U);return;}
  if(act.type==='TACTIC_STATUS'){const T=g.players[pd.sub.own].units[pd.sub.un];giveStatus(g,pd.sub.own,pd.sub.un,act.st);announce(g,`${T.name} gana ${STATUS[act.st]||act.st}.`);pd.sub=null;if(pd.tac)advanceTactic(g,pd);return;}
  if(act.type==='COVFOC_NONE'){pd.sub=null;announce(g,`${U.name} no gana Resguardo ni hace la acción de Concentración.`);return;}
  if(act.type==='COVFOC_COVER'){pd.sub=null;gainCover(g,p,pd.unit,1);return;}
  if(act.type==='COVFOC_FOCUS'){pd.sub=null;if(!focusGate(g,pd,pd.unit))return;for(const c of unitChars(g,p,pd.unit))c.focus=true;announce(g,`${U.name}: realiza inmediatamente una acción de Concentración (+1 dado de ataque en el siguiente ataque de cada personaje).`);focusCover(g,U);return;}
  if(act.type==='PAYFOCUS_NO'){pd.sub=null;announce(g,`${U.name} no sufre el daño: no hace la acción de Concentración.`);return;}
  if(act.type==='PAYFOCUS_YES'){const dm=pd.sub.dmg;pd.sub=null;if(!focusGate(g,pd,pd.unit))return;applyDamage(g,p,pd.unit,dm);for(const c of unitChars(g,p,pd.unit))c.focus=true;announce(g,`${U.name} sufre ${dm} de daño y realiza inmediatamente una acción de Concentración.`);return;}
  if(act.type==='AFTER_SKIP'||act.type==='ALLY_SKIP'){pd.sub=null;return;}
  if(act.type==='ALLY_USE'){const U2=g.players[p].units[act.u],ab=(U2.abilityImpl||[]).find(x=>x.id===act.id);const full1=abFull(U2,ab),cost=coverPay(g,U2,full1,act.cov);
    fpay(g,g.players[p],U2,cost);markT(g,p,U2.id,ab);announce(g,`${U2.name} usa la capacidad «${ab.name}» (coste ${cost} de Fuerza): ${ab.text}`);
    const op=ab.impl.ops[0];
    if(op.op==='targeted_dmg_or_jump'){const gen=targetedDmgOrJump(g,p,U2.id,[...(g.actTargets||[])],op.range,op.dmg),rq=gen.next().value;pd.sub=null;if(rq){pd.sub={action:'RES_REACT',queue:['r'],flow:gen,request:rq};pd.activePlayer=pd.player;pd.player=rq.player;}return;}
    if(op.op==='take_cover_attacker'){const q=unitChars(g,p,pd.unit).map(c=>c.id);if(!q.length){pd.sub=null;return;}announce(g,`${g.players[p].units[pd.unit].name} puede hacer inmediatamente una acción de Ponerse a Cubierto.`);pd.sub={action:'COVER',queue:q,reaction:true,tactic:true};return;}
    if(op.op==='heal_or_cover_attack'){pd.sub={action:'TACTIC_HEAL',queue:[U2.id],coverOpt:true,repoOpt:!!op.repo,afterAtk:{dice:op.dice,range:op.range,unit:U2.id}};return;}
    const ids=unitChars(g,p,U2.id).map(c=>c.id);
    pd.sub={action:'MOVE',queue:ids,kinds:[op.move],tactic:true,reaction:true,onePick:true,thenAttack:{dice:op.dice,meleeOnly:op.any_attack?false:true,sameTargets:true,maxRange:op.range!=null?op.range:null,atkUnit:U2.id}};return;}
  
  if(act.type==='AFTER_USE'){const ab=(U.abilityImpl||[]).find(x=>x.id===act.id);const full2=abFull(U,ab),cost=coverPay(g,U,full2,act.cov);
    fpay(g,g.players[p],U,cost);pd.abilUsed[ab.id]=(pd.abilUsed[ab.id]||0)+1;markT(g,p,pd.unit,ab);
    if(pd.sub&&pd.sub.action==='AFTER_COMBAT')pd.sub.options=pd.sub.options.filter(i=>i!==ab.id);/* una vez por turno: no se vuelve a ofrecer (bug Fuerza<0) */
    announce(g,`${U.name} usa la capacidad «${ab.name}» (coste ${cost} de Fuerza): ${ab.text}`);
    if(ab.impl.event==='after_move_action'){pd.sub=null;if(!focusGate(g,pd,pd.unit))return;for(const c of unitChars(g,p,pd.unit))c.focus=true;announce(g,`${U.name}: acción de concentración inmediata (+1 dado de ataque en el siguiente ataque de cada personaje).`);return;}
    {const so=ab.impl.ops.find(o=>o.op==='sub_ops');if(so){pd.tac={ab:{...ab,impl:{ops:so.ops}},i:0,chosen:null};advanceTactic(g,pd);return;}}
    {const as0=ab.impl.ops.find(o=>o.op==='attack_same');if(as0){pd.sub={action:'COMBAT',queue:unitChars(g,p,pd.unit).map(c=>c.id),onePick:true,reaction:true,scope:'same_chars',refChars:[...(g.actTargets||[])]};return;}}
    {const af=ab.impl.ops.find(o=>o.op==='attack_fixed');if(af){pd.sub={action:'COMBAT',queue:unitChars(g,p,pd.unit).map(c=>c.id),onePick:true,reaction:true,fixedAtk:af.dice,scope:af.scope,ref:g.lastAtkTarget||null};return;}}
    {const mo=ab.impl.ops.find(o=>o.op==='move_one');if(mo){pd.sub={action:'MOVE',queue:unitChars(g,p,pd.unit).map(c=>c.id),kinds:[mo.move],reaction:true,onePick:true};return;}}
    pd.sub={action:'STANCE',queue:[],then:'melee'};if(Object.keys(U.stances).length<2){pd.sub.then=null;grantMelee(g,p,pd);}return;}
  if(act.type==='CHANGE_STANCE'&&!(pd.sub&&pd.sub.flow)){U.stance=U.stances[act.key];U.stanceKey=act.key;announce(g,`${U.name} cambia su Postura activa a «${act.key}».`);const th=pd.sub&&pd.sub.then;pd.sub=null;if(th==='melee')grantMelee(g,p,pd);else askStanceFocus(g,p,pd,U);return;}
  if(act.type==='SKIP_CHAR'&&pd.sub&&pd.sub.action==='STANCE'){const th=pd.sub.then;pd.sub=null;if(th==='melee')grantMelee(g,p,pd);return;}
  if(pd.sub&&pd.sub.multi&&(act.type==='TACTIC_CHOOSE'||act.type==='TACTIC_DONE')){const mu=pd.sub.multi;
    if(act.type==='TACTIC_CHOOSE'){const o=pd.sub.options.find(x=>x.id===act.id);mu.picked.push(o);pd.sub.options=pd.sub.options.filter(x=>x.id!==act.id);mu.left--;announce(g,`Elegido: ${g.players[o.owner].units[o.unit].name}.`);}
    if(act.type==='TACTIC_DONE'||mu.left<=0||!pd.sub.options.length){for(const o of mu.picked){announce(g,`«${pd.tac.ab.name}»: ${g.players[o.owner].units[o.unit].name} sufre ${mu.n} de daño.`);applyDamage(g,o.owner,o.unit,mu.n);}
      pd.sub=null;advanceTactic(g,pd);}return;}
  if(act.type==='STANCE_FOCUS'){const nm=pd.sub.abName;pd.sub=null;if(act.yes&&focusGate(g,pd,pd.unit)){for(const c of unitChars(g,p,pd.unit))c.focus=true;announce(g,`${U.name} («${nm}»): hace una acción de concentración tras cambiar de Postura.`);}return;}
  if(act.type==='TACTIC_MODE'){const m=pd.sub.modes.find(x=>x.id===act.id);announce(g,`«${pd.tac.ab.name}»: se elige «${m.label}».`);const t=pd.tac,all=t.ab.impl.ops;t.ab={...t.ab,impl:{...t.ab.impl,ops:[...all.slice(0,t.i),...m.ops,...all.slice(t.i)]}};pd.sub=null;advanceTactic(g,pd);return;}
  if(act.type==='TACTIC_CHOOSE'&&pd.sub.into==='focus'){const c=g.chars[act.id];c.focus=false;announce(g,`«${pd.tac.ab.name}»: ${U.name} retira una Concentración.`);pd.sub=null;advanceTactic(g,pd);return;}
  if(act.type==='TACTIC_CHOOSE'&&pd.sub.into==='own'){const o=pd.sub.options.find(x=>x.id===act.id);pd.tac.own=o;const me=g.chars[o.id],R=pd.sub.pairRange;
    if(pd.sub.solo){pd.sub=null;advanceTactic(g,pd);return;}
    const en=chars(g).filter(c=>c.owner!==p&&!g.players[c.owner].units[c.unit].defeated&&(R==='eng'?GeoEng(me,c,g.terrain||[]):Geo.inRange(me,c,R))).map(c=>({kind:'char',id:c.id}));
    if(!en.length){announce(g,`«${pd.tac.ab.name}»: no hay personaje enemigo válido.`);pd.tac=null;pd.sub=null;return;}
    pd.sub={action:'TACTIC_CHOOSE',options:en,queue:[]};return;}
  if(act.type==='TACTIC_CHOOSE'){const o=pd.sub.options.find(x=>x.id===act.id);if(pd.sub.store)pd.tac[pd.sub.store]=o;else pd.tac.chosen=o;
    announce(g,`Elegido: ${o.kind==='unit'?g.players[o.owner].units[o.unit].name:o.id}.`);pd.sub=null;advanceTactic(g,pd);return;}
  if(act.type==='JB_SLICE'){sliceApply(g,p,pd.unit,act);return;}
  if(act.type==='JB_PRESS'){pressApply(g,p,pd.unit,act);return;}
  if(act.type==='USE_ABILITY'){jailAbility(g,p,act.id);
    const ab=(U.abilityImpl||[]).find(x=>x.id===act.id);if(!ab)throw new Error('capacidad desconocida');
    if(act.free)pd.freeActive=null;const full0=abFull(U,ab),cost=act.free?0:(act.pay==='damage'||act.pay==='momentum')?abilityCost(U,ab):coverPay(g,U,full0,act.cov);const byDmg=!act.free&&act.pay==='damage'&&ragePay(U,ab),byMom=!act.free&&act.pay==='momentum'&&momPay(g,p,U,ab);if(!byDmg&&!byMom)g.players[p].force.cur-=cost;if(byMom){koQueue(g,p,'spend');announce(g,(U.advs||[]).includes('Reckless')?`${U.name} («Reckless»): añade un Momentum al Struggle Tracker en lugar de gastar ${cost} de Fuerza.`:`${U.name}: no tiene Fuerza suficiente y gasta 1 Momentum en su lugar («The Time to Fight Is Now»).`);}pd.abilUsed=pd.abilUsed||{};pd.abilUsed[ab.id]=(pd.abilUsed[ab.id]||0)+1;markT(g,p,pd.unit,ab,cost<1||byDmg||byMom);
    if(byDmg){announce(g,`${U.name} («Sustained By Rage»): sufre ${cost} de daño en lugar de gastar ${cost} de Fuerza.`);applyDamage(g,p,U.id,cost);}
    announce(g,`${U.name} usa la capacidad «${ab.name}» (coste ${byDmg?cost+' de daño':byMom?'1 Momentum':cost+' de Fuerza'}): ${ab.text}`);
    if(ab.impl.type==='active_ops'){if(ab.impl.action)pd.actionsUsed.push('ABILITY');pd.tac={ab,i:0,chosen:null,active:true};advanceTactic(g,pd);return;}
    const q=unitChars(g,p,pd.unit).map(c=>c.id);
    for(const kw of (ab.impl.start_kw||[])){if(!(U.keywords||[]).includes(kw)){U.keywords=[...(U.keywords||[]),kw];U.tempKwNames=U.tempKwNames||[];U.tempKwNames.push(kw);}announce(g,`Los personajes de ${U.name} tienen ${kw} hasta el final del Turno.`);}
    const kinds0=[ab.impl.move];const al=ab.impl.alt;if(al){const mine0=unitChars(g,p,pd.unit);const ok=al.if==='injured'?U.injuries>0:al.if==='no_enemy_near'?!mine0.some(m=>chars(g).some(o=>o.owner!==p&&!o.defeated&&Geo.inRange(m,o,al.range))):false;if(ok){kinds0.push(al.move);announce(g,`${U.name}: se cumple la condición; puede hacer ${al.move==='advance'?'ADVANCE':al.move} en lugar de ${ab.impl.move==='run'?'DASH':ab.impl.move}.`);}}
    pd.sub={action:'MOVE',queue:q,kinds:kinds0,ability:ab,moved:false,onePick:!!ab.impl.one};if(!q.length)pd.sub=null;return;}
  const s=pd.sub;const ch=s&&s.queue?g.chars[s.queue[0]]:null;
  const next=(acted)=>{const cur0=s.queue[0];s.queue.shift();s.ordered=false;s.rangeFrom=undefined;s.flow=null;if(s.rechain!==undefined){pd.sub=null;afterEvent(g,p,pd,U,'after_combat_action');return;}if(s.thenAttack&&cur0){const ta=s.thenAttack;if(ta.thenAdvance){pd.sub={action:'MOVE',queue:[cur0],kinds:['advance'],tactic:true,reaction:true,onePick:true,thenAttack:{...ta,thenAdvance:false}};return;}if(ta.focus&&g.chars[cur0]){gainCover(g,g.chars[cur0].owner,g.chars[cur0].unit,1,'Resguardo');}pd.sub={action:'COMBAT',queue:[cur0],onePick:true,reaction:true,tactic:true,fixedAtk:ta.dice,meleeOnly:ta.meleeOnly!==false,...(ta.sameTargets?{scope:'same_chars',refChars:[...(g.actTargets||[])],maxRange:ta.maxRange}:{}),...(ta.atkUnit!==undefined?{atkUnit:ta.atkUnit}:{}),...(ta.contestingOnly?{contestingOnly:true}:{})};return;}if(acted&&s.onePick)s.queue.length=0;if(!s.queue.length){pd.sub=null;if(s.action==='COVER'&&!s.coverGot){s.coverGot=true;gainCover(g,p,pd.unit,1,'Ponerse a cubierto');} if(!s.tactic&&!s.reaction&&!s.ability&&['MOVE','COMBAT','RECOVER','COVER','FOCUS'].includes(s.action))payStrain(g,p,pd.unit); // SWP01 787: hacer una acción (aunque el personaje Inmovilizado no se mueva o nadie ataque) paga Extenuado; // SWP01 461: la Unidad gana la ficha de Resguardo aunque ningún personaje se empuje
    if(s.fheal&&(U.damage>0||Object.keys(U.status).length)){pd.sub={action:'TACTIC_HEAL',queue:Array(s.fheal).fill(U.id),seq:Array(s.fheal).fill('any'),seqI:0,dmgN:1};return;}if(s.fdash)afterEvent(g,p,pd,U,'after_focus_action');if(s.action==='COMBAT'&&!s.reaction&&!s.tactic&&!s.ability)afterEvent(g,p,pd,U,'after_combat_action');if(s.action==='MOVE'&&!s.reaction&&!s.tactic&&!s.ability)afterEvent(g,p,pd,U,'after_move_action');if(s.action==='MOVE'&&!s.reaction&&!s.tactic&&!s.ability&&!pd.sub){const gen=moveEndReact(g,p,pd.unit),rq=gen.next().value;if(rq){pd.sub={action:'RES_REACT',queue:['r'],flow:gen,request:rq};pd.activePlayer=pd.player;pd.player=rq.player;}}if(s.action==='RECOVER'&&!s.tactic&&!s.reaction&&!s.ability&&!pd.sub)recoverAllyHeal(g,p,pd,U);if(s.ability)abilityThen(g,p,pd,U,s);if(s.tactic&&pd.tac)advanceTactic(g,pd);}};
  switch(act.type){
    case'SKIP_CHAR':next();break;
    case'CHAR_FIRST':{if(s.ordered||!s.queue.includes(act.char)||act.char===s.queue[0])throw new Error('orden de personajes ilegal');s.queue=[act.char,...s.queue.filter(x=>x!==act.char)];s.ordered=true;announce(g,`${g.players[g.chars[act.char].owner].units[g.chars[act.char].unit].name}: el jugador elige que el personaje ${act.char.split(':').pop()} resuelva primero la acción.`);break;}
    case'ACCESS_SKIP':{s.access=null;next(true);break;}
    case'ACCESS_USE':{const c0=g.chars[s.access.char];const ok=s.access.dests.find(d=>d.point===act.point&&Math.abs(d.x-act.dest.x)<1e-6&&Math.abs(d.y-act.dest.y)<1e-6);if(!ok)throw new Error('destino de acceso no válido');
      c0.x=ok.x;c0.y=ok.y;c0.z=ok.z;announce(g,`${g.players[c0.owner].units[c0.unit].name} usa el punto de acceso y su movimiento termina.`);{const ep=(g.access||[]).find(a=>a.id===act.point),fp=(g.access||[]).find(a=>a.esc&&a.group===(ep&&ep.group)&&a.id!==act.point);const used=(g.access||[]).find(a=>a.id===(s.access.dests.find(d=>d.point===act.point)||{}).from);const src=s.access.dests.find(d=>d.point===act.point);const fromEsc=(g.access||[]).find(a=>a.esc&&a.owner!==c0.owner&&a.id===(src&&src.from));if(fromEsc){announce(g,`${g.players[c0.owner].units[c0.unit].name} usó una Escape Line enemiga (Ventaja «Escape Lines»): gana INMOVILIZADO.`);giveStatus(g,c0.owner,c0.unit,'PIN');}}s.access=null;next(true);break;}
    case'MOVE_CHAR':{
      const Uc=g.players[ch.owner].units[ch.unit];
      if(Uc.status.PIN&&['advance','run','climb','jump','reposition'].includes(act.kind)){delete Uc.status.PIN;announce(g,`${Uc.name} está Inmovilizado: no se mueve y pierde el estado.`);next(true);break;}
      const r=Geo.canMoveTo(ch,act.dest,act.kind==='advance'||act.kind==='run'?act.kind:'free',chars(g),g.terrain||[]);if(!r.ok)throw new Error(r.why);if(act.kind==='advance')jailAdvance(g,ch);if(['advance','run','climb','jump'].includes(act.kind))jailMoved(g,ch);
      if(act.kind==='advance'&&!isEngaged(g,ch)&&hasPart(Uc,'dash_to_advance')){const bk=s.kinds||moveKinds(g,ch);if(!bk.includes('advance')&&bk.includes('run')){announce(g,`${Uc.name}: sufre 1 de daño para avanzar en lugar de correr.`);applyDamage(g,ch.owner,ch.unit,1);}}
      if(act.kind==='advance'&&isEngaged(g,ch)){const ea=engAdv(Uc);if(ea&&ea.dmg>0){announce(g,`${Uc.name} («${ea.name}»): sufre ${ea.dmg} de daño para reposicionarse en lugar de avanzar.`);applyDamage(g,ch.owner,ch.unit,ea.dmg);}}
      const snap278=(act.kind==='advance'||act.kind==='run')&&!s.ability?leaveSnap(g,ch):[];
      if(s.track&&pd.tac)pd.tac[s.track]=ch.id;
      {const z0=ch.z||0;ch.x=r.dest.x;ch.y=r.dest.y;ch.z=r.dest.z;if(snap278.length)leaveCheck(g,ch,snap278);if(s.ability){s.moved=true;if((r.dest.z||0)>z0+1e-6)s.higher=true;}}
      if(s.bonus&&(!s.bonusContest||(g.objectives||[]).some(o=>o.active&&contesting(g,o)[ch.owner].some(c=>c.id===ch.id)))){ch.bonusAtk=s.bonus;ch.bonusExpose=!!s.bonusExpose;announce(g,`${Uc.name}: el personaje añade ${s.bonus} dados a su próxima tirada de ataque durante esta activación.`);}
      if(Uc.status.STRAIN){delete Uc.status.STRAIN;announce(g,`${Uc.name} (Extenuado) sufre 3 de daño.`);applyDamage(g,ch.owner,ch.unit,3);}
      if(['advance','climb','run','jump','reposition'].includes(act.kind)&&(g.access||[]).length){const dd=accessDests(g,ch);if(dd.length){s.access={char:ch.id,dests:dd};announce(g,`${Uc.name} termina su movimiento a alcance 1 de un punto de acceso: puede usarlo.`);break;}}
      next(true);break;}
    case'HEAL_CHAR':{ // Recuperación: retira un estado o un punto de daño
      if(act.what==='damage'){U.damage=Math.max(0,U.damage-1);announce(g,`${U.name} se cura 1 de daño.`);}else{delete U.status[act.what];announce(g,`${U.name} retira ${act.what}.`);}
      if(!s.tactic&&!s.reaction)payStrain(g,p,pd.unit);next();break;}
    case'COVER_CHAR':{ch.x=act.dest.x;ch.y=act.dest.y;if(!s.coverGot){s.coverGot=true;gainCover(g,p,pd.unit,1,'Ponerse a cubierto');}if(!s.tactic&&!s.reaction)payStrain(g,p,pd.unit);next();break;}
    case'COMBAT_BOOST':{const AU0=s.atkUnit!==undefined?g.players[p].units[s.atkUnit]:U,ab=(AU0.abilityImpl||[]).find(x=>x.id===act.id),c0=(ab.force||0)+xcA(ab,AU0);
      fpay(g,g.players[p],AU0,c0);markT(g,p,AU0.id,ab);s.boost={...ab.impl,name:ab.name,used:false};announce(g,`${AU0.name} usa la reactiva «${ab.name}» (coste ${c0} de Fuerza): ${ab.text}`);break;}
    case'RANGE_FROM':{const AU0=s.atkUnit!==undefined?g.players[p].units[s.atkUnit]:U,ab=(AU0.abilityImpl||[]).find(x=>x.impl&&x.impl.type==='range_from_ally'),c382=(ab.force||0)+xcA(ab,AU0);
      fpay(g,g.players[p],AU0,c382);markT(g,p,AU0.id,ab);s.rangeFrom=act.char;announce(g,`${AU0.name} usa la reactiva «${ab.name}» (coste ${c382} de Fuerza): alcance y LOS se miden desde ${g.players[p].units[g.chars[act.char].unit].name}.`);break;}
    case'ATTACK':{
      const tg=g.chars[act.target],T=g.players[tg.owner].units[tg.unit];
      const AU=s.atkUnit!==undefined?g.players[p].units[s.atkUnit]:U,AUid=s.atkUnit!==undefined?s.atkUnit:pd.unit;const hadFocus=unitChars(g,p,AUid).some(c=>c.focus);const ex=(ch.focus?focusDice(AU,act.kind):0)+(ch.bonusAtk||0);const exBlk=!!ch.bonusExpose;const bo=s.boost&&!(s.boost.first_only&&s.boost.used)&&!(s.boost.melee_only&&act.kind!=='melee')?s.boost:null;const exBoost=bo?bo.dice:0;if(s.boost)s.boost.used=true;s.attacked=true;g.actAttacked=true;if(s.boost&&s.boost.end_after)s.queue=[s.queue[0]];ch.bonusExpose=false;ch.focus=false;ch.bonusAtk=0;
      // Cobertura [n] solo contra ataques a distancia: terreno (máx 1) + fichas de Resguardo
      const cov=act.kind==='ranged'&&!hasPart(AU,'ignore_cover')?Math.max(0,(T.cover>0?Math.min(1,Geo.coverFromTerrain((s.rangeFrom&&g.chars[s.rangeFrom])||ch,tg,g.terrain||[])):0)+T.cover+stanceKwArg(T,'Cover')+auraCover(g,tg)-((AU.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='reduce_cover')?1:0)):0;
      if(act.fort){if(!fortReady(g,p,ch))throw new Error('Fortified Position no disponible');g.adv[p].used['fort:'+g.turn]=1;announce(g,`${AU.name} («Fortified Position»): en lugar de su ataque, ataque a distancia con el arma emplazada (7 dados, G5, Tabla Emplaced Weapon).`);}
      s.rangeFrom=undefined;s.rxUsed={};s.flow=attackFlow(g,{attacker:{owner:p,unit:AUid,char:ch.id,stance:act.fort?fortStance(AU.stance):AU.stance,extraDice:ex+exBoost,hadFocus,fixedAtk:s.fixedAtk,combatAction:true,exposeIfBlock:exBlk,...(bo&&bo.crit_dmg_primary?{critDmgPrimary:true}:{}),...(((bo&&bo.heal_range)||(act.kind==='melee'&&(AU.abilityImpl||[]).some(x=>x.status==='auto'&&x.impl&&x.impl.type==='innate_heal_range')&&3))?{healRange:(bo&&bo.heal_range)||3}:{}),...(bo&&bo.expose_if_blocks?{exposeIfBlocks:bo.expose_if_blocks}:{})},defender:{owner:tg.owner,unit:tg.unit,char:tg.id,stance:T.stance,extraDice:cov},kind:act.kind});
      s.request=s.flow.next().value;if(!s.request)finish(g,s,next);break;}
    case'TARGET_PICK':case'CHANGE_STANCE':case'REACT_USE':case'REACT_SKIP':case'TREE_PICK':case'MODIFY_PASS':case'DISPLACE_YES':case'DISPLACE_NO':case'DISPLACE_ANGLE':case'PERSONAL_SKIP':case'PERSONAL_MOVE':case'PERSONAL_HEAL':case'PERSONAL_ACTIVE':{
      if(act.type==='DISPLACE_ANGLE'&&!(s.request&&s.request.type==='DISPLACE_DIR'&&s.request.degs.some(o=>o.deg===act.deg)))throw new Error('dirección de empujón ilegal');
      if(act.type==='PERSONAL_ACTIVE'){pd.freeActive=act.id;announce(g,`${U.name}: efecto ACTIVE del árbol: usará una capacidad Activa sin pagar su Fuerza (tras resolver el ataque).`);}
      if(act.type==='PERSONAL_MOVE'){const c=g.chars[act.char||s.request.char];const r0=Geo.canMoveTo(c,act.dest,act.kind==='advance'||act.kind==='run'?act.kind:'free',chars(g),g.terrain||[]);if(!r0.ok)throw new Error(r0.why);const tk0=s.request&&s.request.token;const UcP=g.players[c.owner].units[c.unit];
        if(UcP.status.PIN){delete UcP.status.PIN;announce(g,`${UcP.name} está Inmovilizado: no se mueve y pierde el estado.`);} // SWP01 799-800: vale para todo avance/carrera/trepada/salto, también el de las Opciones del árbol y de las capacidades
        else{if(tk0==='ADVANCE'||act.kind==='advance')jailAdvance(g,c);jailMoved(g,c);const sn=(tk0==='ADVANCE'||tk0==='DASH')?leaveSnap(g,c):[];c.x=r0.dest.x;c.y=r0.dest.y;c.z=r0.dest.z;if(sn.length)leaveCheck(g,c,sn);}}
      if(act.type==='PERSONAL_HEAL'){const c=g.chars[act.char||s.request.char],Uu=g.players[c.owner].units[c.unit];if(act.what==='damage'){Uu.damage=Math.max(0,Uu.damage-1);announce(g,`${Uu.name}: retira 1 de daño (Curar).`);}else{delete Uu.status[act.what];announce(g,`${Uu.name}: retira la condición ${act.what} (Curar).`);}}
      if(act.type==='REACT_USE'&&s.request&&s.request.type==='REACTION'){const k0=rxKey(s.request);if(k0&&isRxAb(g,s.request.player,act.id)){s.rxUsed=s.rxUsed||{};s.rxUsed[k0]=true;}}
      // §23 Extenuado (frase 1332): «cuando un personaje de esta Unidad … utilice una capacidad activa o reactiva, tras resolver el efecto, la Unidad sufre 3 de daño»
      if(act.type==='REACT_USE'&&s.request&&s.request.type==='REACTION'){const pq=s.request.player,own=[];for(const Uq of Object.values(g.players[pq].units))if(!Uq.defeated&&Uq.status&&Uq.status.STRAIN&&(Uq.abilityImpl||[]).some(ab=>ab.status==='auto'&&String(ab.id)===String(act.id)))own.push(Uq.id);if(own.length)s.strainPay={p:pq,units:own};}
      let r=s.flow.next(act.type==='TREE_PICK'||act.type==='REACT_USE'||act.type==='TARGET_PICK'?{id:act.id}:(act.type==='DISPLACE_YES'?{yes:true}:(act.type==='DISPLACE_ANGLE'?{deg:act.deg}:(act.type==='CHANGE_STANCE'?{key:act.key}:null))));
      // reglas 122/134: cada jugador sólo puede usar UNA Reactiva (I) en respuesta a un mismo evento desencadenante → se omiten las demás ofertas del mismo evento
      while(!r.done&&r.value&&r.value.type==='REACTION'&&s.rxUsed&&s.rxUsed[rxKey(r.value)||'-']&&(r.value.options||[]).length&&r.value.options.every(id=>isRxAb(g,r.value.player,id))){announce(g,`Jugador ${r.value.player+1}: ya usó una Reactiva en respuesta a este evento; no puede usar otra.`);r=s.flow.next(null);}
      if(s.strainPay&&(r.done||(r.value&&r.value.type==='REACTION'))){const sp=s.strainPay;s.strainPay=null;for(const uid of sp.units)payStrain(g,sp.p,uid);}
      if(r.done){s.result=r.value;finish(g,s,next);}else s.request=r.value;break;}
    default:throw new Error('acción desconocida '+act.type);
  }
}
function finish(g,s,next){next(true);}

// Efectos «Después» de una capacidad de movimiento (gain_focus / focus_action si algún personaje se movió)
function focusCover(g,U){if(hasPart(U,'focus_cover')){gainCover(g,g.active,U.id,1,'tras la acción de Concentración');}}
function expandKinds(g,ch,kinds){const Uc=g.players[ch.owner].units[ch.unit],k=[...kinds];
  if((k.includes('advance')||k.includes('run'))&&!k.includes('climb')&&condKw(g,ch.owner,Uc,ch.id,'Scale'))k.push('climb'); // Escalar (945): al ir a avanzar o correr, en lugar de eso puede trepar
  if(isEngaged(g,ch)){if(k.includes('advance')&&!advEngOk(g,ch)){k.splice(k.indexOf('advance'),1);if(!k.includes('run'))k.push('run');}if(k.includes('climb')&&!climbEngOk(g,ch))k.splice(k.indexOf('climb'),1);}if(jailGuard(g,ch.owner)&&k.includes('advance')){k.splice(k.indexOf('advance'),1);if(!k.includes('run'))k.push('run');}
  if(hasPart(Uc,'jump_instead')&&!k.includes('jump')&&k.some(x=>['run','advance','climb','reposition'].includes(x)))k.push('jump');
  if(hasPart(Uc,'dash_to_advance')&&k.includes('run')&&!k.includes('advance')&&!isEngaged(g,ch))k.push('advance');
  if(hasPart(Uc,'dash_adv_if_focus')&&k.includes('run')&&!k.includes('advance')&&(Uc.cover||0)>0)k.push('advance');
  return k;}
const RXG={targeted:'targeted',ally_targeted:'targeted',pre:'pre',ally_pre:'pre',wounds:'wounded',ally_wounds:'wounded',wounded_by:'wounded',self_wounded:'wounded',ally_wounded:'wounded',ally_wounded_atk:'wounded',after_own:'post',ally_post:'post',enemy_move_end:'move_end',reserve:'reserve'};
// reglas 122/126/134: sólo las capacidades REACTIVAS (R) cuentan como «la Reactiva» del suceso; las Innatas/Identidades no la gastan ni quedan bloqueadas por ella
export const isRxAb=(g,p,id)=>{const ms=[];for(const U of Object.values(g.players[p].units))for(const ab of (U.abilityImpl||[]))if(String(ab.id)===String(id))ms.push(ab);return ms.every(x=>x.kind==='R');};
export const rxKey=rq=>RXG[rq.kind]?(rq.player+':'+RXG[rq.kind]):null;
function abilityThen(g,p,pd,U,s){
  payStrain(g,p,pd.unit);
  for(const t of (s.ability.impl.then||[])){
    if(t.if==='moved'&&!s.moved)continue;
    if(t.if==='higher'&&!s.higher)continue;
    if(t.type==='cover_or_focus'){pd.sub={action:'COVFOC',queue:[],canCover:canGainCover(g,p,pd.unit)};announce(g,`${U.name}: puede ganar una ficha de Resguardo o hacer inmediatamente una acción de Concentración.`);continue;}
    if(t.type==='damage_for_focus'){if(!focusAvail(pd,pd.unit))continue;announce(g,`${U.name}: puede sufrir ${t.dmg} de daño para realizar inmediatamente una acción de Concentración.`);pd.sub={action:'PAY_FOCUS',dmg:t.dmg,queue:[]};continue;}
    if(t.type==='next_attack_dmg'){U.nextAtkBonus={n:t.n,kind:t.kind||'any'};announce(g,`${U.name}: en el siguiente ataque${t.kind==='melee'?' CaC':''} de esta activación añadirá ${t.n} de daño a la reserva tras modificar las tiradas.`);continue;}
    if(t.type==='focus_if_ally_near'){const mine=unitChars(g,p,pd.unit);
      if(!mine.some(m=>chars(g).some(o=>o.owner===p&&!o.defeated&&o.id!==m.id&&(g.players[o.owner].units[o.unit].tags||[]).includes(t.tag)&&Geo.inRange(m,o,t.range))))continue;
      if(!focusGate(g,pd,pd.unit))continue;for(const c of mine)c.focus=true;announce(g,`${U.name}: un personaje está a Alcance ${t.range} de otro aliado ${t.tag}; realiza inmediatamente una acción de Concentración.`);continue;}
    if(t.type==='gain_cover'){gainCover(g,p,pd.unit);continue;}
    if(t.type==='focus_if_near'){const mine=unitChars(g,p,pd.unit);
      if(!mine.some(m=>chars(g).some(o=>o.owner!==p&&!o.defeated&&Geo.inRange(m,o,t.range))))continue;
      if(focusGate(g,pd,pd.unit)){for(const c of mine)c.focus=true;announce(g,`${U.name}: termina el movimiento a Alcance ${t.range} de un enemigo y realiza inmediatamente una acción de Concentración.`);focusCover(g,U);if(t.cover)gainCover(g,p,pd.unit,1,'Resguardo');}
      if(t.kw){U.tempKw=U.tempKw||[];for(const k of Object.keys(t.kw)){U.kwArg[k]=(U.kwArg[k]||0)+t.kw[k];U.tempKw.push([k,t.kw[k]]);}announce(g,`Los personajes de ${U.name} tienen ${Object.entries(t.kw).map(([k,v])=>k+' '+v).join(' y ')} hasta el final del Turno.`);}continue;}
    if(t.type==='gain_focus'||t.type==='focus_action'){if(t.type==='focus_action'&&!focusGate(g,pd,pd.unit))continue;for(const c of unitChars(g,p,pd.unit))c.focus=true;if(t.type==='focus_action')focusCover(g,U);
      announce(g,`${U.name}: ${t.type==='focus_action'?'realiza inmediatamente una acción de Concentración':'gana Concentración'} (+1 dado en el siguiente ataque de cada personaje).`);
      if(t.kw){U.tempKw=U.tempKw||[];for(const k of Object.keys(t.kw)){U.kwArg[k]=(U.kwArg[k]||0)+t.kw[k];U.tempKw.push([k,t.kw[k]]);}announce(g,`Los personajes de ${U.name} tienen ${Object.entries(t.kw).map(([k,v])=>k+' '+v).join(' y ')} hasta el final del Turno.`);}}
  }}
