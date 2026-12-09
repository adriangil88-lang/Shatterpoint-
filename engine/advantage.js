// Ventajas de Campaña de Key Operations (Advantage Packs «Veteran Operative» y «Savvy Guard», DOC18 de AMG).
// Regla 2202: la Unidad Veterana gana todas las capacidades de su(s) Ventaja(s) Activa(s). Los textos están transcritos de las cartas.
// Iconos (leídos de la imagen): ⊕=Alcance (G) · ✱=Fuerza · ⚡=Daño · ✷=IMPACTO · ✪=CRÍTICO · ◇=PERICIA · ✖=FALLO · ➤=ADVANCE · ◣➤=INMOVILIZADO (PIN)
const announce=(g,t)=>g.log.push({t:'announce',text:t});
export const ADV_TEXT={
 'Covert Operations':'Al desplegar personajes no Primarios de esta escuadra, pueden colocarse a G3 del primer personaje puesto de la Unidad Primaria de esa escuadra, en lugar del G1 normal.',
 'Imperial Authority':'Al determinar el control de un objetivo Activo que un personaje de esta Unidad disputa, si hay empate, el jugador que controla esta Unidad toma el control del objetivo.',
 'Inspiring Leader':'Los personajes de Apoyo aliados a G3 (de un personaje de esta Unidad) añaden 1 dado a sus tiradas de ataque y defensa.',
 'Unexpected Attack':'Cuando un personaje de esta Unidad hace un ataque, si la Carta de Orden de la Unidad del personaje defensor está en el Mazo de Órdenes de su jugador o en reserva, añade 2 dados a la tirada de ataque.',
 'Convincing Cover':'Mientras la Carta de Orden de esta Unidad está en el Mazo de Órdenes o en reserva, los personajes de esta Unidad no pueden ser objetivo de ataques a distancia.',
 'Superior Equipment':'Los personajes de esta Unidad añaden un resultado de pericia de ataque (C) a sus tiradas de ataque y un resultado de pericia de defensa (F) a sus tiradas de defensa.',
 'Scrappy':'Los personajes de esta Unidad tienen Tenaz (Steadfast). Además, cuando esta Unidad queda Herida, tras resolver el efecto, un personaje de esta Unidad puede hacer DASH y luego un ataque de 5 dados. [Implementado]',
 'Skulk':'Durante la activación de esta Unidad, puede hacer una acción adicional. Si lo hace, esa acción debe ser Take Cover (COVER).',
 'Down But Not Out':'Mientras otro personaje aliado esté a G2, los personajes de esta Unidad disputan objetivos Activos aunque estén Heridos. Además, por cada ficha de Herida o de Lesión en su Carta de Unidad, los personajes de esta Unidad añaden 2 dados a sus tiradas de ataque y defensa.',
 'Remorseless':'Cuando un personaje de esta Unidad Hiere a una Unidad enemiga, tras resolver el efecto, refresca 1 de Fuerza y elige un objetivo Activo que un personaje de esta Unidad disputa. Retira la ficha de Control del oponente de ese objetivo, si puede, y luego pon tu propia ficha de Control en él.',
 'Provide Intel':'Al final de cada uno de tus Turnos, si uno o más personajes de esta Unidad disputan uno o más objetivos Activos, pon una ficha de Fuerza en la Carta de Unidad. Luego, si hay 3 o más fichas, retíralas y añade o retira 1 Momentum del Struggle Tracker.',
 'Ruthless':'Cuando un personaje de esta Unidad hace un ataque como parte de una acción de combate, si el defensor está Trabado con otros personajes aliados de Unidades no Heridas, puede añadir 3 dados a la tirada de ataque. Si lo hace, elige uno de esos personajes aliados Trabados: sufre 2 de daño.',
 'Nothing to Lose':'Cuando un personaje de esta Unidad hace un ataque cuerpo a cuerpo como parte de una acción de combate, tras elegir objetivo, esta Unidad puede sufrir 2 de daño; si lo hace, añade 3 dados de ataque. Además, esta Unidad no aumenta el coste de sus capacidades por tener fichas de Herida y de Lesión.',
 'Operator':'Cuando vayas a revelar una o más fichas de Operación del Operation Pool, mira en secreto esas fichas MÁS una adicional; devuelve una de ellas al Operation Pool y revela las restantes; luego aleatoriza el Pool. [Implementado en Jail Break! (Etapa I): Noise del final de Turno del Sentinel y conversión del Noise al terminar la Etapa; la ficha se ve en la ventana de elección]',
 'Driven (ISB Agent)':'Variante de DOC23 del pack ISB Agent: igual que Driven, pero al inicio de cada Etapa después de la primera se elige OTRO personaje aliado (no de esta Unidad) y ese personaje puede hacer ADVANCE. [Implementado; «otro» interpretado como personaje de otra Unidad]',
 'Sleeper Agent':'Al final de la Preparación, puedes buscar la Carta de Orden de esta Unidad en tu Mazo de Órdenes y ponerla en reserva; si lo haces, baraja el Mazo. Entonces un personaje de esta Unidad puede Reposicionarse (icono S). [La reserva se aplica siempre (no se pregunta)]',
 'Lie in Wait':'Durante la Preparación, antes de barajar tu Mazo de Órdenes, pon la Carta de Orden de esta Unidad en reserva. Al desplegar el primer personaje Primario de la escuadra que contiene a esta Unidad, puede ponerse a G3 de su borde del campo en lugar del G2 normal.',
 'Hidden Cache':'Al inicio del Despliegue, pon una ficha de Ventaja en el campo a más de G2 de todo objetivo: es la Cache aliada. Mientras un personaje de esta Unidad esté a G2 de una Cache aliada, añade 1 dado a sus tiradas de ataque y defensa. Además, al inicio de la activación de esta Unidad, si algún personaje está a G2 de una Cache aliada, un personaje puede curar dos veces (RR). [Implementado]',
 'Friends in High Places':'Al final de la Preparación, pon una ficha de Ventaja en el campo a más de G5 de todo personaje: es la Target Zone aliada. Al final de la activación de esta Unidad, elige una Target Zone aliada a G4 y una Unidad enemiga a G3 de esa Target Zone. Tira 4 dados de ataque. Por cada resultado CRÍTICO o IMPACTO, la Unidad enemiga elegida sufre 1 de daño.',
 'Silver Tongued':'Elige un personaje enemigo de Apoyo a G3 o un personaje enemigo Secundario a G3. Tira 1 dado de ataque. Con IMPACTO o CRÍTICO, el personaje elegido hace DASH y tú resuelves ese movimiento. Con PERICIA o FALLO, elige Extenuado o Desarmado: el personaje elegido gana esa condición.',
 'Reset the Clock':'Al final del primer Turno del Aggressor, retira un Momentum del Struggle Tracker.',
 'Reckless':'Cuando esta Unidad fuera a gastar Fuerza para usar una capacidad, puede añadir un Momentum al Struggle Tracker en su lugar.',
 'Stalwart':'Cuando una Unidad aliada a G5 fuera a ganar una condición, esta Unidad puede sufrir 1 de daño. Si lo hace, la Unidad aliada no gana esa condición.',
 'Escape Lines':'Tras el Despliegue, pon una ficha de Ventaja en el campo a más de G2 de todo objetivo. Luego pon otra ficha igual a G5 de la primera y a más de G2 de todo objetivo. Las dos fichas son Escape Lines; las Escape Lines iguales son Ingress Points emparejados. Después de que un personaje enemigo use una Escape Line aliada, gana INMOVILIZADO.',
 'Vendetta':'Cuando un personaje de esta Unidad ataca a un personaje de una Unidad Veterana enemiga, añade 3 dados a la tirada de ataque. Mientras una o más Unidades Veteranas enemigas no estén Heridas, cuando un personaje de esta Unidad ataca a un personaje de una Unidad no Veterana, cambia un resultado de PERICIA de la tirada de ataque por un resultado de FALLO.',
 'Strong with the Force':'Aumenta en 1 el atributo de Fuerza de esta Unidad.',
 'Deft':'Mientras uno o más personajes de esta Unidad disputan un objetivo Activo, cuando la Carta de Misión te indica tirar dados, puedes añadir 1 dado o quitar 1 dado de esa tirada (mínimo 1).',
 'Bulwark':'Cuando un personaje de esta Unidad ataca o se defiende mientras disputa un objetivo Activo, añade 1 dado a la tirada. Al inicio de cada Etapa después de la primera, cada personaje de esta Unidad puede hacer ADVANCE.',
 'Special Surprise':'Tras resolver el Fin de Etapa, si se cumplieron los requisitos del Fin de Etapa, elige un objetivo Activo. Tira 5 dados de ataque. Por cada resultado de IMPACTO o CRÍTICO, cada Unidad enemiga que dispute ese objetivo sufre 1 de daño.',
 'Imposing':'Al determinar el control de un objetivo Activo que un personaje de esta Unidad disputa, si hay empate, el jugador que controla esta Unidad toma el control. Además, cuando un personaje de esta Unidad hace un ataque cuerpo a cuerpo, añade 1 dado a la tirada.',
 'Fortified Position':'Tras el Despliegue, pon una ficha de Ventaja en el campo a más de G5 de todo personaje aliado: es la Fortified Position aliada. Una vez por Turno, cuando un personaje aliado a G1 y a la misma Elevación de la Fortified Position fuera a hacer un ataque como parte de una acción de combate, puede en su lugar hacer un ataque a distancia de 7 dados con Alcance G5 usando la Tabla de Pericia «Emplaced Weapon» (1–2: ✷,✷ · 3: ✪ · 4+: ✪,✷).',
 'Driven':'Cuando un personaje de esta Unidad tiene como objetivo a un personaje enemigo que disputa un objetivo Activo, añade 1 dado a la tirada de ataque. Cuando un personaje de esta Unidad se defiende, si el atacante disputa un objetivo Activo, añade 1 dado a la tirada de defensa. Al inicio de cada Etapa después de la primera, cada personaje de esta Unidad puede hacer ADVANCE.',
 'Fight to the Last':'Si esta Unidad no está Herida, cuando otra Unidad aliada a G5 queda Herida, esa Unidad puede ganar una ficha de Lesionado después de resolver el efecto. Si lo hace, retira una ficha de Herida, todo el daño y una condición de sí misma, y esta Unidad sufre 2 de daño.',
 'Run Out the Clock':'La primera vez que una Unidad aliada Hiere a una Unidad enemiga, añade un Momentum adicional al Struggle Tracker.'};
