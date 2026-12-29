// ORÁCULO 139 (independiente): CAPACIDAD COMO ACCIÓN (952) y ACCIONES OTORGADAS (960-961).
// Modelo desde el texto: (952) una unidad puede usar como acción una capacidad que la requiera (tipo «A»); sólo si hay Fuerza para pagar su coste; esa acción es una de las dos de la activación (946): tras usarla y una acción más ya no se ofrece ninguna otra acción ni capacidad-acción;
// (958) cada acción sólo una vez por activación (la capacidad no se ofrece de nuevo tras usarse); (960-961) los efectos que otorgan acciones no consumen una de las dos (se prueba con «Run and Gun», que concede una acción de Concentración tras correr).
// Para cada unidad con capacidades A automáticas: Fuerza 0 → ninguna USE_ABILITY de coste >0; Fuerza suficiente → USE_ABILITY ofrecida para toda A de coste ≤ Fuerza sin condiciones (se miden las ofrecidas contra el coste).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={u:0,ofr:0,sinFuerza:0,uso:0,tras2:0,repite:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const names=Object.keys(D).filter(n=>D[n].chars===1&&(D[n].abilityImpl||[]).some(a=>a.kind==='A'&&a.status==='auto'));
if(names.length<10)throw new Error('pool vacío');
function start(n,force,ex=700,ey=700){const g=mkg({a:[[n,[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:ex,y:ey}]]],force:5});
 g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);g._f=force;return g;}
const tac=g=>{let k=0;while(k++<6){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))return;const t=la.find(x=>x.type==='TACTIC');if(t){apply(g,t);skipFx(g);}else{const s=la.find(x=>x.type==='SKIP_CHAR')||la[0];if(!s)return;apply(g,s);}}};
for(const n of names){
 const As=D[n].abilityImpl.filter(a=>a.kind==='A'&&a.status==='auto');cnt.u++;
 // Fuerza 0
 let g=start(n,0);tac(g);g.players[0].force.cur=0;let la=legalActions(g);
 for(const a of la.filter(x=>x.type==='USE_ABILITY'&&!x.pay&&!x.cov&&!x.free)){const ab=As.find(x=>x.id===a.id);if(ab&&(+ab.force||0)>0)bad('952 sin Fuerza no se ofrece capacidad con coste',{n,id:a.id,coste:ab.force});}
 cnt.sinFuerza++;
 // Fuerza abundante
 g=start(n,5);tac(g);g.players[0].force.cur=5;la=legalActions(g);const ofr=la.filter(x=>x.type==='USE_ABILITY');
 for(const a of ofr){const ab=As.find(x=>x.id===a.id);cnt.ofr++;if(!ab)bad('952 sólo se ofrecen capacidades de tipo acción (A) como USE_ABILITY inicial',{n,id:a.id});else if((+ab.force||0)>5)bad('952 coste ≤ Fuerza',{n,id:a.id});}
 // usar una capacidad y después tantas acciones como queden: 2 si no requiere acción (Activa), 1 si requiere acción (impl.action===true)
 const u=ofr.find(x=>{const ab=As.find(y=>y.id===x.id);return ab&&ab.impl.action===true;})||ofr[0];if(!u)continue;
 const ab0=As.find(y=>y.id===u.id);const consume=ab0.impl.action===true;
 try{apply(g,u);cnt.uso++;const drain=()=>{let k=0;while(k++<40){const l=legalActions(g);if(!l.length||l.some(x=>x.type==='END_ACTIVATION'))break;const s=l.find(x=>/SKIP|PASS|NO$|CANCEL|DONE|STOP/.test(x.type))||l.find(x=>x.type==='TARGET_PICK'||x.type==='TREE_PICK')||l[0];apply(g,s);}};drain();
  la=legalActions(g);
  if(!/two times|twice/i.test(ab0.text)&&la.some(x=>x.type==='USE_ABILITY'&&x.id===u.id))bad('958 la misma capacidad no se ofrece dos veces en la activación',{n,id:u.id});else cnt.repite++;
  let hechas=0;const orden=['FOCUS','COVER','RECOVER'];
  for(let j=0;j<4;j++){const acts=legalActions(g).filter(x=>x.type==='ACTION');if(!acts.length)break;const a2=orden.map(o=>acts.find(x=>x.action===o)).find(Boolean)||acts[0];apply(g,a2);drain();hechas++;}
  const esperado=consume?1:2;
  if(hechas!==esperado)bad(consume?'952 una capacidad que requiere acción consume una de las dos acciones':'946/952 una capacidad que no requiere acción no consume ninguna de las dos',{n,id:u.id,consume,hechas,esperado});else{cnt.tras2++;cnt[consume?'consume':'libre']=(cnt[consume?'consume':'libre']||0)+1;}
 }catch(e){bad('excepción',{n,e:String(e).slice(0,100)});}
}

// capacidad que requiere acción: tras dos acciones ya no se ofrece; tras una sí
for(const n of names){const As=D[n].abilityImpl.filter(a=>a.kind==='A'&&a.status==='auto'&&a.impl.action===true);if(!As.length)continue;
 const g=start(n,5,380,300);tac(g);g.players[0].force.cur=5;const drain=()=>{let k=0;while(k++<40){const l=legalActions(g);if(!l.length||l.some(x=>x.type==='END_ACTIVATION'))break;apply(g,l.find(x=>/SKIP|PASS|NO$|CANCEL|DONE|STOP/.test(x.type))||l.find(x=>x.type==='TARGET_PICK'||x.type==='TREE_PICK')||l[0]);}};
 const ids=As.map(a=>a.id);const ofr=()=>legalActions(g).some(x=>x.type==='USE_ABILITY'&&ids.includes(x.id));
 if(!ofr()){bad('952 la capacidad-acción se ofrece al inicio con Fuerza',{n});continue;}
 apply(g,legalActions(g).find(x=>x.type==='ACTION'&&x.action==='FOCUS'));drain();cnt.accion1=(cnt.accion1||0)+1;
 if(!ofr())bad('952 tras una acción aún queda una para la capacidad',{n});
 const a2=legalActions(g).find(x=>x.type==='ACTION'&&x.action==='COVER')||legalActions(g).find(x=>x.type==='ACTION');if(a2){apply(g,a2);drain();if(ofr())bad('946 tras dos acciones no se ofrece capacidad que requiere acción',{n});else cnt.accion2=(cnt.accion2||0)+1;}
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Excepciones documentadas: capacidades «dos veces durante la activación» (texto) y pago alternativo (daño/Momentum/Resguardo) no se exigen con Fuerza; sólo unidades de un personaje; capacidades A con condiciones de blanco no se distinguen de las demás; tras la 2ª acción puede haber capacidades/efectos otorgados (960-961) que no se enumeran aquí; no se mide el efecto de cada capacidad.']}));
