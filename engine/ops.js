import {advStageStart,advSpecialSurprise,setRunQueue,setContesting,deftHolder,deftAdj} from './advantage.js';
// Key Operations concretas. «Trigger a Chain Reaction» (Etapa II completa; Etapa I en ops1 más abajo).
import {RNG} from './rng.js';
import {rollAttack,rollDefense} from './dice.js';
import {contesting,controlledBy} from './objectives.js';
import {giveStatus,STATUS,applyDamage,woundCheck,movePinned,strainOwners,strainFlush} from './effects.js';
import * as Geo from './geometry.js';
import {attackFlow} from './attack.js';
import {flowOptions,isEngaged,candidates,towardOk} from './actions.js';
import {removeMomentum,addMomentum} from './meter.js';
import {xc} from './xc.js';
import {FIELD} from './missions.js';
import {jailCapture,jailOffDuty,makeNoise as jbNoise,restoreAbilities,jailReportDone} from './jailbreak.js';
import {operatorStart,operatorChosen,jail2Start,jail2Run,jailTokChosen,jailRedChosen,jailDenial,jailDenChosen,JAIL,jailObjectives,jailNew,revealNoise,accessBlastDoors,codeComplete,gainSuspicion,makeNoise} from './jailbreak.js';
const rngOf=g=>{const r=new RNG(1);r.s=g.rngState;return r;};
const save=(g,r)=>{g.rngState=r.s;};
const announce=(g,text)=>{g.log.push({t:'announce',text});};
const NM={BLOCK:'Bloqueo',XP:'Pericia',MISS:'Fallo',CRIT:'Crítico',HIT:'Impacto'};
// Posiciones EXACTAS: script del mod (Checker de cada operación, unidades TTS = pulgadas; tablero de 36"): fracción = .5 + x/36
const F=(x,z)=>[0.5+x/36,0.5+z/36];
export const TRIGGER={
  id:'trigger',name:'Trigger a Chain Reaction',
  pos:{O1:F(-7,-8),O2:F(7,-8),O3:F(-12,0),O4:F(0,0),O5:F(12,0),O6:F(-7,8),O7:F(7,8)},
  consoles:['O1','O2','O6','O7'],generators:['O3','O4','O5'],
  dataports:{O1:'BLOCK',O2:'XP',O3:'MISS',O5:'MISS',O6:'XP',O7:'BLOCK'}, // Etapa II (O4 inactivo)
  tracker:['XP','XP','HIT','HIT','HIT'], // carta m117700: 2 Pericia (icono de gota) + 3 Impacto (asterisco)
};
export const EXTRACT={id:'extract',name:'Extract the Agent',
  // Posiciones EXACTAS del script del mod (ver F arriba)
  pos:{n1:F(0,-15),n2:F(0,-7),n3:F(-15,0),n4:F(-7,0),n5:F(7,0),n6:F(15,0),n7:F(0,7),n8:F(0,15)},
  consoles:['n1','n4','n6','n7'],clamps:['n2','n3','n5','n8'],agentStart:'n4',lockSpaces:5};
export const OPS={trigger:TRIGGER,extract:EXTRACT,jailbreak:JAIL};
export function opObjectives(op){if(op==='jailbreak')return jailObjectives(FIELD);const T=OPS[op];const L=Object.entries(T.pos).map(([id,[u,v]])=>({id,x:Math.round(u*FIELD),y:Math.round(v*FIELD),z:0,active:true,control:null,
  kind:T.consoles.includes(id)?'console':(T.clamps?'clamp':'generator')}));
  if(op==='extract'){const A=T.pos[T.agentStart];L.push({id:'agent',kind:'agent',x:Math.round(A[0]*FIELD),y:Math.round(A[1]*FIELD),r:20,z:0,active:true,control:null});}
  return L;}
export function newOp(op,stage){const T=OPS[op];if(op==='jailbreak')return jailNew(stage);
  if(op==='extract'){const A=T.pos[T.agentStart];return{id:op,stage:stage||1,lock:0,stepTurn:-1,agentTurn:-1,q:[]};}
  return{id:op,stage:stage||1,chain:T.tracker.map(f=>({face:f,filled:false})),surged:[],core:0,stepTurn:-1,ended:false};}
// Pasa a la Etapa II: activa solo los Dataports
export function enterStage2(g){const T=OPS[g.op.id];g.op.stage=2;g.op.surged=[];
  for(const o of g.objectives){o.active=!!T.dataports[o.id];o.control=null;o.noControl=false;o.priority=false;}
  announce(g,'Etapa II: «Trigger a Chain Reaction». Los Dataports quedan activos; el Aggressor intenta llenar el Rastreador de Reacción en Cadena.');}
// Al principio de cada turno (Etapa II): Power Surge
export function opTurnStart(g){const op=g.op;if(op&&op.id==='extract')return extBegin(g);if(!op||op.id!=='trigger'||op.stage!==2)return;
  for(const o of g.objectives)if(o.noControl)o.noControl=false;
  const r=rngOf(g),f=rollDefense(r,1)[0];save(g,r);const T=OPS[op.id];
  op.surged=Object.entries(T.dataports).filter(([,ic])=>ic===f).map(([id])=>id);
  for(const o of g.objectives){const s=op.surged.includes(o.id);o.priority=s;if(s){o.control=null;o.noControl=true;}else o.priority=false;}
  announce(g,`Power Surge: dado de defensa ${NM[f]}; los Dataports ${op.surged.join(' y ')} reciben una ficha de Objetivo prioritario y pierden su ficha de Control (no pueden controlarse este turno).`);}
const strainContesters=(g)=>{const done=new Set();let n=0;
  for(const id of g.op.surged){const o=g.objectives.find(x=>x.id===id);if(!o)continue;const c=contesting(g,o);
    for(const p of [0,1])for(const ch of c[p]){const k=p+'|'+ch.unit;if(done.has(k))continue;done.add(k);giveStatus(g,p,ch.unit,'STRAIN');n++;announce(g,`${g.players[p].units[ch.unit].name} disputa un Dataport con sobretensión y gana ${STATUS.STRAIN}.`);}}
  return n;};
// Final de turno (tras determinar control). Devuelve true si la operación termina con victoria.
// Jail Break!: final de Turno
function jailTurnEnd(g,p){const op=g.op,agg=g.aggressor;
  if(op.stage===1){
    if(p===agg)jbHeightened(g);
    else{if(operatorStart(g))return true;revealNoise(g);}
    const cap=jbCapt(g).length;
    // Fin de Etapa (1): al final de un Turno del Aggressor sin Unidades Captured
    if(p===agg&&cap===0){if(operatorStart(g))return true; // «Operator»: también al convertir el Noise al terminar la Etapa (se reentra tras la elección; el Noise ya está resuelto)
      announce(g,'No quedan Unidades Captured: la Etapa I termina. El Sentinel convierte el Noise en Suspicion como si fuera el final de su Turno.');
      revealNoise(g);
      if(op.susp<JAIL.suspSpaces){op.momLeft=2;announce(g,'Quedan casillas vacías en el Suspicion Tracker: el Aggressor retira dos Momentum del Struggle Tracker.');}
      else if(!op.alarm){op.alarm=true;announce(g,'No quedan casillas vacías en el Suspicion Tracker: el Sentinel hace sonar la alarma.');}
      return jbMomRun(g,'jstage2');}
    // Fin de Etapa (2): alarma sonada
    if(op.alarm){
      if(cap>=3){announce(g,'La alarma ha sonado y tres Unidades del Aggressor siguen Captured: las instalaciones quedan en lockdown y el Sentinel gana la partida.');g.winner=1-agg;g.phase='over';g.pending=null;return true;}
      jail2Start(g);return !!g.pending;}
    return false;}
  if(op.stage2Turn===g.turn)return false; // la transición ya se resolvió en este final de Turno
  if(p===agg){accessBlastDoors(g);}
  else if(jailDenial(g))return true;
  if(codeComplete(op)){announce(g,'Todas las Secuencias están cerradas: el Aggressor escapa por las puertas blindadas y gana la operación.');g.winner=agg;g.phase='over';g.pending=null;return true;}
  return false;}
