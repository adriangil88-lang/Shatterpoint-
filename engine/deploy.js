import {advSetupEnd,covertRange,lieInWait,advTokenItems,tokenSpots,placeAdvToken} from './advantage.js';
import * as Geo from './geometry.js';
import {RNG} from './rng.js';
import {rollAttack} from './dice.js';
import {STATUS,focusAura,movePinned} from './effects.js';
import {xc,xcA,coverDisc} from './xc.js';
import {candidates,H} from './actions.js';
import {removeMomentum} from './meter.js';
import {fok,fpay} from './fpay.js';
import {gainCover} from './cover.js';
import {MISSIONS,applyMission} from './missions.js';
import {jailDeployOpts,jailCapt,jail2Run,jailReportDone} from './jailbreak.js';
// Fase de despliegue (rules_spec «Despliegue»): jugador inicial = quien obtenga más críticos con 5 dados de ataque (empate: impactos, luego pericias; si persiste, repetir).
// Por turnos, empezando por el jugador inicial, cada uno despliega UNA escuadra: un personaje de la unidad principal dentro de alcance 2 de su borde;
// después todos los demás personajes (principal, secundaria, apoyo) dentro de alcance 1 de ese personaje. Luego cada jugador elige la Postura activa de sus cartas de doble cara.
const announce=(g,t)=>g.log.push({t:'announce',text:t});
export const DEPH={}; // enganche del modo Legendary Encounters (le.js)
const ROLE_ORDER={Primary:0,Secondary:1,Supporting:2};
export const edgeY=(p,g)=>{const sd=(g&&g.side)||[0,1];return sd[p]===0?Geo.CFG.field:0;}; // jugador 0: borde inferior (y=900); jugador 1: borde superior (y=0)
const sqOf=u=>u.squad??0;
const squadOrder=(g,p,k)=>Object.values(g.players[p].units).filter(u=>k===undefined||sqOf(u)===k).sort((a,b)=>(sqOf(a)-sqOf(b))||((ROLE_ORDER[a.role]??9)-(ROLE_ORDER[b.role]??9)));
const squadsOf=(g,p)=>[...new Set(Object.values(g.players[p].units).map(sqOf))].sort();
const squadsLeft=(g,p)=>squadsOf(g,p).filter(k=>!((g.deployedSquads||{})[p]||[]).includes(k));
const charIds=(g,p,u)=>Object.values(g.chars).filter(c=>c.owner===p&&c.unit===u).map(c=>c.id);
export function rollFirst(g,rng){
  for(let i=0;i<20;i++){
    const t=[0,1].map(()=>{const d=rollAttack(rng,5);return[d.filter(f=>f==='CRIT').length,d.filter(f=>f==='HIT').length,d.filter(f=>f==='XP').length];});
    for(let k=0;k<3;k++)if(t[0][k]!==t[1][k]){announce(g,`Jugador inicial: J1 ${t[0].join('/')} (críticos/impactos/pericias) frente a J2 ${t[1].join('/')} → empieza J${t[0][k]>t[1][k]?1:2}.`);return t[0][k]>t[1][k]?0:1;}
  }
  return 0;
}
export function startDeploy(g,first){
  g.first=first;g.active=first;g.deployedSquads={0:[],1:[]};
  const rounds=Math.max(squadsOf(g,0).length,squadsOf(g,1).length);const order=[];for(let r=0;r<rounds;r++)order.push(first,1-first);
  g.pending={type:'DEPLOY',player:first,order,idx:0,phase:'primary',queue:[],anchor:null,stanceQueue:[]};
  // p.317 «El Primer Jugador elige un lado del campo de batalla en el que desplegar» (sólo Confrontación clásica/estándar; las Key Operations fijan el despliegue)
  if(!g.op&&g.missionSets&&g.missionSets[0]!==g.missionSets[1]&&!g.missionPicked){g.pending.phase='mset';announce(g,`Jugador ${first+1} (Primer Jugador) elige el Set de Misión entre los de los strike teams.`);return;}
  if(!g.op){g.pending.phase='side';announce(g,`Jugador ${first+1} (Primer Jugador) elige el lado del campo en el que desplegar.`);return;}
  prep(g);
}
// Los jugadores se turnan para desplegar sus escuadras (la que quiera cada jugador); con una sola escuadra pendiente se elige sola.
function prep(g){const pd=g.pending;
  while(pd.idx<pd.order.length&&!squadsLeft(g,pd.order[pd.idx]).length)pd.idx++;
  if(pd.idx>=pd.order.length){
    const sq=[];for(const p of [g.first,1-g.first])for(const u of squadOrder(g,p))if(Object.keys(u.stances||{}).length>1)sq.push({p,unit:u.id});
    if(sq.length){pd.phase='stance';pd.stanceQueue=sq;pd.player=sq[0].p;announce(g,'Cada jugador elige la Postura activa de sus unidades con carta de doble cara.');}else finish(g);return;}
  const p=pd.order[pd.idx];pd.player=p;const rem=squadsLeft(g,p);
  if(rem.length>1){pd.phase='pick';pd.squadOpts=rem;announce(g,`Jugador ${p+1} elige qué escuadra despliega.`);return;}
  beginSquad(g,p,rem[0]);}
