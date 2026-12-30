import {removeMomentum,addMomentum,addDominance,moveConf,koQueue} from './meter.js';
import {rollAttack,rollDefense} from './dice.js';
import {RNG} from './rng.js';
import {pushChar,pushDirOpts} from './push.js';
import {LEH,applyDamage,giveStatus,STATUS,isImmune} from './effects.js';
const announce=(g,t)=>g.log.push({t:'announce',text:t});
function rngOf(g){const r=new RNG(1);r.s=g.rngState;return r;}
// Tabla por pericia: claves "1-3","4","5+" → lista de tokens separados por coma.
export function lookupTable(table,n){
  if(!table||n<=0)return[];
  for(const [k,v] of table){
    let lo,hi;if(k.endsWith('+')){lo=+k.slice(0,-1);hi=1e9;}else if(k.includes('-')){[lo,hi]=k.split('-').map(Number);}else{lo=hi=+k;}
    if(n>=lo&&n<=hi)return v.split(',').map(s=>s.trim()).filter(Boolean);
  }
  return[];
}
export const parseOption=s=>String(s).split('+').map(t=>t.trim()).filter(Boolean);
const PERSONAL=new Set(['ADVANCE','DASH','CLIMB','JUMP','REPOSITION','HEAL','ACTIVE']);
const DIRECTED=new Set(['STRAIN','DISARM','EXPOSE','PIN','DISPLACE']);
// Vecinos de un nodo (árbol aproximado sin aristas): misma columna fila±1 o columna siguiente fila−1..+1 (reglas §19: encima, debajo o a la derecha; nunca a la izquierda).
export function treeNeighbors(tree,id){
  const [c,r]=tree.nodes[id];
  if(tree.edges&&tree.edges.length){return tree.edges.filter(e=>e[0]===id).map(e=>e[1]);}
  return Object.keys(tree.nodes).filter(k=>{const [c2,r2]=tree.nodes[k];return k!==id&&((c2===c&&Math.abs(r2-r)===1)||(c2===c+1&&Math.abs(r2-r)<=1));});
}
// Flujo de ataque como generador: cede peticiones de decisión {type,player,options,...} y recibe la elección.
import {usedT,markT} from './actions.js';
import {condImmune,hasPart,condDice,condKw,condDefFaces,condAtkFaces,condOk} from './cond.js';
import {owtfPre,owtfMalice,owtfPost,hasPart as owtfHas} from './owtf.js';
import {contesting} from './objectives.js';
import * as GeoB from './geometry.js';
import {xc,xcA} from './xc.js';
import {jailMeleeDamage} from './jailbreak.js';
import {gainCover,canGainCover,loseAllCover} from './cover.js';
import {renewDeck,purgeUnitCards} from './game.js';
import {coverBox} from './ops.js';
import {leCover} from './le.js';
import {fok,fpay} from './fpay.js';
export {condKw};