export function opTurnEnd(g,p){const op=g.op;if(!op)return false;if(op.id==='jailbreak')return jailTurnEnd(g,p);if(op.id==='extract')return extTurnEnd(g,p);
  if(op.stage===1){
    if(op.stepTurn!==g.turn){
      if(p===g.aggressor){if(startCoreAttack(g,p))return 'wait';op.stepTurn=g.turn;}
      else{op.stepTurn=g.turn;const h=soundAlarm(g,p);if(h>0&&startDash(g,p,h))return 'wait';}}
    const wp=()=>g.pending&&/^OP/.test(g.pending.type);
    if(wp())return 'wait';
    if(coreDestroyed(g)){endStage1(g);if(wp())return 'wait';}
    else if(op.q&&op.q.length&&runQueue(g))return 'wait';
    return false;}
  if(op.stage!==2)return false;
  const agg=g.aggressor,me=controlledBy(g,p),opp=controlledBy(g,1-p),plus=me>=opp?1:0,r=rngOf(g);let faces;
  // «si uno o más personajes aliados disputan uno o más Dataports que controlas»
  if(!g.objectives.some(o=>o.active&&o.control===p&&contesting(g,o)[p].length>0)){announce(g,p===agg?'Slicing Spikes: ningún personaje aliado disputa un Dataport controlado; no se tira.':'Damage Control: ningún personaje aliado disputa un Dataport controlado; no se tira.');return false;}
  if(p===agg){faces=rollAttack(r,deftAdj(g,p,2+plus));save(g,r);announce(g,`Slicing Spikes: ${faces.length} dados de ataque (${faces.join(', ')}).`);
    for(const f of faces){if(f==='MISS')continue;const sp=op.chain.find(s=>!s.filled&&s.face===f);if(sp){sp.filled=true;announce(g,`Se llena una casilla de ${NM[f]} del Rastreador de Reacción en Cadena (${op.chain.filter(s=>s.filled).length}/${op.chain.length}).`);}}}
  else{faces=rollAttack(r,1+plus);save(g,r);announce(g,`Damage Control: ${1+plus} dados de ataque (${faces.join(', ')}).`);
    const m=op.chain.find(s=>s.filled&&faces.includes(s.face)); // «elige uno de esos espacios y retira su ficha» (una sola)
    if(m){m.filled=false;announce(g,`Se retira la ficha de una casilla de ${NM[m.face]} del Rastreador (${op.chain.filter(s=>s.filled).length}/${op.chain.length}).`);}}
  if(faces.includes('MISS'))strainContesters(g);
  if(op.chain.every(s=>s.filled)){announce(g,'El Rastreador de Reacción en Cadena está completo: el Aggressor gana la operación.');g.winner=agg;g.phase='over';g.pending=null;return true;}
  return false;}

// ---------- Etapa I: Core Shield (objetivo blindado) ----------
export const CORE_BOXES=[['D1'],['D1'],['D1','DASH'],['D1','DASH'],['DISARM','EXPOSE','PIN','STRAIN'],['D1'],['D1','DASH'],['DISARM','EXPOSE','PIN','STRAIN'],['D1','DASH'],['DISARM','EXPOSE','PIN','STRAIN']];
const CORE_ID='__core';
export const SHIP_BOXES=[['D1'],['DASH'],['D1'],['DASH','D1'],['DISARM','EXPOSE','PIN','STRAIN'],['DISARM','EXPOSE','PIN','STRAIN'],['DASH','D1'],['D1'],['DASH'],['D1']]; // carta 1186: arriba L→R, abajo R→L, empezando por la casilla naranja
export const SHIP_STANCE={melee:{def:5},ranged:{def:5},defense:{table:[['1-2','BLOCK'],['3+','BLOCK,BLOCK']]}};
const boxesOf=g=>g.op.id==='extract'?SHIP_BOXES:CORE_BOXES;
const defStance=g=>g.op.id==='extract'?SHIP_STANCE:CORE_STANCE;
export const CORE_STANCE={melee:{def:4},ranged:{def:4},defense:{table:[['1-2','BLOCK'],['3+','BLOCK,BLOCK']]}};
export function addCoreUnit(g,owner){g.players[owner].units[CORE_ID]={id:CORE_ID,name:'Core Shield',virtual:true,defeated:true,wounded:false,damage:0,injuries:0,durability:99,stamina:99,role:'Core',status:{},tags:[],keywords:[],kwArg:{},cover:0,abilityImpl:[],stance:CORE_STANCE,stances:{},characters:[]};}
const icoMatch=(tokens,box)=>tokens.some(t=>box.includes(/^D\d+$/.test(t)?'D1':t));
// Cada opción elegida cubre la siguiente casilla del Damage Tracker si contiene alguno de sus iconos
export function coverBox(g,tokens){const op=g.op;if(!op)return false;const B=boxesOf(g),nm=op.id==='extract'?'Escape Ship':'Core Shield';if(op.stage!==(op.id==='extract'?2:1)||op.core>=B.length)return false;
  if(icoMatch(tokens,B[op.core])){op.core++;announce(g,`${nm}: se cubre la casilla ${op.core}/${B.length} del Damage Tracker.`);return true;}
  announce(g,`La opción elegida no coincide con ninguna imagen de la siguiente casilla del ${nm}: no se cubre.`);return false;}
export function coreOptions(g,p){const out=[],Uid=g.current,U=g.players[p].units[Uid];if(!U||U.defeated||!U.stance)return out;
  for(const c of Object.values(g.chars)){if(c.owner!==p||c.unit!==Uid||c.defeated)continue;
    if(c.mounted)continue;
    for(const G of g.objectives){if(g.op.id==='extract'?G.id!==g.op.ship:(!G.active||G.kind!=='generator'||G.control!==p))continue;
      if(U.stance.melee&&contesting(g,G)[p].some(x=>x.id===c.id))out.push({type:'OPCORE_ATTACK',char:c.id,kind:'melee',gen:G.id});
      if(U.stance.ranged&&!isEngaged(g,c)&&Geo.inRange(c,{x:G.x,y:G.y,r:0},U.stance.ranged.range)&&Geo.hasLOS(c,{x:G.x,y:G.y,r:0},g.terrain||[]))out.push({type:'OPCORE_ATTACK',char:c.id,kind:'ranged',gen:G.id});}}
  return out;}
export function startCoreAttack(g,p){const opts=coreOptions(g,p);if(!opts.length)return false;
  g.pending={type:'OPCORE',player:p,unit:g.current,stage:'pick',options:opts};
  announce(g,'Destroy the Core Shield: un personaje de la Unidad que acaba de activarse puede atacar el Core Shield desde un Shield Generator que controlas.');return true;}
export function opLegal(g){const pd=g.pending;
  if(pd.type==='OPAGENT')return[{type:'OPAGENT_SKIP'},...agentMoves(g,pd.kinds)];
  if(pd.type==='OPDASH')return[{type:'OPDASH_SKIP'},...dashOptions(g,pd.player,pd)];
  if(pd.type==='OPCHOICE')return pd.options.map(o=>({type:'OPCHOICE_PICK',id:o.id}));
  if(pd.stage==='pick')return[{type:'OPCORE_SKIP'},...pd.options];
  return flowOptions(g,{request:pd.request});}
export function opApply(g,act){const pd=g.pending,p=pd.player;
  if(pd.type==='OPAGENT'){if(act.type==='OPAGENT_MOVE'){const c=agentPseudo(g),r=Geo.canMoveTo(c,act.dest,act.kind==='advance'||act.kind==='run'?act.kind:'free',Object.values(g.chars),g.terrain||[]);if(!r.ok)throw new Error(r.why);const A=agentObj(g);A.x=r.dest.x;A.y=r.dest.y;announce(g,'El Agente se mueve.');}else announce(g,'El Agente no se mueve.');g.pending=null;return;}
  if(pd.type==='OPDASH'){const c=act.char&&g.chars[act.char];
    if(act.type==='OPDASH_MOVE'){const r=Geo.canMoveTo(c,act.dest,pd.kind||dashKind(g),Object.values(g.chars),g.terrain||[]);if(!r.ok)throw new Error(r.why);if(movePinned(g,c)){if(pd.moved)pd.moved.push(c.id);}else{c.x=r.dest.x;c.y=r.dest.y;c.z=r.dest.z;if(pd.moved)pd.moved.push(c.id);announce(g,`${g.players[c.owner].units[c.unit].name} ${pd.label&&/Slip|Distract/.test(pd.label)?'Corre':pd.free?(pd.kind==='advance'?'Avanza':'se Reposiciona'):(g.op.id==='extract'?'Avanza hacia el Escape Ship':'Corre hacia un Shield Generator')}.`);}}
    pd.left=act.type==='OPDASH_MOVE'?pd.left-1:0;if(pd.left<=0||!dashOptions(g,p,pd).length)g.pending=null;if(!g.pending){const afr=jbAfterDash(g,pd);if(afr)return afr==='-'?undefined:afr;if(g.op.q&&g.op.q.length||g.op.ending)runQueue(g);if(!g.pending&&g.op.resume){const r=g.op.resume;g.op.resume=null;return r;}}return;}
  if(pd.type==='OPCHOICE'){g.pending=null;opChoiceDone(g,pd,act.id);if(g.jbSig){const sg=g.jbSig;g.jbSig=null;if(!g.pending||sg!=='wait')return sg==='wait'?undefined:sg;}
  if(!g.pending){if(pd.then==='jcap'||pd.then==='joff')return 'setup';if(pd.begin)return 'begin';if(pd.then==='mount')return 'cover:'+pd.unit;if(g.op.resume){const r=g.op.resume;g.op.resume=null;return r;}}return;}
  if(act.type==='OPCORE_SKIP'){g.pending=null;g.op.stepTurn=g.turn;announce(g,'No se ataca el Core Shield.');return 'end';}
  if(act.type==='OPCORE_ATTACK'){const o=pd.options.find(x=>x.char===act.char&&x.kind===act.kind&&x.gen===act.gen);if(!o)throw new Error('ataque al Core ilegal');
    const ch=g.chars[act.char],AU=g.players[p].units[ch.unit];
    const G=g.objectives.find(x=>x.id===act.gen);g.chars[CORE_ID]={id:CORE_ID,owner:1-p,unit:CORE_ID,x:G.x,y:G.y,z:0,r:10,base:20,defeated:true,virtual:true};
    pd.flow=attackFlow(g,{attacker:{owner:p,unit:ch.unit,char:ch.id,stance:AU.stance,extraDice:0,hadFocus:false},defender:{owner:1-p,unit:CORE_ID,char:CORE_ID,stance:defStance(g),armored:true},kind:act.kind});
    pd.stage='flow';return coreStep(g,pd,pd.flow.next());}
  const val=act.type==='TREE_PICK'||act.type==='REACT_USE'||act.type==='TARGET_PICK'?{id:act.id}:(act.type==='DISPLACE_YES'?{yes:true}:(act.type==='DISPLACE_ANGLE'?{deg:act.deg}:(act.type==='CHANGE_STANCE'?{key:act.key}:null)));
  const sp=act.type==='REACT_USE'?strainOwners(g,pd.request,act.id):null;const rr=pd.flow.next(val);strainFlush(g,sp,rr);return coreStep(g,pd,rr);}