function beginSquad(g,p,k){const pd=g.pending;g.deployedSquads[p].push(k);pd.phase='primary';pd.curSquad=k;pd.squadOpts=null;
  const units=squadOrder(g,p,k);pd.queue=[];units.forEach(u=>charIds(g,p,u.id).forEach(id=>pd.queue.push(id)));
  pd.first=pd.queue[0];announce(g,`Jugador ${p+1} despliega su escuadra (${units.map(u=>u.name).join(', ')}): primero un personaje de la unidad principal a alcance 2 de su borde.`);}
const free=(g,c,d)=>!Object.values(g.chars).some(o=>o.placed!==false&&o.id!==c.id&&Math.hypot(o.x-d.x,o.y-d.y)<o.r+c.r+0.5);
const okTerrain=(g,d)=>{const T=g.terrain||[];if(T.some(t=>t.impassable&&Geo.overlapsT(d,t)))return false;return !Geo.hangs({...d,z:Geo.groundZ(d,T)},T);};   // no sobre terreno infranqueable y la peana debe caber entera sobre cada parte en la que se apoya
export function legalDeploy(g){
  const pd=g.pending;
  if(pd.jail&&pd.phase==='jfree')return jailDeployOpts(g);
  if(pd.phase==='mset')return [...new Set(g.missionSets)].map(id=>({type:'DEPLOY_MSET',id,label:'Set de Misión: '+MISSIONS[id].name}));
  if(pd.phase==='side')return [{type:'DEPLOY_SIDE',side:0,label:'Lado inferior'},{type:'DEPLOY_SIDE',side:1,label:'Lado superior'}];
  if(pd.phase==='pick')return pd.squadOpts.map(k=>({type:'DEPLOY_SQUAD',squad:k,label:squadOrder(g,pd.player,k).map(u=>u.name).join(' + ')}));
  if(pd.phase==='stance'){const q=pd.stanceQueue[0];const U=g.players[q.p].units[q.unit];return Object.keys(U.stances).map(key=>({type:'CHOOSE_STANCE',unit:q.unit,key}));}
  const c=g.chars[pd.queue[0]];const out=[];
  if(pd.phase==='primary'){
    const e=pd.edge!==undefined?pd.edge:edgeY(pd.player,g);
    for(const off of(lieInWait(g,c.owner,c.unit,c.id)?[3,25,50,73,96,112]:[3,25,50,73])){const y=e===0?c.r+off:e-c.r-off;   // «dentro de Alcance 2 del borde»: hueco borde-peana ≤ 76.2 mm
      for(let x=Math.ceil(c.r);x<=900-c.r;x+=20){const d={x,y,r:c.r};if(Geo.inField(d)&&free(g,c,d)&&okTerrain(g,d))out.push({type:'DEPLOY',char:c.id,x,y});}}
    return out;}
  const an=g.chars[pd.anchor];
  const RG=Math.max(covertRange(g,c.owner,c.unit),(g.players[c.owner].units[c.unit].abilityImpl||[]).reduce((m,ab)=>ab.status==='auto'&&ab.impl&&ab.impl.type==='deploy_range'?Math.max(m,ab.impl.range):m,1)); // 356/443: «dentro de Alcance 3 del primer personaje de la Unidad Principal»
  // 414: los Clone Trooper Supporting de la escuadra pueden desplegarse a Alcance 1 de un personaje (ya colocado) de la Unidad con la capacidad
  const CU=g.players[c.owner].units[c.unit];
  const extraAn=(CU.role==='Supporting'?Object.values(g.players[c.owner].units).filter(V=>V.id!==CU.id&&sqOf(V)===sqOf(CU)&&(V.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='deploy_range'&&ab.impl.supporting_tag&&(CU.tags||[]).includes(ab.impl.supporting_tag))):[]).flatMap(V=>Object.values(g.chars).filter(o=>o.owner===c.owner&&o.unit===V.id&&o.placed!==false));
  for(const [an2,RG2] of [[an,RG],...extraAn.map(o=>[o,1])]){
  for(const f of[0.3,0.45,0.6,0.75,0.9])for(let i=0;i<48;i++){const ang=i*Math.PI/24,R=an2.r+c.r+Geo.rangeMM(RG2)*f*0.98,d={x:an2.x+Math.cos(ang)*R,y:an2.y+Math.sin(ang)*R,r:c.r};
    if(Geo.inField(d)&&free(g,c,d)&&okTerrain(g,d)&&Geo.inRange(c.placed===false?{...c,x:d.x,y:d.y}:c,an2,RG2))out.push({type:'DEPLOY',char:c.id,x:Math.round(d.x*10)/10,y:Math.round(d.y*10)/10});}}
  if(!out.length){ // zona muy apretada (borde del campo y otros personajes): barrido fino dentro del alcance 1 del ancla
    const lim=an.r+c.r+Geo.rangeMM(RG)*0.98;
    for(let dx=-lim;dx<=lim;dx+=1)for(let dy=-lim;dy<=lim;dy+=1){const d={x:an.x+dx,y:an.y+dy,r:c.r};if(Math.hypot(dx,dy)>lim)continue;
      if(Geo.inField(d)&&free(g,c,d)&&okTerrain(g,d)&&out.length<24)out.push({type:'DEPLOY',char:c.id,x:Math.round(d.x*10)/10,y:Math.round(d.y*10)/10});}}
  if(!out.length){ // sin hueco legal a Alcance 1 del ancla (zona saturada): el reglamento no lo cubre → se coloca lo MÁS CERCA posible del ancla (el motor lo anuncia)
    for(let extra=1;extra<=40&&!out.length;extra++){const lim=an.r+c.r+Geo.rangeMM(RG)*0.98+extra*5;
      for(let dx=-lim;dx<=lim;dx+=2)for(let dy=-lim;dy<=lim;dy+=2){const d={x:an.x+dx,y:an.y+dy,r:c.r};const h=Math.hypot(dx,dy);if(h>lim||h<lim-5)continue;
        if(Geo.inField(d)&&free(g,c,d)&&okTerrain(g,d)&&out.length<24)out.push({type:'DEPLOY',char:c.id,x:Math.round(d.x*10)/10,y:Math.round(d.y*10)/10,far:true});}}}
  return out;}
