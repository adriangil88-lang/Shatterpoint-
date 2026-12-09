import {advStageStart,deftAdj} from './advantage.js';
// «Jail Break!» — Key Operation (cartas 1186/1187/Etapa II/1188). Lógica pura sobre g.op; las decisiones se piden desde ops.js.
import {RNG} from './rng.js';
import {rollAttack} from './dice.js';
import {contesting,controlledBy} from './objectives.js';
import * as Geo from './geometry.js';
import {addMomentum} from './meter.js';
const rngOf=g=>{const r=new RNG(1);r.s=g.rngState;return r;};
const save=(g,r)=>{g.rngState=r.s;};
const announce=(g,text)=>{g.log.push({t:'announce',text});};
// Posiciones EXACTAS: script del mod (Checker «Jailbreak»: rejilla 3×3 a ±10", tablero de 36").
const F=(x,z)=>[0.5+x/36,0.5+z/36];
export const JAIL={id:'jailbreak',name:'Jail Break!',
  pos:{J1:F(0,-10),J2:F(-10,0),J3:F(10,0),J4:F(-10,-10),J5:F(10,-10),J6:F(-10,10),J7:F(10,10),J8:F(0,0)},
  desk:F(0,10),core:'J8',fields:['J1','J2','J3'],guards:['J4','J5','J6','J7'],
  // Operation Pool (carta 1186): 3 Impacto(asterisco), 3 Pericia(gota), 2 Fallo, 1 Crítico(círculo), 1 Bloqueo(mira)
  pool:['HIT','HIT','HIT','XP','XP','XP','MISS','MISS','CRIT','BLOCK'],
  // Tabla de Suspicion (carta 1187)
  susp:{CRIT:2,HIT:1,XP:0,MISS:0,BLOCK:2},
  suspSpaces:10,security:4,
  // Access Code Tracker (carta 1188): cada Secuencia tiene 7 casillas; cada casilla acepta una o dos caras de dado de ataque
  seq:[['XP'],['MISS'],['HIT'],['HIT'],['XP','CRIT'],['MISS','CRIT'],['HIT','CRIT']]};
export function jailObjectives(FIELD){const out=[];for(const [id,[u,v]] of Object.entries(JAIL.pos)){
  const stage1=JAIL.core===id||JAIL.fields.includes(id);
  out.push({id,x:Math.round(u*FIELD),y:Math.round(v*FIELD),z:0,active:stage1,control:null,kind:id===JAIL.core?'core':(JAIL.fields.includes(id)?'field':'guard')});}
  return out;}
export function jailNew(stage){return{id:'jailbreak',stage:stage||1,pool:[...JAIL.pool],noise:[],susp:0,alarm:false,stepTurn:-1,q:[],
  security:JAIL.security,code:[JAIL.seq.map(f=>({faces:f,filled:false})),JAIL.seq.map(f=>({faces:f,filled:false}))],codeTurn:-1};}
// Noise: se roban fichas del Pool y se ponen boca abajo en el área de Noise
export function makeNoise(g,n,who){const op=g.op;if(!op||op.id!=='jailbreak'||op.stage!==1||n<=0)return 0;let drawn=0;
  const r=rngOf(g);for(let i=0;i<n&&op.pool.length;i++){const k=r.int(op.pool.length);op.noise.push(op.pool.splice(k,1)[0]);drawn++;}save(g,r);
  announce(g,`${who===g.aggressor?'El Aggressor':'El Sentinel'} hace ${n} de Noise: ${drawn} ficha(s) de Operación pasan boca abajo al área de Noise (quedan ${op.pool.length} en el Pool).`);
  if(!op.pool.length&&!op.alarm){op.alarm=true;announce(g,'No quedan fichas en el Operation Pool: el Sentinel hace sonar la alarma. La Etapa terminará al final del Turno.');}
  return drawn;}