function coreStep(g,pd,r){
  while(!r.done&&r.value&&r.value.type==='PERSONAL')r=pd.flow.next(null); // sin efectos personales: el objetivo blindado no aplica efectos
  if(!r.done){pd.request=r.value;pd.sub={request:r.value};pd.player=r.value.player!==undefined?r.value.player:pd.player;return;}
  delete g.chars[CORE_ID];
  const res=r.value,A=g.players[pd.unitOwner!==undefined?pd.unitOwner:g.active].units[pd.unit];g.op.stepTurn=g.turn;
  const miss=g.op.id==='trigger'&&res&&res.atk&&res.atk.includes('MISS');g.pending=null;
  if(g.op.id==='extract'&&shipFull(g)){g.pending={type:'OPCHOICE',player:g.active,then:'shipmom',options:[{id:'0',label:'Añadir 2 Momentum al lado del jugador 1'},{id:'1',label:'Añadir 2 Momentum al lado del jugador 2'}]};announce(g,'¡La carta del Escape Ship está llena! Se retiran sus fichas y el Sentinel puede añadir 2 Momentum a un lado.');return;}
  if(miss&&A&&!A.defeated){g.pending={type:'OPCHOICE',player:g.active,then:'miss',unit:pd.unit,options:[{id:'dmg',label:'Sufrir 1 de daño'},{id:'disarm',label:'Ganar Desarme'}]};announce(g,'La tirada de ataque contiene un MISS: la Unidad atacante elige sufrir 1 de daño o ganar Desarme.');return;}
  return 'end';}
function opChoiceDone(g,pd,id){const p=pd.player;
  if(pd.then==='deft'){g.deftSel={k:pd.key,d:+id.slice(2)};g.deftDone=pd.key;announce(g,`Jugador ${p+1} («Deft»): ${g.deftSel.d>0?'añadirá 1 dado':g.deftSel.d<0?'quitará 1 dado':'no modifica la tirada'}.`);return;}
  if(pd.then==='operator'){operatorChosen(g,id);return;}
  if(pd.then==='jmom'){jbMomDone(g,id);return;}
  if(pd.then==='jrel'){jbRelDone(g,pd.field,id);return;}
  if(pd.then==='report'){g.jbSig=jailReportChosen(g,pd,id);if(g.jbSig===false)g.jbSig=null;return;}
  if(pd.then==='jtok'){jailTokChosen(g,id);jail2Run(g);return;}
  if(pd.then==='jred'){jailRedChosen(g,id);jail2Run(g);return;}
  if(pd.then==='jden'){jailDenChosen(g,id);return;}
  if(pd.then==='lockup'){g.jbSig=lockupDone(g,pd,id);return;}
  if(pd.then==='lockhelp'){g.jbSig=id==='skip'?'endact':'helper:'+id;return;}
  if(pd.then==='slip'){slipDone(g,pd,id);return;}
  if(pd.then==='jcap'){jailCapture(g,+id);return;}
  if(pd.then==='joff'){jailOffDuty(g,id);return;}
  if(pd.then==='shipmom'){for(let k=0;k<2;k++)addMomentum(g.meter,+id,g.log);return;}
  if(pd.then==='embark'){if(id!=='skip')embarkUnit(g,p,id);return;}
  if(pd.then==='lz'){moveShip(g,id);return;}
  if(pd.then==='mount'){if(id==='dismount')dismount(g,p,pd.unit);else announce(g,'Covering Fire: la Unidad mide alcance y línea de visión desde el Escape Ship.');return;}
  if(pd.then==='evac'){if(id==='yes')evacuate(g,p);return;}
  if(pd.then==='clamp'){if(id!=='skip')clampAttempt(g,p,id);g.op.stepTurn=g.turn;return;}
  if(pd.then==='lockmom'){addMomentum(g.meter,+id,g.log);announce(g,`Lockdown completo: el Defender añade 1 Momentum al lado del jugador ${+id+1} y se retiran todas las fichas del Lockdown Tracker.`);return;}
  if(pd.then==='btok'){const U=g.players[p].units[pd.unit];if(id==='wounded')U.wounded=false;else U.injuries--;announce(g,`Morale Boost: ${U.name} pierde ${id==='wounded'?'la ficha de Herido':'una ficha de Lesionado'}.`);runQueue(g);return;}
  if(pd.then==='bcond'){const U=g.players[p].units[pd.unit];delete U.status[id];announce(g,`Morale Boost: ${U.name} pierde ${STATUS[id]||id}.`);runQueue(g);return;}
  if(pd.then==='crit'){if(id==='skip'){announce(g,'Sound the Alarm: no se quita ninguna condición.');runQueue(g);return;}const [u,st]=id.split('|');delete g.players[p].units[u].status[st];announce(g,`${g.players[p].units[u].name} pierde ${STATUS[st]||st}.`);runQueue(g);return;}
  if(pd.then==='boost'){moraleBoost(g,p,id);runQueue(g);return;}
  if(pd.then==='advss'){advSpecialSurprise(g,p,pd.unit,id);runQueue(g);return;}
  if(pd.then==='miss'){if(id==='dmg')applyDamage(g,p,pd.unit,1);else giveStatus(g,p,pd.unit,'DISARM');announce(g,id==='dmg'?'La Unidad atacante sufre 1 de daño.':'La Unidad atacante gana Desarme.');g.op.stepTurn=g.turn;}}
export function moraleBoost(g,p,uid){const U=g.players[p].units[uid];if(!U)return;const q=g.op.q=g.op.q||[],steps=[];
  if(U.wounded||U.injuries>0){ // (a) hasta una ficha de Herido/Lesionado, 5 de Daño y una condición
    if(U.wounded&&U.injuries>0)steps.push({k:'btok',p,u:uid});
    else if(U.wounded){U.wounded=false;announce(g,`Morale Boost: ${U.name} pierde la ficha de Herido.`);}
    else{U.injuries--;announce(g,`Morale Boost: ${U.name} pierde una ficha de Lesionado.`);}
    const d=Math.min(5,U.damage);U.damage-=d;if(d)announce(g,`Morale Boost: ${U.name} retira ${d} de Daño.`);woundCheck(g,p,uid,U);
    const cs=Object.keys(U.status);if(cs.length>1)steps.push({k:'bcond',p,u:uid});else if(cs.length===1){delete U.status[cs[0]];announce(g,`Morale Boost: ${U.name} pierde ${STATUS[cs[0]]||cs[0]}.`);}}
  else{U.damage=0;U.status={};announce(g,`Morale Boost: ${U.name} retira todo su Daño y todas sus condiciones.`);} // (b)
  steps.push({k:'brep',p,u:uid});q.unshift(...steps);}
export function coreDestroyed(g){return g.op&&g.op.stage===1&&g.op.core>=CORE_BOXES.length;}
export function endStage1(g){const op=g.op;if(op.ending)return;op.ending=true;announce(g,'¡Core Shield destruido! Fin de la Etapa I: cada jugador elige una Unidad aliada que recibe Morale Boost y se retira un Momentum de cada lado.');
  (op.q=op.q||[]).push({k:'boost',p:0},{k:'boost',p:1});for(const p of [0,1])removeMomentum(g.meter,p,g.log);runQueue(g);}
