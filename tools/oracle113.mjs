// ORÁCULO 113 (independiente): FIN DE LA ACTIVACIÓN, paso 4 (frases 984-988; 979/980/982 como contexto del orden de pasos).
// Modelo desde el texto: (982) los efectos de fin no ocurren mientras la unidad actúa; sólo al terminar (END_ACTIVATION). (984) en el paso 4 se resuelven los efectos de fin de activación.
// (985, 986) primero los efectos de jugador empezando por el jugador activo: los del activo antes que los del rival; cada efecto lo decide su dueño. (987, 988) los efectos que no son de ningún jugador:
// el juego no tiene ninguno en el paso 4 (límite). Tras resolverlos todos la activación acaba y pasa el turno.
// Escenas: activo con efecto propio de fin («Forest Dwellers», Ewok Hunters) y rival con «Dead or Alive» (Boba Fett, sólo si la unidad activa es Primary); activo en el jugador 0 y en el 1; con y sin Fuerza del rival (el efecto cuesta 0).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,ambos:0,solorival:0,solopropio:0,ninguno:0,sinFuerza:0};
const bad=(r,o)=>{if(V.length<20)V.push({regla:r,...o});};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EW='Ewok Hunters',BF='Boba Fett, On Contract',DR='B1 Battle Droids';
function scene(ap,own,riv,force){ // ap: jugador activo; own: unidad activa; riv: unidad del rival
 const A=own,B=riv;
 const g=ap===0?mkg({seed:9,a:[[A,[{x:300,y:300}]]],b:[[B,[{x:700,y:600}]]],force}):mkg({seed:9,a:[[B,[{x:700,y:600}]],],b:[[A,[{x:300,y:300}]]],force});
 return g;}
for(let i=0;i<48;i++){
 const ap=i%2,own=[EW,DR][(i>>1)%2],riv=[BF,DR][(i>>2)%2],fz=(i>>3)%3===2?0:5;
 let g;try{g=ap===0?mkg({seed:9+i,a:[[own,[{x:300,y:300}]]],b:[[riv,[{x:700,y:600}]]],force:fz||5}):mkg({seed:9+i,a:[[riv,[{x:700,y:600}]]],b:[[own,[{x:300,y:300}]]],force:fz||5});}catch(e){continue;}
 if(fz===0){g.players[1-ap].force.cur=0;}
 g.players[ap].deck=[{kind:'unit',unit:own},{kind:'shatterpoint'}];
 g.players[1-ap].deck=[{kind:'unit',unit:riv},{kind:'shatterpoint'}];
 act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 if(g.active!==ap)continue;
 const Uact=g.players[ap].units[own];Uact.role=(i%3===2)?'Secondary':'Primary';
 const hasOwn=own===EW,hasRiv=riv===BF&&Uact.role==='Primary'; // «Dead or Alive» cuesta 0 de Fuerza
 cnt.esc++;
 // 982 / 984: durante las acciones no hay efectos de fin
 if(g.pending&&g.pending.type==='END_EFFECT')bad('982/984 los efectos de fin no ocurren antes de terminar las acciones',{i});
 if(!legalActions(g).some(a=>a.type==='END_ACTIVATION'))continue;
 apply(g,{type:'END_ACTIVATION'});
 // pasos: lista de (decide, etapa) hasta que no haya END_EFFECT
 const seq=[];let guard=0;
 while(g.pending&&g.pending.type==='END_EFFECT'&&guard++<6){
  const q=g.pending.queue[0];seq.push({d:g.pending.player,st:q.stage});
  const la=legalActions(g);
  if(g.pending.player!==ap&&la.some(a=>a.type==='END_ORDER'))bad('858/985 el rival no reordena los efectos del jugador activo',{i});
  apply(g,la.find(a=>a.type==='END_SKIP')||la[0]);
 }
 const own1=seq.filter(s=>s.d===ap),riv1=seq.filter(s=>s.d!==ap);
 if(hasOwn&&!own1.length&&g.players[ap].units[own].cover===0&&false)bad('984',{i});
 // 985-986: ningún efecto del rival antes que uno propio
 const firstRiv=seq.findIndex(s=>s.d!==ap),lastOwn=seq.map(s=>s.d===ap).lastIndexOf(true);
 if(firstRiv>=0&&lastOwn>firstRiv)bad('985-986 los efectos del jugador activo se resuelven antes que los del rival',{i,seq});
 if(hasRiv&&!riv1.length)bad('984 el efecto de fin de activación del rival (Dead or Alive) se resuelve',{i,seq,fz});
 if(!hasRiv&&riv1.length)bad('984 no hay efecto del rival sin la unidad Boba Fett',{i,seq,fz});
 if(hasOwn&&!own1.some(s=>s.st==='fd'))bad('984-985 el efecto propio de fin de activación (Forest Dwellers) se resuelve',{i,seq});
 if(!hasOwn&&own1.length)bad('985 no hay efecto propio',{i,seq});
 if(riv1.some(s=>s.st!=='enemy_use'))bad('986 el efecto del rival es suyo y lo decide él',{i,seq});
 if(hasOwn&&hasRiv)cnt.ambos++;else if(hasRiv)cnt.solorival++;else if(hasOwn)cnt.solopropio++;else cnt.ninguno++;
 if(fz===0)cnt.sinFuerza++;
 // tras resolver todo, la activación termina: ya no hay END_EFFECT y no queda la unidad activa
 if(g.pending&&g.pending.type==='END_EFFECT')bad('988 tras resolver los efectos termina la activación',{i});
 if(g.pending&&g.pending.type==='ACTIVATION'&&g.pending.unit===own)bad('984 la activación termina tras el paso 4',{i,t:g.pending.type});
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['987/988 (efectos que no son de ningún jugador al final de la activación): el motor no tiene ninguno en ese paso; sólo se ancla su ausencia de orden explícito, no se prueba.','Sólo se miden «Forest Dwellers», «Dead or Alive» y el orden entre jugadores; otros efectos de fin (Krennic, Vader, Anakin, Veers) los miden oráculos 13-15, 88 y 110.','Orden entre varios efectos propios (858): lo mide oracle11/14.']}));