export function applyDeploy(g,act){
  const pd=g.pending;
  if(pd.jail&&pd.phase==='jfree'){const c=g.chars[act.char]||(g.op.off||[]).find(x=>x.id===act.char);if(!c||pd.queue[0]!==c.id)throw new Error('personaje fuera de orden');if(!jailDeployOpts(g).find(a=>a.x===act.x&&a.y===act.y))throw new Error('posición de despliegue ilegal');c.x=act.x;c.y=act.y;c.z=0;c.placed=true;pd.queue.shift();
    if(pd.report){const i=g.op.off.findIndex(x=>x.id===c.id);if(i>=0)g.op.off.splice(i,1);g.chars[c.id]=c;if(!pd.queue.length){g.pending=null;jailReportDone(g,pd.report);}return;}
    if(pd.stage2){const i=g.op.off.findIndex(x=>x.id===c.id);if(i>=0)g.op.off.splice(i,1);g.chars[c.id]=c;if(!pd.queue.length){g.pending=null;jail2Run(g);}return;}
    if(!pd.queue.length){pd.idx++;jailPrep(g);}return;}
  if(act.type==='DEPLOY_MSET'){if(pd.phase!=='mset'||!g.missionSets.includes(act.id))throw new Error('set ilegal');g.missionPicked=true;applyMission(g,act.id,g.mSeed);announce(g,`Jugador ${pd.player+1} elige el Set de Misión «${MISSIONS[act.id].name}».`);pd.phase='side';announce(g,`Jugador ${pd.player+1} (Primer Jugador) elige el lado del campo en el que desplegar.`);return;}
  if(act.type==='DEPLOY_SIDE'){if(pd.phase!=='side'||(act.side!==0&&act.side!==1))throw new Error('lado ilegal');const f=pd.player;g.side=f===0?[act.side,1-act.side]:[1-act.side,act.side];announce(g,`Jugador ${f+1} despliega en el lado ${act.side===0?'inferior':'superior'}; el rival, en el opuesto.`);prep(g);return;}
  if(act.type==='DEPLOY_SQUAD'){if(pd.phase!=='pick'||!pd.squadOpts.includes(act.squad))throw new Error('escuadra ilegal');if(pd.le){DEPH.squad(g,act.squad);return;}beginSquad(g,pd.player,act.squad);return;}
  if(act.type==='CHOOSE_STANCE'){const q=pd.stanceQueue.shift();const U=g.players[q.p].units[q.unit];U.stance=U.stances[act.key];U.stanceKey=act.key;
    announce(g,`${U.name}: Postura activa ${act.key}.`);if(!pd.stanceQueue.length)finish(g);else pd.player=pd.stanceQueue[0].p;return;}
  const c=g.chars[act.char];if(pd.queue[0]!==c.id)throw new Error('personaje fuera de orden');
  const dm=legalDeploy(g).find(a=>a.x===act.x&&a.y===act.y);if(!dm)throw new Error('posición de despliegue ilegal');const depFar=!!dm.far;
  c.x=act.x;c.y=act.y;c.z=Geo.groundZ(c,g.terrain||[]);c.placed=true;pd.queue.shift();if(depFar)announce(g,`${g.players[c.owner].units[c.unit].name}: no hay hueco a Alcance 1 del personaje de referencia; se coloca lo más cerca posible.`);
  if(pd.phase==='primary'){pd.anchor=c.id;pd.phase='rest';}
  if(!pd.queue.length){if(pd.le){DEPH.next(g);return;}pd.idx++;pd.anchor=null;prep(g);}
}
function finish(g){announce(g,`Despliegue terminado. Empieza el jugador ${g.first+1}.`);focusAura(g,0);focusAura(g,1);g.deployed=true;g.active=g.first;g.pending=null;
  const q=setupEffects(g);
  if(q.length){g.pending={type:'EFFECT_OPT',player:q[0].p,queue:q};announce(g,'Fin de la preparación: efectos de las unidades.');}else advSetupEnd(g);}
