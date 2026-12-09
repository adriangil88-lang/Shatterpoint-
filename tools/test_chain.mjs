import fs from 'fs';
import {Policy} from '/home/claude/work/ui/engine/ai/policy.js';
import {newGame,startGame} from '/home/claude/work/ui/engine/game.js';
import * as OP from '/home/claude/work/ui/engine/ops.js';
import {addMomentum} from '/home/claude/work/ui/engine/meter.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:d.abilityImpl};};
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
const mkg=(seed,stage)=>{const g=startGame(newGame({mode:'keyops',op:'trigger',aggressor:0,seed,players:[{units:[mk(names[0]),mk(names[5])],force:3},{units:[mk(names[9]),mk(names[14])],force:3}],objectives:OP.opObjectives('trigger'),objectiveSets:[],terrain:[]}));g.op=g.op||OP.newOp('trigger',stage||1);g.op.stage=stage||1;return g;};
// Estructura (2047-2050): consolas = O1,O2,O6,O7 ; generadores = O3,O4,O5
const T0=OP.TRIGGER;T(T0.consoles.join()==='O1,O2,O6,O7'&&T0.generators.join()==='O3,O4,O5','2047/2050 consolas y generadores');
const g=mkg(5,1);
T(g.objectives.filter(o=>o.kind==='generator').length===3&&g.objectives.filter(o=>o.kind==='console').length===4,'objetivos: 3 generadores + 4 consolas');
// 2057: Core Shield Armored Target con 10 casillas; cada opción cubre la siguiente si coincide
T(OP.CORE_BOXES.length===10,'2057 10 casillas en el Damage Tracker');
g.op.core=0;T(OP.coverBox(g,['D1'])&&g.op.core===1,'cubre casilla 1 con D1');
T(!OP.coverBox(g,['PIN'])&&g.op.core===1,'casilla 2 no admite PIN');
OP.coverBox(g,['D2']);T(OP.coverBox(g,['DASH'])&&g.op.core===3,'casilla 3 admite DASH');
g.op.core=4;T(OP.coverBox(g,['EXPOSE'])&&g.op.core===5,'casilla 5 admite condición (EXPOSE)');
// 2067: destruido al cubrir todas
g.op.core=9;OP.coverBox(g,['PIN','D1']);T(OP.coreDestroyed(g),'2067 Core destruido al cubrir las 10');
// 2062-2066 Sound the Alarm: dados = consolas controladas + 1 si controla generador; efectos por cara
const sa=(seed)=>{const h=mkg(seed,1);h.op.core=4;for(const o of h.objectives){o.active=true;o.control=null;}
  h.objectives.filter(o=>o.kind==='console'&&['O1','O2'].includes(o.id)).forEach(o=>o.control=1);h.objectives.find(o=>o.id==='O3').control=1;
  const m0=[h.meter.dom[0].length,h.meter.dom[1].length];addMomentum(h.meter,1);addMomentum(h.meter,1);const mm=h.meter.dom[1].length;
  const n0=h.log.length;const hits=OP.soundAlarm(h,1);const line=h.log.slice(n0).map(x=>x.text).find(t=>/^Sound the Alarm: \d/.test(t))||'';
  return{h,hits,line,mm};};
let sawX=0,sawM=0,sawH=0,sawC=0,cnt=0;
for(let s=1;s<=60;s++){const{h,hits,line,mm}=sa(s);const faces=(line.match(/\(([^)]*)\)/)||[,''])[1].split(', ');
  T(/Sound the Alarm: 3 dados/.test(line),'2062 3 dados (2 consolas + 1 generador)');
  if(faces.includes('XP')){sawX++;T(h.op.core===3,'2065 XP retira ficha de la última casilla cubierta');}else T(h.op.core===4,'sin XP no cambia el Core');
  if(faces.includes('MISS')){sawM++;T(h.meter.dom[1].length===mm-1,'2066 MISS retira un Momentum del Sentinel');}else T(h.meter.dom[1].length===mm,'sin MISS no retira Momentum');
  T(hits===(faces.includes('HIT')?1:0),'2064 HIT → un solo Correr');if(faces.includes('HIT'))sawH++;
  if(faces.includes('CRIT')){sawC++;T((h.op.q||[]).some(q=>q.k==='crit'),'2063 CRIT encola quitar condición');}cnt++;}