export const hasAdv=(U,n)=>!!(U&&U.advs&&U.advs.includes(n));
const part=(type,o)=>({type,...o});
// Capacidades expresadas en el DSL del motor (dados condicionales, empate de control…); el resto se resuelve en ganchos propios (ver abajo).
const DSL={
 'Bulwark':[part('cond_dice',{sides:['atk','def'],dice:1,cond:{char_contesting:true}})],
 'Driven':[part('cond_dice',{sides:['atk'],dice:1,cond:{tgt_contesting:true}}),part('cond_dice',{sides:['def'],dice:1,cond:{tgt_contesting:true}})],
 'Vendetta':[part('cond_dice',{sides:['atk'],dice:3,cond:{tgt_veteran:true}})],
 'Imperial Authority':[part('tie_control',{})],
 'Hidden Cache':[part('cond_dice',{sides:['atk','def'],dice:1,cond:{near_cache:true}})],
 'Ruthless':[part('ruthless',{})],
 'Nothing to Lose':[part('nothing_to_lose',{})],
 'Down But Not Out':[part('contest_wounded_near',{}),part('cond_dice',{sides:['atk','def'],dice:2,per_wound_tokens:true})],
 'Skulk':[part('extra_action_cover',{})],
 'Scrappy':[part('cond_keywords',{keywords:['Steadfast'],cond:{}})],
 'Superior Equipment':[part('cond_atk_face',{face:'XP'}),part('cond_def_face',{face:'XP'})],
 'Convincing Cover':[part('no_ranged_in_deck',{})],
 'Unexpected Attack':[part('cond_dice',{sides:['atk'],dice:2,cond:{tgt_card_in_deck:true}})],
 'Inspiring Leader':[part('aura_dice',{sides:['atk','def'],dice:1,role:'Supporting',range:3,tags:[]})],
 'Imposing':[part('tie_control',{}),part('cond_dice',{sides:['atk'],dice:1,attack_kind:'melee'})]};