export function gainSuspicion(g,n,why){const op=g.op;if(n<=0||op.stage!==1)return;const before=op.susp;op.susp=Math.min(JAIL.suspSpaces,op.susp+n);
  announce(g,`El Sentinel gana ${n} de Suspicion${why?` (${why})`:''}: ${op.susp}/${JAIL.suspSpaces} casillas cubiertas.`);
  if(op.susp>=JAIL.suspSpaces&&!op.alarm){op.alarm=true;announce(g,'El Suspicion Tracker está completo: el Sentinel hace sonar la alarma. La Etapa terminará al final del Turno.');}}
// Final de cada Turno del Sentinel, antes de comprobar el fin de etapa: se revelan las fichas de Noise
export function revealNoise(g){const op=g.op;if(!op.noise.length)return;let tot=0;const names={CRIT:'Crítico',HIT:'Impacto',XP:'Pericia',MISS:'Fallo',BLOCK:'Bloqueo'};
  const list=op.noise.map(t=>{tot+=JAIL.susp[t];return `${names[t]} (${JAIL.susp[t]})`;});
  announce(g,`Se revelan las fichas de Noise: ${list.join(', ')}.`);op.pool.push(...op.noise);op.noise=[];gainSuspicion(g,tot,'fichas reveladas');}
// «Operator» (DOC23, Ventaja del Sentinel): al ir a revelar fichas de Operación del Noise, mira en secreto esas fichas MÁS una adicional del Pool, devuelve una al Pool y revela las demás; luego se aleatoriza el Pool.
// Devuelve true si deja una decisión pendiente (OPCHOICE 'operator'). Reentrante: tras resolverse el Noise queda vacío y revealNoise no hace nada.
export function operatorStart(g){const op=g.op;if(!op||op.id!=='jailbreak'||op.stage!==1||!op.noise.length||!g.adv)return false;
  const sen=1-g.aggressor,V=g.adv[sen],U=V&&g.players[sen].units[V.unit];if(!U||U.defeated||!V.names.includes('Operator'))return false;
  const cand=[...op.noise];op.noise=[];let extra=null;
  if(op.pool.length){const r=rngOf(g);extra=op.pool.splice(r.int(op.pool.length),1)[0];save(g,r);cand.push(extra);}
  op.opCand=cand;const names={CRIT:'Crítico',HIT:'Impacto',XP:'Pericia',MISS:'Fallo',BLOCK:'Bloqueo'};
  announce(g,`${U.name} («Operator»): el Sentinel mira en secreto las fichas de Noise a revelar${extra?' y una ficha adicional del Pool':''}; devuelve una al Pool y se revelan las demás.`);
  g.pending={type:'OPCHOICE',player:sen,then:'operator',options:cand.map((t,i)=>({id:String(i),label:`Devolver al Pool: ${names[t]||t}`}))};return true;}
export function operatorChosen(g,id){const op=g.op,cand=op.opCand||[];op.opCand=null;const i=+id;const ret=cand.splice(i,1)[0];if(ret!==undefined)op.pool.push(ret);
  const names={CRIT:'Crítico',HIT:'Impacto',XP:'Pericia',MISS:'Fallo',BLOCK:'Bloqueo'};let tot=0;
  const list=cand.map(t=>{tot+=JAIL.susp[t];return `${names[t]} (${JAIL.susp[t]})`;});
  announce(g,`«Operator»: el Sentinel devuelve una ficha al Operation Pool. Se revelan las fichas restantes: ${list.join(', ')||'ninguna'}.`);
  op.pool.push(...cand);
  const r=rngOf(g);for(let k=op.pool.length-1;k>0;k--){const j=r.int(k+1);[op.pool[k],op.pool[j]]=[op.pool[j],op.pool[k]];}save(g,r);announce(g,'Se aleatoriza el Operation Pool.');
  gainSuspicion(g,tot,'fichas reveladas');}
