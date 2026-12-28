// ORÁCULO 110 (independiente): ACTIVACION (frases 967-980: orden de los efectos al empezar la activación; 982-988 se anotan como límite).
// Orden del texto: 2.A Herida→Lesión (daño fuera y un estado menos), 2.B retirar el Resguardo, 2.C capacidades tácticas, 2.D efectos de jugador empezando por el activo, 2.E los que no son de ningún jugador; después 3. acciones.
// ERROR REAL ENCONTRADO (corregido): los efectos «cuando una Unidad empieza su activación» (reacciones como Forward Planning, Hera) se ofrecían al REVELAR la carta, antes de Herida→Lesión, de retirar el Resguardo y de las tácticas, y aunque luego se pusiera la carta en reserva; ahora se ofrecen tras A, B y C.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,tac:0,sinTac:0,lesion:0,cover:0,reserva:0,d:0,noD:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
const E='Echo and Tech',HU='Clone Sergeant Hunter',PA='Queen Padmé Amidala';
const types=g=>legalActions(g).map(x=>x.type);
function scene(a,{status,wounded,cover,damage}){
 const g=mkg({seed:3,a:[[a,[{x:300,y:300}]],[E,[{x:360,y:300}]]],b:[['B2 Battle Droids',[{x:700,y:800}]]],force:5});
 const U=g.players[0].units[a];U.status=status||{};U.wounded=!!wounded;U.cover=cover||0;U.damage=damage||0;
 g.players[0].deck=[{kind:'unit',unit:a},{kind:'shatterpoint'}];return g;}
const drive=(g,stopAt)=>{ // resuelve REMOVE_STATUS/TACTIC y devuelve la secuencia de pendings hasta el menú de acciones
 const seq=[];for(let k=0;k<30;k++){const t=g.pending.type,la=legalActions(g);
  const has=x=>la.some(y=>y.type===x);const st={t,tac:has('TACTIC'),fx:has('EFFECT_USE'),menu:has('END_ACTIVATION'),cover:g.players[0].units[stopAt].cover,wounded:g.players[0].units[stopAt].wounded,inj:g.players[0].units[stopAt].injuries,dmg:g.players[0].units[stopAt].damage,stc:Object.keys(g.players[0].units[stopAt].status).length};seq.push(st);
  if(st.menu)break;
  const nx=la.find(x=>x.type==='PICK_STATUS')||la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='TACTIC_CHOOSE')||la.find(x=>x.type==='EFFECT_SKIP')||la.find(x=>x.type==='SKIP_CHAR')||la[0];
  if(!nx)break;apply(g,nx);}
 return seq;};
for(const a of [HU,PA])for(const wounded of [false,true])for(const cover of [0,2])for(const nst of [0,1,2]){
 const status={};if(nst>=1)status.STRAIN=1;if(nst>=2)status.EXPOSE=1;
 const g=scene(a,{status,wounded,cover,damage:wounded?3:0});
 // en el REVELAR no hay efectos de inicio de activación (se ofrecen al activar)
 act(g,'REVEAL');cnt.esc++;
 if(g.pending.type==='EFFECT_OPT'&&legalActions(g).some(x=>x.type==='EFFECT_USE'&&x.id===549))bad('2.D los efectos de jugador del inicio de la activación no se ofrecen al revelar',{a,wounded,cover,nst});
 {let k=0;while(g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}}
 act(g,'ACTIVATE');
 const seq=drive(g,a);
 const iT=seq.findIndex(s=>s.tac),iD=seq.findIndex(s=>s.fx),iM=seq.findIndex(s=>s.menu);
 const hasTac=iT>=0;if(hasTac)cnt.tac++;else cnt.sinTac++;
 // modelo: la Herida pasa a Lesión (daño 0, un estado menos) y el Resguardo se retira ANTES de que se ofrezca cualquier táctica o efecto
 const first=seq.find(s=>s.tac||s.fx||s.menu);
 if(first){ if(wounded){if(first.wounded||first.dmg!==0||first.inj<1)bad('2.A al empezar la activación la Herida pasa a Lesión y se quita el daño antes que tácticas y efectos',{a,first});else cnt.lesion++;
    const exp=Math.max(0,nst-1);if(first.stc!==exp&&!(first.stc===nst&&nst===0))bad('2.A se retira un estado',{a,nst,stc:first.stc});}
   if(first.cover!==0)bad('2.B el Resguardo se retira antes de tácticas y efectos',{a,first});else if(cover)cnt.cover++;}
 // 2.C tácticas antes que 2.D efectos; los efectos antes del menú de acciones
 if(hasTac&&iD>=0&&iD<iT)bad('2.C las capacidades tácticas se resuelven antes que los efectos de jugador (2.D)',{a,seq:seq.map(s=>s.t+(s.tac?'T':'')+(s.fx?'F':''))});
 if(iD>=0&&iM>=0&&iM<iD)bad('2.D los efectos de inicio se resuelven antes de las acciones',{a});
 // 2.D el efecto Forward Planning sólo existe si tras 2.A queda alguna condición
 const left=wounded?Math.max(0,nst-1):nst;
 const exp=left>0;const got=iD>=0;
 if(exp!==got)bad('2.D la reacción «quita una condición» sólo se ofrece si la Unidad aún tiene una condición tras Herida→Lesión',{a,wounded,nst,exp,got});else if(got)cnt.d++;else cnt.noD++;
}
// poner la carta en reserva: la Unidad no empieza su activación, no hay efectos de inicio
for(const a of [HU,PA]){const g=scene(a,{status:{STRAIN:1}});act(g,'REVEAL');if(legalActions(g).some(x=>x.type==='PUT_IN_RESERVE')){act(g,'PUT_IN_RESERVE');cnt.reserva++;
  let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<5){const la=legalActions(g);if(la.some(x=>x.type==='EFFECT_USE'&&x.id===549))bad('2.D no hay efectos de inicio de activación si la carta se pone en reserva',{a});apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}}}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo se miden los efectos de jugador «cuando una Unidad empieza su activación» del jugador activo (Forward Planning / R2…; no hay ninguno del rival en los datos) y las tácticas; los efectos 2.E (que no son de ningún jugador) no existen en los datos.','El orden entre efectos de un mismo jugador (2.D) lo fija la cola del motor; con un solo efecto por activación en los datos reales no se puede medir la libertad de elegir el orden (queda como duda).','Fin de la activación (984-988) y 982 (acciones y capacidades) se vigilan en los oráculos 10, 11 y 93; no se anclan aquí.']}));