// Conecta las Ventajas Activas al estado de la partida: adv = [{unit,names:[...]}|null, {unit,names:[...]}|null] (índice = jugador)
export function attachAdvantages(g,adv){
  if(!adv)return;g.adv=[null,null];
  adv.forEach((a,p)=>{if(!a||!a.names||!a.names.length)return;const U=g.players[p].units[a.unit];if(!U)return;
    U.vet=true;U.advs=[...a.names];g.adv[p]={unit:U.id,names:[...a.names],pack:a.pack||null,used:{}};
    for(const n of a.names){const ps=DSL[n];announce(g,`${U.name} es la Unidad Veterana del jugador ${p+1}: Ventaja Activa «${n}».`);
      if(ps)U.abilityImpl=[...(U.abilityImpl||[]),{id:'adv:'+n,name:n,status:'auto',adv:true,text:ADV_TEXT[n],impl:ps.length===1&&ps[0].type==='no_ranged_in_deck'?ps[0]:{type:'multi',parts:ps}}];
      else U.abilityImpl=[...(U.abilityImpl||[]),{id:'adv:'+n,name:n,status:'manual_adv',adv:true,text:ADV_TEXT[n],impl:null}];
      if(n==='Nothing to Lose')U.exemptWoundCost=true;
      if(n==='Silver Tongued'){U.abilityImpl=[...(U.abilityImpl||[]).filter(x=>x.id!=='adv:Silver Tongued'),{id:'adv:Silver Tongued',name:n,kind:'A',force:0,status:'auto',adv:true,text:ADV_TEXT[n],impl:{type:'active_ops',action:false,ops:[{op:'choose',what:{rel:'enemy',role:['Supporting','Secondary'],range:3,raw:'enemy Supporting character within G3 or enemy Secondary character within G3'}},{op:'roll_dash_or_status',statuses:['STRAIN','DISARM']}]}}];}
      if(n==='Lie in Wait'||n==='Sleeper Agent'){const P=g.players[p],ix=P.deck.findIndex(c=>c.kind==='unit'&&c.unit===U.id);if(ix>=0&&!P.reserve){P.reserve=P.deck.splice(ix,1)[0];announce(g,`${U.name} («${n}»): su Carta de Orden se pone en reserva antes de barajar el Mazo de Órdenes.`);}}
      if(n==='Strong with the Force'){g.players[p].force.max+=1;g.players[p].force.cur+=1;announce(g,`«${n}»: el atributo de Fuerza de ${U.name} aumenta en 1 (Fuerza ${g.players[p].force.max}).`);}}});
}

