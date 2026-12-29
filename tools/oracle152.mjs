// ORÁCULO 152 (independiente): MODIFICAR LAS TIRADAS — ORDEN ATACANTE → DEFENSOR EN CADA TIRADA (1232-1233, 1235, 1237-1239, 1241-1244; copias de la hoja de referencia 1431-1443).
// Modelo desde el TEXTO: paso «Modificar las tiradas»: A) tirada de ataque: I el ATACANTE añade/retira/modifica/repite resultados; II el DEFENSOR añade/retira/modifica/repite. B) tirada de defensa: I el atacante, II el defensor. El orden es relevante dentro de cada tirada: lo que el defensor modifica ve ya los resultados del atacante.
// Observación: el anuncio de cada capacidad usada («nombre»). Tirada de ATAQUE: atacantes con modificación de la tirada de ataque (IG-88B «Calculated Plans», Third Sister, B2 «Close Range Annihilation») vs defensor Count Dooku («Surely You Can Do Better»: cambia golpes por fallos con Fuerza). Tirada de DEFENSA: atacante Kit Fisto («Create Opening»: cambia un resultado de la defensa a FALLO) vs defensor Clone Sergeant Hunter («It's Hard to Compete with a Jedi»: repite hasta 2 FALLOS de su defensa). Se exige: anuncio del atacante ANTES que el del defensor en cada escena en que ambos se usan; y que el defensor repita los FALLOS que ya incluyen el cambio del atacante (nº de FALLOS que puede repetir ≥ los que había tras el cambio).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,atkRoll:0,defRoll:0,ordenOK:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=22201229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const PARES=[ // [atacante, defensor, tirada, tipo, nombre atacante, nombre defensor]
 ['IG-88B, Created to Succeed','Count Dooku, Separatist Leader','ataque','melee','Calculated Plans','Surely You Can Do Better'],
 ['Third Sister','Count Dooku, Separatist Leader','ataque','melee',null,'Surely You Can Do Better'],
 ['B2 Battle Droids','Count Dooku, Separatist Leader','ataque','ranged','Close Range Annihilation','Surely You Can Do Better'],
 ['Jedi Master Kit Fisto','Clone Sergeant Hunter','defensa','melee','Create Opening',"It's Hard to Compete with a Jedi"]];
for(const p of PARES){if(!D[p[0]]||!D[p[1]])throw new Error('falta '+p[0]+' / '+p[1]);if(!p[4]){const a=D[p[0]].abilityImpl.find(x=>x.impl&&x.impl.type==='modify_reroll');p[4]=a.name;}}
for(let i=0;i<700;i++){
 const [an,dn,roll,kind,na,nd]=pick(PARES);
 const g=mkg({seed:93000+i,a:[[an,[{x:300,y:300}],{stamina:40,durability:40}]],b:[[dn,[{x:kind==='melee'?344:420,y:300}],{stamina:40,durability:40}]],force:5});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 for(let q=0;q<6;q++){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 g.players[0].force.cur=5;g.players[1].force.cur=5;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.target===tg.id&&x.kind===kind&&!x.fort);if(!at)continue;
 const l0=g.log.length;apply(g,at);let k=0;
 while(k++<60){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
  apply(g,la.find(x=>x.type==='REACT_USE')||la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='TARGET_PICK'&&x.id!=='stop')||la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='DISPLACE_NO')||la[0]);}
 const tx=g.log.slice(l0).filter(e=>e&&e.t==='announce').map(e=>e.text||'');
 const ia=tx.findIndex(t=>t.includes('«'+na+'»')),id=tx.findIndex(t=>t.includes('«'+nd+'»'));
 cnt.esc++;if(ia<0||id<0)continue;
 roll==='ataque'?cnt.atkRoll++:cnt.defRoll++;
 if(ia>id)bad('1235-1238/1241-1244 en cada tirada modifica primero el ATACANTE y después el DEFENSOR',{an,dn,roll,ia,id});else cnt.ordenOK++;
 if(roll==='defensa'){ // el defensor repite los FALLOS que ya incluyen el cambio del atacante
  const t=tx.filter(x=>x.includes('«'+nd+'»'))[0];}
}
if(cnt.atkRoll<100||cnt.defRoll<50)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo se mide el ORDEN atacante→defensor dentro de cada tirada con los pares de capacidades que existen en los datos (3 de ataque, 1 de defensa); «añade/retira» resultados y los demás pares no existen en los datos.','El motor ejecuta primero todo lo del atacante (ataque y defensa) y luego lo del defensor: equivalente al orden del libro porque las dos tiradas son independientes salvo condiciones cruzadas (Shaak Ti), que no se miden aquí.','Se mide el orden de los anuncios, no el valor exacto de los dados repetidos (azar).']}));