// Etapa II: Access Code Tracker
const seqOpen=(op)=>op.code.findIndex(s=>s.some(c=>!c.filled));
export function codeComplete(op){return op.code.every(s=>s.every(c=>c.filled));}
// «Accessing the Blast Doors»: al final de cada Turno del Aggressor
export function accessBlastDoors(g){const op=g.op;const core=g.objectives.find(o=>o.id===JAIL.core);if(!core)return;
  if(!contesting(g,core)[g.aggressor].length)return;
  const guards=g.objectives.filter(o=>o.kind==='guard'&&o.active&&o.control===g.aggressor).length;
  const r=rngOf(g),faces=rollAttack(r,deftAdj(g,g.aggressor,2+guards));save(g,r);announce(g,`Accessing the Blast Doors: ${faces.length} dados de ataque (${faces.join(', ')}).`);
  const si=seqOpen(op);if(si<0)return;
  // «solo puede llenar casillas de una única Secuencia por Turno»: empieza por la primera Secuencia con casillas vacías
  for(const f of faces){const c=op.code[si].find(c=>!c.filled&&c.faces.includes(f));if(c){c.filled=true;announce(g,`Se cubre una casilla de la Secuencia ${si+1} (${op.code[si].filter(x=>x.filled).length}/7).`);}}}
// «Access Denial»: al final de cada Turno del Sentinel
export function accessDenialOk(g){const A=g.objectives.filter(o=>o.active);const c=[0,0];for(const o of A)if(o.control===0||o.control===1)c[o.control]++;return c[1-g.aggressor]>c[g.aggressor];}
export function lockedSeq(op,i){return op.code[i].every(c=>c.filled);}

// ---------- Ganchos de Noise (Etapa I) ----------
const on1=g=>g.op&&g.op.id==='jailbreak'&&g.op.stage===1;
const unitOf=(g,c)=>g.players[c.owner].units[c.unit];
// «Cuando un personaje aliado realiza un [AVANZAR] (flecha simple), haz 1 de Noise» (Aggressor)
export function jailAdvance(g,ch){if(!on1(g)||ch.owner!==g.aggressor)return;makeNoise(g,1,g.aggressor);}
// «Cuando una Unidad aliada usa una habilidad Activa o Reactiva, haz 1 de Noise» (no la genera Slice: «This ability does not generate the 1 Noise…»)
export function jailAbility(g,p,abId){if(!on1(g)||p!==g.aggressor||abId==='jb_slice')return;makeNoise(g,1,g.aggressor);}
// Fin de la activación de una Unidad (paso 6)
export function jailActEnd(g,p,u){if(!on1(g)||!u||u.defeated)return;
  if(p===g.aggressor){if(g.actAttacked&&!g.actWoundedEnemy)makeNoise(g,4,p);return;}
  // Sentinel: personajes de la Unidad a alcance 3 de una Unidad enemiga que no esté Captured (los Off Duty no están a alcance de nadie)
  const mine=Object.values(g.chars).filter(c=>c.owner===p&&c.unit===u.id&&!c.defeated&&!c.virtual&&!unitOf(g,c).offDuty);
  const foes=Object.values(g.chars).filter(c=>c.owner!==p&&!c.defeated&&!c.virtual&&!unitOf(g,c).captured&&!unitOf(g,c).offDuty);
  let n=0;if(mine.some(a=>foes.some(b=>Geo.inRange(a,b,3)))){n=1;if(mine.some(a=>foes.some(b=>Geo.inRange(a,b,2))))n=2;}
  if(n)makeNoise(g,n,p);}
// «Cuando un personaje del Sentinel hace 1 o más de Daño a una Unidad enemiga con un ataque cuerpo a cuerpo, si no está Captured, +4 de Suspicion»
export function jailMeleeDamage(g,attacker,defender,dmg){if(!on1(g)||attacker.owner===g.aggressor||dmg<=0)return;if(unitOf(g,defender).captured)return;gainSuspicion(g,4,'daño cuerpo a cuerpo a una Unidad no Captured');}