// ===== Decisiones opcionales de las Ventajas: superposición ADV_ASK =====
// Muchas Ventajas dicen «puede…». La decisión se pide en una ventana propia que se superpone al estado en curso (pending previo guardado en `prev`)
// y se resuelve con la acción ADV_PICK {id}. La cola g.advQ se atiende al terminar cada acción (apply → advTry).
import {applyDamage,giveStatus} from './effects.js';
import {koQueue,koCanSpend} from './meter.js';
import * as GeoV from './geometry.js';
const STN={STRAIN:'Extenuado',DISARM:'Desarmado',EXPOSE:'Expuesto',PIN:'Inmovilizado'};
export const holderOf=(g,p,name)=>{const V=g.adv&&g.adv[p];if(!V||!V.names.includes(name))return null;const U=g.players[p].units[V.unit];return U&&!U.defeated?U:null;};
const liveChars=(g,o,u)=>Object.values(g.chars).filter(c=>c.owner===o&&c.unit===u&&!c.defeated&&c.placed!==false&&c.x!=null);
export const unitsWithin=(g,oA,uA,oB,uB,R)=>{const A=liveChars(g,oA,uA),B=liveChars(g,oB,uB);return A.some(a=>B.some(b=>GeoV.inRange(a,b,R)));};
// «Stalwart»: una Unidad aliada a G5 fuera a ganar una condición → la Veterana puede sufrir 1 de daño para evitarlo. Devuelve true si la condición queda pendiente de decisión.
export function advStalwart(g,owner,unitId,st){
  const H=holderOf(g,owner,'Stalwart');if(!H||H.wounded||H.id===unitId)return false;
  if(!unitsWithin(g,owner,H.id,owner,unitId,5))return false;
  (g.advQ=g.advQ||[]).push({kind:'stalwart',player:owner,holder:H.id,unit:unitId,st});return true;}
// «Fight to the Last»: otra Unidad aliada a G5 queda Herida (Veterana no Herida) → puede ganar Lesión; si lo hace se cura y la Veterana sufre 2 de daño.
export function advFtl(g,owner,unitId){
  const H=holderOf(g,owner,'Fight to the Last');if(!H||H.wounded||H.id===unitId)return;
  if(!unitsWithin(g,owner,H.id,owner,unitId,5))return;
  (g.advQ=g.advQ||[]).push({kind:'ftl',player:owner,holder:H.id,unit:unitId});}
