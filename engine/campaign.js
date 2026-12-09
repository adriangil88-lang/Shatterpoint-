// Campañas de Key Operations (libro KO, Apéndice B, pp.8-12). Estado puro y determinista (el azar entra por un rng con .int(n)).
// Los EFECTOS de cada Ventaja (cartas de Ventaja) no están en los archivos entregados: aquí se gestionan nombres, Experiencia,
// desbloqueo, Ventaja Activa y progresión; los efectos de cada Ventaja (DOC18) están en engine/advantage.js (ADV_TEXT y mecánicas).
export const DEF_FACES=['BLOCK','BLOCK','XP','XP','MISS','MISS']; // dado de defensa: E bloqueo, F pericia, D fallo
const FACE_OF={E:'BLOCK',F:'XP',D:'MISS'};
const tier=(xp,E,F,D)=>({xp,adv:{BLOCK:E,XP:F,MISS:D}});
export const PACKS={
  veteran_operative:{role:'Aggressor',name:'Veteran Operative',tiers:[
    tier(1,'Covert Operations','Reckless','Reset the Clock'),tier(2,'Escape Lines','Vendetta','Stalwart'),tier(3,'Deft','Strong with The Force','Bulwark'),
    {xp:4,adv:{BLOCK:{select:1},XP:{select:2},MISS:{select:3}},bonusActive:true}]},
  savvy_guard:{role:'Sentinel',name:'Savvy Guard',tiers:[
    tier(1,'Special Surprise','Imposing','Stalwart'),tier(2,'Vendetta','Driven','Fortified Position'),tier(3,'Strong with the Force','Fight to the Last','Run Out the Clock'),
    {xp:4,adv:{BLOCK:{select:1},XP:{select:2},MISS:{select:3}},bonusActive:true},
    {xp:5,any:true,bonusActive:true}]},
  // DOC23 (Advantage Cards Print Sheet 1/12/2026): 4 packs nuevos. SUPUESTOS (las cartas no traen la cara de dado: el icono inferior izquierdo es igual en todas):
  // el orden de columnas de cada hoja = BLOCK, XP, MISS (mismo orden que los packs DOC18); Tier 4 «elige una» como los demás; sin Tier 5; el rol Aggressor/Sentinel no viene en las cartas.
  isb_agent:{role:null,name:'ISB Agent',doc:'DOC23',tiers:[
    tier(1,'Convincing Cover','Reset the Clock','Unexpected Attack'),tier(2,'Silver Tongued','Driven','Provide Intel'),tier(3,'Skulk','Operator','Sleeper Agent'),
    {xp:4,adv:{BLOCK:{select:1},XP:{select:2},MISS:{select:3}},bonusActive:true}]},
  imperial_garrison_officer:{role:null,name:'Imperial Garrison Officer',doc:'DOC23',tiers:[
    tier(1,'Fortified Position','Imperial Authority','Superior Equipment'),tier(2,'Ruthless','Well-Funded','Driven'),tier(3,'Remorseless','Run Out the Clock','Operator'),
    {xp:4,adv:{BLOCK:{select:1},XP:{select:2},MISS:{select:3}},bonusActive:true}]},
  rebel_freedom_fighter:{role:null,name:'Rebel Freedom Fighter',doc:'DOC23',tiers:[
    tier(1,'Fortified Position','Stalwart','Convincing Cover'),tier(2,'Lie in Wait','Down But Not Out','Inspiring Leader'),tier(3,'Fight to the Last','Friends in High Places','Strong with the Force'),
    {xp:4,adv:{BLOCK:{select:1},XP:{select:2},MISS:{select:3}},bonusActive:true}]},
  rebel_saboteur:{role:null,name:'Rebel Saboteur',doc:'DOC23',tiers:[
    tier(1,'Covert Operations','Special Surprise','Reckless'),tier(2,'Hidden Cache','Nothing to Lose','Inspiring Leader'),tier(3,'Skulk','Scrappy','Remorseless'),
    {xp:4,adv:{BLOCK:{select:1},XP:{select:2},MISS:{select:3}},bonusActive:true}]}};
export const ADVANTAGE_EFFECTS={}; // los efectos se implementan en engine/advantage.js
const packFor=role=>role==='Aggressor'?'veteran_operative':'savvy_guard';
// ops: 3 Operaciones de Campaña; lastChance: 1 Operación de Última Oportunidad; aggressor: 0|1; vets: [{unit,role}, {unit,role}] (índice = jugador)
export function newCampaign({ops,lastChance,aggressor,vets}){
  if(!Array.isArray(ops)||ops.length!==3)throw new Error('Una Campaña tiene 3 Operaciones de Campaña');
  if(!lastChance)throw new Error('Falta la Operación de Última Oportunidad');
  if(aggressor!==0&&aggressor!==1)throw new Error('Rol de Aggressor inválido');
  for(const v of vets)if(!v||!['Primary','Secondary'].includes(v.role))throw new Error('El Veterano debe ser una Unidad Primaria o Secundaria');
  const c={ops:[...ops],lco:lastChance,aggressor,players:[0,1].map(p=>({unit:vets[p].unit,role:vets[p].role,pack:(vets[p].pack&&PACKS[vets[p].pack])?vets[p].pack:packFor(p===aggressor?'Aggressor':'Sentinel'),xp:0,unlocked:[],active:null,bonus:[]})),
    results:[],defeats:0,opsPlayed:0,lcoPlayed:false,next:{kind:'op',name:ops[0],index:0},concluded:false,victor:null,degree:null,xpLog:[]};
  return c;}