// ---------- Preparación: Captured, Off Duty, despliegue y colocación de los Captured ----------
const sqKeys=(g,p)=>[...new Set(Object.values(g.players[p].units).map(u=>u.squad??0))].sort();
const sqNames=(g,p,k)=>Object.values(g.players[p].units).filter(u=>(u.squad??0)===k).map(u=>u.name).join(' + ');
// Captured / Off Duty: sin habilidades Activas ni Reactivas (conservan Innatas e Identidad); se restauran al salir del estado
function muteAbilities(u){if(u.abilBackup)return;u.abilBackup=u.abilityImpl||[];u.abilityImpl=u.abilBackup.filter(a=>a.kind!=='A'&&a.kind!=='R');}
export function restoreAbilities(u){if(!u.abilBackup)return;u.abilityImpl=u.abilBackup;u.abilBackup=null;}
export function jailReportDone(g,unitId){const U=g.players[1-g.aggressor].units[unitId];U.offDuty=false;restoreAbilities(U);
  announce(g,`${U.name} ya no está Off Duty y se activa como normal.`);g.pending=null;g.jbRepDone=unitId;}
function holdChars(g,p,uid,list){for(const c of Object.values(g.chars))if(c.owner===p&&c.unit===uid){list.push(c);delete g.chars[c.id];}}
// Antes del Setup: el Aggressor elige una de sus escuadras (Captured) y el Sentinel una Unidad Secundaria aliada (Off Duty, junto a todas las Primarias)
export function jailSetupStart(g){const A=g.aggressor,ks=sqKeys(g,A);g.op.held=[];g.op.off=[];
  if(ks.length>1){g.pending={type:'OPCHOICE',player:A,then:'jcap',options:ks.map(k=>({id:String(k),label:`Escuadra Captured: ${sqNames(g,A,k)}`}))};announce(g,'Captured: el Aggressor elige una de sus escuadras; todas sus Unidades quedan Captured.');return;}
  jailCapture(g,ks[0]);}
export function jailCapture(g,k){const A=g.aggressor;
  for(const u of Object.values(g.players[A].units))if((u.squad??0)===k){u.captured=true;muteAbilities(u);holdChars(g,A,u.id,g.op.held);}
  announce(g,`Escuadra Captured: ${sqNames(g,A,k)}. Sus Unidades no pueden moverse, ni ser movidas, ni atacar, ni usar habilidades Activas o Reactivas, y no sufren Daño salvo por Press for Information.`);
  const S=1-A,sec=Object.values(g.players[S].units).filter(u=>u.role==='Secondary'&&!u.defeated);
  if(sec.length>1){g.pending={type:'OPCHOICE',player:S,then:'joff',options:sec.map(u=>({id:u.id,label:`Unidad Off Duty: ${u.name}`}))};announce(g,'Off Duty: el Sentinel elige una Unidad Secundaria aliada; esa Unidad y todas las Primarias quedan Off Duty.');return;}
  jailOffDuty(g,sec[0]&&sec[0].id);}
export function jailOffDuty(g,secId){const S=1-g.aggressor;
  for(const u of Object.values(g.players[S].units))if(u.role==='Primary'||u.id===secId){u.offDuty=true;muteAbilities(u);holdChars(g,S,u.id,g.op.off);}
  announce(g,'Off Duty: esas Unidades no se despliegan; sus personajes no se mueven ni están a alcance ni en línea de visión de nadie, y no pueden usar habilidades Activas ni Reactivas (sí Innatas e Identidad). Entran en juego al activarse («Reporting for Duty») o al empezar la Etapa II.');
  jailAfterSetup(g);}
