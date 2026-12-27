import {stanceKwHas} from './abilities.js';
// Capacidades condicionales (innatas): dados extra y palabras clave según el estado actual de la partida.
import {contesting} from './objectives.js';
import * as GeoA from './geometry.js';
const impls=ab=>ab.impl&&ab.impl.type==='multi'?ab.impl.parts:(ab.impl?[ab.impl]:[]);
export const condOk=(g,owner,U,charId,cond,focusNow,tgtId)=>{
  if(cond.tgt_engaged_ally_tag){const T=g.chars[tgtId];if(!T||!Object.values(g.chars).some(a=>a.owner===owner&&!a.defeated&&a.id!==charId&&(g.players[owner].units[a.unit].tags||[]).includes(cond.tgt_engaged_ally_tag)&&GeoA.engagedWith(T,a,g.terrain||[])))return false;}
  if(cond.tgt_veteran){const T=g.chars[tgtId];if(!T||!g.players[T.owner].units[T.unit].vet)return false;} // Ventajas de Campaña: el objetivo/atacante pertenece a una Unidad Veterana
  if(cond.tgt_contesting){const T=g.chars[tgtId];if(!T||!(g.objectives||[]).some(o=>o.active&&contesting(g,o)[T.owner].some(c=>c.id===tgtId)))return false;} // el objetivo (o el atacante, en defensa) disputa un objetivo Activo
  if(cond.tgt_card_in_deck){const T=g.chars[tgtId];if(!T)return false;const P=g.players[T.owner],V=T.unit;if((P.revealed&&P.revealed.unit===V)||P.discard.some(c=>c.unit===V)||P.removed.some(c=>c.unit===V))return false;} // la Carta de Orden de la Unidad objetivo sigue en el Mazo o en reserva
  if(cond.near_cache){const c=g.chars[charId];if(!c||!(g.advTokens||[]).some(t=>t.kind==='cache'&&t.owner===owner&&GeoA.inRange(c,{x:t.x,y:t.y,r:0},2)))return false;} // Ventaja «Hidden Cache»: a G2 de una Cache aliada
  if(cond.unit_has_focus&&!((U.cover||0)>0))return false;
  if(cond.char_contesting&&!(g.objectives||[]).some(o=>o.active&&contesting(g,o)[owner].some(c=>c.id===charId)))return false;
  if(cond.engaged_enemy_role){const c=g.chars[charId];if(!c||!Object.values(g.chars).some(o=>o.owner!==owner&&!o.defeated&&g.players[o.owner].units[o.unit].role===cond.engaged_enemy_role&&!g.players[o.owner].units[o.unit].wounded&&GeoA.engagedWith(c,o,g.terrain||[])))return false;}
  if(cond.unit_has_cover&&!(U.cover>0))return false;
  if(cond.injured&&!(U.injuries>0))return false;
  if(cond.char_engaged){const c=g.chars[charId];if(!c||!Object.values(g.chars).some(o=>o.owner!==owner&&!o.defeated&&!g.players[o.owner].units[o.unit].wounded&&GeoA.engagedWith(c,o,g.terrain||[])))return false;}
  if(cond.stance_name&&!(U.stance&&U.stance.stance===cond.stance_name))return false;
  if(cond.card_in_deck_or_reserve){const P=g.players[owner];if((P.revealed&&P.revealed.unit===U.id)||P.discard.some(c=>c.unit===U.id)||P.removed.some(c=>c.unit===U.id))return false;} // 324: carta en el mazo o en reserva (solo datos públicos: válido en P2P)
  if(cond.outside_activation&&g.active===owner&&g.current===U.id)return false;
  return true;};
const auraDice=(g,owner,U,charId,side,atkKind)=>{let n=0;const c=g.chars[charId];if(!c)return 0;
  for(const U2 of Object.values(g.players[owner].units)){if(U2.defeated)continue;
    for(const ab of (U2.abilityImpl||[])){if(ab.status!=='auto')continue;for(const i of impls(ab)){if(i.type!=='aura_dice'||!i.sides.includes(side))continue;
      if(i.src_not_wounded&&U2.wounded)continue;if(i.other&&U2.id===U.id)continue;if(i.src_stance&&!(U2.stance&&U2.stance.stance===i.src_stance))continue;if(i.role&&U.role!==i.role)continue;if(i.in_reserve&&!(g.players[owner].reserve&&g.players[owner].reserve.unit===U.id))continue;if(i.attack_kind&&i.attack_kind!==atkKind)continue;if(i.cond&&!condOk(g,owner,U,charId,i.cond,false))continue;
      if(!(i.tags||[]).every(t=>(U.tags||[]).includes(t)))continue;
      if(i.range!=null&&!Object.values(g.chars).some(x=>x.owner===owner&&x.unit===U2.id&&!x.defeated&&GeoA.inRange(x,c,i.range)))continue;n+=i.dice;}}}
  return n;};
const woundedAllies=(g,owner,U,charId,range)=>{const c=g.chars[charId];if(!c)return 0;let n=0;
  for(const U2 of Object.values(g.players[owner].units)){if(U2.defeated||U2.id===U.id||!U2.wounded)continue;
    if(Object.values(g.chars).some(x=>x.owner===owner&&x.unit===U2.id&&!x.defeated&&GeoA.inRange(x,c,range)))n++;}return n;};