function setupEffects(g){const q=[];
  for(const pl of [g.first,1-g.first])for(const U of Object.values(g.players[pl].units))for(const ab of (U.abilityImpl||[])){
    if(ab.status!=='auto'||!ab.impl)continue;
    const part=ab.impl.type==='multi'?ab.impl.parts.find(x=>x.type==='triggered'&&x.trigger==='end_setup'):(ab.impl.type==='triggered'&&ab.impl.trigger==='end_setup'?ab.impl:null);
    if(!part)continue;
    const k=part.ops&&part.ops.length===1?part.ops[0].op:null;if(k==='gain_focus')q.push({p:pl,unit:U.id,id:ab.id,kind:'focus'});
    else if(k==='choose_tags')q.push({p:pl,unit:U.id,id:ab.id,kind:'choose_tags'});
    else if(k==='move'&&ab.name==='Prepare For a Surface Attack'&&Object.values(g.players[pl].units).some(o=>!o.defeated&&(o.tags||[]).includes('Stormtrooper')))q.push({p:pl,unit:U.id,id:ab.id,kind:'veers_res',stage:'unit'});
    else if(k==='copy_tag'&&Object.values(g.players[pl].units).some(o=>o.id!==U.id&&o.role==='Primary'&&(o.tags||[]).length))q.push({p:pl,unit:U.id,id:ab.id,kind:'copy_tag',stage:'unit'});}
  for(const it of advTokenItems(g))q.push(it); // Ventajas de Campaña: «Fortified Position», «Escape Lines»
  return q;}
// «Después de que reveles una carta de Orden, esta Unidad puede usar esta capacidad…» (after_reveal)
// Reactivas «Cuando una Unidad aliada … empieza su activación, esta Unidad puede usar esta capacidad. La Unidad que se activa puede retirar una condición» (event 'ally_start_activation')
export function startActEffects(g,p){const q=[];const P=g.players[p];const rc=P.revealed;if(!rc||rc.kind!=='unit')return q;const A=P.units[rc.unit];if(!A||A.defeated)return q;
  // 468 (Hera, We Have Hope): al inicio de su activación, puede gastar 1 Momentum; cada Unidad aliada Rebel Alliance a Alcance 5 puede retirar 3 de daño y una condición
  {const hab=(A.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='we_have_hope');
   if(hab&&g.meter&&g.meter.ko&&g.meter.dom[p].length>0)q.push({p,unit:A.id,id:hab.id,kind:'hope',stage:'use'});}
  {const ac0=Object.values(g.chars).filter(c=>c.owner===p&&c.unit===A.id&&!c.defeated);
   for(const U of Object.values(P.units)){if(U.defeated||U.id===A.id)continue;for(const ab of (U.abilityImpl||[])){
    if(ab.status!=='auto'||!ab.impl||ab.impl.event!=='ally_start_activation_dash')continue;
    const sel=ab.impl.sel||[];if(!sel.some(x=>(!x.role||x.role===A.role)&&(!x.tag||(A.tags||[]).includes(x.tag))))continue;
    const mine=Object.values(g.chars).filter(c=>c.owner===p&&c.unit===U.id&&!c.defeated);
    if(!mine.some(m=>ac0.some(a=>Geo.inRange(m,a,ab.impl.range))))continue;
    const c=ab.kind==='R'?(ab.force||0)+xcA(ab,U):0;
    if(!(g.used&&g.used[p+':'+U.id+':'+ab.id])&&fok(g,P,U,c))q.push({p,unit:U.id,id:ab.id,kind:'dash_start',stage:'use',act:A.id});}}}
  // «Hidden Cache»: al inicio de su activación, si un personaje de la Unidad está a G2 de una Cache aliada, un personaje puede curar dos veces (RR)
  if((A.advs||[]).includes('Hidden Cache')&&(g.advTokens||[]).some(t=>t.kind==='cache'&&t.owner===p&&Object.values(g.chars).some(c=>c.owner===p&&c.unit===A.id&&!c.defeated&&Geo.inRange(c,{x:t.x,y:t.y,r:0},2))))q.push({p,unit:A.id,id:'adv:Hidden Cache',kind:'cache_heal',stage:'h1'});
  if(!Object.keys(A.status||{}).length)return q;
  const ac=Object.values(g.chars).filter(c=>c.owner===p&&c.unit===A.id&&!c.defeated);
  for(const U of Object.values(P.units)){if(U.defeated||U.id===A.id)continue;for(const ab of (U.abilityImpl||[])){
    if(ab.status!=='auto'||!ab.impl||ab.impl.event!=='ally_start_activation')continue;
    const sel=ab.impl.sel||[];if(!sel.some(x=>(!x.role||x.role===A.role)&&(!x.tag||(A.tags||[]).includes(x.tag))))continue;
    const mine=Object.values(g.chars).filter(c=>c.owner===p&&c.unit===U.id&&!c.defeated);
    if(!mine.some(m=>ac.some(a=>Geo.inRange(m,a,ab.impl.range))))continue;
    const c=(ab.force||0)+xcA(ab,U);
    if(!(g.used&&g.used[p+':'+U.id+':'+ab.id])&&fok(g,P,U,c))q.push({p,unit:U.id,id:ab.id,kind:'remove_cond',stage:'use',act:A.id});}}
  return q;}
export function revealEffects(g,p){const q=[];const P=g.players[p];
  if(g.thrawnRes&&g.thrawnRes.p===p){const t=g.thrawnRes;g.thrawnRes=null; // 290 (2ª frase): tras poner en reserva con descuento, si queda alguna carta en el Mazo de Órdenes, puede gastar 1 de Fuerza
    const R=P.units[t.res];if(P.deck.length>0&&P.force.cur>=1&&R&&!R.defeated)q.push({p,unit:t.thrawn,id:t.id,kind:'thrawn_res',stage:'use',res:t.res});}
  for(const U of Object.values(P.units)){if(U.defeated)continue;for(const ab of (U.abilityImpl||[])){
    if(ab.status!=='auto'||!ab.impl||ab.impl.event!=='after_reveal')continue;
    const c=(ab.force||0)+xcA(ab,U);
    if(!(g.used&&g.used[p+':'+U.id+':'+ab.id])&&fok(g,P,U,c))q.push({p,unit:U.id,id:ab.id,kind:'reveal_tag',stage:'use'});}}
  for(const U of Object.values(P.units)){if(U.defeated)continue;for(const ab of (U.abilityImpl||[]))
    if(ab.status==='auto'&&ab.impl&&ab.impl.type==='multi'&&ab.impl.parts.some(x=>x.event==='after_reveal_share')&&shareTargets(g,p,U).length)q.push({p,unit:U.id,id:ab.id,kind:'share_tag',stage:'unit'});}
  return q;}