function jailAfterSetup(g){if(g.deploy)startDeployJail(g);else jailCapt(g);}
// -- Despliegue (carta de operación): el Sentinel primero, a alcance 2 del Security Desk; el Aggressor después, lejos de objetivos (2) y enemigos (5)
const freeAt=(g,c,d)=>!Object.values(g.chars).some(o=>o.placed!==false&&o.id!==c.id&&o.x!=null&&Math.hypot(o.x-d.x,o.y-d.y)<o.r+c.r+0.5);
const okT=(g,d)=>!(g.terrain||[]).some(t=>t.impassable&&Geo.overlapsT(d,t));
export function deskPos(FIELD){return{x:Math.round(JAIL.desk[0]*FIELD),y:Math.round(JAIL.desk[1]*FIELD)};}
export function jailDeployOpts(g){const pd=g.pending,c=g.chars[pd.queue[0]]||(g.op.off||[]).find(x=>x.id===pd.queue[0]),out=[],push=(x,y)=>out.push({type:'DEPLOY',char:c.id,x:Math.round(x*10)/10,y:Math.round(y*10)/10});
  const F=Geo.CFG.field;
  if(pd.stage2&&g.op.alarm){const R=Geo.rangeMM(3);for(let x=c.r+5;x<=F-c.r-5;x+=30)for(let y=c.r+5;y<=F-c.r-5;y+=30){const d={x,y,r:c.r};const ed=Math.min(x-c.r,y-c.r,F-x-c.r,F-y-c.r);if(ed<=R&&freeAt(g,c,d)&&okT(g,d))push(x,y);}return out;}
  if(pd.player!==g.aggressor){const D=deskPos(F);
    for(const f of [0,0.3,0.55,0.8,0.97])for(let i=0;i<(f?24:1);i++){const a=i*Math.PI/12,R=f*(Geo.rangeMM(2)+c.r),d={x:D.x+Math.cos(a)*R,y:D.y+Math.sin(a)*R,r:c.r};
      if(Geo.inField(d)&&freeAt(g,c,d)&&okT(g,d))push(d.x,d.y);}
    return out;}
  const foes=Object.values(g.chars).filter(o=>o.owner!==pd.player&&o.placed!==false&&o.x!=null);
  for(let x=c.r+10;x<=F-c.r-10;x+=45)for(let y=c.r+10;y<=F-c.r-10;y+=45){const d={x,y,r:c.r};
    if(g.objectives.some(o=>Geo.gap(d,{x:o.x,y:o.y,r:0})<=Geo.rangeMM(2)+1e-9))continue;
    if(foes.some(o=>Geo.gap(d,o)<=Geo.rangeMM(5)+1e-9))continue;
    if(freeAt(g,c,d)&&okT(g,d))push(x,y);}
  return out;}
// -- Colocación de los Captured (Setup de la Etapa I): el Sentinel elige Unidad Captured + Containment Field distinto cada vez
export function jailCapt(g){const S=1-g.aggressor;const units=[...new Set(g.op.held.map(c=>c.unit))];
  if(!units.length){jailFinish(g);return;}
  const objs=g.objectives.filter(o=>o.kind==='field').map(o=>o.id);
  g.pending={type:'JCAP',player:S,phase:'pick',units,objs,cur:null,queue:[]};announce(g,'Setup de la Etapa I: el Sentinel elige una Unidad Captured y un Containment Field; sus personajes se colocan a alcance 1 del objetivo. Se repite con otro objetivo y otra Unidad hasta colocarlas todas.');
  if(units.length===1&&objs.length===1)jailCaptPick(g,units[0],objs[0]);}
function jailCaptPick(g,unit,obj){const pd=g.pending;pd.cur={unit,obj};pd.units=pd.units.filter(u=>u!==unit);pd.objs=pd.objs.filter(o=>o!==obj);
  const chs=g.op.held.filter(c=>c.unit===unit);pd.queue=chs.map(c=>c.id);pd.phase='place';}