const hurtEnemies=(g,owner,charId,range)=>{const c=g.chars[charId];if(!c)return 0;let n=0;
  for(let oi=0;oi<g.players.length;oi++){if(oi===owner)continue;for(const E of Object.values(g.players[oi].units)){if(E.defeated||!(E.wounded||E.injuries>0))continue;
    if(Object.values(g.chars).some(x=>x.owner===oi&&x.unit===E.id&&!x.defeated&&GeoA.inRange(x,c,range)))n++;}}return n;};
// part: 'trig' = sólo las bonificaciones disparadas al declarar el ataque («cuando … ataca/es objetivo, si…»: sin per_*); 'pasivas' = aura y bonificaciones por fichas/daño (se evalúan al formar la reserva); sin part = todas
export const condDice=(g,owner,U,charId,side,focusNow,atkKind,tgtId,part)=>{let n=part==='trig'?0:auraDice(g,owner,U,charId,side,atkKind);for(const ab of (U.abilityImpl||[]))if(ab.status==='auto')for(const i of impls(ab))if(i.type==='cond_dice'&&i.sides.includes(side)&&(part===undefined||(part==='trig')===!(i.per_injured||i.per_wound_tokens||i.per_damage||i.per_wounded_ally||i.per_enemy_hurt))&&(!i.attack_kind||i.attack_kind===atkKind)&&condOk(g,owner,U,charId,i.cond||{},focusNow,tgtId))n+=i.dice*(i.per_injured?(U.injuries||0):i.per_wound_tokens?((U.injuries||0)+(U.wounded?1:0)):i.per_damage?Math.floor((U.damage||0)/i.per_damage):i.per_wounded_ally?woundedAllies(g,owner,U,charId,i.per_wounded_ally.range):i.per_enemy_hurt?hurtEnemies(g,owner,charId,i.per_enemy_hurt.range):1);return n;};
const auraKw=(g,owner,U,charId,kw)=>{const c=g.chars[charId];if(!c)return false;
  for(const U2 of Object.values(g.players[owner].units)){if(U2.defeated)continue;
    for(const ab of (U2.abilityImpl||[])){if(ab.status!=='auto')continue;for(const i of impls(ab)){if(i.type!=='aura_keywords'||!i.keywords.includes(kw))continue;
      if(i.src_not_wounded&&U2.wounded)continue;
      if(i.src_stance&&!(U2.stance&&U2.stance.stance===i.src_stance))continue;
      if(i.src_engaged&&!Object.values(g.chars).some(x=>x.owner===owner&&x.unit===U2.id&&!x.defeated&&Object.values(g.chars).some(o=>o.owner!==owner&&!o.defeated&&!g.players[o.owner].units[o.unit].wounded&&GeoA.engagedWith(x,o,g.terrain||[]))))continue;
      if(i.minion&&!U.minion)continue;
      if(!(i.tags||[]).every(t=>(U.tags||[]).includes(t)))continue;
      if(!condOk(g,owner,U,charId,i.cond||{},false))continue;
      if(i.range==null||Object.values(g.chars).some(x=>x.owner===owner&&x.unit===U2.id&&!x.defeated&&GeoA.inRange(x,c,i.range)))return true;}}}
  return false;};
export const condKw=(g,owner,U,charId,kw)=>!!((U.keywords&&U.keywords.includes(kw))||stanceKwHas(U,kw)||auraKw(g,owner,U,charId,kw)||(U.abilityImpl||[]).some(ab=>ab.status==='auto'&&impls(ab).some(i=>i.type==='cond_keywords'&&i.keywords.includes(kw)&&condOk(g,owner,U,charId,i.cond,false))));

// Caras extra añadidas a la tirada de defensa (56 Lay Low, 440 Chewie): cond_def_face (propia) y aura_def_face (aliados en rango).
export const condAtkFaces=(g,owner,U,charId,atkKind,tgtId)=>{const out=[];if(!g.chars[charId])return out;
  for(const ab of (U.abilityImpl||[]))if(ab.status==='auto')for(const i of impls(ab))if(i.type==='cond_atk_face'&&(!i.attack_kind||i.attack_kind===atkKind)&&condOk(g,owner,U,charId,i.cond||{},false,tgtId))out.push(i.face);
  return out;};
export const condDefFaces=(g,owner,U,charId,atkKind)=>{const out=[];const c=g.chars[charId];if(!c)return out;
  for(const ab of (U.abilityImpl||[]))if(ab.status==='auto')for(const i of impls(ab))if(i.type==='cond_def_face'&&(!i.attack_kind||i.attack_kind===atkKind)&&condOk(g,owner,U,charId,i.cond||{},false))out.push(i.face);
  for(const U2 of Object.values(g.players[owner].units)){if(U2.defeated)continue;
    for(const ab of (U2.abilityImpl||[])){if(ab.status!=='auto')continue;for(const i of impls(ab)){if(i.type!=='aura_def_face')continue;
      if(i.src_not_wounded&&U2.wounded)continue;if(i.attack_kind&&i.attack_kind!==atkKind)continue;
      if(!(i.tags||[]).every(t=>(U.tags||[]).includes(t)))continue;
      if(i.range!=null&&!Object.values(g.chars).some(x=>x.owner===owner&&x.unit===U2.id&&!x.defeated&&GeoA.inRange(x,c,i.range)))continue;out.push(i.face);}}}
  return out;};

export const hasPart=(U,type)=>(U.abilityImpl||[]).some(ab=>ab.status==='auto'&&impls(ab).some(i=>i.type===type));

export const condImmune=(g,owner,U,charId,tok)=>(U.abilityImpl||[]).some(ab=>ab.status==='auto'&&impls(ab).some(i=>i.type==='cond_immunity'&&i.token===tok&&condOk(g,owner,U,charId,i.cond||{},false)));