// Cola de decisiones de operación (CRIT de Sound the Alarm, Morale Boost): una elección por vez
export function runQueue(g){const op=g.op;
  while(op.q&&op.q.length){const it=op.q.shift(),P=g.players[it.p];let options=[];
    if(it.k==='crit'){options=Object.values(P.units).filter(u=>!u.defeated&&!u.virtual).flatMap(u=>Object.keys(u.status).map(st=>({id:u.id+'|'+st,label:`Quitar ${STATUS[st]||st} a ${u.name}`})));if(options.length)options.push({id:'skip',label:'No quitar ninguna condición'});}
    else if(it.k==='btok'){const U=P.units[it.u];options=[{id:'wounded',label:`Quitar la ficha de Herido de ${U.name}`},{id:'injured',label:`Quitar una ficha de Lesionado de ${U.name}`}];}
    else if(it.k==='bcond'){const U=P.units[it.u];options=Object.keys(U.status).map(st=>({id:st,label:`Quitar ${STATUS[st]||st} a ${U.name}`}));}
    else if(it.k==='advdash'&&it.ally){const U=P.units[it.u];if(!U||U.defeated)continue;if(startDash(g,it.p,1,{kind:'advance',notUnit:it.u,owner:it.p,free:true,moved:[],label:`${U.name} («Driven», ISB Agent): al inicio de la Etapa, otro personaje aliado puede hacer ADVANCE`}))return true;continue;}
    else if(it.k==='advdash'){const U=P.units[it.u];if(!U||U.defeated)continue;const n=Object.values(g.chars).filter(c=>c.owner===it.p&&c.unit===it.u&&!c.defeated&&c.placed!==false).length;
      if(n&&startDash(g,it.p,n,{kind:'advance',unit:it.u,free:true,moved:[],label:`${U.name} («${it.name}»): al inicio de la Etapa, cada personaje de la Unidad puede hacer ADVANCE`}))return true;continue;}
    else if(it.k==='advss'){const objs=g.objectives.filter(o=>o.active&&!o.virtual);if(!objs.length)continue;if(objs.length===1){advSpecialSurprise(g,it.p,it.u,objs[0].id);continue;}
      options=objs.map(o=>({id:o.id,label:`Special Surprise: objetivo ${o.id}`}));}
    else if(it.k==='sleeper'){const U=P.units[it.u];if(!U||U.defeated)continue;if(startDash(g,it.p,1,{kind:'advance',unit:it.u,free:true,label:`${U.name} («Sleeper Agent»): al final de la Preparación, un personaje de la Unidad puede Reposicionarse`}))return true;continue;}
    else if(it.k==='brep'){if(startDash(g,it.p,1,{kind:'advance',unit:it.u,free:true,label:'Morale Boost: un personaje de la Unidad puede Reposicionarse'}))return true;continue;}
    else options=Object.values(P.units).filter(u=>!u.defeated&&!u.virtual).map(u=>({id:u.id,label:`Morale Boost para ${u.name}`}));
    if(!options.length)continue;
    g.pending={type:'OPCHOICE',player:it.p,then:it.k,unit:it.u,options};announce(g,it.k==='crit'?'Sound the Alarm (Crítico): el Sentinel puede elegir una Unidad aliada y quitarle una condición.':(it.k==='boost'?'Morale Boost: elige una Unidad aliada.':'Morale Boost: elige qué quitar.'));return true;}
  if(op.ending){op.ending=false;enterStage2(g);if(advStageStart(g))return true;}
  return false;}
// Sound the Alarm (final del turno del Sentinel en la Etapa I)
export function soundAlarm(g,p){const cons=g.objectives.filter(o=>o.active&&o.kind==='console'&&o.control===p).length,gen=g.objectives.some(o=>o.active&&o.kind==='generator'&&o.control===p)?1:0,n=cons+gen;if(n<=0)return 0;
  const r=rngOf(g),faces=rollAttack(r,n);save(g,r);announce(g,`Sound the Alarm: ${n} dados de ataque (${faces.join(', ')}).`);
  // cada efecto se aplica una sola vez si hay «uno o más» resultados de ese tipo
  if(faces.includes('CRIT'))(g.op.q=g.op.q||[]).push({k:'crit',p});
  if(faces.includes('XP')&&g.op.core>0){g.op.core--;announce(g,'Sound the Alarm (Pericia): el Sentinel retira una ficha de Daño de la última casilla cubierta del Core Shield.');}
  if(faces.includes('MISS')&&removeMomentum(g.meter,p,g.log))announce(g,'Sound the Alarm (Fallo): el Sentinel retira un Momentum de su lado.');
  return faces.includes('HIT')?1:0;}
const gens=g=>g.op.id==='extract'?g.objectives.filter(o=>o.id===g.op.ship):g.objectives.filter(o=>o.kind==='generator'&&o.active);
const dGen=(g,c)=>Math.min(...gens(g).map(G=>Math.hypot(G.x-c.x,G.y-c.y)));
const dashKind=g=>g.op.id==='extract'?'advance':'run'; // Mad Dash = Avanzar (flecha simple); Sound the Alarm = Correr
export function dashOptions(g,p,pd){const out=[],kind=(pd&&pd.kind)||dashKind(g),free=pd&&pd.free,T=free?[null]:gens(g);if(!T.length)return out;
  for(const c of Object.values(g.chars)){if(c.owner!==((pd&&pd.owner!==undefined)?pd.owner:p)||c.defeated||c.virtual||c.mounted||c.frozen||(pd&&pd.unit&&c.unit!==pd.unit)||(pd&&pd.notUnit&&c.unit===pd.notUnit)||(pd&&pd.moved&&pd.moved.includes(c.id)))continue;
    for(const d of candidates(c,kind)){const r=Geo.canMoveTo(c,d,kind,Object.values(g.chars),g.terrain||[]);if(!r.ok)continue;const dest=r.dest||d;
      if(free||T.some(G=>towardOk(g,c,dest,'chosen',{x:G.x,y:G.y,r:0})))out.push({type:'OPDASH_MOVE',char:c.id,dest});}}
  return out;}
export function startDash(g,p,n,x){const pd0={type:'OPDASH',player:p,left:n,...(x||{})};if(!dashOptions(g,p,pd0).length)return false;g.pending=pd0;announce(g,x&&x.label?x.label+'.':`${g.op.id==='extract'?'Mad Dash: un personaje aliado puede Avanzar hacia el Escape Ship':'Sound the Alarm: un personaje aliado puede Correr hacia un Shield Generator'} (${n} Impacto${n>1?'s':''}).`);return true;}

// Strength of Purpose: al elegir la Unidad a activar, antes de que se active
export function sopOptions(g,p){const o=[];for(const q of [0,1])if(g.meter.dom[q].length)o.push({id:'mom'+q,label:`Retirar un Momentum del lado del jugador ${q+1}`});
  for(const U of Object.values(g.players[p].units))if(!U.defeated&&!U.virtual)o.push({id:'boost:'+U.id,label:`Morale Boost para ${U.name}`});return o;}
export function sopApply(g,p,id){if(id.startsWith('mom')){const q=+id.slice(3);removeMomentum(g.meter,q,g.log);announce(g,`Strength of Purpose: se retira un Momentum del lado del jugador ${q+1}.`);}
  else{moraleBoost(g,p,id.slice(6));}
  if(g.op.q&&g.op.q.length)runQueue(g);}

// ---------- Extract the Agent ----------
const agentObj=g=>g.objectives.find(o=>o.kind==='agent');
const agentGap=(g,o)=>{const A=agentObj(g);return Geo.gap({x:A.x,y:A.y,r:A.r},{x:o.x,y:o.y,r:0});};
const activeClamps=g=>g.objectives.filter(o=>o.kind==='clamp'&&o.active);
export function clampOptions(g,p){const out=[{id:'skip',label:'No intentar desactivar un Docking Clamp'}];
  for(const o of activeClamps(g)){const cs=contesting(g,o)[p],near=agentGap(g,o)<=Geo.rangeMM(2)+1e-9;
    if(o.control===p&&near)out.push({id:'a:'+o.id,label:`(a) El Agente desactiva el Docking Clamp ${o.id}`});
    if(o.control===p&&cs.length)out.push({id:'b:'+o.id,label:`(b) Tirar 3 dados de ataque para desactivar ${o.id}`});
    if(o.control!==p&&cs.length&&near)out.push({id:'c:'+o.id,label:`(c) Tirar 3 dados de ataque para desactivar ${o.id} (disputado, Agente cerca)`});
    if(deftHolder(g,p))for(const q of out.filter(x=>/^[abc]:/.test(x.id)&&x.id.endsWith(o.id)&&x.id.split(':').length===2)){out.push({id:q.id+':+1',label:q.label+" — «Deft»: +1 dado"});out.push({id:q.id+':-1',label:q.label+" — «Deft»: −1 dado"});}}
  return out;}