export function jailCaptLegal(g){const pd=g.pending;
  if(pd.phase==='pick'){const out=[];for(const u of pd.units)for(const o of pd.objs)out.push({type:'JCAP_PICK',unit:u,obj:o,label:`${g.players[g.aggressor].units[u].name} → ${o}`});return out;}
  const c=g.op.held.find(x=>x.id===pd.queue[0]),O=g.objectives.find(o=>o.id===pd.cur.obj),out=[];
  for(const f of [0,0.3,0.55,0.8,0.97])for(let i=0;i<(f?24:1);i++){const a=i*Math.PI/12,R=f*(Geo.rangeMM(1)+c.r),d={x:O.x+Math.cos(a)*R,y:O.y+Math.sin(a)*R,r:c.r};
    if(Geo.inField(d)&&freeAt(g,c,d)&&okT(g,d))out.push({type:'DEPLOY',char:c.id,x:Math.round(d.x*10)/10,y:Math.round(d.y*10)/10});}
  return out;}
export function jailCaptApply(g,act){const pd=g.pending;
  if(act.type==='JCAP_PICK'){if(pd.phase!=='pick'||!pd.units.includes(act.unit)||!pd.objs.includes(act.obj))throw new Error('elección ilegal');jailCaptPick(g,act.unit,act.obj);
    announce(g,`El Sentinel coloca ${g.players[g.aggressor].units[act.unit].name} junto a ${act.obj}.`);return;}
  const ok=jailCaptLegal(g).find(a=>a.x===act.x&&a.y===act.y&&a.char===act.char);if(!ok)throw new Error('posición ilegal');
  const i=g.op.held.findIndex(c=>c.id===act.char),c=g.op.held.splice(i,1)[0];c.x=act.x;c.y=act.y;c.z=0;c.placed=true;g.chars[c.id]=c;c.frozen=true;pd.queue.shift();
  if(!pd.queue.length){if(pd.units.length&&pd.objs.length){pd.phase='pick';pd.cur=null;}else{g.pending=null;jailFinish(g);}}}
export function jailFinish(g){
  // los Captured no se mueven; los Off Duty (fuera del campo) tampoco
  for(const c of Object.values(g.chars)){const U=g.players[c.owner].units[c.unit];if(U.captured)c.frozen=true;}
  announce(g,'Etapa I – Breakout: el Suspicion Tracker está en 0, el Security Level tiene 4 fichas de Daño y el objetivo central es el Access Core.');
  if(g.deploy)jailStances(g);}
import {startDeployJail,jailStances} from './deploy.js';

// Cola de movimientos enemigos para «Slip into the Shadows» (se procesa tras cada acción)
export function jailMoved(g,ch){if(!on1(g)||ch.owner===g.aggressor)return;(g.jbSlipQ=g.jbSlipQ||[]).push({ch:ch.id,done:[]});}

// ---------- Etapa II: preparación (transición al final del Turno en que suena la alarma) ----------
const spaceLabel=(op,si,i)=>`Secuencia ${si+1}, casilla ${i+1} (${op.code[si][i].faces.join('/')})`;
export function jail2Start(g){const op=g.op;op.stage=2;op.trans=true;op.stage2Turn=g.turn;op.tokLeft=op.security;op.redLeft=op.alarm?2:0;op.depDone=false;
  announce(g,'Etapa II: «Open the Blast Doors». Las fichas de Daño del Security Level pasan al Access Code Tracker.');
  jail2Run(g);}
// Avanza la transición; devuelve true si queda una decisión pendiente
export function jail2Run(g){const op=g.op,A=g.aggressor,S=1-A;
  if(op.tokLeft>0){const opts=[];op.code.forEach((s,si)=>s.forEach((c,i)=>{if(!c.filled)opts.push({id:`${si}:${i}`,label:`Ficha de Daño en ${spaceLabel(op,si,i)}`});}));
    if(opts.length){g.pending={type:'OPCHOICE',player:A,then:'jtok',options:opts};announce(g,`Coloca una ficha de Daño del Security Level en una casilla vacía distinta del Access Code Tracker (${op.tokLeft} por colocar).`);return true;}op.tokLeft=0;}
  if(op.redLeft>0){const opts=[];op.code.forEach((s,si)=>s.forEach((c,i)=>{if(c.filled)opts.push({id:`${si}:${i}`,label:`Retirar la ficha de ${spaceLabel(op,si,i)}`});}));
    if(opts.length){g.pending={type:'OPCHOICE',player:S,then:'jred',options:[{id:'skip',label:'No retirar más fichas'},...opts]};announce(g,`Red Alert: el Sentinel hizo sonar la alarma y puede retirar fichas de Daño del Access Code Tracker (${op.redLeft} restantes).`);return true;}op.redLeft=0;}
  if(!op.depDone){op.depDone=true;
    const q=Object.values(g.op.off).map(c=>c.id);
    if(q.length){g.pending={type:'DEPLOY',player:S,order:[S],idx:0,phase:'jfree',jail:true,stage2:true,queue:q,anchor:null,stanceQueue:[]};
      announce(g,op.alarm?'El Sentinel pone sus personajes que no están en el campo a alcance 3 de cualquier borde (sonó la alarma).':'El Sentinel pone sus personajes que no están en el campo a alcance 2 del Security Desk.');return true;}}
  return jail2Finish(g);}