// Próxima Operación a jugar (o null si la Campaña concluyó)
export const nextOperation=c=>c.concluded?null:c.next;
// Registra el resultado de la Operación en curso y avanza (p.8-9)
export function recordResult(c,aggressorWon){
  if(c.concluded)throw new Error('La Campaña ya concluyó');
  const cur=c.next,sent=1-c.aggressor;
  // Experiencia: 1 por ganar, 2 por perder (Unidad Veterana)
  const win=aggressorWon?c.aggressor:sent,lose=aggressorWon?sent:c.aggressor;
  c.players[win].xp+=1;c.players[lose].xp+=2;c.xpLog.push({op:cur.name,win,xpWin:1,xpLose:2});
  c.results.push({kind:cur.kind,name:cur.name,aggressorWon});
  if(cur.kind==='op')c.opsPlayed++;else c.lcoPlayed=true;
  c.players.forEach(P=>{P.bonus=[];}); // las Ventajas «activas en la siguiente Operación» sólo duran esa Operación (se fijan antes del Setup)
  if(!aggressorWon){c.defeats++;
    if(c.defeats>=2||cur.kind==='lco')return conclude(c); // segunda derrota (o derrota en la Última Oportunidad): fin
    if(c.opsPlayed>=3)return conclude(c);                  // no queda «siguiente Operación de Campaña»
    if(!c.lcoPlayed){c.next={kind:'lco',name:c.lco};return c;} // primera derrota: Última Oportunidad en lugar de la siguiente Operación
  }
  if(c.opsPlayed>=3)return conclude(c);
  c.next={kind:'op',name:c.ops[c.opsPlayed],index:c.opsPlayed};return c;}
function conclude(c){c.concluded=true;c.next=null;
  if(c.defeats>=2){c.victor=1-c.aggressor;c.degree='Lockdown Victory';}
  else{c.victor=c.aggressor;c.degree=c.defeats===0?'Heroic Victory':'Desperate Victory';}
  return c;}
// ---- Ventajas ----
const packOf=(c,p)=>PACKS[c.players[p].pack];
export const advList=(c,p)=>{const t=[];packOf(c,p).tiers.forEach((T,i)=>{if(T.adv&&!T.any)for(const f of Object.keys(T.adv)){const a=T.adv[f];if(typeof a==='string')t.push({tier:i+1,face:f,name:a});}});return t;};
// Tiers elegibles antes del Setup (no antes de la 1ª Operación): Experiencia ≥ coste y sin dos Ventajas ya desbloqueadas «de este modo» en ese Tier
export function unlockTiers(c,p){if(c.results.length===0)return[];const P=c.players[p],out=[];
  packOf(c,p).tiers.forEach((T,i)=>{const n=P.unlocked.filter(u=>u.via===i+1).length;
    if(T.xp<=P.xp&&n<2&&(T.any||tierHasLocked(c,p,i+1)))out.push(i+1);});return out;}
function lockedIn(c,p,t){const P=c.players[p],T=packOf(c,p).tiers[t-1];if(!T.adv||T.any)return[];
  return Object.entries(T.adv).filter(([f,a])=>typeof a==='string'&&!P.unlocked.some(u=>u.name===a)).map(([f,a])=>({face:f,name:a}));}
function tierHasLocked(c,p,t){const T=packOf(c,p).tiers[t-1];
  if(T.any)return advList(c,p).some(a=>!c.players[p].unlocked.some(u=>u.name===a.name));
  if(T.bonusActive&&T.adv)return Object.values(T.adv).some(a=>a.select&&lockedIn(c,p,a.select).length>0);
  return lockedIn(c,p,t).length>0;}
// Tira 2 dados de defensa y devuelve las Ventajas bloqueadas elegibles (p.8)
export function rollUnlock(c,p,t,rng){const T=packOf(c,p).tiers[t-1];if(!unlockTiers(c,p).includes(t))throw new Error('Tier no elegible');
  if(T.any)return{tier:t,dice:null,choices:advList(c,p).filter(a=>!c.players[p].unlocked.some(u=>u.name===a.name)).map(a=>a.name),bonus:true};
  const dice=[DEF_FACES[rng.int(6)],DEF_FACES[rng.int(6)]];const same=dice[0]===dice[1];
  const entries=same?Object.keys(T.adv):[...new Set(dice)];
  let choices=[];
  for(const f of entries){const a=T.adv[f];
    if(typeof a==='string'){if(!c.players[p].unlocked.some(u=>u.name===a))choices.push(a);}
    else if(a&&a.select){choices.push(...lockedIn(c,p,a.select).map(x=>x.name));}}
  // «Si ambos dados muestran el mismo resultado, cualquier Ventaja bloqueada del Tier elegido»
  return{tier:t,dice,choices:[...new Set(choices)],bonus:!!T.bonusActive};}
export function unlock(c,p,t,name,rollRes){if(!rollRes.choices.includes(name))throw new Error('Ventaja no elegible');
  const P=c.players[p];P.unlocked.push({via:t,name});if(rollRes.bonus)P.bonus.push(name);return c;}
// Ventaja Activa de la partida: una de las desbloqueadas (+ las «activas en la siguiente Operación» por Tier 4/5)
export function setActive(c,p,name){const P=c.players[p];if(!P.unlocked.some(u=>u.name===name))throw new Error('Esa Ventaja no está desbloqueada');const was=P.active;P.active=name;
  // «Well-Funded» (DOC23): al ser tu Ventaja Activa, el strike team gana 1 SP adicional y puede sustituir una Unidad Secundaria o de Apoyo de una escuadra por otra de la misma Era (la sustitución la resuelve la UI de escuadras).
  P.spBonus=name==='Well-Funded'?1:0;if(name==='Well-Funded'&&was!=='Well-Funded')P.swapPending=true;return c;}
export const activeAdvantages=(c,p)=>{const P=c.players[p];return[...(P.active?[P.active]:[]),...P.bonus];};
