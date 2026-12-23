// Efectos de final de activación con decisión del jugador (paso 4 de la activación): Krennic (7) y Darth Vader, Fallen Master (130).
import * as Geo from './geometry.js';
import {contesting,keepsControl} from './objectives.js';
import {LEH,giveStatus,applyDamage,movePinned} from './effects.js';
import {candidates} from './actions.js';
import {xc,xcA} from './xc.js';
import {addMomentum,removeMomentum,momFull,moveConf,koQueue} from './meter.js';
import {fok,fpay} from './fpay.js';
const announce=(g,t)=>g.log.push({t:'announce',text:t});
import {gainCover,canGainCover} from './cover.js';
const cost=(U,ab)=>(ab.force||0)+xcA(ab,U);
const live=(g,p,uid)=>Object.values(g.chars).filter(c=>c.owner===p&&c.unit===uid&&!c.defeated&&c.placed!==false);
const activeObjs=g=>(g.objectives||[]).filter(o=>o.active);
export function startEndEffects(g,p,u){
  if(u.defeated)return false;
  const q=[];
  for(const ab of (u.abilityImpl||[])){
    if(ab.status!=='auto'||!ab.impl||ab.impl.type!=='triggered'&&ab.impl.type!=='reactive')continue;
    const k=ab.impl.ops&&ab.impl.ops[0]&&ab.impl.ops[0].op;
    if(ab.impl.trigger==='end_activation'&&k==='take_control_objective'&&(u.stance&&u.stance.stance===ab.impl.stance)&&!u.wounded?true:false){
      if(activeObjs(g).some(o=>contesting(g,o)[p].some(c=>c.unit===u.id)))q.push({id:ab.id,stage:'obj',kind:'control'});}
    if(ab.impl.end_dash_republic){const rl=g.actWoundedRoles||[];if(rl.includes('Primary')||rl.includes('Secondary')){
      const ids=Object.values(g.chars).filter(c=>c.owner===p&&!c.defeated&&c.placed!==false&&(()=>{const V=g.players[p].units[c.unit];return(V.tags||[]).includes('Galactic Republic')&&(V.role==='Secondary'||V.role==='Supporting');})()).map(c=>c.id);
      q.push({id:ab.id,stage:'wd_dash',dash:ids,primary:rl.includes('Primary')});}}
    if(ab.impl.end_cover&&canGainCover(g,p,u.id))q.push({id:ab.id,stage:'fd'}); // 2026 «Forest Dwellers»: al final de la activación puede ganar Resguardo
    if(ab.impl.trigger==='end_activation'&&k==='veers'&&(g.objectives||[]).length)q.push({id:ab.id,stage:'veers_obj'});
    if(ab.impl.event==='end_activation'&&k==='strain_and_contest'&&!(g.used&&g.used[p+':'+u.id+':'+ab.id])&&fok(g,g.players[p],u,cost(u,ab)))q.push({id:ab.id,stage:'use'});
  }
  // 331 (K-2SO, Goodbye): al final de tu Turno, si la Unidad tiene ficha de Herida o Lesión, puede gastar hasta 2 Momentum para mover la ficha de Struggle y quedar Derrotada
  if(g.meter&&g.meter.ko&&g.meter.dom[p].length>0)for(const K of Object.values(g.players[p].units)){if(K.defeated||!(K.wounded||K.injuries>0))continue;
    const kab=(K.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='wounded_by_retaliate');if(kab)q.push({id:kab.id,stage:'goodbye',ku:K.id});}
  const opp=1-p;
  for(const U2 of Object.values(g.players[opp].units)){if(U2.defeated)continue;
    for(const ab of (U2.abilityImpl||[])){if(ab.status!=='auto'||!ab.impl||ab.impl.event!=='enemy_end_activation_jump_toward')continue;
      if(ab.impl.enemy_role&&u.role!==ab.impl.enemy_role)continue;
      if(g.used&&g.used[opp+':'+U2.id+':'+ab.id])continue;if(!fok(g,g.players[opp],U2,cost(U2,ab)))continue;
      if(!live(g,opp,U2.id).length||!live(g,p,u.id).length)continue;
      q.push({id:ab.id,stage:'enemy_use',ou:U2.id});}}
  if(!q.length)return false;
  g.pending={type:'END_EFFECT',player:q[0].stage.startsWith('enemy_')?1-p:p,owner:p,unit:u.id,queue:q};return true;}