function clampAttempt(g,p,id){const [m,oid,dx]=id.split(':'),o=g.objectives.find(x=>x.id===oid),r=rngOf(g);
  if(m==='a'){o.active=false;o.control=null;announce(g,`El Docking Clamp ${oid} pasa a su cara Inactiva.`);
    const nd=3+(dx?+dx:0),f=rollDefense(r,nd);save(g,r);if(dx)announce(g,`«Deft»: ${+dx>0?'añade':'quita'} 1 dado a la tirada de la Carta de Misión (3 → ${nd}).`);announce(g,`Tirada de ${nd} dados de defensa (${f.join(', ')}).`);
    if(f.includes('BLOCK')&&g.op.lock>0){g.op.lock--;announce(g,'Hay un BLOQUEO: se retira una ficha de Daño del Lockdown Tracker.');}}
  else{const nd=3+(dx?+dx:0),f=rollAttack(r,nd);save(g,r);if(dx)announce(g,`«Deft»: ${+dx>0?'añade':'quita'} 1 dado a la tirada de la Carta de Misión (3 → ${nd}).`);announce(g,`Docking Clamp ${oid}: ${nd} dados de ataque (${f.join(', ')}).`);
    if(f.includes('CRIT')||(m==='c'&&f.includes('HIT'))){o.active=false;o.control=null;announce(g,`El Docking Clamp ${oid} pasa a su cara Inactiva.`);}else announce(g,m==='c'?'No hay Crítico ni Impacto: el Docking Clamp sigue activo.':'No hay Crítico: el Docking Clamp sigue activo.');}}
function extTurnEnd(g,p){const op=g.op;
  const wp=()=>g.pending&&/^OP/.test(g.pending.type);
  if(op.stage===1&&op.stepTurn!==g.turn){
    if(p===g.aggressor){const o=clampOptions(g,p);if(o.length>1){g.pending={type:'OPCHOICE',player:p,then:'clamp',options:o};announce(g,'Disabling the Docking Clamps: el Aggressor puede intentar desactivar un Docking Clamp.');return 'wait';}op.stepTurn=g.turn;}
    else{op.stepTurn=g.turn;const n=g.objectives.filter(o=>o.kind==='console'&&o.active&&o.control===p).length;
      if(n>0){op.lock=Math.min(EXTRACT.lockSpaces,op.lock+n);announce(g,`Lockdown Tracker: el Sentinel controla ${n} Security Console${n>1?'s':''}; fichas ${op.lock}/${EXTRACT.lockSpaces}.`);
        if(op.lock>=EXTRACT.lockSpaces){op.lock=0;g.pending={type:'OPCHOICE',player:p,then:'lockmom',options:[{id:'0',label:'Añadir 1 Momentum al lado del jugador 1'},{id:'1',label:'Añadir 1 Momentum al lado del jugador 2'}]};return 'wait';}}}}
  if(wp())return 'wait';
  // Moving the Agent (final de cada turno del Aggressor)
  if(p===g.aggressor&&op.agentTurn!==g.turn){op.agentTurn=g.turn;const A=agentObj(g);if(A){const c=A.control;
    const kinds=c===g.aggressor?['advance','climb']:['run'],res=c===1-g.aggressor?c:g.aggressor;
    announce(g,`Moving the Agent: ${c===null||c===undefined?'nadie controla al Agente':'controla el jugador '+(c+1)}; resuelve el jugador ${res+1}.`);
    if(startAgent(g,res,kinds))return 'wait';}}
  if(wp())return 'wait';
  while(op.q&&op.q.length){const it=op.q.shift();if(it.k==='agentw'&&startAgent(g,it.p,['run'])){announce(g,'This Isn\'t What I Signed Up For!: una Unidad quedó Herida; el Agente puede Correr (Dash).');return 'wait';}}
  if(op.stage===1&&activeClamps(g).length<=1){announce(g,'Hay 1 o menos Docking Clamps activos: Etapa I completada; el Agente sube a la nave. El Aggressor retira un Momentum de cada lado y pasa a la Etapa II.');
    for(const q of [0,1])removeMomentum(g.meter,q,g.log);op.stage=2;extStage2(g);if(advStageStart(g))return 'wait';}
  else if(op.stage===2)return ext2End(g,p);
  return false;}
const agentPseudo=g=>{const A=agentObj(g);return{id:'__agent',owner:-1,unit:'__agent',x:A.x,y:A.y,z:0,r:A.r,base:A.r*2};};
export function agentMoves(g,kinds){const out=[],c=agentPseudo(g);
  for(const k of kinds)for(const d of candidates(c,k)){const r=Geo.canMoveTo(c,d,k==='advance'||k==='run'?k:'free',Object.values(g.chars),g.terrain||[]);if(r.ok)out.push({type:'OPAGENT_MOVE',kind:k,dest:r.dest||d});}
  return out;}
export function startAgent(g,res,kinds){if(!agentObj(g))return false;if(!agentMoves(g,kinds).length)return false;g.pending={type:'OPAGENT',player:res,kinds};return true;}

// ---------- Extract the Agent: Etapa II ----------
const SHIPLZ={XP:'n2',MISS:'n3',HIT:'n5',CRIT:'n8'}; // símbolos del mapa (carta 1183) = caras del dado (reglamento p.30): gema=Pericia, figura rota=Fallo, estrella=Impacto, círculo con ráfaga=Crítico
const shipObj=g=>g.objectives.find(o=>o.id===g.op.ship);
const shipFull=g=>{if(g.op.core>=SHIP_BOXES.length){g.op.core=0;return true;}return false;};
export function extStage2(g){const op=g.op,A=agentObj(g);let ship=null,best=1e9;
  for(const o of g.objectives){if(o.kind!=='clamp')continue;const d=agentGap(g,o);if(d<=Geo.rangeMM(2)+1e-9&&d<best){best=d;ship=o.id;}}
  if(!ship){const r=rngOf(g),f=rollAttack(r,1)[0];save(g,r);ship=SHIPLZ[f];announce(g,`Etapa II: el Agente no está cerca de ningún Landing Zone; dado de ataque ${NM[f]} → el Escape Ship se coloca en ${ship}.`);}
  else announce(g,`Etapa II: el Escape Ship se coloca en el Landing Zone ${ship}, junto al Agente.`);
  op.ship=ship;op.lock=EXTRACT.lockSpaces;op.core=0;op.lockGone=false;op.s2Turn=-1;
  g.objectives=g.objectives.filter(o=>o.kind!=='agent');for(const o of g.objectives){if(o.kind==='clamp')o.kind='landing';o.active=true;}
  announce(g,'It\'s Time to Leave!: el Agente se retira del campo, el Lockdown Tracker se llena de fichas y se colocan el Escape Ship y la Cargo Bay.');}
const mountedChars=(g,p,u)=>Object.values(g.chars).filter(c=>c.owner===p&&!c.defeated&&c.mounted&&(u===undefined||c.unit===u));
export function embarkUnit(g,p,uid){const S=shipObj(g);for(const c of Object.values(g.chars))if(c.owner===p&&c.unit===uid&&!c.defeated){c.mounted=true;c.x=S.x;c.y=S.y;}announce(g,`${g.players[p].units[uid].name} embarca en el Escape Ship (Infantería Montada).`);}
function moveShip(g,id){g.op.ship=id;const S=shipObj(g);for(const c of Object.values(g.chars))if(c.mounted){c.x=S.x;c.y=S.y;}announce(g,`El Escape Ship despega y aterriza en el Landing Zone ${id}.`);}
function dismount(g,p,uid){const S=shipObj(g),cs=Object.values(g.chars).filter(c=>c.owner===p&&c.unit===uid&&c.mounted&&!c.defeated),R=Geo.rangeMM(1);let k=0;
  for(const c of cs){let ok=false;for(let t=0;t<48&&!ok;t++){const a=(k+t)*Math.PI/8,rad=R+(Math.floor(t/16))*40,d={x:S.x+Math.cos(a)*rad,y:S.y+Math.sin(a)*rad};
      if(!Geo.inField({...c,...d})||Object.values(g.chars).some(o=>o.id!==c.id&&!o.mounted&&!o.defeated&&Math.hypot(o.x-d.x,o.y-d.y)<o.r+c.r))continue;c.x=d.x;c.y=d.y;ok=true;k=k+t+1;}
    c.mounted=false;}
  announce(g,`${g.players[p].units[uid].name} desembarca: sus personajes se colocan a Alcance 1 del Escape Ship.`);}