T(sawX&&sawM&&sawH&&sawC,'las 4 caras ejercitadas ('+[sawX,sawM,sawH,sawC]+')');
// sin objetivos controlados no se tira (n<=0)
{const h=mkg(3,1);for(const o of h.objectives)o.control=null;T(OP.soundAlarm(h,1)===0&&!(h.log.some(x=>/Sound the Alarm: \d/.test(x.text||''))),'2062 sin consolas ni generador: no tira');}
// Etapa II
const g2=mkg(7,1);OP.enterStage2(g2);T(g2.op.stage===2&&g2.objectives.filter(o=>o.active).map(o=>o.id).sort().join()==='O1,O2,O3,O5,O6,O7','Etapa II: solo Dataports activos (O4 inactivo)');
T(g2.op.chain.map(s=>s.face).join()==='XP,XP,HIT,HIT,HIT','Rastreador: 2 Pericia + 3 Impacto');
// Slicing Spikes: dados 2 (+1 si controla ≥), rellena casillas; victoria al completar
{const h=mkg(11,1);OP.enterStage2(h);h.op.chain.forEach(s=>s.filled=true);h.op.chain[4].filled=false;h.op.chain[3].filled=false;
 for(let s=1;s<=80&&!h.winner;s++){h.op.chain[4].filled=false;h.op.chain[3].filled=false;h.rngState=s*7919;h.objectives.find(o=>o.id==='O1').control=0;
  const ch=Object.values(h.chars).find(c=>c.owner===0);const O=h.objectives.find(o=>o.id==='O1');ch.x=O.x;ch.y=O.y;OP.opTurnEnd(h,0);}
 T(h.winner===0&&h.phase==='over','Aggressor completa el Rastreador y gana');}
console.log(ok+' ok',f+' fallos');
// Target the Leaders (2030-2031): solo en Trigger a Chain Reaction; Unidad de Apoyo Herida → sin Momentum
import {applyDamage} from '/home/claude/work/ui/engine/effects.js';
{let f2=0;const t2=(c,m)=>{if(!c){f2++;console.log('FALLO',m);}};
 const sup=(g,o)=>Object.values(g.players[o].units).find(u=>u.role==='Supporting');
 for(const [opid,expect] of [['trigger',0],['extract',1]]){
  const h=mkg(21,1);h.op.id=opid;h.meter.ko=true;let o=1;let u=sup(h,o);if(!u){o=0;u=sup(h,0);}
  if(!u){u=Object.values(h.players[1].units)[0];u.role='Supporting';o=1;}
  h.momQueue=[];h.current=null;u.role='Supporting';applyDamage(h,o,u.id,u.stamina);
  t2(u.wounded,'herida');t2((h.momQueue||[]).length===expect,'Target the Leaders en '+opid+': momQueue='+(h.momQueue||[]).length);}
 // Primaria herida → sí Momentum en Trigger
 const h=mkg(22,1);h.meter.ko=true;h.momQueue=[];h.current=null;const u=Object.values(h.players[1].units).find(x=>!x.virtual);u.role='Primary';applyDamage(h,1,u.id,u.stamina);t2(h.momQueue.length===1,'Primaria herida: sí hay Momentum');
 console.log(f2?'chain2 fallos '+f2:'chain2 ok');if(f2)process.exit(1);}
