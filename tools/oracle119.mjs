// ORÁCULO 119 (independiente): PRIORIDADES CAMBIANTES (274-277) y estado inicial de las fichas de Objetivo (303, 304) con la misión «Shifting Priorities» (una ficha de Objetivo prioritario).
// Modelo desde el texto: (275) durante la 2ª y 3ª confrontación, al principio de cada turno se tira un dado de defensa y, según el mapa de la misión, se señala el objetivo ACTIVO correspondiente con la ficha de Objetivo prioritario; en la 1ª confrontación no hay prioridades.
// (277) si ya hay una ficha prioritaria señalando una de las fichas indicadas por el mapa, no se mueve. (276) quien controla un objetivo activo con ficha prioritaria mueve la ficha de Confrontación UNA casilla adicional al final de su turno.
// (303-304) las fichas empiezan inactivas (sólo se activan por la carta de Confrontación); tras elegir mapa quedan activas exactamente las del mapa.
// A) tirada → marca icons[cara] (60 cartas-mapa × 12 semillas); B) con ficha ya puesta en una indicada no se mueve; C) 1ª confrontación: ninguna; D) caras ≈ 1/3 cada una (dado de defensa de 6 caras: 2 bloqueo, 2 pericia, 2 fallo); E) fin de turno real: +1 casilla con prioritaria controlada.
import {mkg,act,legalActions,apply} from './rt.mjs';
import {beginTurn} from '../ui/engine/game.js';
import {MISSIONS as M} from '../ui/engine/missions.js';
const V=[],cnt={A:0,B:0,C:0,D:0,E:0,Econ:0,Esin:0};
const bad=(r,o)=>{if(V.length<20)V.push({regla:r,...o});};
const caras={BLOCK:0,XP:0,MISS:0};
const sp=M.sp;
function escena(seed,fase,idx,mapa){const g=mkg({seed,extra:{missionSets:['sp','sp']}});
 // 303-304: al empezar la partida todas las fichas están en su cara inactiva salvo las de la carta 0 ya elegida
 g.mission.deck[fase]=sp.phases[fase][idx];g.mission.conf=fase;g.mission.map=mapa;g.mission.needMap=null;
 const card=g.mission.deck[fase],mp=card.maps[mapa];for(const o of g.objectives){o.active=mp.active.includes(o.id);o.priority=false;o.control=null;}return {g,card,mp};}
// estado inicial (303-304)
for(let sd=1;sd<=10;sd++){const g=mkg({seed:sd,extra:{missionSets:['sp','sp']}});const c0=g.mission.deck[0];
 const act0=g.objectives.filter(o=>o.active).map(o=>o.id).sort().join(),exp=g.mission.needMap!=null||g.phase==='map_choice'?null:c0.maps[g.mission.map||0].active.slice().sort().join();
 if(exp!==null&&act0!==exp)bad('304 las fichas de Objetivo sólo están activas las que activa la carta de Confrontación',{act0,exp});
 if(g.objectives.some(o=>o.priority))bad('275 en la 1ª confrontación no hay ficha de Objetivo prioritario',{sd});cnt.C++;}
for(const fase of [1,2])for(let idx=0;idx<sp.phases[fase].length;idx++)for(let mapa=0;mapa<sp.phases[fase][idx].maps.length;mapa++)for(let sd=1;sd<=12;sd++){
 const {g,card,mp}=escena(sd*13+idx,fase,idx,mapa);const ids=Object.values(mp.icons);
 beginTurn(g);cnt.A++;
 const marked=g.objectives.filter(o=>o.priority).map(o=>o.id),roll=g.mission.roll;caras[roll]=(caras[roll]||0)+1;
 if(marked.length!==1||marked[0]!==mp.icons[roll])bad('275 la tirada del dado de defensa señala el objetivo del mapa para esa cara',{card:card.name,mapa,roll,marked,esperado:mp.icons[roll]});
 else if(!g.objectives.find(o=>o.id===marked[0]).active)bad('275 se señala un objetivo ACTIVO',{card:card.name,marked});
 // B (277): ya hay ficha en una indicada
 for(const pre of ids){const e=escena(sd*13+idx,fase,idx,mapa);e.g.objectives.find(o=>o.id===pre).priority=true;beginTurn(e.g);cnt.B++;
  const m2=e.g.objectives.filter(o=>o.priority).map(o=>o.id);
  if(m2.length!==1||m2[0]!==pre)bad('277 si ya hay una ficha señalando una de las indicadas, no se mueve',{card:card.name,mapa,pre,despues:m2});}
}
// D: frecuencias de las caras con muchas semillas
{let N=0;const c={BLOCK:0,XP:0,MISS:0};for(let sd=1;sd<=450;sd++){const {g}=escena(sd,1,0,0);beginTurn(g);c[g.mission.roll]++;N++;}cnt.D=N;
 for(const k of Object.keys(c))if(Math.abs(c[k]/N-1/3)>0.07)bad('275 el dado de defensa tiene 2 caras de cada resultado (1/3)',{c,N});}