export const mountedUnit=(g,p,uid)=>mountedChars(g,p,uid).length>0;
export function mountOptions(){return[{id:'dismount',label:'Desembarcar (colocar a los personajes a Alcance 1 del Escape Ship)'},{id:'cover',label:'Fuego de cobertura (medir alcance y LOS desde el Escape Ship)'}];}
// Inicio de turno del Aggressor en la Etapa II: Embarcar y luego Taking Flight
function extBegin(g){const op=g.op;if(op.stage!==2||g.active!==g.aggressor)return;
  if(op.bTurn!==g.turn){op.bTurn=g.turn;op.bStep=0;}
  const p=g.aggressor,S=shipObj(g);
  if(op.bStep===0){op.bStep=1;
    const opts=Object.values(g.players[p].units).filter(u=>!u.defeated&&!u.virtual).filter(u=>{const cs=Object.values(g.chars).filter(c=>c.owner===p&&c.unit===u.id&&!c.defeated);return cs.length&&cs.every(c=>!c.mounted&&Geo.gap(c,{x:S.x,y:S.y,r:0})<=Geo.rangeMM(2)+1e-9);}).map(u=>({id:u.id,label:`Embarcar ${u.name}`}));
    if(opts.length){g.pending={type:'OPCHOICE',player:p,then:'embark',begin:true,options:[{id:'skip',label:'No embarcar ninguna Unidad'},...opts]};announce(g,'Embarking: una Unidad aliada con todos sus personajes a Alcance 2 del Escape Ship puede embarcar.');return 'wait';}}
  if(op.bStep===1){op.bStep=2;const n=op.lockGone?0:op.lock;announce(g,`Taking Flight: ${n} fichas de Daño en el Lockdown Tracker.`);
    if(n>=3&&n<=4){const r=rngOf(g),f=rollAttack(r,1)[0];save(g,r);announce(g,`Dado de ataque ${NM[f]}: el Landing Zone del mapa es ${SHIPLZ[f]}.`);moveShip(g,SHIPLZ[f]);}
    else{const ch=n>=5?1-p:p,opts=g.objectives.filter(o=>o.kind==='landing').map(o=>({id:o.id,label:`Landing Zone ${o.id}${o.id===op.ship?' (actual)':''}`}));
      g.pending={type:'OPCHOICE',player:ch,then:'lz',begin:true,options:opts};announce(g,`Taking Flight: el jugador ${ch+1} elige el Landing Zone.`);return 'wait';}}}
// Final de turno en la Etapa II (máquina de pasos reentrante)
function ext2End(g,p){const op=g.op;if(op.s2Turn!==g.turn){op.s2Turn=g.turn;op.s2i=0;}
  const agg=p===g.aggressor,wp=()=>g.pending&&/^OP/.test(g.pending.type);
  for(;;){const i=op.s2i++;
    if(agg){
      if(i===0){consoleAccess(g,p);continue;}
      if(i===1){if(startDash(g,p,1))return 'wait';continue;}
      if(i===2){const S=shipObj(g),can=op.lockGone&&(mountedChars(g,p).length||contesting(g,S)[p].length);
        if(can){g.pending={type:'OPCHOICE',player:p,then:'evac',options:[{id:'no',label:'No evacuar todavía'},{id:'yes',label:'Evacuar: las Unidades con todos sus personajes a Alcance 2 embarcan y termina la operación'}]};announce(g,'El Lockdown Tracker está fuera de juego: el Aggressor puede Evacuar.');return 'wait';}continue;}
      break;}
    else{
      if(i===0){consoleSent(g,p);if(wp())return 'wait';continue;}
      if(i===1){if(startCoreAttack(g,p))return 'wait';continue;}
      break;}}
  return false;}
function consoleAccess(g,p){const op=g.op;if(op.lockGone)return;const U=g.current;
  const cons=g.objectives.filter(o=>o.kind==='console'&&contesting(g,o)[p].some(c=>c.unit===U));if(!cons.length)return;
  const C=cons.find(o=>o.control===p)||cons[0],n=3+(C.control===p?2:0),r=rngOf(g),f=rollAttack(r,n);save(g,r);
  const k=f.filter(x=>x==='CRIT'||x==='HIT').length;announce(g,`Accessing the Security Console ${C.id}: ${n} dados de ataque (${f.join(', ')}); se retiran ${k} fichas del Lockdown Tracker.`);
  op.lock=Math.max(0,op.lock-k);if(op.lock===0){op.lockGone=true;announce(g,'El Lockdown Tracker queda sin fichas y se retira del juego.');}}
function consoleSent(g,p){const op=g.op,n=g.objectives.filter(o=>o.kind==='console'&&o.control===p).length;if(!n)return;
  const r=rngOf(g),f=rollAttack(r,n);save(g,r);const k=f.filter(x=>x==='HIT').length;announce(g,`Security Consoles del Sentinel: ${n} dados de ataque (${f.join(', ')}); ${k} ficha(s) de Daño en el Escape Ship.`);
  for(let i=0;i<k;i++){if(op.core<SHIP_BOXES.length)op.core++;if(shipFull(g)){g.pending={type:'OPCHOICE',player:p,then:'shipmom',options:[{id:'0',label:'Añadir 2 Momentum al lado del jugador 1'},{id:'1',label:'Añadir 2 Momentum al lado del jugador 2'}]};announce(g,'¡La carta del Escape Ship está llena! Se retiran sus fichas y el Sentinel puede añadir 2 Momentum a un lado.');return;}}}
function evacuate(g,p){const S=shipObj(g);
  for(const u of Object.values(g.players[p].units)){if(u.defeated||u.virtual)continue;const cs=Object.values(g.chars).filter(c=>c.owner===p&&c.unit===u.id&&!c.defeated);
    if(cs.length&&cs.every(c=>c.mounted||Geo.gap(c,{x:S.x,y:S.y,r:0})<=Geo.rangeMM(2)+1e-9)&&!cs.every(c=>c.mounted))embarkUnit(g,p,u.id);}
  const n=Object.values(g.players[p].units).filter(u=>!u.defeated&&!u.virtual&&mountedUnit(g,p,u.id)).length;
  const res=n>=6?'Mayor Victoria: toda la fuerza y el Agente escapan.':n>=4?'Victoria amarga: el Agente escapa pero a gran coste.':'Derrota: el Agente escapa, pero el coste fue demasiado alto.';
  announce(g,`Evacuación: ${n} Unidades de Infantería Montada. ${res}`);g.winner=n>=4?p:1-p;g.phase='over';g.pending=null;g.op.result={mounted:n};}

// ---------- Jail Break! — Etapa I: Locked Up but Not Helpless, Slice, Slip into the Shadows ----------
const jb1=g=>g.op&&g.op.id==='jailbreak'&&g.op.stage===1;
const unitName=(g,p,u)=>g.players[p].units[u].name;
export function jailCaptured(g,u){return jb1(g)&&!!u&&!!u.captured;}
// Cuando el Aggressor activa una Unidad Captured: no se activa como normal; elige Break Free o Distract the Guards
export function jailLockedUp(g,unitId){const A=g.aggressor,S=1-A,U=g.players[A].units[unitId];g.current=unitId;g.phase='activation';g.activationEnded=false;
  const mine=Object.values(g.chars).filter(c=>c.owner===A&&c.unit===unitId&&!c.defeated);const options=[];
  for(const f of g.objectives.filter(x=>x.kind==='field'&&x.active)){if(!mine.some(c=>contesting(g,f)[A].some(x=>x.id===c.id)))continue;for(let n=0;n<=3;n++)options.push({id:`bf:${f.id}:${n}`,label:`Break Free: ${n} de Noise y tirar ${3+n} dados de defensa contra ${f.id}`});}
  for(const u of Object.values(g.players[S].units))if(!u.defeated&&!u.virtual&&Object.values(g.chars).some(c=>c.owner===S&&c.unit===u.id&&!c.defeated))options.push({id:'dg:'+u.id,label:`Distract the Guards: ${u.name} (cada personaje Corre)`});
  g.pending={type:'OPCHOICE',player:A,then:'lockup',unit:unitId,options};
  announce(g,`${U.name} está Captured: no se activa como normal. Elige Break Free o Distract the Guards.`);}