const shareTargets=(g,p,U)=>Object.values(g.players[p].units).filter(o=>o.id!==U.id&&!o.defeated&&(o.tags||[]).includes('Scoundrel')&&(U.tags||[]).some(t=>!(o.tags||[]).includes(t)));
const allTags=g=>{const t=new Set();for(const pl of g.players)for(const U of Object.values(pl.units))for(const x of (U.tags||[]))t.add(x);return [...t].sort();};
export function clearTempTags(g){for(const pl of g.players)for(const U of Object.values(pl.units))if(U.tempTags&&U.tempTags.length){U.tags=(U.tags||[]).filter(t=>!U.tempTags.includes(t));U.tempTags=[];}}
// SWP01 265: una capacidad no puede usarse si exige gastar más Fuerza de la que hay Lista (la cola se llena al empezar; la Fuerza puede haber bajado antes de decidir)
export function legalEffect(g){const out=legalEffect0(g);const q=g.pending.queue[0];
  if(q.stage==='use'&&out.some(x=>x.type==='EFFECT_USE')){const U=g.players[q.p].units[q.unit],ab=U&&U.abilityImpl.find(a=>a.id===q.id);
    if(ab&&ab.force){const c=(ab.force||0)+xcA(ab,U);if(c>0&&!fok(g,g.players[q.p],U,c-coverDisc(U,c)))return out.filter(x=>x.type!=='EFFECT_USE');}}
  return out;}