// E (276): fin de turno real con ficha prioritaria controlada (+1 casilla)
const A='B1 Battle Droids';
for(let i=0;i<24;i++){
 const conPri=i%2===0,nCtl=1+(i>>1)%2; // 1 o 2 objetivos activos controlados
 const g=mkg({seed:200+i,a:[[A,[{x:300,y:300}]]],b:[['B2 Battle Droids',[{x:800,y:850}]]],force:5,extra:{missionSets:['sp','sp']}});
 g.mission.deck[1]=sp.phases[1][0];g.mission.conf=1;g.mission.map=0;g.mission.needMap=null;g.mission.map0=true;
 const pos=[[300,300],[330,300]];
 g.objectives=g.objectives.map((o,k)=>({...o,active:k<2,x:pos[k]?pos[k][0]:o.x+400,y:pos[k]?pos[k][1]:o.y+400,control:null,priority:false}));
 if(nCtl===1)g.objectives[1].x=700,g.objectives[1].y=700; // sólo uno al alcance
 if(conPri)g.objectives[0].priority=true;else if(nCtl===1)g.objectives[1].priority=true; // ficha en un objetivo activo NO controlado por el jugador: sin casilla adicional
 g.turn=1;g.meter.conf=0;g.meter.dom={0:[8],1:[-8]};
 const P=g.players[g.active],u=Object.values(P.units).find(x=>!x.defeated);P.deck=[{kind:'unit',unit:u.id},{kind:'shatterpoint'}];
 try{act(g,'REVEAL');}catch(e){continue;}
 let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}
 act(g,'ACTIVATE');k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}
 const act0=g.active;const conf0=g.meter.conf;
 k=0;while(g.active===act0&&k++<40){const la=legalActions(g);if(!la.length)break;const e=la.find(x=>x.type==='END_ACTIVATION');apply(g,e||la.find(x=>x.type==='SKIP_CHAR'||x.type==='TACTIC_SKIP'||x.type==='EFFECT_SKIP')||la[0]);}
 const ctl=g.objectives.filter(o=>o.active&&o.control===act0).length,pr=g.objectives.some(o=>o.priority&&o.active&&o.control===act0);
 // la tirada de Prioridades del turno siguiente puede cambiar las fichas: se lee el movimiento de la ficha ANTES, en el registro
 const mov=Math.abs(g.meter.conf-conf0);cnt.E++;if(conPri)cnt.Econ++;else cnt.Esin++;
 // sólo se compara cuando el jugador controla al menos un objetivo y no se llegó a ganar
 if(ctl>=1&&g.meter.claimed[0]+g.meter.claimed[1]===0){const priAntes=conPri&&true;const esperado=ctl+(conPri?1:0);
  if(mov!==esperado&&mov<8)bad('276 la ficha de Confrontación se mueve una casilla adicional si controla un objetivo activo con ficha de Objetivo prioritario',{i,conPri,ctl,mov,esperado,pri:pr});}
}
console.log(JSON.stringify({cnt,caras,violaciones:V.length,V,limites:['Sólo la misión «Shifting Priorities» (una ficha); «Strategic Positions» (dos fichas, 274-277 con otras reglas) la mide oracle21 de forma indirecta y no se ancla aquí.','El dado de defensa se verifica por consecuencia (objetivo marcado = icono de la cara registrada) y por frecuencia (1/3 cada cara), no recalculando el generador.','276 se mide en 1-2 objetivos controlados por un personaje sobre ellos; otras formas de control las miden oracle20/oracle72.','274 es el título de la sección.','303-304 (caras activa/inactiva, inicio inactivas) sólo se comprueban por el conjunto activo tras elegir mapa; no se anclan.','Mutante equivalente: aplicar la tirada también en la 1ª confrontación no cambia nada porque sus mapas no tienen iconos.']}));