// regla 858: «si un jugador tiene varios efectos simultáneos, siempre elige el orden de los suyos» → mientras haya ≥2 efectos propios pendientes puede pasar uno al frente (máx. 4 cambios por cola)
const ownStage=e=>!String(e.stage).startsWith('enemy_');
const STG={obj:'Tomar el control de un objetivo',contest:'Disputar un objetivo',fd:'Resguardo (habilidad)',use:'Usar habilidad',wd_dash:'DASH tras Herida',veers_dash:'DASH (Veers)',veers_obj:'Veers: objetivo',goodbye:'Gastar Momentum',goodbye_side:'Mover Momentum'};
export const endOrderOpts=(g,pd)=>{if(!pd||pd.type!=='END_EFFECT'||(pd.ordN||0)>=4)return[];const own=pd.queue.map((e,i)=>({e,i})).filter(x=>ownStage(x.e));
  if(own.length<2||!ownStage(pd.queue[0]))return[];const u=g.players[pd.owner].units[pd.unit];
  return own.filter(x=>x.i>0).map(x=>{const ab=(u.abilityImpl||[]).find(a=>a.id===x.e.id);return{type:'END_ORDER',idx:x.i,label:'Resolver antes: '+(ab?ab.name:(STG[x.e.stage]||x.e.stage))};});};
export function legalEnd(g){return legalEnd0(g).concat(endOrderOpts(g,g.pending));}
function legalEnd0(g){const pd=g.pending,q=pd.queue[0],p=pd.owner,u=g.players[p].units[pd.unit];
  if(q.stage==='goodbye'){const out=[{type:'END_SKIP'}];for(let n=1;n<=Math.min(2,g.meter.dom[p].length);n++)out.push({type:'END_USE',id:q.id,n});return out;}
  if(q.stage==='goodbye_side'){const out=[];const agg=g.aggressor===p;
    for(const side of [0,1]){if(agg){if(g.meter.dom[side].length&&!g.meter.struggle)out.push({type:'END_PICK',side,mode:'remove'});}else if(!momFull(g.meter,side))out.push({type:'END_PICK',side,mode:'add'});}
    return out.length?out:[{type:'END_SKIP'}];}
  if(q.stage==='enemy_use')return[{type:'END_SKIP'},{type:'END_USE',id:q.id}];
  if(q.stage==='enemy_jump'){const out=[{type:'END_SKIP'}];const tg=live(g,p,u.id);
    for(const cid of q.chars){const c=g.chars[cid];if(!c||c.defeated)continue;const dist=a=>Math.min(...tg.map(o=>Math.hypot(o.x-a.x,o.y-a.y)));
      for(const d of candidates(c,'jump')){const r=Geo.canMoveTo(c,d,'free',Object.values(g.chars),g.terrain||[]);if(r.ok&&dist(r.dest||d)<dist(c)-1e-9)out.push({type:'END_DASH',char:c.id,dest:d,kind:'jump'});}}
    return out;}
  if(q.stage==='veers_obj')return g.objectives.map(o=>({type:'END_PICK',obj:o.id}));
  if(q.stage==='wd_dash'){const c=g.chars[q.dash[0]];const out=[{type:'END_SKIP'}];
    if(c&&!c.defeated)for(const d of candidates(c,'run')){const r=Geo.canMoveTo(c,d,'run',Object.values(g.chars),g.terrain||[]);if(r.ok)out.push({type:'END_DASH',char:c.id,dest:d});}return out;}
  if(q.stage==='veers_dash'){const c=g.chars[q.dash[0]];const out=[{type:'END_SKIP'}];
    for(const d of candidates(c,'run')){const r=Geo.canMoveTo(c,d,'run',Object.values(g.chars),g.terrain||[]);if(r.ok)out.push({type:'END_DASH',char:c.id,dest:d});}return out;}
  if(q.stage==='fd')return[{type:'END_SKIP'},{type:'END_USE',id:q.id}];
  if(q.stage==='use')return[{type:'END_SKIP'},{type:'END_USE',id:q.id}];
  if(q.stage==='obj'){const ob=activeObjs(g).filter(o=>contesting(g,o)[p].some(c=>c.unit===u.id)).map(o=>({type:'END_PICK',obj:o.id}));return ob.length?ob:[{type:'END_SKIP'}];} // si al resolver ya no disputa ningún objetivo activo (p. ej. otro efecto simultáneo la movió o la hirió), el efecto no puede ocurrir: se descarta
  if(q.stage==='contest'){const out=[];for(const c of live(g,p,u.id))for(const o of activeObjs(g))if(Geo.inRange(c,{x:o.x,y:o.y,r:0},3))out.push({type:'END_PICK',char:c.id,obj:o.id});return out.length?out:[{type:'END_SKIP'}];}
  return[];}