// Morale Boost (2032-2035, 2069), Strength of Purpose (2026-2029), fin de Etapa I (2068-2070)
{let f3=0;const t3=(c,m)=>{if(!c){f3++;console.log('FALLO',m);}};
 const real=(h,o)=>Object.values(h.players[o].units).filter(x=>!x.virtual);
 // (b) sin Herida/Lesión: quita todo el Daño y condiciones; luego Reposicionar (brep en la cola)
 let h=mkg(31,1);let u=real(h,0)[0];u.damage=3;u.status={STRAIN:1,PIN:1};u.wounded=false;u.injuries=0;h.op.q=[];
 OP.moraleBoost(h,0,u.id);t3(u.damage===0&&Object.keys(u.status).length===0,'2034 sin Herida/Lesión: quita todo Daño y condiciones');
 t3(h.op.q.some(x=>x.k==='brep'),'2035 un personaje puede Reposicionarse');
 // (a) con ficha de Herida: quita la ficha, hasta 5 de Daño y una condición
 h=mkg(32,1);u=real(h,0)[0];u.wounded=true;u.injuries=0;u.damage=u.stamina;u.status={EXPOSE:1};h.op.q=[];
 OP.moraleBoost(h,0,u.id);t3(!u.wounded&&u.damage===Math.max(0,u.stamina-5)&&Object.keys(u.status).length===0,'2033 con Herida: quita ficha, 5 de Daño y 1 condición ('+u.damage+')');
 // (a) con Lesión (sin Herida): quita una Lesión; con varias condiciones elige una (cola bcond)
 h=mkg(33,1);u=real(h,0)[0];u.wounded=false;u.injuries=2;u.damage=2;u.status={EXPOSE:1,PIN:1};h.op.q=[];
 OP.moraleBoost(h,0,u.id);t3(u.injuries===1&&u.damage===0,'2033 con Lesión: quita una Lesión y el Daño');t3(Object.keys(u.status).length===2&&h.op.q.some(x=>x.k==='bcond'),'una condición a elegir (no quita ambas)');
 // Herida + Lesión: elige cuál quitar (btok), solo UNA
 h=mkg(34,1);u=real(h,0)[0];u.wounded=true;u.injuries=1;h.op.q=[];OP.moraleBoost(h,0,u.id);t3(u.wounded&&u.injuries===1&&h.op.q.some(x=>x.k==='btok'),'2033 «up to one» Herida o Lesión: pregunta cuál');
 // Strength of Purpose: opciones = Momentum de cualquier lado con fichas + Morale Boost a cualquier aliada
 h=mkg(35,1);h.meter.dom[0]=[];h.meter.dom[1]=[];addMomentum(h.meter,1);const so=OP.sopOptions(h,0);
 t3(so.some(o=>o.id==='mom1')&&!so.some(o=>o.id==='mom0'),'2028 solo lados con Momentum');t3(real(h,0).every(x=>so.some(o=>o.id==='boost:'+x.id)),'2029 Morale Boost a cualquier Unidad aliada');
 const n0=h.meter.dom[1].length;OP.sopApply(h,0,'mom1');t3(h.meter.dom[1].length===n0-1,'2028 retira un Momentum');
 // Fin de Etapa I: cada jugador elige una aliada (Morale Boost) y se retira un Momentum de cada lado; luego Etapa II
 h=mkg(36,1);addMomentum(h.meter,0);addMomentum(h.meter,1);addMomentum(h.meter,1);const a0=h.meter.dom[0].length,a1=h.meter.dom[1].length;h.op.core=10;
 OP.endStage1(h);t3(h.meter.dom[0].length===a0-1&&h.meter.dom[1].length===a1-1,'2069 retira un Momentum de cada lado');
 t3(h.pending&&h.pending.type==='OPCHOICE'&&h.pending.then==='boost'&&h.pending.player===0,'2068 el jugador 1 elige Unidad aliada');
 h.pending=null;OP.runQueue(h);
 const seen=[];let guard=0;h=mkg(37,1);h.op.core=10;OP.endStage1(h);
 while(h.pending&&guard++<20){const pd=h.pending;seen.push(pd.player+':'+pd.then);if(pd.type==='OPDASH'){const A=OP.opLegal(h);h.pending=null;pd.left=0;OP.runQueue(h);continue;}
   const pick=pd.options[0].id;h.pending=null;OP.opApply(h.pending?h:Object.assign(h,{pending:pd}),{type:'OPCHOICE_PICK',id:pick});}
 t3(seen.filter(s=>s.endsWith(':boost')).length===2&&seen.some(s=>s.startsWith('0:'))&&seen.some(s=>s.startsWith('1:')),'2068 ambos jugadores eligen ('+seen.join(',')+')');
 t3(h.op.stage===2,'2070 pasa a la Etapa II (stage='+h.op.stage+')');
 console.log(f3?'chain3 fallos '+f3:'chain3 ok');if(f3)process.exit(1);}