function advOptions(g,it){const P=g.players[it.player],H=P.units[it.holder],U=P.units[it.unit];if(!H||H.defeated||!U||U.defeated)return null;
  if(it.kind==='stalwart'){if(H.wounded||U.status[it.st])return null;return[{id:'no',label:`No: ${U.name} gana ${STN[it.st]||it.st}`},{id:'yes',label:`Sí: ${H.name} sufre 1 de daño y ${U.name} no gana ${STN[it.st]||it.st}`}];}
  if(it.kind==='reckless'){if(!koCanSpend(g,it.player))return null;return[{id:'no',label:`No: ${H.name} gasta ${it.cost} de Fuerza`},{id:'yes',label:`Sí: añadir un Momentum al Struggle Tracker en lugar de gastar ${it.cost} de Fuerza`}];}
  if(it.kind==='friends'){const mine=liveChars(g,it.player,H.id),en=g.players[1-it.player],out=[];
    for(const t of (g.advTokens||[]).filter(t=>t.kind==='tz'&&t.owner===it.player)){if(!mine.some(c=>GeoV.inRange(c,{x:t.x,y:t.y,r:0},4)))continue;
      for(const EU of Object.values(en.units)){if(EU.defeated)continue;if(liveChars(g,1-it.player,EU.id).some(c=>GeoV.inRange(c,{x:t.x,y:t.y,r:0},3)))out.push({id:'tz:'+t.id+':'+EU.id,label:`Sí: Target Zone ${t.id}, Unidad enemiga ${EU.name}`});}}
    return out.length?[{id:'no',label:'No'},...out]:null;}
  if(it.kind==='remorseless'){const os=(g.objectives||[]).filter(o=>o.active&&contestingFn(g,o)[it.player].some(c=>c.unit===H.id&&!c.defeated));if(!os.length)return null;
    return[{id:'no',label:'No'},...os.map(o=>({id:'obj:'+o.id,label:`Sí: refresca 1 de Fuerza y toma el control del objetivo ${o.id}`}))];}
  if(it.kind==='ftl'){if(H.wounded||!U.wounded)return null;const sts=Object.keys(U.status);
    return[{id:'no',label:'No'},...(sts.length?sts.map(s=>({id:'yes:'+s,label:`Sí: ${U.name} gana una Lesión, se cura (quita la Herida, todo el daño y ${STN[s]||s}) y ${H.name} sufre 2 de daño`})):[{id:'yes',label:`Sí: ${U.name} gana una Lesión y se cura (quita la Herida y todo el daño); ${H.name} sufre 2 de daño`}])];}
  return null;}
export function advTry(g){
  if(g.pending&&g.pending.type==='ADV_ASK')return;
  if(g.winner!=null||g.phase==='over'){g.advQ=[];return;}
  while(g.advQ&&g.advQ.length){const it=g.advQ[0],opts=advOptions(g,it);if(!opts){g.advQ.shift();
    // «Stalwart»: si la decisión ya no es posible (la Veterana quedó Herida o derrotada) la condición se aplica igualmente
    if(it.kind==='stalwart'){const U0=g.players[it.player].units[it.unit];if(U0&&!U0.defeated&&!U0.status[it.st])giveStatus(g,it.player,it.unit,it.st,true);}continue;}
    const P=g.players[it.player],H=P.units[it.holder],U=P.units[it.unit];
    g.pending={type:'ADV_ASK',player:it.player,item:it,options:opts,prev:g.pending,prevPhase:g.phase};g.phase='adv_ask';
    announce(g,it.kind==='reckless'?`${H.name} («Reckless»): ha gastado ${it.cost} de Fuerza para usar una capacidad; el jugador ${it.player+1} puede añadir un Momentum al Struggle Tracker en su lugar (recupera esa Fuerza).`:it.kind==='friends'?`${H.name} («Friends in High Places»): fin de la activación; el jugador ${it.player+1} puede elegir una Target Zone y una Unidad enemiga para tirar 4 dados de ataque.`:it.kind==='remorseless'?`${H.name} («Remorseless»): ha Herido a una Unidad enemiga; el jugador ${it.player+1} puede refrescar 1 de Fuerza y tomar el control de un objetivo Activo que disputa.`:it.kind==='stalwart'?`${H.name} («Stalwart»): ${U.name} fuera a ganar ${STN[it.st]||it.st}; el jugador ${it.player+1} puede hacer que ${H.name} sufra 1 de daño para evitarlo.`:`${H.name} («Fight to the Last»): ${U.name} ha quedado Herida; el jugador ${it.player+1} puede dar una Lesión a esa Unidad para curarla (${H.name} sufre 2 de daño).`);return;}}