const near=(g,o,c)=>Geo.inRange(c,{x:o.x,y:o.y,r:0},2);
function veersDamage(g,p,o,ab){const hit=(owner,n)=>{const seen=new Set();for(const c of Object.values(g.chars))if(c.owner===owner&&!c.defeated&&c.placed!==false&&near(g,o,c)&&!seen.has(c.unit)){seen.add(c.unit);announce(g,`«${ab.name}»: ${g.players[owner].units[c.unit].name} sufre ${n} de daño.`);applyDamage(g,owner,c.unit,n);}};
  hit(1-p,3);hit(p,1);
  if(o.control!==null&&o.control!==undefined){if(keepsControl(g,contesting(g,o),o.control))announce(g,`«${ab.name}»: el objetivo ${o.id} no puede perder su ficha de Control (capacidad del rival).`);else{o.control=null;announce(g,`«${ab.name}»: se retira la ficha de Control del objetivo ${o.id}.`);}}}
export function applyEnd(g,act){const pd=g.pending,q=pd.queue[0],p=pd.owner,u=g.players[p].units[pd.unit];
  if(act.type==='END_ORDER'){const o=endOrderOpts(g,pd).find(x=>x.idx===act.idx);if(!o)throw new Error('orden de efectos ilegal');const [it]=pd.queue.splice(act.idx,1);pd.queue.unshift(it);pd.ordN=(pd.ordN||0)+1;announce(g,`Jugador ${p+1} elige el orden de sus efectos simultáneos: ${o.label.replace('Resolver antes: ','')} primero.`);return;}
  if(q.stage==='enemy_use'||q.stage==='enemy_jump'){const opp=1-p,U2=g.players[opp].units[q.ou];const ab2=U2.abilityImpl.find(a=>a.id===q.id);
    if(act.type==='END_SKIP'){announce(g,`${U2.name} no usa «${ab2.name}».`);pd.queue.shift();}
    else if(q.stage==='enemy_use'){fpay(g,g.players[opp],U2,cost(U2,ab2));g.used=g.used||{};g.used[opp+':'+U2.id+':'+ab2.id]=1;announce(g,`${U2.name} usa «${ab2.name}» (coste ${cost(U2,ab2)} de Fuerza): ${ab2.text}`);q.stage='enemy_jump';q.chars=live(g,opp,U2.id).map(c=>c.id);}
    else{const c=g.chars[act.char];const r=Geo.canMoveTo(c,act.dest,'free',Object.values(g.chars),g.terrain||[]);if(!r.ok)throw new Error(r.why);if(movePinned(g,c)){}else{c.x=r.dest.x;c.y=r.dest.y;c.z=r.dest.z;announce(g,`${U2.name} hace un Salto.`);}pd.queue.shift();}
    if(!pd.queue.length)g.pending=null;else pd.player=pd.queue[0].stage.startsWith('enemy_')?opp:p;return;}
  if(q.stage==='goodbye'||q.stage==='goodbye_side'){const K=g.players[p].units[q.ku],kab=K.abilityImpl.find(a=>a.id===q.id);
    const finish=()=>{K.defeated=true;for(const c of Object.values(g.chars))if(c.owner===p&&c.unit===K.id)c.defeated=true;announce(g,`${K.name} («${kab.name}») es derrotada.`);if(g.le&&LEH.defeated)LEH.defeated(g,p,K);const P=g.players[p],ix=[...P.discard].findIndex(c=>c.kind==='unit'&&c.unit===K.id);
      if(ix>=0)P.removed.push(P.discard.splice(ix,1)[0]);if(P.reserve&&P.reserve.unit===K.id){P.removed.push(P.reserve);P.reserve=null;}
      const i2=P.deck.findIndex(c=>c.kind==='unit'&&c.unit===K.id);if(i2>=0)P.removed.push(P.deck.splice(i2,1)[0]);pd.queue.shift();};
    if(q.stage==='goodbye'){if(act.type==='END_SKIP')pd.queue.shift();
      else{for(let i=0;i<act.n;i++)removeMomentum(g.meter,p,g.log);q.left=act.n;q.stage='goodbye_side';announce(g,`${K.name} («${kab.name}»): gasta ${act.n} Momentum para mover la ficha de Struggle hacia sus Momentum (${g.aggressor===p?'retira un Momentum de cualquier lado':'añade un Momentum a cualquier lado'} por cada uno).`);}}
    else{if(act.type==='END_PICK'){if(act.mode==='remove'){removeMomentum(g.meter,act.side,g.log);announce(g,`Se retira un Momentum del lado del jugador ${act.side+1}.`);}else{addMomentum(g.meter,act.side,g.log);announce(g,`Se añade un Momentum al lado del jugador ${act.side+1}.`);}}
      q.left--;if(q.left<=0||act.type==='END_SKIP')finish();}
    if(!pd.queue.length)g.pending=null;return;}
  const ab=u.abilityImpl.find(a=>a.id===q.id);
  if(q.stage==='wd_dash'){
    if(act.type==='END_DASH'){const c=g.chars[act.char];const r=Geo.canMoveTo(c,act.dest,'run',Object.values(g.chars),g.terrain||[]);if(!r.ok)throw new Error(r.why);if(movePinned(g,c)){}else{c.x=r.dest.x;c.y=r.dest.y;c.z=r.dest.z;announce(g,`${g.players[c.owner].units[c.unit].name} hace una Carrera («${ab.name}»).`);}}
    q.dash.shift();
    if(!q.dash.length){if(q.primary&&g.meter){announce(g,`«${ab.name}»: se mueve la ficha de Struggle una casilla hacia tus fichas de Momentum.`);if(g.meter.ko)koQueue(g,p,'move');else{const rr=moveConf(g.meter,p,1,g.log);if(rr&&rr.win!==undefined)g.pendingWin=rr.win;}}pd.queue.shift();}
    if(!pd.queue.length)g.pending=null;return;}
  if(q.stage==='veers_dash'){
    if(act.type==='END_DASH'){const c=g.chars[act.char];const r=Geo.canMoveTo(c,act.dest,'run',Object.values(g.chars),g.terrain||[]);if(!r.ok)throw new Error(r.why);if(movePinned(g,c)){}else{c.x=r.dest.x;c.y=r.dest.y;c.z=r.dest.z;announce(g,`${g.players[c.owner].units[c.unit].name} hace una Carrera.`);}}
    q.dash.shift();
    if(!q.dash.length){pd.player=p;veersDamage(g,p,q.obj,ab);pd.queue.shift();}
    if(!pd.queue.length)g.pending=null;return;}
  if(q.stage==='fd'){if(act.type==='END_USE')gainCover(g,p,u.id,1,ab.name);else announce(g,`${u.name} no usa «${ab.name}».`);pd.queue.shift();if(!pd.queue.length)g.pending=null;else pd.player=pd.queue[0].stage.startsWith('enemy_')?1-p:p;return;}
  if(q.stage==='veers_obj'){const o=g.objectives.find(x=>x.id===act.obj);announce(g,`${u.name} («${ab.name}») elige el objetivo ${o.id}.`);
    const dash=Object.values(g.chars).filter(c=>c.owner===1-p&&!c.defeated&&c.placed!==false&&near(g,o,c)).map(c=>c.id);
    if(dash.length){q.stage='veers_dash';q.dash=dash;q.obj=o;pd.player=1-p;}else{veersDamage(g,p,o,ab);pd.queue.shift();}
    if(!pd.queue.length)g.pending=null;return;}
  if(act.type==='END_SKIP'){pd.queue.shift();}
  else if(act.type==='END_USE'){fpay(g,g.players[p],u,cost(u,ab));g.used=g.used||{};g.used[p+':'+u.id+':'+ab.id]=1;
    announce(g,`${u.name} usa «${ab.name}» (coste ${cost(u,ab)} de Fuerza): ${ab.text}`);giveStatus(g,p,u.id,'STRAIN');q.stage='contest';}
  else if(act.type==='END_PICK'){
    const o=g.objectives.find(x=>x.id===act.obj);
    if(q.stage==='obj'){o.control=p;o.lockTurn=g.turn;announce(g,`${u.name} («${ab.name}») toma el control del objetivo ${o.id}; no puede perderlo hasta el próximo turno.`);}
    else{const c=g.chars[act.char];c.contestObj=[...(c.contestObj||[]),o.id];announce(g,`${u.name}: un personaje disputa el objetivo ${o.id} hasta el final del turno.`);}
    pd.queue.shift();}
  if(!pd.queue.length)g.pending=null;else pd.player=pd.queue[0].stage.startsWith('enemy_')?1-p:p;}

// 2026 Veers «We Are The Storm» (inicio de activación): arranca la cola de efectos y, al acabar, se reanuda la activación
export function startVeersAtStart(g,p,u,ab,act){if(!(g.objectives||[]).length)return false;g.resumeAct=act;g.pending={type:'END_EFFECT',player:p,owner:p,unit:u.id,queue:[{id:ab.id,stage:'veers_obj'}],resume:true};return true;}