function jail2Finish(g){const op=g.op,A=g.aggressor,S=1-A;
  // Se retira el Security Desk; las Unidades Off Duty dejan de estarlo
  for(const u of Object.values(g.players[S].units)){if(u.offDuty)restoreAbilities(u);u.offDuty=false;}
  for(const c of Object.values(g.chars))if(c.hidden)c.hidden=false;
  // «That's Going to Leave a Mark»: cada Unidad Captured gana una ficha de Lesionado y deja de estar Captured; el Sentinel añade 1 Momentum por ficha
  let n=0;for(const u of Object.values(g.players[A].units))if(u.captured){u.captured=false;restoreAbilities(u);u.injuries+=1;n++;announce(g,`${u.name} gana una ficha de Lesionado y deja de estar Captured.`);}
  for(const c of Object.values(g.chars))c.frozen=false;
  for(let k=0;k<n;k++)addMomentum(g.meter,S,g.log);
  if(n)announce(g,`El Sentinel añade ${n} Momentum al Struggle Tracker (una por ficha de Lesionado).`);
  op.trans=false;op.noDesk=true;
  for(const o of g.objectives){o.control=null;o.active=o.kind==='core'||o.kind==='guard';}
  announce(g,'Los Guard Stations (esquinas) y el Access Core están activos; los Containment Fields se han apagado.');
  return advStageStart(g);}
export function jailTokChosen(g,id){const [si,i]=id.split(':').map(Number);g.op.code[si][i].filled=true;g.op.tokLeft--;announce(g,`Se coloca una ficha de Daño en ${spaceLabel(g.op,si,i)}.`);}
export function jailRedChosen(g,id){if(id==='skip'){g.op.redLeft=0;return;}const [si,i]=id.split(':').map(Number);g.op.code[si][i].filled=false;g.op.redLeft--;announce(g,`Red Alert: se retira la ficha de ${spaceLabel(g.op,si,i)}.`);}
// Access Denial: al final de cada Turno del Sentinel
export function jailDenial(g){const op=g.op,S=1-g.aggressor;if(op.denialTurn===g.turn)return false;op.denialTurn=g.turn;if(!accessDenialOk(g))return false;
  const opts=[];op.code.forEach((s,si)=>{if(!s.every(c=>c.filled))s.forEach((c,i)=>{if(c.filled)opts.push({id:`${si}:${i}`,label:`Retirar la ficha de ${spaceLabel(op,si,i)}`});});});
  if(!opts.length)return false;
  g.pending={type:'OPCHOICE',player:S,then:'jden',options:[{id:'skip',label:'No retirar ninguna ficha'},...opts]};announce(g,'Access Denial: el Sentinel controla más objetivos Activos y puede retirar una ficha de una Secuencia no cerrada.');return true;}
export function jailDenChosen(g,id){if(id==='skip')return;const [si,i]=id.split(':').map(Number);g.op.code[si][i].filled=false;announce(g,`Access Denial: se retira la ficha de ${spaceLabel(g.op,si,i)}.`);}