export const advLegal=pd=>pd.options.map(o=>({type:'ADV_PICK',id:o.id,label:o.label}));
export function advResolve(g,act){const pd=g.pending;if(!pd||pd.type!=='ADV_ASK'||act.type!=='ADV_PICK'||!pd.options.some(o=>o.id===act.id))throw new Error('Acción ilegal '+JSON.stringify(act));
  const it=pd.item;g.advQ.shift();g.pending=pd.prev;g.phase=pd.prevPhase;
  const P=g.players[it.player],H=P.units[it.holder],U=P.units[it.unit];
  if(it.kind==='reckless'){if(act.id==='yes'){P.force.cur=Math.min(P.force.max!=null?P.force.max:P.force.cur+it.cost,P.force.cur+it.cost);koQueue(g,it.player,'spend');announce(g,`${H.name} («Reckless»): añade un Momentum al Struggle Tracker en lugar de gastar ${it.cost} de Fuerza.`);}
    else announce(g,`${H.name} («Reckless»): no se usa.`);}
  else if(it.kind==='stalwart'){if(act.id==='yes'){announce(g,`${H.name} («Stalwart»): sufre 1 de daño; ${U.name} no gana ${STN[it.st]||it.st}.`);applyDamage(g,it.player,H.id,1);}
    else giveStatus(g,it.player,U.id,it.st,true);}
  else if(it.kind==='friends'){if(act.id!=='no'){const eu=act.id.split(':')[2],E=g.players[1-it.player].units[eu];const r=new RNG(1);r.s=g.rngState;const faces=rollAttack(r,4);g.rngState=r.s;const n=faces.filter(f=>f==='HIT'||f==='CRIT').length;
      announce(g,`${H.name} («Friends in High Places»): tira 4 dados de ataque (${faces.join(', ')}): ${E.name} sufre ${n} de daño.`);if(n)applyDamage(g,1-it.player,eu,n);}else announce(g,`${H.name} («Friends in High Places»): no se usa.`);}
  else if(it.kind==='remorseless'){if(act.id!=='no'){const o=g.objectives.find(x=>'obj:'+x.id===act.id);const b=P.force.cur;P.force.cur=Math.min(P.force.max!=null?P.force.max:P.force.cur+1,P.force.cur+1);
      if(o){const prev=o.control;o.control=it.player;announce(g,`${H.name} («Remorseless»): refresca 1 de Fuerza (${P.force.cur-b}) y toma el control de ${o.id}${prev!=null&&prev!==it.player?' (retira la ficha de Control del oponente)':''}.`);}}
    else announce(g,`${H.name} («Remorseless»): no se usa.`);}
  else if(it.kind==='ftl'){if(act.id!=='no'){const st=act.id.slice(4);U.injuries=(U.injuries||0)+1;U.wounded=false;U.damage=0;if(st)delete U.status[st];
      announce(g,`${H.name} («Fight to the Last»): ${U.name} gana una ficha de Lesión, retira la Herida, todo el daño${st?' y '+(STN[st]||st):''}; ${H.name} sufre 2 de daño.`);applyDamage(g,it.player,H.id,2);}
    else announce(g,`${H.name} («Fight to the Last»): no se usa.`);}
  return g;}

// «Lie in Wait»: el primer personaje Primario de la escuadra de la Unidad Veterana puede desplegarse a G3 del borde (en lugar de G2).
export function lieInWait(g,owner,unitId,charId){const V=g.adv&&g.adv[owner];if(!V||!V.names.includes('Lie in Wait'))return false;
  const U=g.players[owner].units[unitId],VU=g.players[owner].units[V.unit];if(!U||!VU||U.role!=='Primary'||(U.squad??null)!==(VU.squad??null))return false;return charId===`${owner}:${unitId}:0`;}
// «Covert Operations»: los personajes no Primarios de la escuadra de la Unidad Veterana pueden desplegarse a G3 (en lugar de G1) del primer personaje puesto de la Unidad Primaria.
export function covertRange(g,owner,unitId){const V=g.adv&&g.adv[owner];if(!V||!V.names.includes('Covert Operations'))return 1;
  const U=g.players[owner].units[unitId],VU=g.players[owner].units[V.unit];if(!U||!VU||U.role==='Primary'||(U.squad??null)!==(VU.squad??null))return 1;return 3;}

// ===== Etapas (Key Operations): «Special Surprise» (tras resolver el Fin de Etapa) y ADVANCE de «Bulwark»/«Driven» (al inicio de cada Etapa tras la primera) =====
let runQueue=()=>false;export const setRunQueue=fn=>{runQueue=fn;}; // ops.js registra su cola de decisiones (evita un import circular)
import {rollAttack} from './dice.js';
import {RNG} from './rng.js';
import {contesting} from './objectives.js';
export function advStageStart(g){if(!g.adv||!g.op)return false;const q=[];
  for(const p of [0,1]){const V=g.adv[p],U=V&&g.players[p].units[V.unit];if(U&&!U.defeated&&V.names.includes('Special Surprise'))q.push({k:'advss',p,u:V.unit});}
  for(const p of [0,1]){const V=g.adv[p],U=V&&g.players[p].units[V.unit];if(!U||U.defeated)continue;for(const n of ['Bulwark','Driven'])if(V.names.includes(n))q.push({k:'advdash',p,u:V.unit,name:n,ally:n==='Driven'&&V.pack==='isb_agent'});}
  if(!q.length)return false;(g.op.q=g.op.q||[]).push(...q);return runQueue(g);}