// Reactivas de otras unidades aliadas «Cuando un personaje de otra Unidad aliada … hace un ataque como parte de una acción de combate» (timing pre: antes de tirar dados; post: tras resolver el efecto)
// Reactivas propias «Cuando un personaje de esta Unidad Hiere a una Unidad enemiga, después de resolver el efecto…» (event 'wounds')
const woundPart=ab=>ab.impl&&(ab.impl.type==='multi'?ab.impl.parts.find(x=>x.type==='reactive'&&x.event==='wounds'):(ab.impl.type==='reactive'&&ab.impl.event==='wounds'?ab.impl:null));
function* woundReact(g,attacker,defender,wasWounded,atkKind){
  const A=g.players[attacker.owner].units[attacker.unit],D=g.players[defender.owner].units[defender.unit],P=g.players[attacker.owner];
  if(wasWounded||!D.wounded||A.defeated)return;
  const cost=ab=>(ab.force||0)+xcA(ab,A);
  const opts=(A.abilityImpl||[]).filter(ab=>(ab.kind==='R'||ab.kind==='I'||ab.kind==='U')&&ab.status==='auto'&&woundPart(ab)&&(ab.kind!=='R'||fok(g,P,A,cost(ab)))&&(ab.kind!=='R'&&!woundPart(ab).once_per_turn||!usedT(g,attacker.owner,A.id,ab)));
  for(const ab of opts){
  if(ab.kind==='R'){const ch=yield{type:'REACTION',player:attacker.owner,options:[ab.id],kind:'wounds'};
    if(!(ch&&ch.id===ab.id))continue;
    fpay(g,P,A,cost(ab));markT(g,attacker.owner,A.id,ab);announce(g,`${A.name} usa la reactiva «${ab.name}» (coste ${cost(ab)} de Fuerza): ${ab.text}`);}
  else{announce(g,`${A.name}: «${ab.name}» se activa.`);if(woundPart(ab).once_per_turn)markT(g,attacker.owner,A.id,ab);}
  const ac=g.chars[attacker.char];
  for(const op of woundPart(ab).ops){
    {const Dn0=g.players[defender.owner].units[defender.unit];if(op.if_attack_kind&&op.if_attack_kind!==atkKind)continue;if(op.if_role&&!op.if_role.includes(Dn0.role))continue;if(op.if_tag&&!op.if_tag.every(t=>(Dn0.tags||[]).includes(t)))continue;}
    if(op.op==='personal_self'){const uc=op.unit_chars?Object.values(g.chars).filter(x=>x.owner===attacker.owner&&x.unit===A.id&&!x.defeated).map(x=>x.id):null;yield{type:'PERSONAL',player:attacker.owner,token:op.token,tokens:op.tokens,char:attacker.char,...(uc&&uc.length?{chars:uc}:{})};}
    if(op.op==='role_choice'){const Dn=g.players[defender.owner].units[defender.unit];
      if(!(op.roles||[]).includes(Dn.role))continue;
      const c1=yield{type:'TARGET_CHOICE',player:attacker.owner,kind:'choice',options:[{id:'f',label:'Recuperar 1 de Fuerza'},{id:'a',label:'Ataque cuerpo a cuerpo de '+op.dice+' dados'},{id:'n',label:'Ninguno'}]};
      if(c1&&c1.id==='f'){const b=P.force.cur;P.force.cur=Math.min(P.force.max,P.force.cur+1);announce(g,`${A.name}: recupera ${P.force.cur-b} de Fuerza.`);}
      if(c1&&c1.id==='a'){const mc=g.chars[attacker.char];const st=A.stance;
        const tg=st.melee&&mc&&!mc.defeated?Object.values(g.chars).filter(o=>o.owner!==attacker.owner&&!o.defeated&&GeoB.engagedWith(mc,o,g.terrain||[])):[];
        if(!tg.length)announce(g,`${A.name}: no hay personaje enemigo Enzarzado al que atacar.`);
        else{let T=tg[0];if(tg.length>1){const c2=yield{type:'TARGET_CHOICE',player:attacker.owner,kind:'char',options:tg.map(o=>({id:o.id,label:'melee'}))};T=tg.find(o=>o.id===(c2&&c2.id))||tg[0];}
          const save=g.lastAtkTarget;const TU=g.players[T.owner].units[T.unit];
          yield* attackFlow(g,{attacker:{owner:attacker.owner,unit:A.id,char:attacker.char,stance:st,extraDice:0,hadFocus:false,fixedAtk:op.dice},defender:{owner:T.owner,unit:T.unit,char:T.id,stance:TU.stance,extraDice:0},kind:'melee'});g.lastAtkTarget=save;}}}
    if(op.op==='momentum_unless_force'){const Po=g.players[defender.owner];let pay=false;
      if(Po.force.cur>=1){const c0=yield{type:'TARGET_CHOICE',player:defender.owner,kind:'choice',options:[{id:'no',label:'No gastar Fuerza: el rival gana un Momentum adicional'},{id:'spend',label:'Gastar 1 Fuerza para impedir el Momentum adicional'}]};pay=!!(c0&&c0.id==='spend');}
      if(pay){Po.force.cur-=1;announce(g,`${g.players[defender.owner].units[defender.unit].name}: el jugador ${defender.owner+1} gasta 1 Fuerza; «${ab.name}» no concede Momentum adicional.`);}
      else{if(g.meter.ko)koQueue(g,attacker.owner,'gain');else addDominance(g.meter,attacker.owner,g.log);announce(g,`${A.name} («${ab.name}»): el jugador ${attacker.owner+1} gana un Momentum adicional.`);}continue;}
    if(op.op==='momentum_if_role'){if(g.meter.ko&&g.players[defender.owner].units[defender.unit].role===op.role){if(koQueue(g,attacker.owner,'gain'))announce(g,`${A.name} («${ab.name}»): el jugador ${attacker.owner+1} gana un Momentum adicional.`);}continue;}
    if(op.op==='refresh_force'){const before=P.force.cur;P.force.cur=Math.min(P.force.max,P.force.cur+op.n);announce(g,`${A.name}: recupera ${P.force.cur-before} de Fuerza.`);}
    if(op.op==='ally_move'){const ids=Object.values(g.chars).filter(x=>x.owner===attacker.owner&&!x.defeated&&x.id!==(op.other?attacker.char:null)&&(g.players[x.owner].units[x.unit].tags||[]).includes(op.tag)&&(op.range==null||GeoB.inRange(x,ac,op.range))).map(x=>x.id);
      if(ids.length)yield{type:'PERSONAL',player:attacker.owner,token:op.token,char:ids[0],chars:ids,alt:op.alt};}}}
}
// 205: tras acción de combate de otra Unidad aliada: 2 de daño a uno de los personajes objetivo a alcance N, o si ninguno, cada personaje puede [JUMP] hacia uno de ellos
export function* targetedDmgOrJump(g,p,holderId,targets,range,dmg){
  const mine=Object.values(g.chars).filter(c=>c.owner===p&&c.unit===holderId&&!c.defeated);
  const tg=targets.map(i=>g.chars[i]).filter(c=>c&&!c.defeated);
  if(!mine.length||!tg.length)return;
  const near=tg.filter(t=>mine.some(m=>GeoB.inRange(m,t,range)));
  if(near.length){let T=near[0];
    if(near.length>1){const c=yield{type:'TARGET_CHOICE',player:p,kind:'char',options:near.map(o=>({id:o.id,label:g.players[o.owner].units[o.unit].name}))};T=near.find(o=>o.id===(c&&c.id))||near[0];}
    const TU=g.players[T.owner].units[T.unit];announce(g,`${TU.name} sufre ${dmg} de daño.`);applyDamage(g,T.owner,T.unit,dmg);return;}
  for(const m of mine){if(m.defeated)continue;yield{type:'PERSONAL',player:p,token:'JUMP',char:m.id,toward:{chars:tg.map(o=>o.id)}};}
}
// Reactivas del rival «Cuando personajes de una Unidad enemiga terminan una acción de movimiento Enzarzados con esta Unidad…» (event 'enemy_move_end_engaged', 181)
export function* moveEndReact(g,actOwner,actUnit){
  const opp=1-actOwner,P=g.players[opp],T=g.players[actOwner].units[actUnit];if(!T||T.defeated)return;
  const theirs=Object.values(g.chars).filter(c=>c.owner===actOwner&&c.unit===actUnit&&!c.defeated);
  // Reactivas de unidades ALIADAS del que movió («Cuando otra Unidad aliada Clone Trooper hace una acción de movimiento, tras resolver todos los movimientos, ...»)
  const Po=g.players[actOwner];
  for(const U of Object.values(Po.units)){if(U.defeated||U.id===actUnit)continue;
    for(const ab of (U.abilityImpl||[]).filter(x=>x.status==='auto'&&x.impl&&x.impl.type==='reactive'&&(x.impl.event==='ally_move_end_focus'||x.impl.event==='ally_move_end_jump'||x.impl.event==='ally_move_end_advance')&&!usedT(g,actOwner,U.id,x))){
      if(ab.impl.ally_tag&&!(T.tags||[]).includes(ab.impl.ally_tag))continue;if(ab.impl.ally_role&&T.role!==ab.impl.ally_role)continue;
      const cost=(ab.force?+ab.force:0)+xcA(ab,U);if(!fok(g,Po,U,cost))continue;
      const mine=Object.values(g.chars).filter(c=>c.owner===actOwner&&c.unit===U.id&&!c.defeated);
      if(ab.impl.range!=null&&!theirs.some(t=>mine.some(m=>GeoB.inRange(m,t,ab.impl.range))))continue;if(!mine.length||!theirs.length)continue;
      const ch=yield{type:'REACTION',player:actOwner,options:[ab.id],kind:'enemy_move_end'};
      if(!(ch&&ch.id===ab.id))continue;
      fpay(g,Po,U,cost);markT(g,actOwner,U.id,ab);announce(g,`${U.name} usa «${ab.name}» (coste ${cost} de Fuerza): ${ab.impl.event==='ally_move_end_jump'?'un personaje puede saltar':ab.impl.event==='ally_move_end_advance'?'un personaje puede avanzar hacia el personaje elegido':T.name+(ab.impl.cover?' gana Resguardo':' hace una acción de Concentración')}.`);
      if(ab.impl.event==='ally_move_end_advance'){let tg=theirs[0];if(theirs.length>1){const c2=yield{type:'TARGET_CHOICE',player:actOwner,kind:'char',options:theirs.map(c=>({id:c.id,label:T.name}))};tg=theirs.find(c=>c.id===(c2&&c2.id))||theirs[0];}
        yield{type:'PERSONAL',player:actOwner,token:'ADVANCE',char:mine[0].id,chars:mine.map(c=>c.id),toward:{chars:[tg.id]}};continue;}
      if(ab.impl.event==='ally_move_end_jump')yield{type:'PERSONAL',player:actOwner,token:'JUMP',char:mine[0].id,chars:mine.map(c=>c.id)};
      else if(ab.impl.cover)gainCover(g,actOwner,T.id,1,ab.name);else{for(const t of theirs)t.focus=true;announce(g,`${T.name}: realiza inmediatamente una acción de Concentración.`);}}}
  // reglas 854/857: el jugador activo (el que movió) declara y resuelve sus Reactivas antes que el rival
  for(const U of Object.values(P.units)){if(U.defeated)continue;
    for(const ab of (U.abilityImpl||[]).filter(x=>x.status==='auto'&&x.impl&&x.impl.type==='reactive'&&(x.impl.event==='enemy_move_end_engaged'||x.impl.event==='enemy_move_dash_toward')&&!usedT(g,opp,U.id,x))){
      if(ab.impl.not_wounded&&U.wounded)continue;
      if(ab.impl.enemy_role&&T.role!==ab.impl.enemy_role)continue;
      if(ab.impl.enemy_roles&&!ab.impl.enemy_roles.includes(T.role))continue;
      const cost=(ab.kind==='R'?(ab.force?+ab.force:0):0)+xcA(ab,U);if(!fok(g,P,U,cost))continue;
      const mine=Object.values(g.chars).filter(c=>c.owner===opp&&c.unit===U.id&&!c.defeated);
      if(ab.impl.event==='enemy_move_end_engaged'&&!mine.some(m=>theirs.some(t=>GeoB.engagedWith(m,t,g.terrain||[]))))continue;
      if(ab.impl.event==='enemy_move_dash_toward'&&(!mine.length||!theirs.length))continue;
      const ch=yield{type:'REACTION',player:opp,options:[ab.id],kind:'enemy_move_end'};
      if(!(ch&&ch.id===ab.id))continue;
      fpay(g,P,U,cost);markT(g,opp,U.id,ab);announce(g,`${U.name} usa «${ab.name}» (coste ${cost} de Fuerza): ${ab.text}`);
      if(ab.impl.event==='enemy_move_dash_toward')yield{type:'PERSONAL',player:opp,token:'DASH',char:mine[0].id,chars:mine.map(c=>c.id),toward:{chars:theirs.map(c=>c.id)}};
      else if(ab.impl.reposition||ab.impl.heal_n){if(ab.impl.heal_n){for(let h=0;h<ab.impl.heal_n;h++){if(!mine.some(m=>{const Um=g.players[m.owner].units[m.unit];return (Um.damage>0&&!Um.wounded)||Object.keys(Um.status).length;}))break;yield{type:'PERSONAL',player:opp,token:'HEAL',char:mine[0].id,chars:mine.map(c=>c.id)};}}else yield{type:'PERSONAL',player:opp,token:'REPOSITION',char:mine[0].id,chars:mine.map(c=>c.id)};if(ab.impl.refresh){const b=P.force.cur;P.force.cur=Math.min(P.force.max,P.force.cur+ab.impl.refresh);announce(g,`${U.name}: recupera ${P.force.cur-b} de Fuerza.`);}}
      else for(const st of ab.impl.statuses)giveStatus(g,actOwner,actUnit,st);}}
}
// Reactivas del rival «Cuando un jugador rival elige activar una Unidad desde la reserva…» (149, 228): un personaje hace [DASH] y después un ataque de N dados contra un personaje de la Unidad elegida
export function* reserveReact(g,opp,actOwner,actUnit){
  const P=g.players[opp],T=g.players[actOwner].units[actUnit];
  for(const U of Object.values(P.units)){
    if(U.defeated)continue;
    for(const ab of (U.abilityImpl||[]).filter(x=>x.status==='auto'&&x.impl&&x.impl.type==='reserve_react'&&!usedT(g,opp,U.id,x))){
      const cost=(ab.force?+ab.force:0)+xcA(ab,U);
      if(!fok(g,P,U,cost))continue;
      const pool=Object.values(g.chars).filter(x=>x.owner===opp&&!x.defeated&&(ab.impl.pick_tag?(g.players[x.owner].units[x.unit].tags||[]).includes(ab.impl.pick_tag):x.unit===U.id));
      if(!pool.length||!Object.values(g.chars).some(x=>x.owner===actOwner&&x.unit===actUnit&&!x.defeated))continue;
      const ch=yield{type:'REACTION',player:opp,options:[ab.id],kind:'reserve'};
      if(!(ch&&ch.id===ab.id))continue;
      fpay(g,P,U,cost);markT(g,opp,U.id,ab);announce(g,`${U.name} usa la reactiva «${ab.name}» (coste ${cost} de Fuerza): ${ab.text}`);
      const before=Object.fromEntries(pool.map(x=>[x.id,x.x+','+x.y]));
      yield{type:'PERSONAL',player:opp,token:'DASH',char:pool[0].id,chars:pool.map(x=>x.id)};
      const mover=pool.find(x=>before[x.id]!==x.x+','+x.y);
      if(!mover){announce(g,`${U.name}: ningún personaje hace [DASH]; no hay ataque.`);continue;}
      const M=g.players[opp].units[mover.unit],st=M.stance;
      const tg=Object.values(g.chars).filter(x=>x.owner===actOwner&&x.unit===actUnit&&!x.defeated).map(x=>{
        if(st.melee&&GeoB.engagedWith(mover,x,g.terrain||[]))return{x,kind:'melee'};
        if(st.ranged&&!Object.values(g.chars).some(o=>o.owner!==opp&&!o.defeated&&!g.players[o.owner].units[o.unit].wounded&&GeoB.engagedWith(mover,o,g.terrain||[]))&&GeoB.inRange(mover,x,st.ranged.range)&&GeoB.hasLOS(mover,x,g.terrain||[]))return{x,kind:'ranged'};
        return null;}).filter(Boolean);
      if(!tg.length){announce(g,`${M.name}: no hay personaje de ${T.name} que pueda ser objetivo del ataque.`);continue;}
      let pick=tg[0];
      if(tg.length>1){const c2=yield{type:'TARGET_CHOICE',player:opp,options:tg.map(t=>({id:t.x.id,label:t.kind}))};pick=tg.find(t=>t.x.id===(c2&&c2.id))||tg[0];}
      const save=g.lastAtkTarget;
      yield* attackFlow(g,{attacker:{owner:opp,unit:M.id,char:mover.id,stance:st,extraDice:0,hadFocus:false,fixedAtk:ab.impl.dice||5},defender:{owner:actOwner,unit:actUnit,char:pick.x.id,stance:T.stance,extraDice:0},kind:pick.kind});
      g.lastAtkTarget=save;}}
}
// Innatas «Cuando esta Unidad es Herida por un ataque…: un personaje puede [DASH] y hacer un ataque de N dados contra el personaje que la Hirió» (event 'wounded_by')
function* woundedByReact(g,attacker,defender,wasWounded,atkKind){
  const A=g.players[attacker.owner].units[attacker.unit],D=g.players[defender.owner].units[defender.unit];
  if(wasWounded||!D.wounded||D.defeated||A.defeated)return;
  for(const ab of (D.abilityImpl||[]).filter(x=>x.status==='auto'&&x.impl&&x.impl.type==='reactive'&&x.impl.event==='wounded_by'&&!usedT(g,defender.owner,D.id,x))){
    if(ab.impl.roll_dmg){const rd=ab.impl.roll_dmg;if(rd.attack&&rd.attack!==atkKind)continue;const Pd=g.players[defender.owner],cst=(ab.kind==='R'?(ab.force?+ab.force:0):0)+xcA(ab,D);if(!fok(g,Pd,D,cst))continue;
      const chR=yield{type:'REACTION',player:defender.owner,options:[ab.id],kind:'wounded_by'};if(!(chR&&chR.id===ab.id))continue;
      fpay(g,Pd,D,cst);markT(g,defender.owner,D.id,ab);announce(g,`${D.name} usa la reactiva «${ab.name}» (coste ${cst} de Fuerza): ${ab.text}`);
      const rr=rngOf(g),faces=rollAttack(rr,rd.dice);g.rngState=rr.s;const n=faces.filter(f=>rd.count.includes(f)).length;
      announce(g,`${D.name}: tirada de ${rd.dice} dados de ataque → ${faces.join(', ')} (${n} resultado${n===1?'':'s'} que cuentan).`);
      if(n>0){announce(g,`${A.name} sufre ${n} de daño.`);applyDamage(g,attacker.owner,attacker.unit,n);}continue;}
    if(ab.impl.restore_attack){const Pd=g.players[defender.owner],cst=(ab.kind==='R'?(ab.force?+ab.force:0):0)+xcA(ab,D);if(!fok(g,Pd,D,cst))continue;
      const chR=yield{type:'REACTION',player:defender.owner,options:[ab.id],kind:'wounded_by'};if(!(chR&&chR.id===ab.id))continue;
      fpay(g,Pd,D,cst);markT(g,defender.owner,D.id,ab);announce(g,`${D.name} usa la reactiva «${ab.name}»: ${ab.text}`);
      D.injuries+=ab.impl.injuries||0;announce(g,`${D.name} gana ${ab.impl.injuries||0} tokens de Lesión.`);
      if(D.injuries>=D.durability){D.defeated=true;for(const c of Object.values(g.chars))if(c.owner===defender.owner&&c.unit===D.id)c.defeated=true;announce(g,`${D.name} es derrotada (Lesiones ≥ Resistencia).`);if(g.le&&LEH.defeated)LEH.defeated(g,defender.owner,D);purgeUnitCards(g,defender.owner,D);return;}
      if(D.wounded){D.wounded=false;announce(g,`${D.name} retira su token de Herida.`);}
      if(D.damage>0){D.damage=0;announce(g,`${D.name} retira todo su daño.`);}
      const sk=Object.keys(D.status||{});let rm=sk[0];
      if(sk.length>1){const c3=yield{type:'TARGET_CHOICE',player:defender.owner,kind:'status',options:sk.map(x=>({id:'s:'+x,label:STATUS[x]||x}))};rm=sk.find(x=>'s:'+x===(c3&&c3.id))||sk[0];}
      if(rm){delete D.status[rm];announce(g,`${D.name} retira ${STATUS[rm]||rm}.`);}
      const tc0=g.chars[attacker.char];if(!tc0||A.defeated)continue;
      const st0=D.stance,foes=Object.values(g.chars).filter(o=>o.owner!==defender.owner&&!o.defeated);
      const el=Object.values(g.chars).filter(x=>x.owner===defender.owner&&x.unit===D.id&&!x.defeated).map(m=>({m,kind:st0.melee&&GeoB.engagedWith(m,tc0,g.terrain||[])?'melee':(st0.ranged&&GeoB.inRange(m,tc0,st0.ranged.range)&&GeoB.hasLOS(m,tc0,g.terrain||[])&&!foes.some(f=>!g.players[f.owner].units[f.unit].wounded&&GeoB.engagedWith(m,f,g.terrain||[]))?'ranged':null)})).filter(x=>x.kind);
      if(!el.length){announce(g,`${D.name}: ningún personaje puede atacar al causante.`);continue;}
      let pick=el[0];if(el.length>1){const c2=yield{type:'TARGET_CHOICE',player:defender.owner,kind:'char',options:el.map(x=>({id:x.m.id,label:'atacante'}))};pick=el.find(x=>x.m.id===(c2&&c2.id))||el[0];}
      const sv=g.lastAtkTarget;
      yield* attackFlow(g,{attacker:{owner:defender.owner,unit:D.id,char:pick.m.id,stance:st0,extraDice:0,hadFocus:false,fixedAtk:ab.impl.dice},defender:{owner:attacker.owner,unit:A.id,char:attacker.char,stance:A.stance,extraDice:0},kind:pick.kind});g.lastAtkTarget=sv;continue;}
    markT(g,defender.owner,D.id,ab);announce(g,`${D.name}: «${ab.name}» se activa.`);
    const mine=Object.values(g.chars).filter(x=>x.owner===defender.owner&&x.unit===D.id&&!x.defeated);if(!mine.length)return;
    const before=Object.fromEntries(mine.map(x=>[x.id,x.x+','+x.y]));
    yield{type:'PERSONAL',player:defender.owner,token:'DASH',char:mine[0].id,chars:mine.map(x=>x.id)};
    const mover=mine.find(x=>before[x.id]!==x.x+','+x.y)||g.chars[defender.char]||mine[0];
    const tc=g.chars[attacker.char];if(!tc||A.defeated)return;
    const st=D.stance;let kind=null;
    if(st.melee&&GeoB.engagedWith(mover,tc,g.terrain||[]))kind='melee';
    else if(st.ranged&&GeoB.inRange(mover,tc,st.ranged.range)&&GeoB.hasLOS(mover,tc,g.terrain||[])&&!Object.values(g.chars).some(o=>o.owner!==defender.owner&&!o.defeated&&!g.players[o.owner].units[o.unit].wounded&&GeoB.engagedWith(mover,o,g.terrain||[])))kind='ranged'; // §17: trabado con enemigos de Unidades no Heridas no puede atacar a distancia
    if(!kind){announce(g,`${D.name}: el personaje no puede atacar al agresor.`);continue;}
    const save=g.lastAtkTarget;
    yield* attackFlow(g,{attacker:{owner:defender.owner,unit:D.id,char:mover.id,stance:st,extraDice:0,hadFocus:false,fixedAtk:ab.impl.dice},defender:{owner:attacker.owner,unit:A.id,char:attacker.char,stance:A.stance,extraDice:0},kind});
    g.lastAtkTarget=save;}
}
// Innatas «Cuando un personaje aliado X Hiere a una Unidad enemiga, después de resolver el efecto…» de cualquier Unidad aliada (event 'ally_wounds')
function* allyWoundsReact(g,attacker,defender,wasWounded){
  const A=g.players[attacker.owner].units[attacker.unit],D=g.players[defender.owner].units[defender.unit],P=g.players[attacker.owner];
  if(wasWounded||!D.wounded)return;
  // 229 (Greef Karga): la primera vez que un personaje aliado Bounty Hunter Hiere a la Unidad marcada, la ficha de Struggle se mueve una casilla hacia tus Momentum y se retira la ficha
  if(D.priority&&(A.tags||[]).includes('Bounty Hunter')&&Object.values(P.units).some(Gk=>!Gk.defeated&&(Gk.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='priority_mark'))){
    D.priority=false;announce(g,`«There Is One Job...»: ${A.name} Hiere a ${D.name}, que tenía el Objetivo Prioritario: la ficha de Struggle se mueve una casilla hacia los Momentum del jugador ${attacker.owner+1} y se retira la ficha.`);
    if(g.meter&&g.meter.ko)koQueue(g,attacker.owner,'move');
    else if(g.meter){const rr=moveConf(g.meter,attacker.owner,1,g.log);if(rr&&rr.win!==undefined)g.pendingWin=rr.win;}}
  for(const U2 of Object.values(P.units)){if(U2.defeated)continue;
    for(const ab of (U2.abilityImpl||[])){const i=ab.status!=='auto'||!ab.impl?null:(ab.impl.type==='reactive'&&ab.impl.event==='ally_wounds'?ab.impl:(ab.impl.type==='multi'?ab.impl.parts.find(q=>q.type==='reactive'&&q.event==='ally_wounds')||null:null));
      if(!i||(i.ally_tag&&!(A.tags||[]).includes(i.ally_tag))||(i.ally_roles&&!i.ally_roles.includes(A.role))||(i.other&&U2.id===A.id))continue;
      if(i.optional){const cst0=(ab.kind==='R'?(ab.force?+ab.force:0):0)+xcA(ab,U2);if(!fok(g,P,U2,cst0))continue;const mine0=Object.values(g.chars).filter(x=>x.owner===attacker.owner&&x.unit===U2.id&&!x.defeated);if(!mine0.length)continue;
        const ch0=yield{type:'REACTION',player:attacker.owner,options:[ab.id],kind:'ally_wounds'};if(!(ch0&&ch0.id===ab.id))continue;fpay(g,P,U2,cst0);if(ab.kind==='R')announce(g,`${U2.name} usa la reactiva «${ab.name}» (coste ${cst0} de Fuerza).`);}
      announce(g,`${U2.name}: «${ab.name}» se activa.`);
      for(const op of i.ops){
        if(op.if_target_tag&&!(D.tags||[]).includes(op.if_target_tag))continue;
        if(op.if_ally_tag&&!(A.tags||[]).includes(op.if_ally_tag))continue;
        if(op.op==='personal_unit'){const mine1=Object.values(g.chars).filter(x=>x.owner===attacker.owner&&x.unit===U2.id&&!x.defeated);if(mine1.length)yield{type:'PERSONAL',player:attacker.owner,token:op.token,char:mine1[0].id,chars:mine1.map(x=>x.id)};continue;}
        if(op.op==='refresh_force'){const b=P.force.cur;P.force.cur=Math.min(P.force.max,P.force.cur+op.n);announce(g,`Recuperas ${P.force.cur-b} de Fuerza.`);}
        if(op.op==='enemy_status'){const ac0=g.chars[attacker.char];
          const eu=[];for(const E of Object.values(g.players[1-attacker.owner].units)){if(E.defeated||E.id===undefined)continue;
            if(Object.values(g.chars).some(x=>x.owner===1-attacker.owner&&x.unit===E.id&&!x.defeated&&ac0&&GeoB.inRange(ac0,x,op.range)))eu.push(E);}
          if(eu.length){let E=eu[0];
            if(eu.length>1){const c2=yield{type:'TARGET_CHOICE',player:attacker.owner,kind:'unit',options:eu.map(e=>({id:'u:'+e.id,label:e.name}))};E=eu.find(e=>'u:'+e.id===(c2&&c2.id))||eu[0];}
            let st=op.statuses[0];
            if(op.statuses.length>1){const c3=yield{type:'TARGET_CHOICE',player:attacker.owner,kind:'status',options:op.statuses.map(x=>({id:'s:'+x,label:STATUS[x]||x}))};const f=op.statuses.find(x=>'s:'+x===(c3&&c3.id));if(f)st=f;}
            yield* condGain(g,1-attacker.owner,E.id,st);}}
        if(op.op==='personal_attacker_char'){if(g.chars[attacker.char]&&!A.defeated)yield{type:'PERSONAL',player:attacker.owner,token:op.token,char:attacker.char};}
        if(op.op==='jedi_reposition_dash'){
          const js=Object.values(P.units).filter(x=>!x.defeated&&(x.tags||[]).includes(op.tag)&&Object.values(g.chars).some(c=>c.owner===attacker.owner&&c.unit===x.id&&!c.defeated));
          if(!js.length)continue;let J=js[0];
          if(js.length>1){const c2=yield{type:'TARGET_CHOICE',player:attacker.owner,kind:'unit',options:js.map(e=>({id:'u:'+e.id,label:e.name}))};J=js.find(e=>'u:'+e.id===(c2&&c2.id))||js[0];}
          const ids=Object.values(g.chars).filter(c=>c.owner===attacker.owner&&c.unit===J.id&&!c.defeated).map(c=>c.id);
          const b0=Object.fromEntries(ids.map(i=>[i,g.chars[i].x+','+g.chars[i].y]));
          yield{type:'PERSONAL',player:attacker.owner,token:'HEAL',char:ids[0],chars:ids};
          const mv=ids.find(i=>b0[i]!==g.chars[i].x+','+g.chars[i].y)||ids[0];
          yield{type:'PERSONAL',player:attacker.owner,token:'DASH',char:mv};}
        if(op.op==='dash_attack'){
          const mine=Object.values(g.chars).filter(x=>x.owner===attacker.owner&&x.unit===U2.id&&!x.defeated);if(!mine.length)continue;
          const b0=Object.fromEntries(mine.map(x=>[x.id,x.x+','+x.y]));
          yield{type:'PERSONAL',player:attacker.owner,token:'DASH',char:mine[0].id,chars:mine.map(x=>x.id)};
          const mover=mine.find(x=>b0[x.id]!==x.x+','+x.y)||mine[0];
          const foes=Object.values(g.chars).filter(o=>o.owner!==attacker.owner&&!o.defeated);const st=U2.stance;
          const opts=[];for(const o of foes){if(st.melee&&GeoB.engagedWith(mover,o,g.terrain||[]))opts.push({o,kind:'melee'});
            else if(st.ranged&&GeoB.inRange(mover,o,st.ranged.range)&&GeoB.hasLOS(mover,o,g.terrain||[])&&!foes.some(f=>!g.players[f.owner].units[f.unit].wounded&&GeoB.engagedWith(mover,f,g.terrain||[])))opts.push({o,kind:'ranged'});}
          if(!opts.length){announce(g,`${U2.name}: el personaje no puede atacar.`);continue;}
          let sel=opts[0];if(opts.length>1){const c2=yield{type:'TARGET_CHOICE',player:attacker.owner,kind:'char',options:opts.map(x=>({id:x.o.id,label:g.players[x.o.owner].units[x.o.unit].name}))};sel=opts.find(x=>x.o.id===(c2&&c2.id))||opts[0];}
          const sv=g.lastAtkTarget;
          yield* attackFlow(g,{attacker:{owner:attacker.owner,unit:U2.id,char:mover.id,stance:st,extraDice:0,hadFocus:false,fixedAtk:op.dice},defender:{owner:sel.o.owner,unit:sel.o.unit,char:sel.o.id,stance:g.players[sel.o.owner].units[sel.o.unit].stance,extraDice:0},kind:sel.kind});g.lastAtkTarget=sv;}
        if(op.op==='heal_tagged'){if(op.if_target_tag&&!(D.tags||[]).includes(op.if_target_tag))continue;
          const ids=Object.values(g.chars).filter(x=>x.owner===attacker.owner&&!x.defeated&&(g.players[x.owner].units[x.unit].tags||[]).includes(op.tag)).map(x=>x.id);
          if(ids.length)yield{type:'PERSONAL',player:attacker.owner,token:'HEAL',char:ids[0],chars:ids};}}}}
}
// Reactivas «Cuando un personaje enemigo hace un ataque dirigido a un personaje aliado a alcance N de esta Unidad, tras resolver el efecto…» (event 'ally_targeted', p.ej. 14)
function* allyTargetedReact(g,attacker,defender,akind,aresult){
  const P=g.players[defender.owner],A=g.players[attacker.owner].units[attacker.unit];const dc=g.chars[defender.char],ac=g.chars[attacker.char];
  if(!dc||!ac||A.defeated||ac.defeated)return;
  for(const U2 of Object.values(P.units)){if(U2.defeated)continue;
    for(const ab of (U2.abilityImpl||[]).filter(x=>x.kind==='R'&&x.status==='auto'&&x.impl&&x.impl.type==='reactive'&&x.impl.event==='ally_targeted'&&!usedT(g,defender.owner,U2.id,x))){
      const i=ab.impl,cost=(ab.force?+ab.force:0)+xcA(ab,U2);
      if(!fok(g,P,U2,cost))continue;
      if(i.stance_name&&!(U2.stance&&U2.stance.stance===i.stance_name))continue;
      if(i.melee_only&&akind!=='melee')continue;if(i.if_no_hit&&aresult&&aresult.atk.includes('HIT'))continue;
      const mine=Object.values(g.chars).filter(x=>x.owner===defender.owner&&x.unit===U2.id&&!x.defeated);
      if(!mine.length||!mine.some(m=>GeoB.inRange(m,dc,i.range)))continue;
      const ch=yield{type:'REACTION',player:defender.owner,options:[ab.id],kind:'ally_targeted'};
      if(!(ch&&ch.id===ab.id))continue;
      fpay(g,P,U2,cost);markT(g,defender.owner,U2.id,ab);announce(g,`${U2.name} usa la reactiva «${ab.name}» (coste ${cost} de Fuerza): ${ab.text}`);
      if(i.effect_stance_name&&!(U2.stance&&U2.stance.stance===i.effect_stance_name)){announce(g,`${U2.name}: su Postura activa no es ${i.effect_stance_name}; la habilidad se usa sin efecto.`);continue;}
      const before=Object.fromEntries(mine.map(x=>[x.id,x.x+','+x.y]));
      yield{type:'PERSONAL',player:defender.owner,token:i.move,char:mine[0].id,chars:mine.map(x=>x.id)};
      const mover=mine.find(x=>before[x.id]!==x.x+','+x.y)||mine[0];
      const st=U2.stance;
      if(i.melee_only){if(!st.melee||!GeoB.engagedWith(mover,ac,g.terrain||[])){announce(g,`${U2.name}: el personaje no puede atacar cuerpo a cuerpo al atacante.`);continue;}
        const q9=yield{type:'REACTION',player:defender.owner,options:[ab.id],kind:'ally_wounded_atk'};if(!(q9&&q9.id===ab.id)){announce(g,`${U2.name}: no hace el ataque.`);continue;}
        const sv=g.lastAtkTarget;yield* attackFlow(g,{attacker:{owner:defender.owner,unit:U2.id,char:mover.id,stance:st,extraDice:0,hadFocus:false,fixedAtk:i.dice},defender:{owner:attacker.owner,unit:attacker.unit,char:attacker.char,stance:A.stance,extraDice:0},kind:'melee'});g.lastAtkTarget=sv;continue;}
      if(!st.ranged||GeoB.engagedWith(mover,ac,g.terrain||[])||Object.values(g.chars).some(o=>o.owner!==defender.owner&&!o.defeated&&!g.players[o.owner].units[o.unit].wounded&&GeoB.engagedWith(mover,o,g.terrain||[]))||!GeoB.inRange(mover,ac,st.ranged.range)||!GeoB.hasLOS(mover,ac,g.terrain||[])){announce(g,`${U2.name}: el personaje no puede atacar a distancia al atacante.`);continue;}
      const q8=yield{type:'REACTION',player:defender.owner,options:[ab.id],kind:'ally_wounded_atk'};if(!(q8&&q8.id===ab.id)){announce(g,`${U2.name}: no hace el ataque.`);continue;}
      const save=g.lastAtkTarget;
      yield* attackFlow(g,{attacker:{owner:defender.owner,unit:U2.id,char:mover.id,stance:st,extraDice:0,hadFocus:false,fixedAtk:i.dice},defender:{owner:attacker.owner,unit:attacker.unit,char:attacker.char,stance:A.stance,extraDice:0},kind:'ranged'});
      g.lastAtkTarget=save;}}
}
// Innata 199 «Conocimiento y Defensa»: tras un ataque dirigido a un personaje de una Unidad aliada de la República Galáctica, esa Unidad puede quitar su Resguardo; si lo hace, un personaje puede [HEAL] por cada uno quitado y luego cada personaje que curó puede [DASH].
function* coverHealReact(g,attacker,defender){
  const P=g.players[defender.owner],D=P.units[defender.unit];if(!D||D.defeated||!(D.cover>0))return;
  for(const U2 of Object.values(P.units)){if(U2.defeated)continue;
    for(const ab of (U2.abilityImpl||[]).filter(x=>x.status==='auto'&&x.impl&&(x.impl.type==='multi'?x.impl.parts.some(q=>q.type==='cover_heal'):x.impl.type==='cover_heal'))){
      const i=ab.impl.type==='multi'?ab.impl.parts.find(q=>q.type==='cover_heal'):ab.impl;
      if(i.tags&&!i.tags.every(t=>(D.tags||[]).includes(t)))continue;
      const ch=yield{type:'REACTION',player:defender.owner,options:[ab.id],kind:'ally_targeted'};
      if(!(ch&&ch.id===ab.id))return;
      const n=D.cover;D.cover=0;announce(g,`${D.name} (${ab.name}): quita ${n} Resguardo y un personaje puede curar ${n} vez/veces; luego cada personaje que curó puede avanzar con DASH.`);
      const mine=Object.values(g.chars).filter(x=>x.owner===defender.owner&&x.unit===D.id&&!x.defeated);
      let healed=0;
      for(let k=0;k<n&&mine.length;k++){const d0=D.damage,s0=Object.keys(D.status).length;
        yield{type:'PERSONAL',player:defender.owner,token:'HEAL',char:mine[0].id,chars:mine.map(x=>x.id)};
        if(D.damage<d0||Object.keys(D.status).length<s0)healed++;}
      if(healed){const m2=Object.values(g.chars).filter(x=>x.owner===defender.owner&&x.unit===D.id&&!x.defeated);
        if(m2.length)yield{type:'PERSONAL',player:defender.owner,token:'DASH',char:m2[0].id,chars:m2.map(x=>x.id)};}
      return;}}
}
// Reactivas «Cuando un personaje enemigo Hiere a otra Unidad aliada, tras resolver el efecto…» (event 'ally_wounded_by', 411)
function* allyWoundedByReact(g,attacker,defender,wasWounded,akind){
  const A=g.players[attacker.owner].units[attacker.unit],D=g.players[defender.owner].units[defender.unit],P=g.players[defender.owner];
  if(wasWounded||!D.wounded||A.defeated)return;
  for(const U2 of Object.values(P.units)){if(U2.defeated)continue;
    for(const ab0 of (U2.abilityImpl||[]).filter(x=>x.status==='auto'&&x.impl&&(x.impl.type==='multi'?x.impl.parts.some(q=>q.event==='ally_wounded_by'):(x.impl.type==='reactive'&&x.impl.event==='ally_wounded_by'))&&!usedT(g,defender.owner,U2.id,x))){
      const pt=ab0.impl.type==='multi'?ab0.impl.parts.find(q=>q.event==='ally_wounded_by'):ab0.impl;const ab={...ab0,impl:pt};if(U2.id===D.id&&!pt.include_self)continue;if(pt.self_only&&U2.id!==D.id)continue;if(pt.if_attack_kind&&akind!==pt.if_attack_kind)continue;if(pt.ally_tag&&!(D.tags||[]).includes(pt.ally_tag))continue;if(pt.ally_roles&&!pt.ally_roles.includes(D.role))continue;
      if(pt.refresh_deck){if(pt.ally_roles&&!pt.ally_roles.includes(D.role))continue;const q9=yield{type:'REACTION',player:defender.owner,options:[ab.id],kind:'refresh_deck'};if(q9&&q9.id===ab.id){announce(g,`${U2.name} usa «${ab.name}»: refresca el mazo de Órdenes.`);renewDeck(g,defender.owner);}else announce(g,`${U2.name}: no refresca el mazo de Órdenes.`);continue;}
      const mine=Object.values(g.chars).filter(x=>x.owner===defender.owner&&x.unit===U2.id&&!x.defeated);if(!mine.length)continue;
      if(pt.range&&!mine.some(m=>Object.values(g.chars).some(d=>d.owner===defender.owner&&d.unit===D.id&&!d.defeated&&GeoB.inRange(m,d,pt.range))))continue;
      const cost=(x=>(x.kind==='R'?(x.force?+x.force:0):0)+xcA(x,U2))(ab);
      if(ab.kind==='R'){if(!fok(g,P,U2,cost))continue;
        const ch=yield{type:'REACTION',player:defender.owner,options:[ab.id],kind:'ally_wounded'};if(!(ch&&ch.id===ab.id))continue;fpay(g,P,U2,cost);announce(g,`${U2.name} usa la reactiva «${ab.name}» (coste ${cost} de Fuerza).`);}
      if(!pt.no_mark)markT(g,defender.owner,U2.id,ab0);announce(g,`${U2.name}: «${ab.name}» se activa.`);
      if(pt.die_roll){const r=rngOf(g);const f=rollAttack(r,1)[0];g.rngState=r.s;announce(g,`${U2.name} («${ab.name}»): tira un dado de ataque: ${f}.`);
        const chs=Object.values(g.chars).filter(c=>c.owner===defender.owner&&c.unit===U2.id&&!c.defeated);
        if(f==='CRIT'||f==='HIT'){
          for(const ch of chs){if(ch.defeated)continue;yield{type:'PERSONAL',player:defender.owner,token:'REPOSITION',char:ch.id};
            const st=U2.stance,foes=Object.values(g.chars).filter(o=>o.owner!==defender.owner&&!o.defeated);const opts=[];
            for(const o of foes){if(st.melee&&GeoB.engagedWith(ch,o,g.terrain||[]))opts.push({o,kind:'melee'});else if(st.ranged&&GeoB.inRange(ch,o,st.ranged.range)&&GeoB.hasLOS(ch,o,g.terrain||[])&&!foes.some(q=>!g.players[q.owner].units[q.unit].wounded&&GeoB.engagedWith(ch,q,g.terrain||[])))opts.push({o,kind:'ranged'});}
            if(!opts.length){announce(g,`${U2.name}: el personaje no puede atacar.`);continue;}
            const q9=yield{type:'REACTION',player:defender.owner,options:[ab.id],kind:'ally_wounded_atk'};if(!(q9&&q9.id===ab.id))continue;
            let sel=opts[0];if(opts.length>1){const c2=yield{type:'TARGET_CHOICE',player:defender.owner,kind:'char',options:opts.map(x=>({id:x.o.id,label:g.players[x.o.owner].units[x.o.unit].name}))};sel=opts.find(x=>x.o.id===(c2&&c2.id))||opts[0];}
            const sv=g.lastAtkTarget;yield* attackFlow(g,{attacker:{owner:defender.owner,unit:U2.id,char:ch.id,stance:st,extraDice:0,hadFocus:false,fixedAtk:pt.die_roll.dice},defender:{owner:sel.o.owner,unit:sel.o.unit,char:sel.o.id,stance:g.players[sel.o.owner].units[sel.o.unit].stance,extraDice:0},kind:sel.kind});g.lastAtkTarget=sv;}}
        else if(f==='MISS'||f==='XP'){
          for(const ch of chs){if(ch.defeated)continue;yield{type:'PERSONAL',player:defender.owner,token:'DASH',char:ch.id};
            for(let h=0;h<pt.die_roll.heal;h++){if(!(U2.damage>0&&!U2.wounded)&&!Object.keys(U2.status).length)break;yield{type:'PERSONAL',player:defender.owner,token:'HEAL',char:ch.id,chars:chs.map(x=>x.id)};}}}
        continue;}
      if(pt.momentum_catchup){const m=g.meter,o=1-defender.owner;
        if(m.ko&&m.dom[o].length>m.dom[defender.owner].length){addMomentum(m,defender.owner,g.log);announce(g,`${U2.name}: el rival tiene más Momentum; el jugador ${defender.owner+1} gana 1 Momentum.`);}
        else announce(g,`${U2.name}: el rival no tiene más Momentum; sin efecto.`);continue;}
      if(pt.heal_other){const opts=Object.values(P.units).filter(x=>!x.defeated&&x.id!==D.id&&((x.damage>0&&!x.wounded)||Object.keys(x.status).length)&&Object.values(g.chars).some(c=>c.owner===defender.owner&&c.unit===x.id&&!c.defeated));
        if(!opts.length){announce(g,`${U2.name}: ninguna otra Unidad aliada puede curarse.`);continue;}
        let T=opts[0];if(opts.length>1){const c2=yield{type:'TARGET_CHOICE',player:defender.owner,kind:'unit',options:opts.map(e=>({id:'u:'+e.id,label:e.name}))};T=opts.find(e=>'u:'+e.id===(c2&&c2.id))||opts[0];}
        const tm=Object.values(g.chars).filter(c=>c.owner===defender.owner&&c.unit===T.id&&!c.defeated);
        for(let h=0;h<pt.heal_other;h++){if(!(T.damage>0&&!T.wounded)&&!Object.keys(T.status).length)break;yield{type:'PERSONAL',player:defender.owner,token:'HEAL',char:tm[0].id,chars:tm.map(x=>x.id)};}
        continue;}
      const before=Object.fromEntries(mine.map(x=>[x.id,x.x+','+x.y]));
      if(pt.refresh_then_supporting){P.force.cur=Math.min(P.force.max,P.force.cur+pt.refresh_then_supporting.refresh);announce(g,`${U2.name}: recupera ${pt.refresh_then_supporting.refresh} de Fuerza.`);
        const sup=Object.values(P.units).filter(x=>!x.defeated&&(x.tags||[]).includes(pt.refresh_then_supporting.tag)&&x.role==='Supporting'&&Object.values(g.chars).some(c=>c.owner===defender.owner&&c.unit===x.id&&!c.defeated));
        if(sup.length){let S=sup[0];if(sup.length>1){const c2=yield{type:'TARGET_CHOICE',player:defender.owner,kind:'unit',options:sup.map(e=>({id:'u:'+e.id,label:e.name}))};S=sup.find(e=>'u:'+e.id===(c2&&c2.id))||sup[0];}
          const ids=Object.values(g.chars).filter(c=>c.owner===defender.owner&&c.unit===S.id&&!c.defeated).map(c=>c.id);
          const c3=yield{type:'TARGET_CHOICE',player:defender.owner,kind:'choice',options:[{id:'dash',label:'DASH'},{id:'attack',label:`Ataque de ${pt.refresh_then_supporting.dice} dados`}]};
          const b0=Object.fromEntries(ids.map(i=>[i,g.chars[i].x+','+g.chars[i].y]));
          if(c3&&c3.id==='attack'){const mover=g.chars[ids[0]];
            // un personaje de la Unidad elegida realiza el ataque sin moverse
            const st=S.stance,foes=Object.values(g.chars).filter(o=>o.owner!==defender.owner&&!o.defeated);const opts=[];
            for(const m of ids.map(i=>g.chars[i]))for(const o of foes){if(st.melee&&GeoB.engagedWith(m,o,g.terrain||[]))opts.push({m,o,kind:'melee'});else if(st.ranged&&GeoB.inRange(m,o,st.ranged.range)&&GeoB.hasLOS(m,o,g.terrain||[])&&!foes.some(f=>!g.players[f.owner].units[f.unit].wounded&&GeoB.engagedWith(m,f,g.terrain||[])))opts.push({m,o,kind:'ranged'});}
            if(!opts.length)announce(g,`${S.name}: ningún personaje puede atacar.`);
            else{let sel=opts[0];if(opts.length>1){const c4=yield{type:'TARGET_CHOICE',player:defender.owner,kind:'char',options:opts.map(x=>({id:x.m.id+'>'+x.o.id,label:g.players[x.o.owner].units[x.o.unit].name}))};sel=opts.find(x=>x.m.id+'>'+x.o.id===(c4&&c4.id))||opts[0];}
              const sv=g.lastAtkTarget;yield* attackFlow(g,{attacker:{owner:defender.owner,unit:S.id,char:sel.m.id,stance:st,extraDice:0,hadFocus:false,fixedAtk:pt.refresh_then_supporting.dice},defender:{owner:sel.o.owner,unit:sel.o.unit,char:sel.o.id,stance:g.players[sel.o.owner].units[sel.o.unit].stance,extraDice:0},kind:sel.kind});g.lastAtkTarget=sv;}}
          else yield{type:'PERSONAL',player:defender.owner,token:'DASH',char:ids[0],chars:ids};}
        continue;}
      let mover;const tc=g.chars[attacker.char];
      if(pt.no_dash){const el=mine.filter(m=>tc&&!tc.defeated&&((U2.stance.melee&&GeoB.engagedWith(m,tc,g.terrain||[]))||(U2.stance.ranged&&GeoB.inRange(m,tc,U2.stance.ranged.range)&&GeoB.hasLOS(m,tc,g.terrain||[]))));
        mover=el[0]||mine[0];
        if(el.length>1){const c2=yield{type:'TARGET_CHOICE',player:defender.owner,kind:'char',options:el.map(m=>({id:m.id,label:'atacante'}))};mover=el.find(m=>m.id===(c2&&c2.id))||el[0];}}
      else{for(let h=0;h<(pt.heal_n||0);h++){if(!(U2.damage>0&&!U2.wounded)&&!Object.keys(U2.status).length)break;yield{type:'PERSONAL',player:defender.owner,token:'HEAL',char:mine[0].id,chars:mine.map(x=>x.id)};}
        yield{type:'PERSONAL',player:defender.owner,token:pt.token||'DASH',...(pt.tokens?{tokens:pt.tokens}:{}),...(pt.not_engaged?{notEngaged:true}:{}),char:mine[0].id,chars:mine.map(x=>x.id),...(pt.toward_attacker?{toward:{chars:[attacker.char]}}:{}),...(pt.toward_ally?{toward:{chars:Object.values(g.chars).filter(x=>x.owner===defender.owner&&x.unit===D.id&&!x.defeated).map(x=>x.id)}}:{})};
        mover=mine.find(x=>before[x.id]!==x.x+','+x.y)||mine[0];}

      if(tc&&!tc.defeated&&!A.defeated&&!pt.no_attack){const st=U2.stance;let kind=null;
        if(!pt.ranged_only&&st.melee&&GeoB.engagedWith(mover,tc,g.terrain||[]))kind='melee';
        else if(!pt.melee_only&&st.ranged&&GeoB.inRange(mover,tc,st.ranged.range)&&GeoB.hasLOS(mover,tc,g.terrain||[])&&!Object.values(g.chars).some(o=>o.owner!==defender.owner&&!o.defeated&&!g.players[o.owner].units[o.unit].wounded&&GeoB.engagedWith(mover,o,g.terrain||[])))kind='ranged';
        if(kind){const q9=yield{type:'REACTION',player:defender.owner,options:[ab.id],kind:'ally_wounded_atk'}; // «puede hacer un ataque de N dados»: decide el jugador
          if(q9&&q9.id===ab.id){const save=g.lastAtkTarget;
          yield* attackFlow(g,{attacker:{owner:defender.owner,unit:U2.id,char:mover.id,stance:st,extraDice:0,hadFocus:false,fixedAtk:ab.impl.dice},defender:{owner:attacker.owner,unit:A.id,char:attacker.char,stance:A.stance,extraDice:0},kind});g.lastAtkTarget=save;}else announce(g,`${U2.name}: no hace el ataque.`);}
        else announce(g,`${U2.name}: el personaje no puede atacar al causante.`);}
      if(pt.spectre_attack&&(D.tags||[]).includes('Spectre')&&!U2.defeated){
        const cands=Object.values(g.chars).filter(c=>c.owner===defender.owner&&c.unit===U2.id&&!c.defeated),st=U2.stance,foes=Object.values(g.chars).filter(o=>o.owner!==defender.owner&&!o.defeated),opts=[];
        for(const m of cands)for(const o of foes){if(st.melee&&GeoB.engagedWith(m,o,g.terrain||[]))opts.push({m,o,kind:'melee'});else if(st.ranged&&GeoB.inRange(m,o,st.ranged.range)&&GeoB.hasLOS(m,o,g.terrain||[])&&!foes.some(f=>!g.players[f.owner].units[f.unit].wounded&&GeoB.engagedWith(m,f,g.terrain||[])))opts.push({m,o,kind:'ranged'});}
        if(opts.length){const q9=yield{type:'REACTION',player:defender.owner,options:[ab.id],kind:'ally_wounded_atk'};
          if(q9&&q9.id===ab.id){let sel=opts[0];if(opts.length>1){const c4=yield{type:'TARGET_CHOICE',player:defender.owner,kind:'char',options:opts.map(x=>({id:x.m.id+'>'+x.o.id,label:g.players[x.o.owner].units[x.o.unit].name}))};sel=opts.find(x=>x.m.id+'>'+x.o.id===(c4&&c4.id))||opts[0];}
            const sv=g.lastAtkTarget;yield* attackFlow(g,{attacker:{owner:defender.owner,unit:U2.id,char:sel.m.id,stance:st,extraDice:0,hadFocus:false,fixedAtk:pt.dice||5},defender:{owner:sel.o.owner,unit:sel.o.unit,char:sel.o.id,stance:g.players[sel.o.owner].units[sel.o.unit].stance,extraDice:0},kind:sel.kind});g.lastAtkTarget=sv;}}
        else announce(g,`${U2.name}: ningún personaje puede atacar.`);}
      if(pt.others){const mc=Object.values(g.chars).filter(c=>c.owner===defender.owner&&c.unit===U2.id&&!c.defeated);
        for(const V of Object.values(P.units)){if(V.defeated||V.id===U2.id||!(V.tags||[]).some(t=>pt.others.tags.includes(t)))continue;
          if(!Object.values(g.chars).some(c=>c.owner===defender.owner&&c.unit===V.id&&!c.defeated&&mc.some(m=>GeoB.inRange(m,c,pt.others.range))))continue;
          const sts=Object.keys(V.status);if(sts.length){let f=sts[0];if(sts.length>1){const c5=yield{type:'TARGET_CHOICE',player:defender.owner,kind:'status',options:sts.map(x=>({id:'s:'+x,label:`${V.name}: quitar ${STATUS[x]||x}`}))};f=sts.find(x=>'s:'+x===(c5&&c5.id))||sts[0];}
            delete V.status[f];announce(g,`${V.name} retira ${STATUS[f]||f}.`);}
          gainCover(g,defender.owner,V.id,1,ab.name);}}
      if(ab.impl.focus_ally_range!=null){const opts=Object.values(P.units).filter(x=>!x.defeated&&x.id!==U2.id&&Object.values(g.chars).some(c=>c.owner===defender.owner&&c.unit===x.id&&!c.defeated&&mine.some(m=>m.id!==c.id&&!m.defeated&&GeoB.inRange(m,c,ab.impl.focus_ally_range))));
        if(opts.length){let T=opts[0];if(opts.length>1){const c2=yield{type:'TARGET_CHOICE',player:defender.owner,kind:'unit',options:opts.map(e=>({id:'u:'+e.id,label:e.name}))};T=opts.find(e=>'u:'+e.id===(c2&&c2.id))||opts[0];}
          gainCover(g,defender.owner,T.id,1,ab.name);}}}}
}
// Sustitución de condición por daño (36/256): «Cuando un personaje aliado X a Alcance 3 fuera a ganar una condición, puede en su lugar sufrir 1 de daño».
// Se aplica a las condiciones que llegan por ataques (efectos dirigidos y opciones del Árbol de Combate).
export function* condGain(g,owner,unitId,st){
  const T=g.players[owner].units[unitId],P=g.players[owner];
  if(!T||T.defeated||T.status[st]){giveStatus(g,owner,unitId,st);return;}
  const tch=Object.values(g.chars).filter(c=>c.owner===owner&&c.unit===unitId&&!c.defeated);
  for(const U2 of Object.values(P.units)){if(U2.defeated)continue;
    for(const ab of (U2.abilityImpl||[]).filter(x=>x.status==='auto'&&x.impl&&x.impl.type==='cond_replace')){
      const i=ab.impl;if(!(i.ally_tags||[i.ally_tag]).every(t=>(T.tags||[]).includes(t)))continue;
      const hold=Object.values(g.chars).filter(c=>c.owner===owner&&c.unit===U2.id&&!c.defeated);
      if(!tch.some(t=>hold.some(h=>h.id===t.id||GeoB.inRange(h,t,i.range))))continue;
      const ch=yield{type:'REACTION',player:owner,options:[ab.id],kind:'cond_replace'};
      if(ch&&ch.id===ab.id){announce(g,`${U2.name} («${ab.name}»): ${T.name} sufre ${i.dmg} de daño en lugar de ganar ${STATUS[st]||st}.`);applyDamage(g,owner,unitId,i.dmg);return;}}}
  giveStatus(g,owner,unitId,st);
}
// Reactivas «Cuando esta Unidad queda Herida, tras resolver el efecto…» (event 'self_wounded', 430): 2 Lesiones; luego retira una Herida, todo el daño y una condición
function* selfWoundedReact(g,attacker,defender,wasWounded){
  const D=g.players[defender.owner].units[defender.unit],P=g.players[defender.owner];
  if(wasWounded||!D.wounded||D.defeated)return;
  // «Scrappy» (Ventaja, DOC23): al quedar Herida la Unidad, tras resolver el efecto, un personaje puede hacer DASH y luego un ataque de 5 dados
  if((D.advs||[]).includes('Scrappy')){const ch0=yield{type:'REACTION',player:defender.owner,options:['adv:Scrappy'],kind:'self_wounded'};
    if(ch0&&ch0.id==='adv:Scrappy'){announce(g,`${D.name} («Scrappy»): al quedar Herida, un personaje puede hacer DASH y luego un ataque de 5 dados.`);
      const mine=Object.values(g.chars).filter(x=>x.owner===defender.owner&&x.unit===D.id&&!x.defeated);
      if(mine.length){const before=Object.fromEntries(mine.map(x=>[x.id,x.x+','+x.y]));
        yield{type:'PERSONAL',player:defender.owner,token:'DASH',char:mine[0].id,chars:mine.map(x=>x.id)};
        const mover=mine.find(x=>before[x.id]!==x.x+','+x.y)||mine[0],st=D.stance,foes=Object.values(g.chars).filter(o=>o.owner!==defender.owner&&!o.defeated);
        const el=foes.map(f=>({f,kind:st.melee&&GeoB.engagedWith(mover,f,g.terrain||[])?'melee':(st.ranged&&GeoB.inRange(mover,f,st.ranged.range)&&GeoB.hasLOS(mover,f,g.terrain||[])&&!foes.some(q=>!g.players[q.owner].units[q.unit].wounded&&GeoB.engagedWith(mover,q,g.terrain||[]))?'ranged':null)})).filter(x=>x.kind);
        if(!el.length)announce(g,`${D.name} («Scrappy»): ningún objetivo posible para el ataque.`);
        else{let pk=el[0];if(el.length>1){const c2=yield{type:'TARGET_CHOICE',player:defender.owner,kind:'char',options:el.map(x=>({id:x.f.id,label:g.players[x.f.owner].units[x.f.unit].name}))};pk=el.find(x=>x.f.id===(c2&&c2.id))||el[0];}
          const sv=g.lastAtkTarget;yield* attackFlow(g,{attacker:{owner:defender.owner,unit:D.id,char:mover.id,stance:st,extraDice:0,hadFocus:false,fixedAtk:5},defender:{owner:pk.f.owner,unit:pk.f.unit,char:pk.f.id,stance:g.players[pk.f.owner].units[pk.f.unit].stance,extraDice:0},kind:pk.kind});g.lastAtkTarget=sv;}}}}
  for(const ab of (D.abilityImpl||[]).filter(x=>x.status==='auto'&&x.impl&&x.impl.type==='reactive'&&x.impl.event==='self_wounded'&&!usedT(g,defender.owner,D.id,x))){
    const cost=(ab.kind==='R'?(ab.force?+ab.force:0):0)+xcA(ab,D);if(!fok(g,P,D,cost))continue;
    if(ab.kind==='R'){const ch=yield{type:'REACTION',player:defender.owner,options:[ab.id],kind:'self_wounded'};if(!(ch&&ch.id===ab.id))continue;}
    fpay(g,P,D,cost);markT(g,defender.owner,D.id,ab);announce(g,`${D.name} usa «${ab.name}» (coste ${cost} de Fuerza): ${ab.text}`);
    D.injuries=(D.injuries||0)+ab.impl.injuries;announce(g,`${D.name} gana ${ab.impl.injuries} Lesiones.`);
    if(D.injuries>=D.durability){D.defeated=true;for(const c of Object.values(g.chars))if(c.owner===defender.owner&&c.unit===D.id)c.defeated=true;announce(g,`${D.name} es derrotada.`);if(g.le&&LEH.defeated)LEH.defeated(g,defender.owner,D);purgeUnitCards(g,defender.owner,D);return;}
    D.wounded=false;D.damage=0;announce(g,`${D.name} retira su Herida y todo su daño.`);
    const st=Object.keys(D.status);
    if(st.length===1){delete D.status[st[0]];announce(g,`${D.name} retira ${st[0]}.`);}
    else if(st.length>1){const c=yield{type:'TARGET_CHOICE',player:defender.owner,kind:'status',options:st.map(x=>({id:'s:'+x,label:STATUS[x]||x}))};const f=st.find(x=>'s:'+x===(c&&c.id))||st[0];delete D.status[f];announce(g,`${D.name} retira ${f}.`);}}
}
// Innatas «Una vez por Turno, cuando una Unidad enemiga queda Herida, tras resolver el efecto…» (event 'enemy_wounded', 214): quitar una condición a esta Unidad y un personaje puede [DASH]
function* enemyWoundedReact(g,attacker,defender,wasWounded){
  const D=g.players[defender.owner].units[defender.unit],P=g.players[attacker.owner];
  if(wasWounded||!D.wounded)return;
  for(const U3 of Object.values(P.units)){if(U3.defeated)continue;
    for(const ab3 of (U3.abilityImpl||[]).filter(x=>x.status==='auto'&&x.impl&&x.impl.type==='multi'&&x.impl.parts.some(q=>q.event==='enemy_wounded_near'))){
      const pt3=ab3.impl.parts.find(q=>q.event==='enemy_wounded_near'),dc3=g.chars[defender.char];
      if(!dc3||!Object.values(g.chars).some(x=>x.owner===attacker.owner&&x.unit===U3.id&&!x.defeated&&GeoB.inRange(x,dc3,pt3.range)))continue;
      const b3=P.force.cur;P.force.cur=Math.min(P.force.max,P.force.cur+pt3.refresh);announce(g,`${U3.name} («${ab3.name}»): recupera ${P.force.cur-b3} de Fuerza.`);}}
  // 304 (Logray): cada vez que una Unidad aliada Ewok Hiere a una Unidad enemiga: tira un dado; CRIT/HIT refresca 1 Fuerza; MISS/XP cada personaje de esa Unidad hace DASH
  {const A0=g.players[attacker.owner].units[attacker.unit];
   for(const U2 of Object.values(P.units)){if(U2.defeated)continue;
    const ab=(U2.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='ally_wounds_die');if(!ab||!(A0.tags||[]).includes(ab.impl.tag))continue;
    const r=rngOf(g);const f=rollAttack(r,1)[0];g.rngState=r.s;announce(g,`${U2.name} («${ab.name}»): ${A0.name} Hiere a una Unidad enemiga; tira un dado de ataque: ${f}.`);
    if(f==='CRIT'||f==='HIT'){const b=P.force.cur;P.force.cur=Math.min(P.force.max,P.force.cur+ab.impl.refresh);announce(g,`${U2.name}: recupera ${P.force.cur-b} de Fuerza.`);}
    else{const mine=Object.values(g.chars).filter(c=>c.owner===attacker.owner&&c.unit===A0.id&&!c.defeated);
      for(const c of mine){if(c.defeated)continue;yield{type:'PERSONAL',player:attacker.owner,token:'DASH',char:c.id};}}}}
  for(const U2 of Object.values(P.units)){if(U2.defeated)continue;
    for(const ab0 of (U2.abilityImpl||[]).filter(x=>x.status==='auto'&&x.impl&&x.impl.type==='multi'&&x.impl.parts.some(q=>q.event==='enemy_wounded'))){
      const pt=ab0.impl.parts.find(q=>q.event==='enemy_wounded'),key={id:ab0.id+'a'};if(usedT(g,attacker.owner,U2.id,key))continue;
      markT(g,attacker.owner,U2.id,key);announce(g,`${U2.name}: «${ab0.name}» se activa.`);
      const st=pt.no_remove?[]:Object.keys(U2.status);
      if(st.length===1){delete U2.status[st[0]];announce(g,`${U2.name} retira ${st[0]}.`);}
      else if(st.length>1){const c=yield{type:'TARGET_CHOICE',player:attacker.owner,kind:'status',options:st.map(x=>({id:'s:'+x,label:STATUS[x]||x}))};const f=st.find(x=>'s:'+x===(c&&c.id))||st[0];delete U2.status[f];announce(g,`${U2.name} retira ${f}.`);}
      const mine=Object.values(g.chars).filter(x=>x.owner===attacker.owner&&(pt.any_ally||x.unit===U2.id)&&!x.defeated);
      if(mine.length)yield{type:'PERSONAL',player:attacker.owner,token:'DASH',char:mine[0].id,chars:mine.map(x=>x.id)};}}
}
// Innatas «Una vez por Turno, cuando una Unidad aliada queda Herida, tras resolver el efecto, elige otra Unidad aliada: un personaje puede [ADVANCE] (o [REPOSITION] si es Spy)» (event 'ally_became_wounded', 447)
// 331 (K-2SO, Goodbye): cuando esta Unidad es Herida por un ataque enemigo, tras resolver el efecto, el atacante gana PIN y STRAIN; luego un Spy aliado a Alcance 3 puede hacer DASH
function* goodbyeReact(g,attacker,defender,wasWounded){
  const D=g.players[defender.owner].units[defender.unit];if(wasWounded||!D.wounded)return;
  const ab=(D.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='wounded_by_retaliate');if(!ab)return;
  const A=g.players[attacker.owner].units[attacker.unit],P=g.players[defender.owner];
  announce(g,`${D.name} («${ab.name}»): ${A.name} gana ${STATUS.PIN} y ${STATUS.STRAIN}.`);
  if(!A.defeated){yield* condGain(g,attacker.owner,A.id,'PIN');yield* condGain(g,attacker.owner,A.id,'STRAIN');}
  const dc=g.chars[defender.char];if(!dc)return;
  const spies=Object.values(g.chars).filter(c=>c.owner===defender.owner&&!c.defeated&&(g.players[c.owner].units[c.unit].tags||[]).includes('Spy')&&GeoB.inRange(c,dc,ab.impl.range||3));
  if(!spies.length)return;
  const us=[...new Set(spies.map(c=>c.unit))];let U=us[0];
  if(us.length>1){const c2=yield{type:'TARGET_CHOICE',player:defender.owner,kind:'unit',options:us.map(e=>({id:'u:'+e,label:P.units[e].name}))};U=us.find(e=>'u:'+e===(c2&&c2.id))||us[0];}
  const ids=spies.filter(c=>c.unit===U).map(c=>c.id);
  yield{type:'PERSONAL',player:defender.owner,token:'DASH',char:ids[0],chars:ids};
}
function* allyBecameWoundedReact(g,attacker,defender,wasWounded){
  const D=g.players[defender.owner].units[defender.unit],P=g.players[defender.owner];
  if(wasWounded||!D.wounded)return;
  for(const U2 of Object.values(P.units)){if(U2.defeated)continue;
    for(const ab0 of (U2.abilityImpl||[]).filter(x=>x.status==='auto'&&x.impl&&x.impl.type==='multi'&&x.impl.parts.some(q=>q.event==='ally_became_wounded'))){
      const key={id:ab0.id+'w'};if(usedT(g,defender.owner,U2.id,key))continue;
      const opts=Object.values(P.units).filter(x=>!x.defeated&&x.id!==D.id&&Object.values(g.chars).some(c=>c.owner===defender.owner&&c.unit===x.id&&!c.defeated));
      if(!opts.length)continue;markT(g,defender.owner,U2.id,key);announce(g,`${U2.name}: «${ab0.name}» se activa.`);
      let T=opts[0];
      if(opts.length>1){const c2=yield{type:'TARGET_CHOICE',player:defender.owner,kind:'unit',options:opts.map(e=>({id:'u:'+e.id,label:e.name}))};T=opts.find(e=>'u:'+e.id===(c2&&c2.id))||opts[0];}
      const ids=Object.values(g.chars).filter(c=>c.owner===defender.owner&&c.unit===T.id&&!c.defeated).map(c=>c.id);
      yield{type:'PERSONAL',player:defender.owner,token:(T.tags||[]).includes('Spy')?'REPOSITION':'ADVANCE',char:ids[0],chars:ids};}}
}
function* allyReact(g,attacker,defender,timing){if(defender.armored)return;
  const A=g.players[attacker.owner].units[attacker.unit],D=g.players[defender.owner].units[defender.unit];const P=g.players[attacker.owner];
  const ac=g.chars[attacker.char],dc=g.chars[defender.char];
  for(const U2 of Object.values(P.units)){
    if(U2.id===A.id||U2.defeated)continue;
    const cost=ab=>(ab.force||0)+xcA(ab,U2);
    const mine=Object.values(g.chars).filter(x=>x.owner===attacker.owner&&x.unit===U2.id&&!x.defeated);
    const opts=(U2.abilityImpl||[]).filter(ab=>ab.kind==='R'&&ab.status==='auto'&&ab.impl&&ab.impl.type==='reactive'&&ab.impl.event==='ally_attack'&&ab.impl.timing===timing
      &&(ab.impl.ally_unit?(A.name||'').includes(ab.impl.ally_unit):(A.tags||[]).includes(ab.impl.ally_tag))&&fok(g,P,U2,cost(ab))&&!usedT(g,attacker.owner,U2.id,ab)
      &&(ab.impl.obj_range?((g.objectives||[]).some(o=>o.active&&Math.hypot(o.x-dc.x,o.y-dc.y)<=ab.impl.obj_range*100+(dc.r||0))&&Object.values(g.chars).some(x=>x.owner===attacker.owner&&!x.defeated&&(g.players[x.owner].units[x.unit].tags||[]).includes(ab.impl.mover_tag))):timing==='pre'?(ab.impl.engaged_target?mine.some(x=>GeoB.engagedWith(x,dc,g.terrain||[])):mine.some(x=>GeoB.inRange(x,dc,ab.impl.range))):mine.some(x=>GeoB.inRange(x,ac,ab.impl.range))));
    if(!opts.length)continue;
    const ch=yield{type:'REACTION',player:attacker.owner,options:opts.map(o=>o.id),kind:'ally_'+timing};
    const ab=ch&&ch.id!==undefined?opts.find(o=>o.id===ch.id):null;if(!ab)continue;
    fpay(g,P,U2,cost(ab));markT(g,attacker.owner,U2.id,ab);announce(g,`${U2.name} usa la reactiva «${ab.name}» (coste ${cost(ab)} de Fuerza): ${ab.text}`);
    for(const op of ab.impl.ops){
      if(op.op==='status_target'){yield* condGain(g,defender.owner,defender.unit,op.status);}
      if(op.op==='damage_target'){announce(g,`${D.name} sufre ${op.n} de daño.`);applyDamage(g,defender.owner,defender.unit,op.n);}
      if(op.op==='personal_unit'&&mine.length)yield{type:'PERSONAL',player:attacker.owner,token:op.token,char:mine[0].id,chars:mine.map(x=>x.id)};
      if(op.op==='reposition_engaged_focus'){const el=mine.filter(x=>GeoB.engagedWith(x,dc,g.terrain||[]));if(el.length){const b0=Object.fromEntries(el.map(x=>[x.id,x.x+','+x.y]));
        yield{type:'PERSONAL',player:attacker.owner,token:'REPOSITION',char:el[0].id,chars:el.map(x=>x.id)};
        if(el.some(x=>b0[x.id]!==x.x+','+x.y)){gainCover(g,attacker.owner,U2.id,1,ab.name);}}}
      if(op.op==='advance_toward_objective'){const js=Object.values(g.chars).filter(x=>x.owner===attacker.owner&&!x.defeated&&(g.players[x.owner].units[x.unit].tags||[]).includes(ab.impl.mover_tag));if(js.length)yield{type:'PERSONAL',player:attacker.owner,token:'ADVANCE',char:js[0].id,chars:js.map(x=>x.id),toward:'objective'};}
      if(op.op==='personal_attacker')yield{type:'PERSONAL',player:attacker.owner,token:op.token,char:attacker.char};
      if(op.op==='focus_attacker_unit'&&!A.defeated){const c=Object.values(g.chars).find(x=>x.owner===attacker.owner&&x.unit===A.id&&!x.defeated);if(c)gainCover(g,attacker.owner,A.id,1,ab.name);}
    }
  }
}
// Dados que aporta una reactiva previa del atacante: fijos, por rol del objetivo (role_dice) o por enemigos no Heridos Enzarzados con la Unidad (per_enemy_engaged)
function dicePre(g,attacker,defender,ab,A,D){const cd=ab.impl.cond||{};
  if(cd.role_dice)return cd.role_dice[D.role]||0;
  if(cd.per_enemy_engaged){const mine=Object.values(g.chars).filter(x=>x.owner===attacker.owner&&x.unit===attacker.unit&&!x.defeated);
    const en=Object.values(g.chars).filter(o=>o.owner!==attacker.owner&&o.id!==defender.char&&!o.defeated&&!g.players[o.owner].units[o.unit].wounded&&mine.some(x=>GeoB.engagedWith(x,o,g.terrain||[])));
    return en.length*ab.impl.dice;}
  return ab.impl.dice;}