function legalEffect0(g){const q=g.pending.queue[0],U=g.players[q.p].units[q.unit],ab=U.abilityImpl.find(a=>a.id===q.id);
  if(q.kind==='adv_token')return tokenSpots(g,q).map(d=>({type:'EFFECT_TOKEN',dest:{x:d.x,y:d.y,z:0},label:`${q.label}: (${Math.round(d.x)}, ${Math.round(d.y)})`}));
  if(q.kind==='hope'){if(q.stage==='use')return[{type:'EFFECT_SKIP'},{type:'EFFECT_USE',unit:q.unit,id:q.id}];
    const T=g.players[q.p].units[q.todo[0]];return Object.keys(T.status).map(st=>({type:'EFFECT_PICK',status:st,label:T.name+': retirar '+(STATUS[st]||st)}));}
  if(q.kind==='focus')return[{type:'EFFECT_SKIP'},{type:'EFFECT_USE',unit:q.unit,id:q.id}];
  if(q.kind==='choose_tags')return effChoices(ab).map((c,i)=>({type:'EFFECT_PICK',idx:i,label:c.name}));
  if(q.kind==='copy_tag'){if(q.stage==='unit')return Object.values(g.players[q.p].units).filter(o=>o.id!==U.id&&o.role==='Primary'&&(o.tags||[]).length).map(o=>({type:'EFFECT_PICK',unit:o.id,label:o.name}));
    return (q.from.tags||[]).map(t=>({type:'EFFECT_PICK',tag:t,label:t}));}
  if(q.kind==='share_tag'){if(q.stage==='unit')return[{type:'EFFECT_SKIP'},...shareTargets(g,q.p,U).map(o=>({type:'EFFECT_PICK',unit:o.id,label:o.name}))];
    return (U.tags||[]).filter(t=>!(q.to.tags||[]).includes(t)).map(t=>({type:'EFFECT_PICK',tag:t,label:t}));}
  if(q.kind==='cache_heal'){const out=[{type:'EFFECT_SKIP'}];const mine=Object.values(g.chars).filter(c=>c.owner===q.p&&c.unit===q.unit&&!c.defeated);
    for(const R of Object.values(g.players[q.p].units)){if(R.defeated||R.virtual)continue;if(R.id!==q.unit&&!Object.values(g.chars).some(c=>c.owner===q.p&&c.unit===R.id&&!c.defeated&&mine.some(m=>Geo.inRange(m,c,2))))continue;
      if(R.damage>0&&!R.wounded)out.push({type:'EFFECT_PICK',unit:R.id,heal:'damage',label:`${R.name}: retirar 1 de daño`});for(const st of Object.keys(R.status))out.push({type:'EFFECT_PICK',unit:R.id,status:st,label:`${R.name}: retirar ${STATUS[st]||st}`});}
    return out;}
  if(q.kind==='dash_start'){if(q.stage==='use')return[{type:'EFFECT_SKIP'},{type:'EFFECT_USE',unit:q.unit,id:q.id}];
    const out=[{type:'EFFECT_SKIP'}];for(const c of Object.values(g.chars).filter(c=>c.owner===q.p&&c.unit===q.unit&&!c.defeated))for(const d of candidates(c,'run')){const r=Geo.canMoveTo(c,d,'run',Object.values(g.chars),g.terrain||[]);if(r.ok)out.push({type:'EFFECT_DASH',char:c.id,dest:d});}
    return out;}
  if(q.kind==='remove_cond'){if(q.stage==='use')return[{type:'EFFECT_SKIP'},{type:'EFFECT_USE',unit:q.unit,id:q.id}];
    {const o=Object.keys(g.players[q.p].units[q.act].status).map(st=>({type:'EFFECT_PICK',status:st,label:st}));return o.length?o:[{type:'EFFECT_PICK',status:'__none',label:'(sin condiciones)'}];}}
  if(q.kind==='thrawn_res'){const R=g.players[q.p].units[q.res];
    if(q.stage==='use')return[{type:'EFFECT_SKIP'},{type:'EFFECT_USE',unit:q.unit,id:q.id}];
    if(q.stage==='heal')return[{type:'EFFECT_SKIP'},...(R.damage>0&&!R.wounded?[{type:'EFFECT_PICK',heal:'damage',label:'Retirar 1 de daño'}]:[]),...Object.keys(R.status).map(st=>({type:'EFFECT_PICK',status:st,label:'Retirar '+(STATUS[st]||st)}))];
    const out=[{type:'EFFECT_SKIP'}];for(const c of Object.values(g.chars).filter(c=>c.owner===q.p&&c.unit===q.res&&!c.defeated))for(const d of candidates(c,'advance')){const r=Geo.canMoveTo(c,d,'advance',Object.values(g.chars),g.terrain||[]);if(r.ok)out.push({type:'EFFECT_DASH',char:c.id,dest:d});}
    return out;}
  if(q.kind==='reserve_jump'){const out=[{type:'EFFECT_SKIP'}];for(const c of Object.values(g.chars).filter(c=>c.owner===q.p&&c.unit===q.unit&&!c.defeated))for(const d of candidates(c,'run')){const r=Geo.canMoveTo(c,d,'jump',Object.values(g.chars),g.terrain||[]);if(r.ok)out.push({type:'EFFECT_DASH',char:c.id,dest:d,label:'JUMP'});}return out;}
  if(q.kind==='ig_dash'){const out=[{type:'EFFECT_SKIP'}];const c=g.chars[q.dash[0]];if(c)for(const d of candidates(c,'run')){const r=Geo.canMoveTo(c,d,'run',Object.values(g.chars),g.terrain||[]);if(r.ok)out.push({type:'EFFECT_DASH',char:c.id,dest:d});}return out;}
  if(q.kind==='veers_res'){
    if(q.stage==='unit')return Object.values(g.players[q.p].units).filter(o=>!o.defeated&&(o.tags||[]).includes('Stormtrooper')).map(o=>({type:'EFFECT_PICK',unit:o.id,label:o.name}));
    const out=[{type:'EFFECT_SKIP'}];const c=g.chars[q.dash[0]];for(const d of candidates(c,'run')){const r=Geo.canMoveTo(c,d,'run',Object.values(g.chars),g.terrain||[]);if(r.ok)out.push({type:'EFFECT_DASH',char:c.id,dest:d});}
    return out;}
  if(q.kind==='reveal_tag'){if(q.stage==='use')return[{type:'EFFECT_SKIP'},{type:'EFFECT_USE',unit:q.unit,id:q.id}];
    return allTags(g).filter(t=>!(U.tags||[]).includes(t)).map(t=>({type:'EFFECT_PICK',tag:t,label:t}));}
  return[];}