// «Sleeper Agent»: al final de la Preparación, un personaje de la Unidad puede Reposicionarse. Devuelve true si queda una decisión pendiente (OPDASH).
export function advSetupEnd(g){if(!g.adv||!g.op||g.sleeperDone)return false;g.sleeperDone=true;const q=[];
  const f0=g.first||0;for(const p of [f0,1-f0]){const V=g.adv[p],U=V&&g.players[p].units[V.unit];if(U&&!U.defeated&&V.names.includes('Sleeper Agent'))q.push({k:'sleeper',p,u:V.unit});}
  if(!q.length)return false;(g.op.q=g.op.q||[]).push(...q);g.op.resume='setup';const r=runQueue(g);if(!g.pending){g.op.resume=null;return false;}return !!r;}
export function advSpecialSurprise(g,p,unitId,objId){const U=g.players[p].units[unitId],o=g.objectives.find(x=>x.id===objId);if(!U||!o)return;
  const r=new RNG(1);r.s=g.rngState;const faces=rollAttack(r,5);g.rngState=r.s;const n=faces.filter(f=>f==='HIT'||f==='CRIT').length;
  announce(g,`${U.name} («Special Surprise»): objetivo ${o.id}; tira 5 dados de ataque (${faces.join(', ')}): ${n} resultado(s) de IMPACTO o CRÍTICO.`);
  if(!n)return;const ce=contesting(g,o)[1-p],seen=new Set();
  for(const c of ce){const k=c.unit;if(seen.has(k))continue;seen.add(k);announce(g,`${g.players[1-p].units[k].name} sufre ${n} de daño (Special Surprise).`);applyDamage(g,1-p,k,n);}}

// ===== Fichas de Ventaja en el campo (tras el Despliegue): «Fortified Position» y «Escape Lines» =====
// g.advTokens = [{id,kind:'fort'|'esc',owner,x,y,z,pair?}]. Las Escape Lines iguales son Ingress Points emparejados (se añaden a g.access con el mismo grupo y marca esc).
export function advTokenItems(g){const out=[];if(!g.adv)return out;
  for(const p of [0,1]){const V=g.adv[p];if(!V)continue;
    if(V.names.includes('Fortified Position'))out.push({p,unit:V.unit,id:'adv:Fortified Position',kind:'adv_token',tok:'fort',label:'Fortified Position: ficha de Ventaja (a más de G5 de todo personaje aliado)'});
    if(V.names.includes('Friends in High Places'))out.push({p,unit:V.unit,id:'adv:Friends in High Places',kind:'adv_token',tok:'tz',label:'Friends in High Places: ficha de Ventaja (a más de G5 de todo personaje)'});
    if(V.names.includes('Hidden Cache'))out.push({p,unit:V.unit,id:'adv:Hidden Cache',kind:'adv_token',tok:'cache',label:'Hidden Cache: ficha de Ventaja (a más de G2 de todo objetivo)'});
    if(V.names.includes('Escape Lines')){out.push({p,unit:V.unit,id:'adv:Escape Lines',kind:'adv_token',tok:'esc',n:1,label:'Escape Lines: primera ficha de Ventaja (a más de G2 de todo objetivo)'});}}
  return out;}
const gapPt=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)-(a.r||0)-(b.r||0);
export function tokenSpots(g,q){const out=[],R=GeoV.CFG.field,step=60,T=g.terrain||[];
  const objs=(g.objectives||[]).map(o=>({x:o.x,y:o.y,r:o.r||0})),mine=Object.values(g.chars).filter(c=>c.owner===q.p&&!c.defeated&&c.placed!==false&&c.x!=null);
  const first=q.n===2?g.advTokens.find(t=>t.id===q.firstId):null;
  for(let x=step/2;x<=900-step/2+1e-9;x+=step)for(let y=step/2;y<=900-step/2+1e-9;y+=step){const d={x,y,r:0};
    if(!GeoV.inField(d)||T.some(t=>t.impassable&&GeoV.overlapsT(d,t)))continue;
    if((g.advTokens||[]).some(t=>Math.hypot(t.x-x,t.y-y)<step/2))continue;
    if(q.tok==='fort'){if(mine.some(c=>gapPt(c,d)<=GeoV.rangeMM(5)+1e-9))continue;}
    else if(q.tok==='tz'){if(Object.values(g.chars).some(c=>!c.defeated&&c.placed!==false&&c.x!=null&&gapPt(c,d)<=GeoV.rangeMM(5)+1e-9))continue;}
    else if(q.tok==='cache'){if(objs.some(o=>gapPt(o,d)<=GeoV.rangeMM(2)+1e-9))continue;}
    else{if(objs.some(o=>gapPt(o,d)<=GeoV.rangeMM(2)+1e-9))continue;if(first&&Math.hypot(first.x-x,first.y-y)>GeoV.rangeMM(5)+1e-9)continue;}
    out.push(d);}
  return out;}