function lockupDone(g,pd,id){const A=g.aggressor,S=1-A;
  if(id.startsWith('bf:')){const [,fid,n]=id.split(':'),f=g.objectives.find(x=>x.id===fid);jbNoise(g,+n,A);
    const r=rngOf(g),faces=rollDefense(r,3+(+n));save(g,r);const k=faces.filter(x=>x==='BLOCK'||x==='XP').length;g.op.fieldDmg=g.op.fieldDmg||{};g.op.fieldDmg[fid]=(g.op.fieldDmg[fid]||0)+k;
    announce(g,`Break Free: ${3+(+n)} dados de defensa (${faces.join(', ')}); ${k} ficha(s) de Daño sobre el Containment Field ${fid} (total ${g.op.fieldDmg[fid]}).`);g.pending=null;return 'endact';}
  const uid=id.slice(3),chs=Object.values(g.chars).filter(c=>c.owner===S&&c.unit===uid&&!c.defeated);
  announce(g,`Distract the Guards: cada personaje de ${unitName(g,S,uid)} Corre; el Aggressor resuelve estos movimientos.`);
  g.pending=null;if(startDash(g,A,chs.length,{kind:'run',unit:uid,owner:S,free:true,each:true,moved:[],after:'lockhelp',actor:pd.unit,label:'Distract the Guards: mueves a los personajes de la Unidad elegida (Correr)'}))return 'wait';
  return lockHelp(g,pd.unit);}
function lockHelp(g,actor){const A=g.aggressor,U=g.players[A].units[actor];
  const mine=Object.values(g.chars).filter(c=>c.owner===A&&c.unit===actor&&!c.defeated);
  const opts=Object.values(g.players[A].units).filter(u=>u.id!==actor&&!u.captured&&!u.defeated&&!u.virtual&&Object.values(g.chars).some(c=>c.owner===A&&c.unit===u.id&&!c.defeated&&mine.some(m=>Geo.inRange(m,c,4)))).map(u=>({id:u.id,label:`${u.name} hace una acción como si se activara`}));
  if(!opts.length)return 'endact';
  g.pending={type:'OPCHOICE',player:A,then:'lockhelp',unit:actor,options:[{id:'skip',label:'No elegir otra Unidad'},...opts]};announce(g,`${U.name}: puede elegir otra Unidad aliada a alcance 4 para que haga una acción.`);return 'wait';}
// Tras un movimiento de OPDASH: continuaciones de Jail Break
function jbAfterDash(g,pd){if(pd.after==='report'){return jailReportPlace(g,pd.actor)?'-':null;}
  if(pd.after==='lockhelp'){const r=lockHelp(g,pd.actor);return r==='wait'?'-':r;}
  if(pd.after==='slip'){if(pd.moved&&pd.moved.length)jbNoise(g,1,g.aggressor);return slipNext(g)?'-':null;}
  return null;}
// Slip into the Shadows: «una vez por Turno, cuando un personaje enemigo termina un Avanzar/Correr/Trepar/Saltar/Reposicionarse a alcance 2, cada personaje de esta Unidad puede Correr»
export function jailEnemyMoved(g,ch){if(!jb1(g)||ch.owner===g.aggressor)return;(g.jbSlipQ=g.jbSlipQ||[]).push({ch:ch.id,done:[]});}
export function jailPost(g){if(jb1(g)&&g.pending&&!/^(OP|JCAP|DEPLOY)/.test(g.pending.type)&&jbRelCheck(g))return;if(!g.jbSlipQ||!g.jbSlipQ.length)return;if(!g.pending||/^(OP|JCAP|DEPLOY)/.test(g.pending.type)||g.winner!=null){if(g.winner!=null||!g.pending)g.jbSlipQ=[];return;}slipNext(g);}
function slipNext(g){const A=g.aggressor,q=g.jbSlipQ||[];g.op.slip=g.op.slip||{};
  while(q.length){const it=q[0],ch=g.chars[it.ch];if(!ch||ch.defeated||!jb1(g)){q.shift();continue;}
    const u=Object.values(g.players[A].units).find(x=>!x.captured&&!x.defeated&&!x.virtual&&!it.done.includes(x.id)&&g.op.slip[x.id]!==g.turn&&Object.values(g.chars).some(c=>c.owner===A&&c.unit===x.id&&!c.defeated&&!c.frozen&&Geo.inRange(c,ch,2)));
    if(!u){q.shift();continue;}
    it.done.push(u.id);if(!g.jbResume&&g.pending&&!/^OP/.test(g.pending.type))g.jbResume=g.pending;
    g.pending={type:'OPCHOICE',player:A,then:'slip',unit:u.id,options:[{id:'yes',label:`${u.name}: Slip into the Shadows (cada personaje puede Correr)`},{id:'no',label:'No usarla'}]};
    announce(g,`Un personaje enemigo termina un movimiento a alcance 2 de ${u.name}: puede usar «Slip into the Shadows».`);return true;}
  if(g.jbResume){g.pending=g.jbResume;g.jbResume=null;}
  return false;}
function slipDone(g,pd,id){if(id==='no')return slipNext(g);const A=g.aggressor;g.op.slip[pd.unit]=g.turn;
  const n=Object.values(g.chars).filter(c=>c.owner===A&&c.unit===pd.unit&&!c.defeated).length;
  if(startDash(g,A,n,{kind:'run',unit:pd.unit,free:true,each:true,moved:[],after:'slip',label:'Slip into the Shadows: cada personaje de la Unidad puede Correr'}))return true;return slipNext(g);}
// ---------- Reglas del documento oficial de AMG (Jail Break: Mission Cards) ----------
const jbCapt=g=>Object.values(g.players[g.aggressor].units).filter(u=>u.captured&&!u.defeated&&!u.virtual);
export const jailGuard=(g,p)=>!!(g.op&&g.op.id==='jailbreak'&&g.op.stage===1&&p!==g.aggressor);
const jbUsedT=(g,p,u,id)=>!!(g.used&&g.used[p+':'+u+':'+id]);
const jbMarkT=(g,p,u,id)=>{g.used=g.used||{};g.used[p+':'+u+':'+id]=1;};
const nearObj=(c,o,n)=>Geo.gap(c,{x:o.x,y:o.y,r:o.r||0})<=Geo.rangeMM(n)+1e-9;
// Un popup de Jail Break que interrumpe un estado normal: se guarda el pendiente y se restaura al terminar
const jbOpen=(g,pd)=>{if(!g.jbResume&&g.pending&&!/^OP/.test(g.pending.type))g.jbResume=g.pending;g.pending=pd;};
const jbRestore=g=>{if(!g.pending&&g.jbResume){g.pending=g.jbResume;g.jbResume=null;}};
const momSides=g=>[0,1].filter(q=>g.meter.dom[q].length&&!g.meter.struggle);
// El Aggressor retira Momentum (obligatorio: op.momLeft; opcional: op.momOpt). Devuelve true si queda una decisión pendiente
function jbMomRun(g,after){const op=g.op,A=g.aggressor;op.momAfter=after;
  if(!(op.momLeft>0)&&!op.momOpt){return jbMomFinish(g);}
  const sd=momSides(g);
  if(!sd.length){op.momLeft=0;op.momOpt=false;return jbMomFinish(g);}
  if(sd.length===1&&!op.momOpt){return jbMomDone(g,String(sd[0]));}
  const opts=sd.map(q=>({id:String(q),label:`Retirar un Momentum del lado del jugador ${q+1}`}));if(op.momOpt)opts.unshift({id:'skip',label:'No retirar Momentum'});
  const pm={type:'OPCHOICE',player:A,then:'jmom',options:opts};if(after==='jstage2')g.pending=pm;else jbOpen(g,pm);announce(g,op.momOpt?'El Aggressor puede retirar 1 Momentum del Struggle Tracker.':`El Aggressor retira Momentum del Struggle Tracker (${op.momLeft} por retirar).`);return true;}
export function jbMomDone(g,id){const op=g.op;
  if(id!=='skip'){removeMomentum(g.meter,+id,g.log);announce(g,`Se retira un Momentum del lado del jugador ${+id+1}.`);if(op.momLeft>0)op.momLeft--;}
  op.momOpt=false;return jbMomRun(g,op.momAfter);}
function jbMomFinish(g){const op=g.op,a=op.momAfter;op.momAfter=null;
  if(a==='jstage2'){jail2Start(g);return !!g.pending;}
  jbRestore(g);return !!g.pending;}
// «Requesting Heightened Security Level» (final de cada Turno del Aggressor, antes del fin de Etapa)
function jbHeightened(g){const op=g.op,core=g.objectives.find(o=>o.id===JAIL.core);if(!core||!(op.security>0))return;
  if(!contesting(g,core)[1-g.aggressor].length)return;
  const r=rngOf(g),f=rollAttack(r,deftAdj(g,g.aggressor,3));save(g,r);const k=f.filter(x=>x==='XP').length;
  announce(g,`Requesting Heightened Security Level: una Unidad enemiga disputa el Access Core; el Aggressor tira ${f.length} dados de ataque (${f.join(', ')}).`);
  if(k>0){op.security--;announce(g,`Hay ${k} resultado(s) de Pericia: se retira una ficha de Daño del Security Level (quedan ${op.security}).`);}else announce(g,'No hay resultados de Pericia: el Security Level no cambia.');}
