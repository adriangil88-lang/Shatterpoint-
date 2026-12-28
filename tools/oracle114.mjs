// ORÁCULO 114 (independiente): MEDIDOR DE CONFRONTACIÓN — preparación y reinicio (308, 830, 831, 837, 838) con partidas de misión reales.
// Modelo desde el texto: 17 casillas (0 y ocho a cada lado). Preparación: ficha de Confrontación en 0; cada jugador 1 ficha de Predominio en su casilla 8 (la más cercana a su borde: J1 en +8, J2 en −8).
// Al ganar una confrontación (reclamo + fin de turno): se retiran TODAS las fichas de Predominio, se ponen inactivas las caras de los objetivos, se retiran todas las fichas de Control; el medidor vuelve al estado inicial (ficha en 0 y 1 Predominio por jugador en su 8).
// Antes de ganar: se coloca Predominio/Control arbitrario para verificar que de verdad se limpia. Además: el ganador suma 1 carta reclamada y no se mueve la ficha el primer turno.
import {mkg,act,legalActions,apply} from './rt.mjs';
const V=[],cnt={prep:0,reset:0,sinControl:0};
const bad=(r,o)=>{if(V.length<20)V.push({regla:r,...o});};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const has8=(v,s)=>v.length===1&&v[0]===s;
for(const id of ['A','B','C','D','E','F','G','H'].map((_,i)=>i)){ // 8 semillas
 const g=mkg({seed:300+id,extra:{missionSets:[null,null].map(()=>undefined)&&undefined}});
 if(!g.meter){continue;}
 // preparación (308, 830, 831)
 cnt.prep++;
 if(g.meter.conf!==0)bad('830 la ficha de Confrontación empieza en la casilla 0',{conf:g.meter.conf});
 if(!has8(g.meter.dom[0],8)||!has8(g.meter.dom[1],-8))bad('831 cada jugador pone 1 ficha de Predominio en su casilla 8 (la más cercana a su borde)',{dom:g.meter.dom});
 for(const p of [0,1])for(const v of g.meter.dom[p])if(!(Number.isInteger(v)&&Math.abs(v)>=1&&Math.abs(v)<=8))bad('308 las casillas de Predominio son una de las ocho de cada lado (17 con el 0)',{v});
 // ensuciar: Predominio extra, Control en objetivos, caras activas
 g.meter.dom[0]=[8,7,6];g.meter.dom[1]=[-8,-7];g.meter.conf=3;
 for(const o of g.objectives||[]){o.control=id%2;}
 const win=id%2;g.pendingWin=win;
 {const P=g.players[g.active],u=Object.values(P.units).find(x=>!x.defeated);P.deck=[{kind:'unit',unit:u.id},{kind:'shatterpoint'}];}
 act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 const c0=g.mission?g.mission.conf:null;let k=0;
 while(!g.winner&&k++<60&&(g.meter.claimed[win]===0)){const la=legalActions(g);if(!la.length)break;const e=la.find(x=>x.type==='END_ACTIVATION');apply(g,e||la.find(x=>x.type==='SKIP_CHAR'||x.type==='TACTIC_SKIP'||x.type==='EFFECT_SKIP')||la[0]);skipFx(g);}
 if(g.meter.claimed[win]!==1){bad('835-836 el jugador que gana la confrontación la reclama',{claimed:g.meter.claimed,win});continue;}
 // el pendiente de elegir mapa no cambia el medidor
 cnt.reset++;
 if(g.meter.conf!==0)bad('838 la ficha de Confrontación vuelve a la casilla 0',{conf:g.meter.conf});
 if(!has8(g.meter.dom[0],8)||!has8(g.meter.dom[1],-8))bad('837-838 se retiran todas las fichas de Predominio y queda 1 de cada jugador en su casilla 8',{dom:g.meter.dom});
 if((g.objectives||[]).some(o=>o.control!==null&&o.control!==undefined))bad('837 se retiran todas las fichas de Control',{ctl:g.objectives.map(o=>o.control)});else cnt.sinControl++;
 if(g.mission&&g.mission.conf!==c0+1)bad('839 se roba la siguiente carta de Confrontación',{c0,conf:g.mission.conf});
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['839/843 (colocar la carta junto al campo, orientación del mapa) son físicas; 840/841 (elige el perdedor; activas las del mapa) las mide oracle90 (C3) y se anclan allí.','Se mide con la misión estándar de rt.mjs y la victoria forzada (pendingWin); la victoria por recorrido de la ficha la mide oracle20.','El motor no muestra «caras» de objetivo: «inactivas» = active según la carta nueva (oracle90).']}));