// Ataque al Shield Generator (2051-2056, 2059-2060)
import {opLegal,opApply} from '/home/claude/work/ui/engine/ops.js';
{let f4=0;const t4=(c,m)=>{if(!c){f4++;console.log('FALLO',m);}};
 const setup=(seed)=>{const h=mkg(seed,1);h.phase='play';for(const o of h.objectives){o.active=true;o.control=null;}
  const G=h.objectives.find(o=>o.id==='O3');const ch=Object.values(h.chars).find(c=>c.owner===0&&!c.virtual);h.current=ch.unit;h.active=0;
  for(const c of Object.values(h.chars)){if(c.owner===1){c.x=2000;c.y=2000;}}
  for(const c of Object.values(h.chars)){if(c.owner===0&&c.id!==ch.id){c.x=1500;c.y=1500;}}
  ch.x=G.x;ch.y=G.y;ch.z=0;return{h,G,ch};};
 let {h,G,ch}=setup(41);
 t4(OP.coreOptions(h,0).length===0,'2053 generador no controlado por el Aggressor: sin opciones');
 G.control=0;const o1=OP.coreOptions(h,0);t4(o1.some(o=>o.gen==='O3'),'2052 melee/distancia sobre generador disputado y controlado ('+o1.length+')');
 h.current=Object.values(h.chars).find(c=>c.owner===0&&c.unit!==ch.unit).unit;t4(OP.coreOptions(h,0).length===0,'2051 solo la Unidad que acaba de activarse');
 h.current=ch.unit;
 // 2054: a distancia no puede si está Engaged
 const foe=Object.values(h.chars).find(c=>c.owner===1);const gg=h.chars[ch.id];foe.x=gg.x+gg.base/2+foe.base/2;foe.y=gg.y;foe.z=0;foe.placed=true;foe.defeated=false;
 t4(!OP.coreOptions(h,0).some(o=>o.kind==='ranged'),'2054 Engaged: sin ataque a distancia');
 // flujo completo: defensa del Core la tira el Sentinel, daño al Core, jolt si hay MISS
 let sawJolt=0,sawNoJolt=0,coreMoved=0;
 for(let seed=1;seed<=40;seed++){const S=setup(100+seed);S.G.control=0;for(const c of Object.values(S.h.chars))if(c.owner===1){c.x=2500;c.y=2500;}
  S.h.rngState=seed*104729;if(!OP.startCoreAttack(S.h,0))continue;let pd=S.h.pending;opApply(S.h,{type:'OPCORE_ATTACK',char:S.ch.id,kind:pd.options.find(o=>o.char===S.ch.id).kind,gen:'O3'});
  let guard=0,jolt=false,atk=null;
  while(S.h.pending&&guard++<60){const p2=S.h.pending;let act;
   if(p2.then==='miss'){jolt=true;t4(p2.options.map(o=>o.id).join()==='dmg,disarm','2060 elige sufrir 1 de daño o ganar Desarme');act={type:'OPCHOICE_PICK',id:'disarm'};}
   else{const L=opLegal(S.h);act=L.find(a=>/^TREE_PICK|TARGET_PICK|REACT_USE/.test(a.type)&&false)||L.find(a=>/SKIP|NONE|DONE|NO/.test(a.type))||L[0];}
   if(!act)break;try{opApply(S.h,act);}catch(e){t4(false,'excepción '+e.message);break;}}
  if(jolt)sawJolt++;else sawNoJolt++;if(S.h.op.core>0)coreMoved++;
  t4(!S.h.chars.__core,'el Core virtual se elimina tras el ataque');}
 t4(sawJolt>0&&sawNoJolt>0,'jolt exercitado ('+sawJolt+'/'+sawNoJolt+')');
 console.log(f4?'chain4 fallos '+f4:'chain4 ok (core cubierto en '+coreMoved+')');if(f4)process.exit(1);}
// Estructura KO: 2084 el Aggressor es el Primer Jugador; 2075-2076 cambio de Stage; 2153-2155 Armored Target
{let f5=0;const t5=(c,m)=>{if(!c){f5++;console.log('FALLO',m);}};
 for(const aggr of [0,1]){const h=startGame(newGame({mode:'keyops',op:'trigger',aggressor:aggr,seed:50+aggr,players:[{units:[mk(names[0]),mk(names[5])],force:3},{units:[mk(names[9]),mk(names[14])],force:3}],objectives:OP.opObjectives('trigger'),objectiveSets:[],terrain:[]}));
  t5(h.aggressor===aggr,'2081/2082 papel asignado');t5(h.active===aggr||(h.pending&&h.pending.player===aggr),'2084 el Aggressor es el primer jugador (activo '+h.active+', pending '+(h.pending&&h.pending.player)+')');}
 const h=mkg(60,1);for(const o of h.objectives){o.control=0;o.priority=true;}OP.enterStage2(h);
 t5(h.objectives.every(o=>o.control==null&&!o.priority),'2075 nueva Stage: se retiran todas las fichas de Control y prioridad');
 t5(h.objectives.filter(o=>o.active).map(o=>o.id).sort().join()==='O1,O2,O3,O5,O6,O7','2076 objetivos según el mapa de la nueva Stage');
 const k=mkg(61,1);k.op.core=0;t5(!OP.coverBox(k,['PIN','EXPOSE'])&&k.op.core===0,'2153 opción sin icono coincidente: no se cubre la casilla');
 k.op.core=9;t5(OP.coverBox(k,['PIN'])&&OP.coreDestroyed(k),'2154 todas cubiertas: Armored Target destruido');
 console.log(f5?'chain5 fallos '+f5:'chain5 ok');if(f5)process.exit(1);}