export function placeAdvToken(g,q,a0){const act={x:a0.dest.x,y:a0.dest.y};const spots=tokenSpots(g,q);if(!spots.some(d=>Math.abs(d.x-act.x)<1e-6&&Math.abs(d.y-act.y)<1e-6))throw new Error('posición de ficha ilegal');
  const U=g.players[q.p].units[q.unit],z=GeoV.groundZ({x:act.x,y:act.y,r:0},g.terrain||[]);g.advTokens=g.advTokens||[];
  const id='advt'+g.advTokens.length;
  if(q.tok==='fort'){g.advTokens.push({id,kind:'fort',owner:q.p,x:act.x,y:act.y,z});announce(g,`${U.name} («Fortified Position»): ficha de Ventaja puesta en (${Math.round(act.x)}, ${Math.round(act.y)}): es la Fortified Position aliada.`);return true;}
  if(q.tok==='tz'){g.advTokens.push({id,kind:'tz',owner:q.p,x:act.x,y:act.y,z});announce(g,`${U.name} («Friends in High Places»): ficha de Ventaja puesta en (${Math.round(act.x)}, ${Math.round(act.y)}): es la Target Zone aliada.`);return true;}
  if(q.tok==='cache'){g.advTokens.push({id,kind:'cache',owner:q.p,x:act.x,y:act.y,z});announce(g,`${U.name} («Hidden Cache»): ficha de Ventaja puesta en (${Math.round(act.x)}, ${Math.round(act.y)}): es la Cache aliada.`);return true;}
  const pair='esc'+q.p;g.advTokens.push({id,kind:'esc',owner:q.p,x:act.x,y:act.y,z,pair});(g.access=g.access||[]).push({id,x:act.x,y:act.y,z,group:pair,esc:true,owner:q.p});
  if(q.n===1){announce(g,`${U.name} («Escape Lines»): primera ficha de Ventaja en (${Math.round(act.x)}, ${Math.round(act.y)}).`);q.n=2;q.firstId=id;q.label='Escape Lines: segunda ficha de Ventaja (a G5 de la primera y a más de G2 de todo objetivo)';return false;}
  announce(g,`${U.name} («Escape Lines»): las dos fichas son Escape Lines y quedan emparejadas como Ingress Points.`);return true;}

// «Fortified Position»: una vez por Turno, un personaje aliado a G1 y a la misma Elevación de la ficha puede hacer en su lugar un ataque a distancia de 7 dados, G5, Tabla «Emplaced Weapon».
export const EMPLACED={atk:7,def:0,range:5,weapon:'Emplaced Weapon',exact:true,table:[['1-2','HIT,HIT'],['3','CRIT'],['4+','CRIT,HIT']]};
export function fortReady(g,p,ch){const V=g.adv&&g.adv[p];if(!V||!V.names.includes('Fortified Position')||!g.advTokens)return false;
  if(V.used['fort:'+g.turn])return false;
  return g.advTokens.some(t=>t.kind==='fort'&&t.owner===p&&Math.hypot(t.x-ch.x,t.y-ch.y)-ch.r<=GeoV.rangeMM(1)+1e-9&&Math.abs((t.z||0)-(ch.z||0))<=GeoV.rangeMM(GeoV.CFG.levelDiff)+1e-9);}
export const fortStance=st=>Object.assign({},st,{ranged:EMPLACED});

// «Deft»: tirada de la Carta de Misión; +/-1 dado (mínimo 1) mientras un personaje de la Unidad dispute un objetivo Activo.
export function deftHolder(g,p){const V=g.adv&&g.adv[p];if(!V||!V.names.includes('Deft'))return null;const U=g.players[p].units[V.unit];if(!U||U.defeated)return null;
  return (g.objectives||[]).some(o=>o.active&&contestingFn(g,o)[p].some(c=>c.unit===V.unit&&!c.defeated))?U:null;}
let contestingFn=()=>[[],[]];export const setContesting=f=>{contestingFn=f;};
export function deftAdj(g,p,n){const s=g.deftSel;if(s&&s.k===g.turn+':'+p){delete g.deftSel;const m=Math.max(1,n+s.d);if(m!==n)announce(g,`«Deft»: ${s.d>0?'añade':'quita'} 1 dado a la tirada de la Carta de Misión (${n} → ${m}).`);return m;}return n;}