const effChoices=ab=>(ab.impl.type==='multi'?ab.impl.parts.find(x=>x.type==='triggered'):ab.impl).ops[0].choices;
const addTags=(U,tags,temp)=>{U.tags=U.tags||[];for(const t of tags)if(!U.tags.includes(t)){U.tags.push(t);if(temp){U.tempTags=U.tempTags||[];U.tempTags.push(t);}}};
export function applyEffect(g,act){const pd=g.pending,q=pd.queue[0],U=g.players[q.p].units[q.unit],ab=U.abilityImpl.find(a=>a.id===q.id);
  {const nl=a=>JSON.stringify({...a,label:undefined});if(!legalEffect(g).some(x=>nl(x)===nl(act)))throw new Error('Acción ilegal '+JSON.stringify(act));}
  let done=true;
  if(q.kind==='adv_token'){done=placeAdvToken(g,q,act);}
  else if(q.kind==='focus'){
    if(act.type==='EFFECT_USE'){announce(g,`${U.name} usa «${ab.name}»: la Unidad gana Resguardo.`);
      gainCover(g,q.p,q.unit,1,ab.name);}
    else announce(g,`${U.name} no usa su efecto de fin de preparación.`);}
  else if(q.kind==='choose_tags'){const c=effChoices(ab)[act.idx];addTags(U,c.tags,false);U.baseTags=U.baseTags||[];for(const t of c.tags)if(!U.baseTags.includes(t))U.baseTags.push(t);announce(g,`${U.name} («${ab.name}»): elige «${c.name}» y tiene las Etiquetas ${c.tags.join(', ')}.`);}
  else if(q.kind==='copy_tag'){
    if(q.stage==='unit'){q.from=g.players[q.p].units[act.unit];q.stage='tag';done=false;}
    else{addTags(U,[act.tag],false);announce(g,`${U.name} («${ab.name}»): elige la Etiqueta ${act.tag} de ${q.from.name}.`);}}
  else if(q.kind==='share_tag'){
    if(q.stage==='unit'){if(act.type==='EFFECT_SKIP')announce(g,`${U.name} no comparte Etiqueta.`);else{q.to=g.players[q.p].units[act.unit];q.stage='tag';done=false;}}
    else{addTags(q.to,[act.tag],true);announce(g,`${U.name} («${ab.name}»): ${q.to.name} gana la Etiqueta ${act.tag} hasta el final del turno.`);}}
  else if(q.kind==='dash_start'){
    if(act.type==='EFFECT_SKIP')announce(g,`${U.name} no usa «${ab.name}».`);
    else if(q.stage==='use'){const c=ab.kind==='R'?(ab.force||0)+xcA(ab,U):0;fpay(g,g.players[q.p],U,c);g.used=g.used||{};g.used[q.p+':'+U.id+':'+ab.id]=1;announce(g,`${U.name} usa «${ab.name}» (coste ${c} de Fuerza): ${ab.text}`);q.stage='move';done=false;}
    else{const ch=g.chars[act.char];const r=Geo.canMoveTo(ch,act.dest,'run',Object.values(g.chars),g.terrain||[]);if(!r.ok)throw new Error(r.why);if(movePinned(g,ch)){}else{ch.x=r.dest.x;ch.y=r.dest.y;ch.z=r.dest.z;announce(g,`${U.name} hace una Carrera.`);}}}
  else if(q.kind==='cache_heal'){
    if(act.type==='EFFECT_SKIP')announce(g,`${U.name} («Hidden Cache»): no cura${q.stage==='h2'?' una segunda vez':''}.`);
    else{const R=g.players[q.p].units[act.unit];if(act.heal==='damage'){R.damage=Math.max(0,R.damage-1);announce(g,`${U.name} («Hidden Cache»): ${R.name} retira 1 de daño.`);}else{delete R.status[act.status];announce(g,`${U.name} («Hidden Cache»): ${R.name} retira ${STATUS[act.status]||act.status}.`);}
      if(q.stage==='h1'){q.stage='h2';done=false;}}}
  else if(q.kind==='remove_cond'){const A=g.players[q.p].units[q.act];
    if(q.stage==='use'){if(act.type==='EFFECT_SKIP')announce(g,`${U.name} no usa «${ab.name}».`);
      else{const c=(ab.force||0)+xcA(ab,U);fpay(g,g.players[q.p],U,c);g.used=g.used||{};g.used[q.p+':'+U.id+':'+ab.id]=1;
        const sts=Object.keys(A.status);announce(g,`${U.name} usa «${ab.name}» (coste ${c} de Fuerza): ${A.name} puede retirar una condición.`);
        if(sts.length===1){delete A.status[sts[0]];announce(g,`${A.name} retira ${STATUS[sts[0]]||sts[0]}.`);}else{q.stage='pick';done=false;}}}
    else if(act.status==='__none')announce(g,`${A.name} ya no tiene ninguna condición que retirar.`);
    else{delete A.status[act.status];announce(g,`${A.name} retira ${STATUS[act.status]||act.status}.`);}}
  else if(q.kind==='thrawn_res'){const R=g.players[q.p].units[q.res];
    if(q.stage==='use'){if(act.type==='EFFECT_SKIP')announce(g,`${U.name} no usa la segunda parte de «${ab.name}».`);
      else{fpay(g,g.players[q.p],U,1);announce(g,`${U.name} («${ab.name}»): gasta 1 de Fuerza; ${R.name} puede retirar 1 de daño o una condición y un personaje puede Reposicionarse.`);
        if((R.damage>0&&!R.wounded)||Object.keys(R.status).length){q.stage='heal';}else q.stage='move';done=false;}}
    else if(q.stage==='heal'){if(act.type==='EFFECT_PICK'){if(act.heal==='damage'){R.damage=Math.max(0,R.damage-1);announce(g,`${R.name} retira 1 de daño.`);}else{delete R.status[act.status];announce(g,`${R.name} retira ${STATUS[act.status]||act.status}.`);}}q.stage='move';done=false;}
    else{if(act.type==='EFFECT_DASH'){const ch=g.chars[act.char];const r=Geo.canMoveTo(ch,act.dest,'advance',Object.values(g.chars),g.terrain||[]);if(!r.ok)throw new Error(r.why);if(movePinned(g,ch)){}else{ch.x=r.dest.x;ch.y=r.dest.y;ch.z=r.dest.z;announce(g,`${R.name} se Reposiciona.`);}}}}
  else if(q.kind==='reveal_tag'){
    if(q.stage==='use'){if(act.type==='EFFECT_SKIP'){announce(g,`${U.name} no usa «${ab.name}».`);}
      else{const c=(ab.force||0)+xcA(ab,U);fpay(g,g.players[q.p],U,c);g.used=g.used||{};g.used[q.p+':'+U.id+':'+ab.id]=1;announce(g,`${U.name} usa «${ab.name}» (coste ${c} de Fuerza): gana una Etiqueta a elección hasta el final del turno.`);q.stage='tag';done=false;}}
    else{addTags(U,[act.tag],true);announce(g,`${U.name} gana la Etiqueta ${act.tag} hasta el final del turno.`);}}
  if(q.kind==='reserve_jump'){
    if(act.type==='EFFECT_DASH'){const ch=g.chars[act.char];const r=Geo.canMoveTo(ch,act.dest,'jump',Object.values(g.chars),g.terrain||[]);if(!r.ok)throw new Error(r.why);if(movePinned(g,ch)){}else{ch.x=r.dest.x;ch.y=r.dest.y;ch.z=r.dest.z;announce(g,`${U.name} («${ab.name}»): un personaje hace JUMP.`);}}
    else announce(g,`${U.name} no hace JUMP.`);}
  if(q.kind==='ig_dash'){
    if(act.type==='EFFECT_DASH'){const ch=g.chars[act.char];const r=Geo.canMoveTo(ch,act.dest,'run',Object.values(g.chars),g.terrain||[]);if(!r.ok)throw new Error(r.why);if(movePinned(g,ch)){}else{ch.x=r.dest.x;ch.y=r.dest.y;ch.z=r.dest.z;announce(g,`${U.name} hace un DASH.`);}}
    else announce(g,`Un personaje de ${U.name} no hace DASH.`);
    q.dash.shift();done=!q.dash.length;if(done)H.igBlast(g,q);}
  if(q.kind==='veers_res'){
    if(q.stage==='unit'){const T=g.players[q.p].units[act.unit],P=g.players[q.p];
      const i=P.deck.findIndex(x=>x.kind==='unit'&&x.unit===T.id);
      if(g.viewer===undefined||q.p===g.viewer){if(i>=0)P.deck.splice(i,1);}else P.deck.pop();
      P.reserve={kind:'unit',unit:T.id};
      announce(g,`${U.name} («${ab.name}»): la carta de Orden de ${T.name} se coloca en reserva; cada personaje de esa Unidad puede hacer DASH.`);
      q.dash=Object.values(g.chars).filter(c=>c.owner===q.p&&c.unit===T.id&&!c.defeated).map(c=>c.id);q.stage='dash';done=!q.dash.length;}
    else{if(act.type==='EFFECT_DASH'){const ch=g.chars[act.char];const r=Geo.canMoveTo(ch,act.dest,'run',Object.values(g.chars),g.terrain||[]);if(!r.ok)throw new Error(r.why);if(movePinned(g,ch)){}else{ch.x=r.dest.x;ch.y=r.dest.y;ch.z=r.dest.z;announce(g,`${g.players[q.p].units[ch.unit].name} hace una Carrera.`);}}
      q.dash.shift();done=!q.dash.length;}}
  if(q.kind==='hope'){
    if(q.stage==='use'){if(act.type==='EFFECT_SKIP'){announce(g,`${U.name} no usa «${ab.name}».`);}
      else{if(!q.free)removeMomentum(g.meter,q.p,g.log);const P=g.players[q.p];const hc=Object.values(g.chars).filter(c=>c.owner===q.p&&c.unit===U.id&&!c.defeated);
        announce(g,`${U.name} usa «${ab.name}»${q.free?'':' (gasta 1 Momentum)'}: cada Unidad aliada Rebel Alliance a Alcance 5 retira 3 de daño y una condición.`);
        q.todo=[];
        for(const T of Object.values(P.units)){if(T.defeated||!(T.tags||[]).includes('Rebel Alliance'))continue;
          if(!Object.values(g.chars).some(c=>c.owner===q.p&&c.unit===T.id&&!c.defeated&&hc.some(h=>Geo.inRange(h,c,5))))continue;
          if(T.damage>0&&!T.wounded){const d=Math.min(3,T.damage);T.damage-=d;announce(g,`${T.name} retira ${d} de daño.`);}
          const sts=Object.keys(T.status);if(sts.length===1){delete T.status[sts[0]];announce(g,`${T.name} retira ${STATUS[sts[0]]||sts[0]}.`);}else if(sts.length>1)q.todo.push(T.id);}
        if(q.todo.length){q.stage='pick';done=false;}}}
    else{const T=g.players[q.p].units[q.todo.shift()];delete T.status[act.status];announce(g,`${T.name} retira ${STATUS[act.status]||act.status}.`);if(q.todo.length)done=false;}}
  if(done)pd.queue.shift();
  if(pd.queue.length)pd.player=pd.queue[0].p;else{g.pending=g.resume||null;g.resume=null;}}