export function* attackFlow(g,{attacker,defender,kind}){
  // attacker/defender: {owner,unit,stance(obj de stances.json),...}; kind 'ranged'|'melee'
  const A=g.players[attacker.owner].units[attacker.unit],D=g.players[defender.owner].units[defender.unit];
  if(globalThis.__ORACLE0)globalThis.__ORACLE0(g,{attacker,defender,kind});
  g.atkTrace=['declare'];  // traza de pasos del ataque (pp.38/43) para las pruebas de orden
  const as=attacker.stance[kind];const dsOf=st=>st[kind]||(kind==='ranged'&&st.ranged_def!=null?{...st.melee,def:+st.ranged_def}:st.melee); // sin ataque a distancia, la carta da su defensa contra ataques a distancia en `ranged_def`
  let ds=dsOf(defender.stance);
  // Reactiva del defensor «Cuando un personaje de esta Unidad es objetivo de un ataque cuerpo a cuerpo… puede cambiar su Postura activa» (+dados si el atacante es Usuario de la Fuerza)
  let extraDef=0,blockDmg=0,blockHeal=0;
  {const Pd=g.players[defender.owner];const cost=ab=>(ab.force||0)+xcA(ab,D);
   const opts=D.defeated?[]:(D.abilityImpl||[]).filter(ab=>ab.kind==='R'&&ab.status!=='todo'&&ab.impl&&ab.impl.type==='reactive'&&ab.impl.event==='targeted'&&ab.impl.as==='defender'&&(ab.impl.attack===kind||ab.impl.attack==='any')&&fok(g,Pd,D,cost(ab))&&!usedT(g,defender.owner,defender.unit,ab));
   if(opts.length){const ch=yield{type:'REACTION',player:defender.owner,options:opts.map(o=>o.id),kind:'targeted'};
     const ab=ch&&ch.id!==undefined?opts.find(o=>o.id===ch.id):null;
     if(ab){fpay(g,Pd,D,cost(ab));markT(g,defender.owner,defender.unit,ab);announce(g,`${D.name} usa «${ab.name}» (coste ${cost(ab)} de Fuerza).`);
       for(const op of ab.impl.ops){
         if(op.op==='change_stance'){const ks=Object.keys(D.stances||{}).filter(k=>k!==D.stanceKey);
           if(ks.length){const c2=yield{type:'STANCE_CHOICE',player:defender.owner,options:ks};
             if(c2&&c2.key){D.stance=D.stances[c2.key];D.stanceKey=c2.key;defender.stance=D.stance;ds=dsOf(D.stance);announce(g,`${D.name} cambia su Postura activa a «${c2.key}».`);}}}
         if(op.op==='gain_cover'){gainCover(g,defender.owner,defender.unit);}
         if(op.op==='damage_attacker_if_block')blockDmg=op.n;
         if(op.op==='heal_jump_if_block')blockHeal=op.n;
         if(op.op==='add_defense_dice'&&(!op.if_attacker_tag||(A.tags||[]).includes(op.if_attacker_tag))){extraDef+=op.dice;announce(g,`${D.name} añade ${op.dice} dados a la tirada de defensa.`);}}}}}
  // 236 (Obi-Wan, Out of Hiding): cuando un personaje enemigo a Alcance N de esta Unidad ataca a un personaje aliado, la Unidad atacante gana DISARM si no lo tiene
  {const Pd=g.players[defender.owner],acx=g.chars[attacker.char];
   if(acx)for(const U2 of Object.values(Pd.units)){if(U2.defeated)continue;
    const ab=(U2.abilityImpl||[]).find(x=>x.kind==='R'&&x.status==='auto'&&x.impl&&x.impl.type==='status_attacker_near');if(!ab||A.status[ab.impl.status]||A.defeated)continue;
    const cst=(ab.force||0)+xcA(ab,U2);if(!fok(g,Pd,U2,cst)||usedT(g,defender.owner,U2.id,ab))continue;
    if(!Object.values(g.chars).some(x=>x.owner===defender.owner&&x.unit===U2.id&&!x.defeated&&GeoB.inRange(x,acx,ab.impl.range)))continue;
    const ch=yield{type:'REACTION',player:defender.owner,options:[ab.id],kind:'targeted'};if(!(ch&&ch.id===ab.id))continue;
    fpay(g,Pd,U2,cst);markT(g,defender.owner,U2.id,ab);announce(g,`${U2.name} usa la reactiva «${ab.name}» (coste ${cst} de Fuerza): ${A.name} gana ${STATUS[ab.impl.status]}.`);yield* condGain(g,attacker.owner,attacker.unit,ab.impl.status);}}
  // 451 (Plo Koon): mientras no esté Herida, cuando otro personaje aliado de la República Galáctica a Alcance N es objetivo de un ataque, puede ganar EXPOSE; si lo hace, el defensor puede usar su Tabla de Experiencia de defensa
  let ploDash=null;
  {const Pd=g.players[defender.owner],dch=g.chars[defender.char];
   if(dch&&(D.tags||[]).includes('Galactic Republic'))for(const U2 of Object.values(Pd.units)){if(U2.defeated||U2.wounded||U2.id===D.id||U2.status.EXPOSE)continue;
    const ab=(U2.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='share_defense_chart');if(!ab||usedT(g,defender.owner,U2.id,ab))continue;
    const mine=Object.values(g.chars).filter(x=>x.owner===defender.owner&&x.unit===U2.id&&!x.defeated);
    if(!mine.some(m=>GeoB.inRange(m,dch,ab.impl.range)))continue;
    const ch=yield{type:'REACTION',player:defender.owner,options:[ab.id],kind:'targeted'};if(!(ch&&ch.id===ab.id))continue;
    markT(g,defender.owner,U2.id,ab);giveStatus(g,defender.owner,U2.id,'EXPOSE');
    ds=Object.assign({},ds,{defTable:U2.stance.defense&&U2.stance.defense.table});
    announce(g,`${U2.name} («${ab.name}») gana EXPOSE: ${D.name} usa la Tabla de Experiencia de defensa de ${U2.name} durante el ataque.`);
    if((D.tags||[]).some(t=>t==='Trooper'||t==='Padawan'))ploDash={unit:U2.id};break;}}
  g.atkTrace.push('targeted');
  announce(g,`${A.name} ataca a ${D.name} (${kind==='ranged'?'a distancia':'cuerpo a cuerpo'}).`);
  const wasWounded0=!!D.wounded;
  const r=rngOf(g);
  g.atkTrace.push('pools');  // Paso 4: reservas iniciales
  g.lastAtkTarget={owner:defender.owner,unit:defender.unit};(g.actTargets=g.actTargets||[]).includes(defender.char)||g.actTargets.push(defender.char);
  // Ventajas «Nothing to Lose» (ataque CaC: sufre 2 de daño y +3 dados) y «Ruthless» (+3 dados; otro personaje aliado Trabado con el defensor sufre 2 de daño): decisiones del jugador tras elegir objetivo
  // Las bonificaciones disparadas al declarar el ataque (Bulwark, Driven, Unexpected Attack, Vendetta, Imposing…) se evalúan ANTES de que «Nothing to Lose»/«Ruthless» causen daño (una Unidad que queda Herida por ello no deja de disputar a efectos de esas bonificaciones: el disparador ya ocurrió)
  const trigA=attacker.fixedAtk!=null?0:condDice(g,attacker.owner,A,attacker.char,'atk',attacker.hadFocus,kind,defender.char,'trig');
  let advDice=0;
  if(attacker.fixedAtk==null&&!A.defeated){
    if(kind==='melee'&&hasPart(A,'nothing_to_lose')){const c=yield{type:'TARGET_CHOICE',player:attacker.owner,kind:'choice',options:[{id:'no',label:'No'},{id:'yes',label:`«Nothing to Lose»: ${A.name} sufre 2 de daño y añade 3 dados al ataque`}]};
      if(c&&c.id==='yes'){announce(g,`${A.name} («Nothing to Lose»): sufre 2 de daño y añade 3 dados de ataque.`);applyDamage(g,attacker.owner,A.id,2);advDice+=3;}}
    if(hasPart(A,'ruthless')){const dc=g.chars[defender.char];
      const oth=dc?Object.values(g.chars).filter(o=>o.owner===attacker.owner&&o.id!==attacker.char&&!o.defeated&&!g.players[o.owner].units[o.unit].wounded&&GeoB.engagedWith(dc,o,g.terrain||[])):[];
      if(oth.length){const c=yield{type:'TARGET_CHOICE',player:attacker.owner,kind:'choice',options:[{id:'no',label:'No'},{id:'yes',label:'«Ruthless»: añade 3 dados al ataque; otro personaje aliado Trabado con el defensor sufre 2 de daño'}]};
        if(c&&c.id==='yes'){let pk=oth[0];if(oth.length>1){const c2=yield{type:'TARGET_CHOICE',player:attacker.owner,kind:'choice',options:oth.map(o=>({id:o.id,label:'Sufre el daño: '+g.players[o.owner].units[o.unit].name+' ('+o.id+')'}))};pk=oth.find(o=>o.id===(c2&&c2.id))||oth[0];}
          announce(g,`${A.name} («Ruthless»): añade 3 dados; ${g.players[pk.owner].units[pk.unit].name} sufre 2 de daño.`);applyDamage(g,pk.owner,pk.unit,2);advDice+=3;}}}}
  let nA=(attacker.fixedAtk!=null?attacker.fixedAtk:as.atk)+(attacker.extraDice||0)+advDice+(attacker.fixedAtk!=null?condDice(g,attacker.owner,A,attacker.char,'atk',attacker.hadFocus,kind,defender.char):trigA+condDice(g,attacker.owner,A,attacker.char,'atk',attacker.hadFocus,kind,defender.char,'pasivas')),nD=ds.def+(defender.extraDice||0)+extraDef+condDice(g,defender.owner,D,defender.char,'def',false,kind,attacker.char);
  if(g.le&&attacker.owner===1&&A.minion&&attacker.char&&g.chars[attacker.char]){const me=g.chars[attacker.char];if(Object.values(g.players[1].units).some(V=>V.minion&&!V.defeated&&V.id!==A.id&&Object.values(g.chars).some(x=>x.owner===1&&x.unit===V.id&&!x.defeated&&GeoB.inRange(x,me,3)))){nA+=1;announce(g,`«Teams of Two»: ${A.name} añade 1 dado (otra Unidad Minion aliada a G3).`);}}
  let sfObj=null;if(g.le&&attacker.owner===1&&(A.abilityImpl||[]).some(x=>x.id==='le:sf')&&g.players[1].force.cur>=1){
    const objs=(g.objectives||[]).filter(o=>o.active&&contesting(g,o)[0].some(x=>x.id===defender.char));
    if(objs.length===1)sfObj=objs[0];else if(objs.length>1){const c=yield{type:'TARGET_CHOICE',player:1,kind:'choice',options:objs.map(o=>({id:o.id,label:'Suppressing Fire: objetivo '+o.id}))};sfObj=objs.find(o=>o.id===(c&&c.id))||objs[0];}
    if(sfObj)announce(g,`«Suppressing Fire»: ${A.name} elige el objetivo ${sfObj.id} que disputa el defensor.`);}
  if(g.le&&attacker.owner===1&&A.legendUnit&&A.side==='tempted'&&(A.anger||0)>0){const opts=[];for(let k=0;k<=A.anger;k++)opts.push({id:'a'+k,label:k===0?'No gastar Anger':`Gastar ${k} Anger: +${k} dado${k>1?'s':''} al ataque`});const c=yield{type:'TARGET_CHOICE',player:1,kind:'choice',options:opts};const k=Math.max(0,Math.min(A.anger,parseInt(String((c&&c.id)||'a0').slice(1))||0));if(k>0){A.anger-=k;nA+=k;announce(g,`«I Promise I Won't Fail Again»: ${A.name} gasta ${k} Anger y añade ${k} dado${k>1?'s':''}.`);}}
  if(g.le&&attacker.owner===0){const LU=g.players[1].units[g.le.legend.id];if(LU&&LU.side==='tempted'&&!LU.defeated&&Object.values(g.chars).some(x=>x.owner===1&&x.unit===LU.id&&!x.defeated&&g.chars[attacker.char]&&GeoB.inRange(x,g.chars[attacker.char],5))){g.le.pendingAnger=(g.le.pendingAnger||0)+1;}}
  if(g.le&&g.le.effects&&g.le.effects.leader501&&attacker.owner===1&&A.minion){nA+=2;announce(g,`«Leader of the 501st»: ${A.name} añade 2 dados a la tirada de ataque.`);}
  // 122 (Aurra Sing): ataque a distancia contra un defensor Enzarzado con personajes aliados de Unidades no Heridas: puede añadir N dados; entonces una de esas Unidades sufre daño
  if(attacker.fixedAtk==null)for(const ab of (A.abilityImpl||[])){if(ab.status!=='auto'||!ab.impl||ab.impl.type!=='dice_for_ally_damage'||(ab.impl.attack_kind&&ab.impl.attack_kind!==kind))continue;
    const dch=g.chars[defender.char];if(!dch)continue;const seenU=new Set(),ou=[];
    for(const x of Object.values(g.chars)){if(x.owner!==attacker.owner||x.defeated||!GeoB.engagedWith(x,dch,g.terrain||[]))continue;const XU=g.players[x.owner].units[x.unit];if(XU.wounded||seenU.has(XU.id))continue;seenU.add(XU.id);ou.push(XU);}
    if(!ou.length)continue;
    const c0=yield{type:'REACTION',player:attacker.owner,options:[ab.id],kind:'modify'};if(!(c0&&c0.id===ab.id))continue;
    let XU=ou[0];if(ou.length>1){const c1=yield{type:'TARGET_CHOICE',player:attacker.owner,kind:'choice',options:ou.map(u=>({id:'u:'+u.id,label:u.name}))};XU=ou.find(u=>'u:'+u.id===(c1&&c1.id))||ou[0];}
    nA+=ab.impl.dice;announce(g,`${A.name} («${ab.name}») añade ${ab.impl.dice} dados a la tirada de ataque; ${XU.name} sufre ${ab.impl.dmg} de daño.`);applyDamage(g,attacker.owner,XU.id,ab.impl.dmg);}
  // 103 (Vader): cuando un personaje aliado Galactic Republic/Galactic Empire hace un ataque CaC como parte de una acción de combate, tras elegir objetivo, la Unidad atacante puede sufrir N de daño: +3 dados
  if(attacker.fixedAtk==null&&kind==='melee')for(const V of Object.values(g.players[attacker.owner].units)){if(V.defeated)continue;
    const ab=(V.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='dmg_for_dice');if(!ab||!(ab.impl.tags||[]).some(t=>(A.tags||[]).includes(t))||A.defeated||A.wounded)continue;
    const c0=yield{type:'REACTION',player:attacker.owner,options:[ab.id],kind:'modify'};if(!(c0&&c0.id===ab.id))continue;
    nA+=ab.impl.dice;announce(g,`${V.name} («${ab.name}»): ${A.name} sufre ${ab.impl.dmg} de daño y añade ${ab.impl.dice} dados a la tirada de ataque.`);applyDamage(g,attacker.owner,attacker.unit,ab.impl.dmg);}
  // 384 (CT-9904): ataque a distancia, antes de tirar: puede retirar condiciones del defensor; añade N resultados IMPACT (HIT) a la tirada por cada una
  let preHits=0;
  if(attacker.fixedAtk==null&&kind==='ranged')for(const ab of (A.abilityImpl||[])){if(ab.status!=='auto'||!ab.impl||!(ab.impl.type==='multi'?ab.impl.parts:[ab.impl]).some(x=>x.type==='remove_cond_add_hit'))continue;
    if(!Object.keys(D.status).length)continue;
    const c0=yield{type:'REACTION',player:attacker.owner,options:[ab.id],kind:'modify'};if(!(c0&&c0.id===ab.id))continue;
    for(let k=0;k<20&&Object.keys(D.status).length;k++){const o3=[{id:'stop',label:'No retirar más condiciones'},...Object.keys(D.status).map(st=>({id:'s:'+st,label:'Retirar '+(STATUS[st]||st)}))];
      const c1=yield{type:'TARGET_CHOICE',player:attacker.owner,kind:'choice',options:o3};const m=/^s:(.+)$/.exec((c1&&c1.id)||'');if(!m||!D.status[m[1]])break;
      delete D.status[m[1]];preHits++;announce(g,`${A.name} («${ab.name}»): retira ${STATUS[m[1]]||m[1]} de ${D.name}; añadirá 1 resultado IMPACT a la tirada.`);}}
  // Innatas que añaden dados a la tirada de ataque según el rol del objetivo («Cuando un personaje de esta Unidad hace un ataque dirigido a un personaje Primario, añade 2 dados»)
  for(const ab of (A.abilityImpl||[]))if(ab.kind==='I'&&ab.status!=='todo'&&ab.impl&&ab.impl.type==='attack_modifier'&&ab.impl.kind==='add_dice'&&ab.impl.cond&&ab.impl.cond.target_role&&D.role===ab.impl.cond.target_role){
    nA+=ab.impl.dice;announce(g,`${A.name} («${ab.name}») añade ${ab.impl.dice} dados a la tirada de ataque.`);}
  // Innatas de dados según aliados enzarzados con el objetivo («ataque cuerpo a cuerpo contra un personaje Enzarzado con otro personaje aliado Clone Trooper: +2 dados»; «por cada otro personaje aliado Ewok Enzarzado con el objetivo que no esté Herido: +1 dado»)
  for(const ab of (A.abilityImpl||[]))if(ab.kind==='I'&&ab.status==='auto'&&ab.impl&&ab.impl.type==='attack_modifier'&&ab.impl.kind==='add_dice'&&ab.impl.cond&&ab.impl.cond.ally_tag){
    const cd=ab.impl.cond;if(cd.attack_kind&&cd.attack_kind!==kind)continue;
    const dc0=g.chars[defender.char];
    const al=Object.values(g.chars).filter(x=>x.owner===attacker.owner&&x.id!==attacker.char&&!x.defeated&&(g.players[x.owner].units[x.unit].tags||[]).includes(cd.ally_tag)&&(!cd.not_wounded||!g.players[x.owner].units[x.unit].wounded)&&GeoB.engagedWith(x,dc0,g.terrain||[]));
    const n=al.length?(cd.per_ally?al.length*ab.impl.dice:ab.impl.dice):0;
    if(n){nA+=n;announce(g,`${A.name} («${ab.name}») añade ${n} dados a la tirada de ataque.`);}}
  // Auras de dados de otras unidades aliadas («Cuando un personaje aliado Galactic Empire hace un ataque cuerpo a cuerpo, si el defensor está disputando un objetivo Activo que no controlas, añade un dado»)
  for(const U2 of Object.values(g.players[attacker.owner].units)){if(U2.defeated)continue;
    for(const ab of (U2.abilityImpl||[])){if(ab.status!=='auto'||!ab.impl)continue;
      for(const i of (ab.impl.type==='multi'?ab.impl.parts:[ab.impl])){
        if(i.type!=='ally_attack_dice'||(i.attack_kind&&i.attack_kind!==kind)||!(A.tags||[]).includes(i.tag))continue;
        if(i.near_tag&&!Object.values(g.chars).some(x=>x.owner===attacker.owner&&x.id!==attacker.char&&!x.defeated&&(g.players[x.owner].units[x.unit].tags||[]).includes(i.near_tag)&&GeoB.inRange(x,g.chars[defender.char],i.range)))continue;
        if(i.defender_contesting_uncontrolled&&!(g.objectives||[]).some(o=>o.active&&o.control!==attacker.owner&&contesting(g,o)[defender.owner].some(c=>c.id===defender.char)))continue;
        nA+=i.dice;announce(g,`${U2.name} («${ab.name}») añade ${i.dice} dado a la tirada de ataque.`);}}}
  // 138: «Mientras un personaje enemigo esté Enzarzado con un personaje de esta Unidad y de otra Unidad aliada Jedi Primary, ambas Unidades añaden 2 dados a los ataques [MELEE] contra ese enemigo»
  if(kind==='melee'){const tcx=g.chars[defender.char];
    for(const U2 of Object.values(g.players[attacker.owner].units)){if(U2.defeated)continue;
      for(const ab of (U2.abilityImpl||[])){if(ab.status!=='auto'||!ab.impl)continue;
        for(const i of (ab.impl.type==='multi'?ab.impl.parts:[ab.impl])){if(i.type!=='joint_engage_dice')continue;
          const eng=U=>Object.values(g.chars).some(x=>x.owner===attacker.owner&&x.unit===U.id&&!x.defeated&&tcx&&GeoB.engagedWith(x,tcx,g.terrain||[]));
          if(!eng(U2))continue;
          const V=Object.values(g.players[attacker.owner].units).find(W=>!W.defeated&&W.id!==U2.id&&(W.tags||[]).includes(i.tag)&&W.role===i.role&&eng(W)&&(A.id===U2.id||A.id===W.id));
          if(!V&&!(A.id===U2.id&&Object.values(g.players[attacker.owner].units).some(W=>!W.defeated&&W.id!==U2.id&&(W.tags||[]).includes(i.tag)&&W.role===i.role&&eng(W))))continue;
          if(A.id!==U2.id&&!V)continue;
          nA+=i.dice;announce(g,`${U2.name} («${ab.name}»): +${i.dice} dados al ataque cuerpo a cuerpo.`);}}}}
  // 271 Crosshair «Relax, I'll Handle This» (R, §Capacidades 118-122/133): ANTES de tirar los dados la Unidad PUEDE USAR la Reactiva (un uso por Turno, una Reactiva por suceso); sólo entonces, durante este ataque a distancia, cada HEAL puede sustituirse por quitar una condición.
  let relaxOn=false;
  if(kind==='ranged'&&!A.defeated){const Pa=g.players[attacker.owner];const ab=(A.abilityImpl||[]).find(x=>x.kind==='R'&&x.status==='auto'&&x.impl&&x.impl.type==='heal_to_cond');
    if(ab&&!usedT(g,attacker.owner,attacker.unit,ab)&&fok(g,Pa,A,(ab.force||0)+xcA(ab,A))){
      const ch=yield{type:'REACTION',player:attacker.owner,options:[ab.id],kind:'pre'};
      if(ch&&ch.id===ab.id){const cst=(ab.force||0)+xcA(ab,A);fpay(g,Pa,A,cst);markT(g,attacker.owner,attacker.unit,ab);relaxOn=true;announce(g,`${A.name} usa la reactiva «${ab.name}» (coste ${cst} de Fuerza): durante este ataque, cada HEAL puede sustituirse por quitar una condición.`);}}}
  // Reactivas opcionales del atacante que añaden dados («este Unidad puede usar esta capacidad. Añade 2 dados a la tirada de ataque»): coste de Fuerza + 1 por Herida y Lesión
  {const Pa=g.players[attacker.owner];const cost=ab=>(ab.force||0)+xcA(ab,A);
   const opts=(A.abilityImpl||[]).filter(ab=>ab.kind==='R'&&ab.status!=='todo'&&ab.impl&&ab.impl.type==='attack_modifier'&&ab.impl.kind==='add_dice'&&ab.impl.cond&&(ab.impl.cond.target_role||ab.impl.cond.target_contesting||ab.impl.cond.per_enemy_engaged||ab.impl.cond.role_dice)&&(!ab.impl.cond.target_role||D.role===ab.impl.cond.target_role)&&(!ab.impl.cond.attack_kind||ab.impl.cond.attack_kind===kind)&&dicePre(g,attacker,defender,ab,A,D)>0&&(!ab.impl.cond.target_contesting||(g.objectives||[]).some(o=>o.active&&contesting(g,o)[defender.owner].some(c=>c.id===defender.char)))&&fok(g,Pa,A,cost(ab))&&!usedT(g,attacker.owner,attacker.unit,ab));
   if(opts.length){const ch=yield{type:'REACTION',player:attacker.owner,options:opts.map(o=>o.id),kind:'pre'};
     const ab=ch&&ch.id!==undefined?opts.find(o=>o.id===ch.id):null;
     if(ab){fpay(g,Pa,A,cost(ab));markT(g,attacker.owner,attacker.unit,ab);{const dn=dicePre(g,attacker,defender,ab,A,D);nA+=dn;announce(g,`${A.name} usa «${ab.name}» (coste ${cost(ab)} de Fuerza): +${dn} dados a la tirada de ataque.`);}}}}
  for(const [side,UU,own] of [['atk',A,attacker.owner],['def',D,defender.owner]]){
    for(const ab of (UU.abilityImpl||[])){if(ab.status!=='auto'||!ab.impl||ab.impl.type!=='spend_force_dice')continue;
      const PP=g.players[own],mx=Math.min(ab.impl.max,PP.force.cur);if(mx<ab.impl.min)continue;
      const opts=[{id:'0',label:'No gastar Fuerza'}];for(let k=ab.impl.min;k<=mx;k++)opts.push({id:String(k),label:`Gastar ${k} de Fuerza (+${k} dado${k>1?'s':''})`});
      const c9=yield{type:'TARGET_CHOICE',player:own,kind:'choice',options:opts};const k=c9?+c9.id:0;
      if(k>=ab.impl.min&&k<=mx){PP.force.cur-=k;if(side==='atk')nA+=k;else nD+=k;announce(g,`${UU.name} («${ab.name}») gasta ${k} de Fuerza: +${k} dado${k>1?'s':''} a la tirada de ${side==='atk'?'ataque':'defensa'}.`);}}}
  let momLoss=false,strainR=0;const wasW0=D.wounded;
  { // Reactivas opcionales de otra Unidad aliada que añaden dados antes de tirar (247)
    const Pa=g.players[attacker.owner],tcx=g.chars[defender.char]||(defender.armored?null:undefined);if(!tcx&&defender.armored){/* sin posición de objetivo: no hay reactivas de dados aliadas */}else
    for(const U2 of Object.values(Pa.units)){if(U2.defeated)continue;
      const cst=ab=>ab.kind==='R'?(ab.force||0)+xcA(ab,U2):0;
      const dn=ab=>{const i=ab.impl;if(i.fixed_dice)return i.fixed_dice;return Object.values(Pa.units).filter(V=>!V.defeated&&V.id!==A.id&&(V.tags||[]).includes(i.count_tag)&&Object.values(g.chars).some(x=>x.owner===attacker.owner&&x.unit===V.id&&!x.defeated&&GeoB.inRange(x,tcx,i.range)&&GeoB.hasLOS(x,tcx,g.terrain||[]))).length;};
      const engAllyUnits=ab=>Object.values(Pa.units).filter(V=>!V.defeated&&!V.wounded&&(!ab.impl.other_units||V.id!==A.id)&&Object.values(g.chars).some(x=>x.owner===attacker.owner&&x.unit===V.id&&!x.defeated&&GeoB.engagedWith(x,tcx,g.terrain||[])));
      const opts=(U2.abilityImpl||[]).filter(ab=>(ab.kind==='R'||ab.kind==='U'||ab.kind==='I')&&ab.status==='auto'&&ab.impl&&ab.impl.type==='reactive'&&ab.impl.event==='ally_attack_dice'&&(U2.id===A.id||(!ab.impl.self_only&&(A.tags||[]).includes(ab.impl.ally_tag)))&&fok(g,Pa,U2,cst(ab))&&(ab.impl.repeat||!usedT(g,attacker.owner,U2.id,ab))&&dn(ab)>0&&(!ab.impl.contesting_uncontrolled||(g.objectives||[]).some(o=>o.active&&o.control!==attacker.owner&&contesting(g,o)[defender.owner].some(c=>c.id===defender.char)))&&(!ab.impl.lose_momentum||g.meter.ko)&&(!ab.impl.attack_kind||ab.impl.attack_kind===kind)&&(!ab.impl.engaged_allies||engAllyUnits(ab).length>0));
      if(!opts.length)continue;
      const ch=yield{type:'REACTION',player:attacker.owner,options:opts.map(o=>o.id),kind:'pre'};
      const ab=ch&&ch.id!==undefined?opts.find(o=>o.id===ch.id):null;if(!ab)continue;
      const n=dn(ab);fpay(g,Pa,U2,cst(ab));if(!ab.impl.repeat)markT(g,attacker.owner,U2.id,ab);nA+=n;if(ab.impl.engaged_allies&&ab.impl.ally_dmg>0){const eu=engAllyUnits(ab);let T9=eu[0];if(eu.length>1){const c9=yield{type:'TARGET_CHOICE',player:attacker.owner,kind:'unit',options:eu.map(e=>({id:'u:'+e.id,label:e.name}))};T9=eu.find(e=>'u:'+e.id===(c9&&c9.id))||eu[0];}announce(g,`${T9.name} sufre ${ab.impl.ally_dmg} de daño.`);applyDamage(g,attacker.owner,T9.id,ab.impl.ally_dmg);}if(ab.impl.lose_momentum)momLoss=true;if(ab.impl.strain_range)strainR=ab.impl.strain_range;announce(g,`${U2.name} usa «${ab.name}» (coste ${cst(ab)} de Fuerza): +${n} dados a la tirada de ataque.`);}}
  // 2026 Sabé «Staunch Bodyguard» (R F1): un Primary aliado es objetivo de un ataque enemigo, antes de tirar → un personaje de la Unidad puede Reposicionarse hacia él; si tras moverse algún personaje de la Unidad está a ≤2 del Primary, éste añade 2 dados a su tirada de defensa
  {const dcB=g.chars[defender.char],PB=g.players[defender.owner];
   if(dcB&&D.role==='Primary')for(const U2 of Object.values(PB.units)){if(U2.defeated)continue;
     const ab=(U2.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='staunch_bodyguard');if(!ab)continue;
     const cst2=(ab.force||0)+xcA(ab,U2);if(!fok(g,PB,U2,cst2)||usedT(g,defender.owner,U2.id,ab))continue;
     const mine=Object.values(g.chars).filter(x=>x.owner===defender.owner&&x.unit===U2.id&&!x.defeated&&x.placed!==false);if(!mine.length)continue;
     const chB=yield{type:'REACTION',player:defender.owner,options:[ab.id],kind:'ally_targeted'};if(!(chB&&chB.id===ab.id))continue;
     fpay(g,PB,U2,cst2);markT(g,defender.owner,U2.id,ab);announce(g,`${U2.name} usa la reactiva «${ab.name}» (coste ${cst2} de Fuerza): ${ab.text}`);
     yield{type:'PERSONAL',player:defender.owner,token:'REPOSITION',char:mine[0].id,chars:mine.map(x=>x.id),toward:{chars:[dcB.id]}};
     if(mine.some(m=>!m.defeated&&GeoB.inRange(m,dcB,2))){nD+=2;announce(g,`${U2.name}: ${D.name} añade 2 dados a su tirada de defensa.`);}}}
  let OW=null;if(g.owtf||owtfHas(A,'owtf_hate')){OW=yield* owtfPre(g,attacker,defender,kind,{A,D,as,nA,nD});nA=OW.nA;nD=OW.nD;}
  yield* allyReact(g,attacker,defender,'pre');
  g.atkTrace.push('roll');  // Paso 5: tirar
  let atk=rollAttack(r,nA),def=rollDefense(r,nD);for(const f of condDefFaces(g,defender.owner,D,defender.char,kind))def.push(f);for(const f of condAtkFaces(g,attacker.owner,A,attacker.char,kind,defender.char))atk.push(f);
  const critDmgPre=attacker.critDmgPrimary&&D.role==='Primary'?atk.filter(f=>f==='CRIT').length:0;
  if(attacker.combatAction&&owtfHas(A,'owtf_passion')){atk.push('CRIT');announce(g,`${A.name} («Passion»): se añade 1 resultado CRÍTICO a la tirada de ataque.`);}
  for(let k=0;k<preHits;k++)atk.push('HIT');
  // Ventaja «Vendetta» (DOC18): mientras alguna Unidad Veterana enemiga no esté Herida, al atacar a una Unidad no Veterana cambia un resultado de PERICIA de la tirada de ataque por FALLO
  if((A.advs||[]).includes('Vendetta')&&!D.vet&&Object.values(g.players[attacker.owner===0?1:0].units).some(V=>V.vet&&!V.defeated&&!V.wounded)){const ix=atk.indexOf('XP');if(ix>=0){atk[ix]='MISS';announce(g,`${A.name} («Vendetta»): un resultado de PERICIA de la tirada de ataque pasa a FALLO.`);}}
  // Estados Desarmado/Expuesto: retirar dados con pericia ANTES de modificar tiradas (§23)
  let disarmed=false,exposed=false;
  if(A.status.DISARM){atk=atk.filter(f=>f!=='XP');disarmed=true;}
  if(D.status.EXPOSE){def=def.filter(f=>f!=='XP');exposed=true;}
  g.rngState=r.s;g.log.push({t:'roll',atk:[...atk],def:[...def],ao:attacker.owner,dd:defender.owner,att:A.name,tgt:D.name,kind});
  // Paso 6: modificar tiradas (hook para capacidades/Fuerza): se cede petición; el cliente puede devolver {rerolls}
  let owPool=0;if(OW&&OW.strength){const kc=atk.filter(f=>f==='CRIT').length;atk=atk.filter(f=>f!=='CRIT');owPool=kc;announce(g,`Carta de Código «Through Passion, I Gain Strength»: se quitan ${kc} dado(s) con CRÍTICO; +${kc} de daño a la Reserva de Daño.`);}
  g.atkTrace.push('modify');
  const mod=yield{type:'MODIFY_ROLLS',player:attacker.owner,atk:[...atk],def:[...def],step:'6A'};
  if(mod&&mod.atk)atk=mod.atk;if(mod&&mod.def)def=mod.def;
  // Repeticiones de dados en el paso Modificar Tiradas (352: hasta N = objetivos Activos controlados por rivales; 77: 1 por Tag compartida con la Unidad)
  for(const side of ['atk','def']){
    if(side==='def'&&defender.armored)continue;
    const own=side==='atk'?attacker.owner:defender.owner,chId=side==='atk'?attacker.char:defender.char,Pw=g.players[own],cc=g.chars[chId],CU=g.players[own].units[cc.unit];
    for(const U2 of Object.values(Pw.units)){if(U2.defeated)continue;
      const cst=ab=>(ab.force||0)+xcA(ab,U2);
      const nmax=ab=>{const i=ab.impl;if(i.count==='opp_controlled_objectives')return (g.objectives||[]).filter(o=>o.active&&o.control===1-own).length;if(i.count==='shared_tags')return (CU.tags||[]).filter(t=>(U2.tags||[]).includes(t)).length;return 0;};
      const opts=(U2.abilityImpl||[]).filter(ab=>ab.kind==='R'&&ab.status==='auto'&&ab.impl&&ab.impl.type==='modify_reroll'&&(ab.impl.side==='any'||ab.impl.side===side)&&(!ab.impl.self_unit||U2.id===CU.id)&&fok(g,Pw,U2,cst(ab))&&!usedT(g,own,U2.id,ab)&&nmax(ab)>0&&(side==='atk'?atk:def).length>0);
      if(!opts.length)continue;
      const ch=yield{type:'REACTION',player:own,options:opts.map(o=>o.id),kind:'modify'};
      const ab=ch&&ch.id!==undefined?opts.find(o=>o.id===ch.id):null;if(!ab)continue;
      fpay(g,Pw,U2,cst(ab));markT(g,own,U2.id,ab);announce(g,`${U2.name} usa «${ab.name}» (coste ${cst(ab)} de Fuerza): puede repetir hasta ${nmax(ab)} dado(s) de la tirada de ${side==='atk'?'ataque':'defensa'}.`);
      const arr=side==='atk'?atk:def;const done=new Set();
      for(let k=0;k<nmax(ab);k++){
        const o2=[{id:'stop',label:'No repetir más dados'}];arr.forEach((f,i)=>{if(!done.has(i))o2.push({id:'d'+i,label:`Repetir el dado ${i+1} (${f})`});});
        if(o2.length<2)break;
        const c=yield{type:'TARGET_CHOICE',player:own,kind:'choice',options:o2};
        if(!c||c.id==='stop'||!/^d\d+$/.test(c.id))break;
        const i=+c.id.slice(1);done.add(i);const rr=rngOf(g);const rer=side==='atk'?rollAttack(rr,1):rollDefense(rr,1);g.rngState=rr.s;announce(g,`El dado ${i+1} (${arr[i]}) se repite: ${rer[0]}.`);arr[i]=rer[0];}
    }
  }
  if(attacker.combatAction||true)atk=yield* owtfMalice(g,attacker,defender,atk,rngOf,rr=>{g.rngState=rr.s;});
  // 217 (Cody «Bring It Down!»): innata. Un personaje Clone Trooper Secundario aliado con Resguardo a alcance N que hace un ataque puede repetir hasta 2 resultados MISS
  {const own=attacker.owner,PA=g.players[own],AU=PA.units[attacker.unit],ac0=g.chars[attacker.char];
   for(const U2 of Object.values(PA.units)){if(U2.defeated||!ac0)continue;
     const ab=(U2.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='reroll_faces');if(!ab)continue;const i=ab.impl;const fcs=i.faces||[i.face];
     if(i.attack_kind&&i.attack_kind!==kind)continue;if(i.tags&&!i.tags.every(t=>(AU.tags||[]).includes(t)))continue;if(i.tags_any&&!i.tags_any.some(t=>(AU.tags||[]).includes(t)))continue;if(i.need_focus&&!((AU.cover||0)>0))continue;if(i.combat_action&&attacker.fixedAtk!=null)continue;if(i.role&&AU.role!==i.role)continue;
     if(i.cond&&!condOk(g,own,AU,attacker.char,i.cond,false))continue;
     if(i.self){if(U2.id!==attacker.unit)continue;}else if(i.range!=null&&!Object.values(g.chars).some(x=>x.owner===own&&x.unit===U2.id&&!x.defeated&&GeoB.inRange(x,ac0,i.range)))continue;
     if(i.target_range!=null){const dcT=g.chars[defender.char];if(!dcT||!GeoB.inRange(ac0,dcT,i.target_range))continue;} // 2026 B2 «Close Range Annihilation»: enemigo a Alcance N
     if(!atk.some(f=>fcs.includes(f)))continue;
     const cst1=ab.kind==='R'?(ab.force||0)+xcA(ab,U2):0;if(ab.kind==='R'&&(!fok(g,PA,U2,cst1)||usedT(g,own,U2.id,ab)))continue;
     const ch=yield{type:'REACTION',player:own,options:[ab.id],kind:'modify'};if(!(ch&&ch.id===ab.id))continue;
     if(ab.kind==='R'){fpay(g,PA,U2,cst1);markT(g,own,U2.id,ab);}
     announce(g,`${U2.name} («${ab.name}»): ${AU.name} puede repetir hasta ${i.count} resultado(s) ${fcs.join(' o ')} de su tirada de ataque.`);
     const done=new Set();
     for(let k=0;k<i.count;k++){const o2=[{id:'stop',label:'No repetir más dados'}];atk.forEach((f,j)=>{if(fcs.includes(f)&&!done.has(j))o2.push({id:'d'+j,label:`Repetir el dado ${j+1} (${f})`});});
       if(o2.length<2)break;const c=yield{type:'TARGET_CHOICE',player:own,kind:'choice',options:o2};
       if(!c||c.id==='stop'||!/^d\d+$/.test(c.id))break;const j=+c.id.slice(1);done.add(j);const rr=rngOf(g);const rer=rollAttack(rr,1);g.rngState=rr.s;announce(g,`El dado ${j+1} (${atk[j]}) se repite: ${rer[0]}.`);atk[j]=rer[0];}}}
  // 126 (Gideon Hask) / 521 (Hunter): un personaje aliado (tags/rol) puede cambiar un resultado a otro; con range, solo si su objetivo está a Alcance N de un personaje de la Unidad
  {const own=attacker.owner,PA=g.players[own],AU=PA.units[attacker.unit],tc0=g.chars[defender.char];
   for(const U2 of Object.values(PA.units)){if(U2.defeated||!tc0)continue;
    for(const ab of (U2.abilityImpl||[]).filter(x=>x.status==='auto'&&x.impl&&x.impl.type==='change_face')){const i=ab.impl;
     if(i.tags&&!i.tags.every(t=>(AU.tags||[]).includes(t)))continue;if(i.role&&AU.role!==i.role)continue;
     if(i.range!=null&&!Object.values(g.chars).some(x=>x.owner===own&&x.unit===U2.id&&!x.defeated&&GeoB.inRange(x,tc0,i.range)))continue;
     const j=atk.indexOf(i.from);if(j<0)continue;
     let tos=[].concat(i.to);if(i.alt&&(AU.tags||[]).includes(i.alt.tag))tos=[].concat(i.alt.to);
     const ch=yield{type:'REACTION',player:own,options:[ab.id],kind:'modify'};if(!(ch&&ch.id===ab.id))continue;
     let to=tos[0];if(tos.length>1){const c2=yield{type:'TARGET_CHOICE',player:own,kind:'choice',options:tos.map(f=>({id:f,label:'Cambiar a '+f}))};to=tos.includes(c2&&c2.id)?c2.id:tos[0];}
     announce(g,`${U2.name} («${ab.name}»): un resultado ${i.from} de la tirada de ataque de ${AU.name} cambia a ${to}.`);atk[j]=to;}}}
  // 93 (Shaak Ti): ataque CaC en una acción de combate, en Modificar Dados: si la tirada de defensa contiene un resultado XP, un resultado BLOCK pasa a MISS
  if(kind==='melee'&&attacker.fixedAtk==null&&!A.defeated){const ab=(A.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='def_miss_to_block');
    if(ab&&def.includes('XP')&&def.includes('BLOCK')){const ch=yield{type:'REACTION',player:attacker.owner,options:[ab.id],kind:'modify'};
      if(ch&&ch.id===ab.id){const j=def.indexOf('BLOCK');def[j]='MISS';announce(g,`${A.name} («${ab.name}»): un resultado BLOCK de la tirada de defensa cambia a MISS.`);}}}
  // 2026 Kit Fisto «Create Opening» (R): al atacar un personaje de la Unidad, en Modificar Dados, un resultado de la tirada de defensa pasa a MISS
  if(attacker.fixedAtk==null&&!A.defeated){const ab=(A.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='def_to_miss');const cst0=ab?(ab.force||0)+xcA(ab,A):0;
    if(ab&&def.some(f=>f!=='MISS')&&fok(g,g.players[attacker.owner],A,cst0)&&!usedT(g,attacker.owner,A.id,ab)){const ch=yield{type:'REACTION',player:attacker.owner,options:[ab.id],kind:'modify'};
      if(ch&&ch.id===ab.id){fpay(g,g.players[attacker.owner],A,cst0);markT(g,attacker.owner,A.id,ab);
        const o2=[];def.forEach((f,j)=>{if(f!=='MISS')o2.push({id:'d'+j,label:`Cambiar el dado ${j+1} (${f}) a MISS`});});
        const c=yield{type:'TARGET_CHOICE',player:attacker.owner,kind:'choice',options:o2};const j=c&&/^d\d+$/.test(c.id)?+c.id.slice(1):+o2[0].id.slice(1);
        announce(g,`${A.name} («${ab.name}»): el resultado ${def[j]} de la tirada de defensa cambia a MISS.`);def[j]='MISS';}}}
  // 520 (Clone Sergeant Hunter): al defender, el personaje puede repetir hasta N resultados de defensa (todos si la Unidad tiene EXPOSE)
  {const own=defender.owner,DU=g.players[own].units[defender.unit];
   const ab=(DU.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='reroll_def');
   if(ab&&def.includes(ab.impl.face)){const i=ab.impl,all=i.all_if_status&&DU.status[i.all_if_status],cnt=all?99:i.count;
     const ch=yield{type:'REACTION',player:own,options:[ab.id],kind:'modify'};
     if(ch&&ch.id===ab.id){announce(g,`${DU.name} («${ab.name}»): puede repetir ${all?'todos sus':'hasta '+i.count} resultado(s) ${i.face} de su tirada de defensa.`);const done=new Set();
       for(let k=0;k<cnt;k++){const o2=[{id:'stop',label:'No repetir más dados'}];def.forEach((f,j)=>{if(f===i.face&&!done.has(j))o2.push({id:'d'+j,label:`Repetir el dado ${j+1} (${f})`});});
         if(o2.length<2)break;const c=yield{type:'TARGET_CHOICE',player:own,kind:'choice',options:o2};
         if(!c||c.id==='stop'||!/^d\d+$/.test(c.id))break;const j=+c.id.slice(1);done.add(j);const rr=rngOf(g);const rer=rollDefense(rr,1);g.rngState=rr.s;announce(g,`El dado ${j+1} (${def[j]}) se repite: ${rer[0]}.`);def[j]=rer[0];}}}}
  // 474 (Dooku): al ser objetivo de un ataque, la Unidad puede gastar 1-3 de Fuerza; por cada una, un resultado HIT de la tirada de ataque cambia a MISS
  {const own=defender.owner,PD=g.players[own],DU=PD.units[defender.unit];
   const ab=(DU.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='force_hit_to_miss');
   const XW=ab?xcA(ab,DU):0,nh=atk.filter(f=>f==='HIT').length,mx=ab?Math.min(ab.impl.max,PD.force.cur-XW,nh):0; // +1 Fuerza por cada ficha de Herida/Lesión (coste adicional de activas/reactivas)
   if(mx>0){const ch=yield{type:'REACTION',player:own,options:[ab.id],kind:'modify'};
     if(ch&&ch.id===ab.id){let n=1;if(mx>1){const c2=yield{type:'TARGET_CHOICE',player:own,kind:'choice',options:Array.from({length:mx},(_,k)=>({id:'f'+(k+1),label:`Gastar ${k+1} de Fuerza`}))};n=Math.min(mx,Math.max(1,+(String(c2&&c2.id).slice(1))||1));}
       PD.force.cur-=n+XW;let m=0;for(let j=0;j<atk.length&&m<n;j++)if(atk[j]==='HIT'){atk[j]='MISS';m++;}
       announce(g,`${DU.name} («${ab.name}»): gasta ${n} de Fuerza y ${m} resultado(s) HIT de la tirada de ataque cambian a MISS.`);if(XW)announce(g,`${DU.name}: gasta ${XW} de Fuerza adicional por fichas de Herida/Lesión.`);}}}
  // 28 (Baylan Skoll, innata «One Must Destroy in Order to Create»): en el paso Modificar Tiradas, un personaje de una Unidad aliada puede retirar
  // una o más fichas de Resguardo de su Unidad; si lo hace, añade 1 resultado de pericia en ataque (XP) a la tirada de ataque por cada ficha retirada.
  {const PA=g.players[attacker.owner],AU=PA.units[attacker.unit];
   if(AU&&AU.cover>0&&!attacker.coverXpUsed){
    const fo=Object.values(PA.units).find(U2=>!U2.defeated&&(U2.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&(ab.impl.type==='multi'?ab.impl.parts:[ab.impl]).some(q=>q.type==='cover_to_xp')));
    if(fo){const ab0=fo.abilityImpl.find(ab=>ab.impl&&(ab.impl.type==='multi'?ab.impl.parts:[ab.impl]).some(q=>q.type==='cover_to_xp'));
      const ch2=yield{type:'REACTION',player:attacker.owner,options:[ab0.id],kind:'modify'};
      if(ch2&&ch2.id===ab0.id){attacker.coverXpUsed=true;let n=1;
        if(AU.cover>1){const c3=yield{type:'TARGET_CHOICE',player:attacker.owner,kind:'choice',options:Array.from({length:AU.cover},(_,k)=>({id:'c'+(k+1),label:`Retirar ${k+1} ficha${k?'s':''} de Resguardo (+${k+1} XP)`}))};n=Math.min(AU.cover,Math.max(1,+(String(c3&&c3.id).slice(1))||1));}
        AU.cover-=n;for(let k=0;k<n;k++)atk.push('XP');
        announce(g,`${fo.name} («${ab0.name}»): ${AU.name} retira ${n} ficha${n>1?'s':''} de Resguardo y añade ${n} resultado${n>1?'s':''} de pericia en ataque (XP) a la tirada de ataque.`);}}}}
  // Táctica de Batalla «Vuelve su fuerza contra ellos» (A): primer ataque Galactic Empire contra un objetivo que disputa un objetivo Activo
  if(g.btBuff&&g.btBuff.kind==='xp_swap'&&g.btBuff.active&&!g.btBuff.used&&g.btBuff.owner===attacker.owner&&(A.tags||[]).includes('Galactic Empire')){
    const T0=g.chars[defender.char];const dx=def.filter(f=>f==='XP').length;
    if(T0&&(g.objectives||[]).some(ob=>ob.active&&contesting(g,ob)[defender.owner].some(c=>c.id===T0.id))){g.btBuff.used=true;
      if(dx>0){const chx=yield{type:'REACTION',player:attacker.owner,options:['bt_xp_buff'],kind:'modify'};
        if(chx&&chx.id==='bt_xp_buff'){for(let i=0;i<dx;i++)atk.push('XP');g.btBuff.strain=true;announce(g,`«Vuelve su fuerza contra ellos»: se añaden ${dx} resultado(s) XP a la tirada de ataque (uno por cada XP de la defensa).`);}}}}
  g.atkTrace.push('expertise');  // Tablas de pericia
  const atkXP=atk.filter(f=>f==='XP').length,defXP=def.filter(f=>f==='XP').length;
  const dmgPool={n:critDmgPre+(typeof owPool==='number'?owPool:0)};const post=[];
  // Entradas de tabla (libro p.14): «CRIT»/«HIT» añaden resultados al ataque, «BLOCK» a la defensa, «Dn» daño (sólo ataque),
  // «X>Y» modifica un dado (elige uno que muestre X y lo cambia a Y: la tabla de ataque modifica la tirada de DEFENSA; la de defensa, la de ATAQUE),
  // y cualquier otro icono es un efecto que se aplica después de resolver el ataque.
  const modDie=(roll0,tk,whoName)=>{const m=/^([A-Z]+)>([A-Z]+)$/.exec(tk);if(!m)return false;const roll=m[1]==='BLOCK'?def:(m[1]==='CRIT'||m[1]==='HIT')?atk:roll0;const i=roll.indexOf(m[1]);
    if(i<0){announce(g,`${whoName}: no hay ningún dado ${m[1]} que cambiar a ${m[2]}.`);return true;}
    roll[i]=m[2];announce(g,`${whoName}: su tabla de pericia cambia un resultado ${m[1]} a ${m[2]}.`);return true;};
  const atkEff=[],defEff=[];let defDmg=0;
  // 344 (Paploo, «What Does This Do?»): ataque CaC contra un objetivo con EXPOSE o PIN: puede usar la TABLA DE PERICIA CaC (Expertise Chart) del objetivo en lugar de la suya durante ese ataque (el árbol de combate NO cambia)
  let atkTable=as.table;
  if(kind==='melee'&&D.stance&&D.stance.melee&&D.stance.melee.table&&(D.status.EXPOSE||D.status.PIN)){
    const ab=(A.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='use_target_chart');
    if(ab){const ch=yield{type:'REACTION',player:attacker.owner,options:[ab.id],kind:'modify'};
      if(ch&&ch.id===ab.id){atkTable=D.stance.melee.table;announce(g,`${A.name} («${ab.name}»): usa la Tabla de Pericia CaC de ${D.name} en lugar de la suya.`);}}}
  for(const t of lookupTable(atkTable,atkXP)){
    if(t==='CRIT'||t==='HIT')atk.push(t);
    else if(/^D\d+$/.test(t))dmgPool.n+=+t.slice(1);
    else if(modDie(def,t,A.name)){}
    else{post.push({side:'atk',token:t});for(const e of parseOption(t))atkEff.push(e);}}
  for(const t of lookupTable(ds.defTable||(defender.stance.defense&&defender.stance.defense.table),defXP)){
    if(t==='BLOCK')def.push('BLOCK');else if(/^D\d+$/.test(t)){defDmg+=+t.slice(1);}
    else if(modDie(atk,t,D.name)){}
    else{post.push({side:'def',token:t});for(const e of parseOption(t))defEff.push(e);}}
  g.atkTrace.push('blocks');  // Paso 7: bloqueos anulan impactos (no críticos)
  const blocks=def.filter(f=>f==='BLOCK').length;
  let hits=atk.filter(f=>f==='HIT').length;const crits=atk.filter(f=>f==='CRIT').length;
  hits=Math.max(0,hits-blocks);let successes=crits+hits;
  const fails=atk.filter(f=>f==='MISS').length;   // «resultados de fallo (D) en la tirada de ataque» (glifo verificado en las cartas: Riposte/Deflect/…)
  const result={atk,def,blocks,fails,crits,hits,successes,chosen:[],dmg:0,post,effects:[]};
  // Frases 1336/1339: «Tras determinar los resultados» (paso 7) la Unidad pierde Desarmado/Expuesto: antes de elegir opciones (paso 8) y de aplicar efectos del paso 10
  if(disarmed)delete A.status.DISARM;if(exposed)delete D.status.EXPOSE;
  g.atkTrace.push('tree');  // Paso 8: árbol de combate
  let tree=attacker.stance.tree;
  if(successes>0&&tree){
    let cur=null,left=successes;const used=new Set();
    while(left>0){
      let opts=cur===null?tree.start.filter(x=>!used.has(x)):treeNeighbors(tree,cur).filter(x=>!used.has(x));
      if(opts.length===0){announce(g,'El árbol no tiene salida: los éxitos restantes se pierden.');break;}
      const pick=yield{type:'TREE_OPTION',player:attacker.owner,options:opts.map(id=>({id,effects:parseOption(tree.nodes[id][2])})),remaining:left,canStop:true};
      if(pick&&pick.id==='stop'){announce(g,`${A.name} deja de avanzar por el árbol: renuncia a ${left} éxito${left>1?'s':''}.`);break;}
      const id=pick&&pick.id!==undefined?pick.id:opts[0];if(!opts.includes(id))throw new Error('Opción de árbol ilegal');
      used.add(id);cur=id;left--;result.chosen.push(id);
      if(defender.armored){(g.le?leCover:coverBox)(g,parseOption(tree.nodes[id][2]));continue;}
      for(const e of parseOption(tree.nodes[id][2])){
        if(/^D\d+$/.test(e))dmgPool.n+=+e.slice(1);else result.effects.push({token:e,directed:DIRECTED.has(e)});}
    }
  }
  if(!defender.armored)for(const e of atkEff)result.effects.push({token:e,directed:DIRECTED.has(e),fromTable:true});
  if(A.nextAtkBonus&&(A.nextAtkBonus.kind==='any'||A.nextAtkBonus.kind===kind)){const nb=A.nextAtkBonus;A.nextAtkBonus=null;dmgPool.n+=nb.n;announce(g,`${A.name}: tras modificar todas las tiradas, añade ${nb.n} de daño a la reserva.`);}
  // Libro p.35 (784/785): si la Unidad ya tiene la condición, sufre 1 de daño en su lugar; si ocurre al resolver Opciones del árbol, ese daño se añade a la Reserva de Daño
  {result.stTree={...D.status};result.wTree=!!D.wounded;const have=new Set(Object.keys(D.status||{}));
   for(const e of result.effects){if(!e.directed||!STATUS[e.token]||e.fromTable)continue;if(isImmune(g,defender.owner,D,e.token))continue;
     if(have.has(e.token)&&!D.wounded){dmgPool.n++;e.dup=true;announce(g,`${D.name} ya tiene ${STATUS[e.token]}: sufre 1 de daño en su lugar (se añade a la Reserva de Daño).`);}else have.add(e.token);}}
  g.atkTrace.push('damage');  // Paso 9: aplicar daño de la reserva (Protección/Tenaz se aplican por capacidades en módulo aparte)
  if(condKw(g,defender.owner,D,defender.char,'Protection')&&dmgPool.n>0&&!(kind==='melee'&&hasPart(A,'ignore_protection'))){dmgPool.n--;announce(g,`${D.name} (Protección) retira 1 daño de la reserva.`);}
  // 389 (Ahsoka Jedi No More): cuando un personaje fuera a sufrir daño de un ataque CaC, la Unidad puede (2 Fuerza) sufrir la mitad (redondeada hacia arriba) y el atacante el resto
  if(kind==='melee'&&dmgPool.n>0&&!D.defeated){const Pd=g.players[defender.owner];
    const ab=(D.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='split_damage'&&fok(g,Pd,D,(x.force||0)+xcA(x,D))&&!usedT(g,defender.owner,D.id,x));
    if(ab){const chS=yield{type:'REACTION',player:defender.owner,options:[ab.id],kind:'targeted'};
      if(chS&&chS.id===ab.id){const cs=(ab.force||0)+xcA(ab,D);fpay(g,Pd,D,cs);markT(g,defender.owner,D.id,ab);
        const half=Math.ceil(dmgPool.n/2),rem=dmgPool.n-half;dmgPool.n=half;
        announce(g,`${D.name} usa «${ab.name}» (coste ${cs} de Fuerza): sufre ${half} de daño y ${A.name} sufre los ${rem} restantes.`);
        if(rem>0)applyDamage(g,attacker.owner,attacker.unit,rem);}}}
  result.dmg=dmgPool.n;if(kind==='melee'&&dmgPool.n>0)jailMeleeDamage(g,attacker,defender,dmgPool.n);applyDamage(g,defender.owner,defender.unit,dmgPool.n);
  // Efectos dirigidos de estado
  for(const e of result.effects)if(e.directed&&STATUS[e.token]&&!e.dup)yield* condGain(g,defender.owner,defender.unit,e.token);
  // Efectos dirigidos de Desplazamiento (§19): el defensor puede ser empujado alcance 1 alejándose; luego el atacante puede ser atraído hacia él (alcance 1).
  const dc=g.chars&&g.chars[defender.char],ac=g.chars&&g.chars[attacker.char];
  let tenazUsed=false;
  for(const e of result.effects.filter(e=>e.token==='DISPLACE')){
    if(!dc||!ac)continue;
    if(condImmune(g,defender.owner,D,defender.char,'DISPLACE')){announce(g,`${D.name} es inmune a Desplazamiento.`);continue;}
    if(!e.fromTable&&condKw(g,defender.owner,D,defender.char,'Steadfast')&&!tenazUsed){tenazUsed=true;announce(g,`${D.name} (Tenaz) no es movido por el primer desplazamiento.`);continue;}
    const c1=yield{type:'DISPLACE_CHOICE',player:attacker.owner,step:'push'};
    if(c1&&c1.yes){const o1=pushDirOpts(g,dc,ac,1,'away'),d1=o1.length>1?yield{type:'DISPLACE_DIR',player:attacker.owner,step:'push',degs:o1}:null;pushChar(g,dc,ac,1,'away',d1&&d1.deg||0);announce(g,`${D.name} es empujado.`);
      const c2=yield{type:'DISPLACE_CHOICE',player:attacker.owner,step:'pull'};
      if(c2&&c2.yes){const o2=pushDirOpts(g,ac,dc,1,'toward'),d2=o2.length>1?yield{type:'DISPLACE_DIR',player:attacker.owner,step:'pull',degs:o2}:null;pushChar(g,ac,dc,1,'toward',d2&&d2.deg||0);announce(g,`${A.name} es atraído hacia ${D.name}.`);}}
  }
  // Efectos personales (después de dirigidos y daño): movimiento/curación/activa; el jugador atacante decide cada uno
  for(const e of result.effects.filter(e=>PERSONAL.has(e.token))){
    // 271 (Crosshair): cada vez que fuera a resolver un HEAL, puede en su lugar quitar una condición de una Unidad aliada Enzarzada con el personaje defensor
    if(e.token==='HEAL'&&relaxOn&&!A.defeated){const dc2=g.chars[defender.char];
      const ol=[];if(dc2)for(const UA of Object.values(g.players[attacker.owner].units)){if(UA.defeated||!Object.keys(UA.status).length)continue;
        if(Object.values(g.chars).some(c=>c.owner===attacker.owner&&c.unit===UA.id&&!c.defeated&&GeoB.engagedWith(c,dc2,g.terrain||[])))for(const st of Object.keys(UA.status))ol.push({id:'c:'+UA.id+':'+st,label:`Quitar ${STATUS[st]||st} a ${UA.name}`});}
      if(ol.length){const c9=yield{type:'TARGET_CHOICE',player:attacker.owner,kind:'choice',options:[{id:'heal',label:'Resolver el HEAL normal'},...ol]};
        const m9=c9&&/^c:(.+):(\w+)$/.exec(c9.id||'');
        if(m9&&g.players[attacker.owner].units[m9[1]]&&g.players[attacker.owner].units[m9[1]].status[m9[2]]){delete g.players[attacker.owner].units[m9[1]].status[m9[2]];announce(g,`${A.name} («Crosshair»): en lugar de curar, quita ${m9[2]} a ${g.players[attacker.owner].units[m9[1]].name}.`);continue;}}}
    yield{type:'PERSONAL',player:attacker.owner,token:e.token,char:attacker.char,...(e.token==='HEAL'&&attacker.healRange?{healRange:attacker.healRange}:{})};}
  if(defDmg>0&&!A.defeated){announce(g,`${D.name}: su tabla de pericia inflige ${defDmg} de daño a ${A.name}.`);applyDamage(g,attacker.owner,attacker.unit,defDmg);}
  if(g.le&&g.le.pendingAnger){const LU=g.players[1].units[g.le.legend.id];if(LU){const extra=(D.defeated&&defender.owner===1)?1:0;LU.anger=(LU.anger||0)+g.le.pendingAnger+extra;announce(g,`«I Promise I Won't Fail Again»: ${LU.name} gana ${g.le.pendingAnger+extra} Anger.`);}g.le.pendingAnger=0;}
  if(sfObj&&g.players[1].force.cur>=1&&contesting(g,sfObj)[0].length===0&&sfObj.control===0){g.players[1].force.cur-=1;sfObj.control=null;announce(g,`«Suppressing Fire»: ningún enemigo disputa ${sfObj.id}; la Legend gasta 1 de Fuerza y retira la ficha de Control del cadre.`);}
  if(g.le&&defender.owner===1&&!wasWounded0&&D.wounded&&attacker.char){const LH=g.players[1].units[g.le.legend.id];
    if(LH&&LH.id!==D.id&&!LH.defeated&&(LH.abilityImpl||[]).some(x=>x.id==='le:hero')&&g.le.heroUsed!==g.le.round){
      const mine=Object.values(g.chars).filter(x=>x.owner===1&&x.unit===LH.id&&!x.defeated);
      if(mine.length){g.le.heroUsed=g.le.round;announce(g,`«Hero of the Republic»: ${D.name} ha quedado Herida; un personaje de ${LH.name} puede Avanzar hacia el atacante (una vez por Turno).`);
        yield{type:'PERSONAL',player:1,token:'ADVANCE',char:mine[0].id,chars:mine.map(c=>c.id),toward:{chars:[attacker.char]}};}}}
  g.atkTrace.push('after');  // Efectos de la tabla de pericia en DEFENSA (después de resolver el ataque): los dirigidos afectan al atacante, los personales al defensor
  for(const e of defEff){
    if(DIRECTED.has(e)){if(STATUS[e]&&!A.defeated)yield* condGain(g,attacker.owner,attacker.unit,e);}
    else if(PERSONAL.has(e)&&!D.defeated&&g.chars&&g.chars[defender.char]&&!g.chars[defender.char].defeated)yield{type:'PERSONAL',player:defender.owner,token:e,char:defender.char};}
  // regla 857: si un jugador ataca, el atacante resuelve todos sus efectos, luego el defensor
  yield* woundReact(g,attacker,defender,wasWounded0,kind);
  yield* allyWoundsReact(g,attacker,defender,wasWounded0);
  yield* enemyWoundedReact(g,attacker,defender,wasWounded0);
  yield* woundedByReact(g,attacker,defender,wasWounded0,kind);
  yield* allyWoundedByReact(g,attacker,defender,wasWounded0,kind);
  yield* selfWoundedReact(g,attacker,defender,wasWounded0);
  yield* allyBecameWoundedReact(g,attacker,defender,wasWounded0);
  yield* goodbyeReact(g,attacker,defender,wasWounded0);
  // 298 (Mother Talzin, Life Drain): tras el ataque de un personaje Dathomirian aliado, si el defensor sufrió DAÑO, ese personaje puede curar
  if(result.dmg>0&&!A.defeated&&(A.tags||[]).includes('Dathomirian')){const Pa=g.players[attacker.owner];
    for(const U2 of Object.values(Pa.units)){if(U2.defeated||A.defeated)continue;
      const ab=(U2.abilityImpl||[]).find(x=>x.kind==='R'&&x.status==='auto'&&x.impl&&x.impl.type==='life_drain');if(!ab)continue;
      const cst=(ab.force?+ab.force:0)+xcA(ab,U2);if(!fok(g,Pa,U2,cst))continue;
      if(!(A.damage>0&&!A.wounded)&&!Object.keys(A.status).length)continue;
      const ch=yield{type:'REACTION',player:attacker.owner,options:[ab.id],kind:'ally_post'};if(!(ch&&ch.id===ab.id))continue;
      fpay(g,Pa,U2,cst);announce(g,`${U2.name} («${ab.name}»): ${A.name} puede curar.`);
      const am=Object.values(g.chars).filter(c=>c.owner===attacker.owner&&c.unit===A.id&&!c.defeated);
      yield{type:'PERSONAL',player:attacker.owner,token:'HEAL',char:attacker.char,chars:am.map(c=>c.id)};}}
  if(strainR){const tcx2=g.chars[defender.char];for(const U3 of Object.values(g.players[attacker.owner].units)){if(U3.defeated||U3.id===A.id)continue;
    if(Object.values(g.chars).some(x=>x.owner===attacker.owner&&x.unit===U3.id&&!x.defeated&&GeoB.inRange(x,tcx2,strainR))){announce(g,`${U3.name} recibe ${STATUS.STRAIN} («Scoundrel»).`);giveStatus(g,attacker.owner,U3.id,'STRAIN');}}}
  if(momLoss&&!(D.wounded&&!wasW0)){removeMomentum(g.meter,attacker.owner,g.log);announce(g,`El defensor no quedó Herido: el jugador ${attacker.owner+1} pierde un Momentum.`);}
  if(attacker.exposeIfBlocks&&result.fails>=attacker.exposeIfBlocks&&!A.defeated){announce(g,`${A.name}: la tirada contiene ${result.fails} resultados de FALLO; la Unidad gana EXPOSE.`);giveStatus(g,attacker.owner,A.id,'EXPOSE');}
  if(attacker.exposeIfBlock&&result.fails>0){announce(g,`${A.name}: la tirada contiene resultados de FALLO; la Unidad gana EXPOSE tras resolverse el ataque.`);giveStatus(g,attacker.owner,A.id,'EXPOSE');}
  if(ploDash&&!A.defeated){const mine=Object.values(g.chars).filter(x=>x.owner===defender.owner&&x.unit===ploDash.unit&&!x.defeated),ac0=g.chars[attacker.char];
    if(mine.length&&ac0&&!ac0.defeated){announce(g,`${g.players[defender.owner].units[ploDash.unit].name}: un personaje puede hacer DASH hacia el atacante.`);
      yield{type:'PERSONAL',player:defender.owner,token:'DASH',char:mine[0].id,chars:mine.map(c=>c.id),toward:{chars:[ac0.id]}};}}
  if(OW||g.owtf||true)yield* owtfPost(g,attacker,defender,OW,{result,atk,def:result.def||def,applyDamage,GeoB});
  yield* allyReact(g,attacker,defender,'post');
  if(!attacker.fixedReactGuard)yield* allyTargetedReact(g,attacker,defender,kind,result);
  yield* coverHealReact(g,attacker,defender);
  if(blockHeal>0&&result.fails>0&&!D.defeated){announce(g,`La tirada de ataque contiene resultados de FALLO: un personaje de ${D.name} puede curar ${blockHeal} y hacer JUMP.`);
    const dm=Object.values(g.chars).filter(c=>c.owner===defender.owner&&c.unit===defender.unit&&!c.defeated);
    for(let h=0;h<blockHeal&&dm.length;h++){if(!(D.damage>0&&!D.wounded)&&!Object.keys(D.status).length)break;yield{type:'PERSONAL',player:defender.owner,token:'HEAL',char:dm[0].id,chars:dm.map(x=>x.id)};}
    const dm2=Object.values(g.chars).filter(c=>c.owner===defender.owner&&c.unit===defender.unit&&!c.defeated);if(dm2.length)yield{type:'PERSONAL',player:defender.owner,token:'JUMP',char:dm2[0].id,chars:dm2.map(x=>x.id)};}
  if(blockDmg>0&&result.fails>0&&!A.defeated){announce(g,`La tirada de ataque contiene resultados de FALLO: ${A.name} sufre ${blockDmg} de daño.`);applyDamage(g,attacker.owner,attacker.unit,blockDmg);}
  // Regla 1397 (Orden de efectos): si un jugador ataca, el ATACANTE resuelve primero todos sus efectos y luego el defensor los suyos → las reactivas del atacante van antes que las del defensor.
  // Reactivas del atacante «Cuando un personaje de esta Unidad hace un ataque, después de resolver el efecto…» (after_own_attack)
  {const Pa=g.players[attacker.owner];const cost=ab=>(ab.force||0)+xcA(ab,A);
   const opts=A.defeated?[]:(A.abilityImpl||[]).filter(ab=>ab.kind==='R'&&ab.status!=='todo'&&ab.impl&&ab.impl.type==='reactive'&&ab.impl.event==='after_own_attack'&&(!ab.impl.attack||ab.impl.attack===kind)&&fok(g,Pa,A,cost(ab))&&!usedT(g,attacker.owner,attacker.unit,ab));
   if(opts.length){const ch=yield{type:'REACTION',player:attacker.owner,options:opts.map(o=>o.id),kind:'after_own'};
     const ab=ch&&ch.id!==undefined?opts.find(o=>o.id===ch.id):null;
     if(ab){fpay(g,Pa,A,cost(ab));markT(g,attacker.owner,attacker.unit,ab);announce(g,`${A.name} usa la reactiva «${ab.name}» (coste ${cost(ab)} de Fuerza): ${ab.text}`);
       for(const op of ab.impl.ops){if(op.op==='personal')yield{type:'PERSONAL',player:attacker.owner,token:op.token,char:attacker.char};
         if(op.op==='damage_engaged_others'){const ac3=g.chars[attacker.char];if(ac3&&!ac3.defeated){const hit=new Set();
           for(const o of Object.values(g.chars)){if(o.owner===attacker.owner||o.defeated)continue;if(o.owner===defender.owner&&o.unit===defender.unit)continue;if(GeoB.engagedWith(ac3,o,g.terrain||[]))hit.add(o.owner+'|'+o.unit);}
           for(const k of hit){const [ow,u]=k.split('|');announce(g,`${g.players[+ow].units[u].name} sufre ${op.n} de daño.`);applyDamage(g,+ow,u,op.n);}}}}}}}
  // Reactivas del defensor (Contraataque/Desvío): «Después de que se resuelva un ataque dirigido a un personaje de esta Unidad…» (coste de Fuerza + 1 por Herida y Lesión)
  {const Dn=g.players[defender.owner].units[defender.unit];const Pd=g.players[defender.owner];
   const opts=Dn.defeated?[]:(Dn.abilityImpl||[]).filter(ab=>ab.status!=='todo'&&ab.impl&&ab.impl.type==='reactive'&&ab.impl.event==='after_attack_resolved'&&ab.impl.as==='defender'&&(ab.impl.attack===kind||ab.impl.attack==='any')&&(!ab.impl.cond||!ab.impl.cond.not_wounded||!Dn.wounded)&&(!ab.impl.cond||!ab.impl.cond.has_cover||Dn.cover>0)&&
      (!ab.impl.cond||!ab.impl.cond.attack_roll_has||((ab.impl.cond.attack_roll_has==='BLOCK'||ab.impl.cond.attack_roll_has==='FAIL')&&result.fails>0))&&fok(g,Pd,Dn,(ab.force||0)+xcA(ab,Dn))&&!usedT(g,defender.owner,defender.unit,ab));
   if(opts.length){const ch=yield{type:'REACTION',player:defender.owner,options:opts.map(o=>o.id),kind};
     const ab=ch&&ch.id!==undefined?opts.find(o=>o.id===ch.id):null;
     if(ab){const cost=(ab.force||0)+xcA(ab,Dn);fpay(g,Pd,Dn,cost);markT(g,defender.owner,defender.unit,ab);announce(g,`${Dn.name} usa la reactiva «${ab.name}» (coste ${cost} de Fuerza): ${ab.text}`);
       for(const op of ab.impl.ops){if(op.op==='damage'&&op.who==='attacker_unit'){announce(g,`${A.name} sufre ${op.n} de daño.`);applyDamage(g,attacker.owner,attacker.unit,op.n);}
         if(op.op==='all_personal_toward'){for(const c of Object.values(g.chars).filter(x=>x.owner===defender.owner&&x.unit===defender.unit&&!x.defeated))yield{type:'PERSONAL',player:defender.owner,token:op.token,char:c.id,toward:op.toward};}
         if(op.op==='remove_cover_dash'){if(!(Dn.cover>0))continue;Dn.cover=0;announce(g,`${Dn.name} retira todo su Resguardo.`);const mine=Object.values(g.chars).filter(x=>x.owner===defender.owner&&x.unit===defender.unit&&!x.defeated);
           for(const c of mine)yield{type:'PERSONAL',player:defender.owner,token:'DASH',char:c.id};}
         if(op.op==='focus_if_none_engaged'){const mine=Object.values(g.chars).filter(x=>x.owner===defender.owner&&x.unit===defender.unit&&!x.defeated);
           if(!mine.some(m=>Object.values(g.chars).some(o=>o.owner!==defender.owner&&!o.defeated&&!g.players[o.owner].units[o.unit].wounded&&GeoB.engagedWith(m,o,g.terrain||[])))){gainCover(g,defender.owner,defender.unit,1,ab.name);}}}}}}
  // 2026 Kit Fisto «I'm Afraid I Must Request Your Surrender» (una vez por Turno cada cláusula): enemigo a Alcance 3 ataca (tirada con MISS) → un personaje puede REPOSICIONARSE; enemigo a Alcance 3 defiende (defensa con MISS) → un personaje puede empujar al defensor
  {const ac4=g.chars[attacker.char],dc4=g.chars[defender.char];
   for(const [own,tgtC,key,rollArr] of [[defender.owner,ac4,'surrender_atk',result.atk],[attacker.owner,dc4,'surrender_def',result.def]]){
     if(!tgtC||tgtC.defeated)continue;const PO=g.players[own];
     for(const U2 of Object.values(PO.units)){if(U2.defeated)continue;
       const ab=(U2.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type===key);if(!ab||usedT(g,own,U2.id,ab))continue;
       if(!rollArr.includes('MISS'))continue;
       const mine=Object.values(g.chars).filter(x=>x.owner===own&&x.unit===U2.id&&!x.defeated&&x.placed!==false);if(!mine.length||!mine.some(x=>GeoB.inRange(x,tgtC,3)))continue;
       const ch=yield{type:'REACTION',player:own,options:[ab.id],kind:'after_own'};if(!(ch&&ch.id===ab.id))continue;markT(g,own,U2.id,ab);
       announce(g,`${U2.name} («${ab.name}»): ${ab.text}`);
       if(key==='surrender_atk')yield{type:'PERSONAL',player:own,token:'JUMP',char:mine[0].id,chars:mine.map(x=>x.id)}; // icono de la carta DOC50 v1.4 = Jump (flecha curva)
       else{const near=mine.slice().sort((p,q)=>Math.hypot(p.x-tgtC.x,p.y-tgtC.y)-Math.hypot(q.x-tgtC.x,q.y-tgtC.y))[0],TD=g.players[tgtC.owner].units[tgtC.unit]; // icono = Shove (Desplazamiento): empuja al defensor G1 y el personaje puede ser atraído G1
       if(condImmune(g,tgtC.owner,TD,tgtC.id,'DISPLACE')){announce(g,`${TD.name} es inmune a Desplazamiento.`);continue;}
       const c1=yield{type:'DISPLACE_CHOICE',player:own,step:'push'};
       if(c1&&c1.yes){const o1=pushDirOpts(g,tgtC,near,1,'away'),d1=o1.length>1?yield{type:'DISPLACE_DIR',player:own,step:'push',degs:o1}:null;pushChar(g,tgtC,near,1,'away',d1&&d1.deg||0);announce(g,`${TD.name} es empujado por ${U2.name}.`);
         const c2=yield{type:'DISPLACE_CHOICE',player:own,step:'pull'};
         if(c2&&c2.yes){const o2=pushDirOpts(g,near,tgtC,1,'toward'),d2=o2.length>1?yield{type:'DISPLACE_DIR',player:own,step:'pull',degs:o2}:null;pushChar(g,near,tgtC,1,'toward',d2&&d2.deg||0);announce(g,`${near.name||U2.name} es atraído hacia ${TD.name}.`);}}}}}}
  // Estados Desarmado/Expuesto se pierden tras determinar resultados
  // (Desarmado/Expuesto ya retirados tras el paso 7)
  // Extenuado: tras atacar la unidad sufre 3 y pierde el estado (§23)
  if(A.status.STRAIN){delete A.status.STRAIN;announce(g,`${A.name} (Extenuado) sufre 3 de daño.`);applyDamage(g,attacker.owner,attacker.unit,3);}
  if(globalThis.__ORACLE)globalThis.__ORACLE(g,result,{attacker,defender,kind,tree:(typeof tree!=='undefined'?tree:attacker.stance&&attacker.stance.tree)});
  return result;
}
// Utilidad para ejecutar un flujo con una función de decisión síncrona (IA/tests).
export function runFlow(gen,decide){let s=gen.next();while(!s.done){s=gen.next(decide(s.value));}return s.value;}

// 2026 Queen Padmé «Queen's Gambit» (R F1): cuando el jugador rival gana Momentum, tras resolver el efecto, un personaje de la Unidad puede Avanzar
export function* gambitFlow(g,owner,unitId){
  const P=g.players[owner],U=P.units[unitId];if(!U||U.defeated)return;
  const ab=(U.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='opp_momentum_react');if(!ab)return;
  const cst=(ab.force||0)+xcA(ab,U);if(!fok(g,P,U,cst)||usedT(g,owner,U.id,ab))return;
  const mine=Object.values(g.chars).filter(x=>x.owner===owner&&x.unit===U.id&&!x.defeated&&x.placed!==false);if(!mine.length)return;
  const ch=yield{type:'REACTION',player:owner,options:[ab.id],kind:'modify'};if(!(ch&&ch.id===ab.id))return;
  fpay(g,P,U,cst);markT(g,owner,U.id,ab);announce(g,`${U.name} usa la reactiva «${ab.name}» (coste ${cst} de Fuerza): ${ab.text}`);
  yield{type:'PERSONAL',player:owner,token:'ADVANCE',char:mine[0].id,chars:mine.map(x=>x.id)};
}