// «Releasing Containment Fields»: un Containment Field con 4 o más fichas de Daño queda Released
export function jbRelCheck(g){if(!jb1(g)||g.winner!=null)return false;const op=g.op,A=g.aggressor;op.fieldDmg=op.fieldDmg||{};
  const f=g.objectives.find(o=>o.kind==='field'&&o.active&&(op.fieldDmg[o.id]||0)>=4);if(!f)return false;
  const cand=jbCapt(g).filter(u=>Object.values(g.chars).some(c=>c.owner===A&&c.unit===u.id&&!c.defeated&&nearObj(c,f,1)));
  announce(g,`El Containment Field ${f.id} tiene ${op.fieldDmg[f.id]} fichas de Daño: queda Released.`);
  if(cand.length>1){jbOpen(g,{type:'OPCHOICE',player:A,then:'jrel',field:f.id,options:cand.map(u=>({id:u.id,label:`Liberar a ${u.name}`}))});announce(g,'El Aggressor elige una Unidad Captured a alcance 1 del Containment Field: deja de estar Captured.');return true;}
  return jbRelDone(g,f.id,cand.length?cand[0].id:null);}
export function jbRelDone(g,fid,uid){const op=g.op,A=g.aggressor,f=g.objectives.find(o=>o.id===fid);
  if(uid){const u=g.players[A].units[uid];u.captured=false;restoreAbilities(u);for(const c of Object.values(g.chars))if(c.owner===A&&c.unit===uid)c.frozen=false;announce(g,`${u.name} ya no está Captured.`);}
  else announce(g,'No hay ninguna Unidad Captured a alcance 1 del Containment Field.');
  op.fieldDmg[fid]=0;f.active=false;announce(g,`Se retiran todas las fichas de Daño de ${fid} y el objetivo pasa a su cara Inactiva.`);
  op.momOpt=true;op.momLeft=0;return jbMomRun(g,'resume');}
// «Press for Information» (habilidad Activa de las Unidades del Sentinel durante la Etapa I)
export function pressOptions(g,p,unitId){if(!jailGuard(g,p))return[];const U=g.players[p].units[unitId];if(!U||U.defeated||U.offDuty||U.captured)return[];
  if(jbUsedT(g,p,unitId,'jb_press')||g.players[p].force.cur<xc(U))return[];
  const mine=Object.values(g.chars).filter(c=>c.owner===p&&c.unit===unitId&&!c.defeated&&!c.virtual),out=[];
  for(const f of g.objectives.filter(x=>x.kind==='field'&&x.active)){if(!mine.some(c=>nearObj(c,f,2)))continue;
    for(const u of jbCapt(g))if(Object.values(g.chars).some(c=>c.owner===g.aggressor&&c.unit===u.id&&!c.defeated&&nearObj(c,f,1)))out.push({type:'JB_PRESS',field:f.id,unit:u.id});}
  return out;}
export function pressApply(g,p,unitId,act){const A=g.aggressor,U=g.players[p].units[unitId],T=g.players[A].units[act.unit];
  g.players[p].force.cur-=xc(U);jbMarkT(g,p,unitId,'jb_press');
  announce(g,`${U.name} usa «Press for Information» sobre ${T.name} (Containment Field ${act.field}).`);
  if(T.damage>0){announce(g,`${T.name} ya tiene Daño: no se tira.`);return;}
  const r=rngOf(g),f=rollAttack(r,3);save(g,r);const k=f.filter(x=>x==='XP').length;
  announce(g,`Press for Information: 3 dados de ataque (${f.join(', ')}); ${k} resultado(s) de Pericia.`);
  if(k>0){applyDamage(g,A,act.unit,k,{press:true});gainSuspicion(g,1,'Press for Information');}}
// «Reporting for Duty»: antes de activar una Unidad Off Duty
export function jailReportStart(g,unitId){const S=1-g.aggressor,U=g.players[S].units[unitId];g.current=unitId;g.phase='activation';g.activationEnded=false;
  const opts=Object.values(g.players[S].units).filter(u=>!u.defeated&&!u.virtual&&!u.offDuty&&Object.values(g.chars).some(c=>c.owner===S&&c.unit===u.id&&!c.defeated)).map(u=>({id:u.id,label:`${u.name}: cada personaje puede Correr`}));
  announce(g,`${U.name} está Off Duty y va a activarse: Reporting for Duty.`);
  if(!opts.length)return jailReportPlace(g,unitId);
  g.pending={type:'OPCHOICE',player:S,then:'report',unit:unitId,options:opts};return true;}
function jailReportChosen(g,pd,id){const S=1-g.aggressor,n=Object.values(g.chars).filter(c=>c.owner===S&&c.unit===id&&!c.defeated).length;
  if(startDash(g,S,n,{kind:'run',unit:id,owner:S,free:true,each:true,moved:[],after:'report',actor:pd.unit,label:'Reporting for Duty: cada personaje de la Unidad elegida puede Correr'}))return 'wait';
  return jailReportPlace(g,pd.unit);}
export function jailReportPlace(g,unitId){const S=1-g.aggressor,q=(g.op.off||[]).filter(c=>c.owner===S&&c.unit===unitId).map(c=>c.id);
  if(!q.length){jailReportDone(g,unitId);return false;}
  g.pending={type:'DEPLOY',player:S,order:[S],idx:0,phase:'jfree',jail:true,report:unitId,queue:q,anchor:null,stanceQueue:[]};
  announce(g,'Reporting for Duty: el Sentinel pone todos los personajes de la Unidad activada a alcance 2 del Security Desk.');return true;}
// Slice (habilidad Activa del Aggressor): 0-3 de Noise; elige un Containment Field disputado; 3 + Noise dados de defensa; cada Bloqueo/Pericia = ficha de Daño
export function sliceOptions(g,p,unitId){if(!jb1(g)||p!==g.aggressor)return[];const U=g.players[p].units[unitId];if(!U||U.captured||U.defeated)return[];if(jbUsedT(g,p,unitId,'jb_slice')||g.players[p].force.cur<xc(U))return[];
  const mine=Object.values(g.chars).filter(c=>c.owner===p&&c.unit===unitId&&!c.defeated),out=[];
  for(const f of g.objectives.filter(x=>x.kind==='field'&&x.active)){if(!mine.some(c=>contesting(g,f)[p].some(x=>x.id===c.id)))continue;for(let n=0;n<=3;n++)out.push({type:'JB_SLICE',field:f.id,noise:n});}
  return out;}
export function sliceApply(g,p,unitId,act){const f=g.objectives.find(x=>x.id===act.field);g.players[p].force.cur-=xc(g.players[p].units[unitId]);jbMarkT(g,p,unitId,'jb_slice');jbNoise(g,act.noise,p);
  const r=rngOf(g),faces=rollDefense(r,3+act.noise);save(g,r);const k=faces.filter(x=>x==='BLOCK'||x==='XP').length;g.op.fieldDmg=g.op.fieldDmg||{};g.op.fieldDmg[f.id]=(g.op.fieldDmg[f.id]||0)+k;
  announce(g,`${unitName(g,p,unitId)} usa «Slice» (${act.noise} de Noise): ${3+act.noise} dados de defensa (${faces.join(', ')}); ${k} ficha(s) de Daño sobre ${f.id} (total ${g.op.fieldDmg[f.id]}).`);}

setRunQueue(runQueue);

// ===== «Deft»: tirada de misión inminente al final de la activación =====
export function missionRollN(g,p){const op=g.op;if(!op||!g.adv)return 0;const agg=g.aggressor;
  if(op.id==='jailbreak'){const core=g.objectives.find(o=>o.id===JAIL.core);if(!core||p!==agg)return 0;
    if(op.stage===1)return (op.security>0&&contesting(g,core)[1-agg].length)?3:0;
    if(op.stage2Turn===g.turn)return 0;
    if(!contesting(g,core)[agg].length)return 0;return 2+g.objectives.filter(o=>o.kind==='guard'&&o.active&&o.control===agg).length;}
  if(op.id==='extract'||op.stage!==2)return 0;
  if(!g.objectives.some(o=>o.active&&o.control===p&&contesting(g,o)[p].length>0))return 0;
  const me=controlledBy(g,p),opp=controlledBy(g,1-p),plus=me>=opp?1:0;return p===agg?2+plus:0;}
export function deftGate(g,p){if(g.deftSel||g.pending||g.deftDone===g.turn+':'+p)return false;if(!deftHolder(g,p))return false;const n=missionRollN(g,p);if(!n)return false;
  const options=[{id:'d:+1',label:`Añadir 1 dado (${n+1} dados)`},{id:'d:0',label:`No modificar (${n} dados)`}];if(n>1)options.push({id:'d:-1',label:`Quitar 1 dado (${n-1} dados)`});
  g.pending={type:'OPCHOICE',player:p,then:'deft',key:g.turn+':'+p,options};announce(g,`«Deft»: la Carta de Misión va a tirar ${n} dados; el jugador puede añadir o quitar 1.`);return true;}
setContesting(contesting);