// ---------- «Jail Break!»: despliegue propio (primero el Sentinel, luego el Aggressor, todos los personajes no Captured/Off Duty) ----------
export function startDeployJail(g){const S=1-g.aggressor;g.first=g.aggressor;g.active=g.aggressor;g.deployedSquads={0:[],1:[]};
  g.pending={type:'DEPLOY',player:S,order:[S,g.aggressor],idx:0,phase:'jfree',jail:true,queue:[],anchor:null,stanceQueue:[]};jailPrep(g);}
function jailPrep(g){const pd=g.pending;
  while(pd.idx<2){const p=pd.order[pd.idx];pd.queue=squadOrder(g,p).filter(u=>!u.captured&&!u.offDuty).flatMap(u=>charIds(g,p,u.id));pd.player=p;
    if(pd.queue.length){announce(g,p===g.aggressor?'El Aggressor despliega sus Unidades no Captured: fuera de alcance 2 de cualquier objetivo y de alcance 5 de personajes enemigos.':'El Sentinel despliega sus personajes que no están Off Duty a alcance 2 del Security Desk.');return;}
    pd.idx++;}
  g.pending=null;jailCapt(g);}
export function jailStances(g){g.pending={type:'DEPLOY',player:g.first,order:[],idx:0,phase:'primary',queue:[],anchor:null,stanceQueue:[]};prep(g);}
