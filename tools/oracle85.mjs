// ORÁCULO 85 (independiente): clúster DEF-UNIDADES (frases 310-329).
//  D1 (317, 319, 321, 322): en los datos de las 136 unidades: sólo hay tres tipos de unidad (principal, secundaria, de apoyo); todas tienen uno o más personajes; las principales y secundarias son de un único personaje (la mayoría de las unidades son individuales) y las de apoyo suelen tener varios (1 o 2).
//  D2 (318): cada unidad tiene su carta de Perfil (imagen) y una peana definida.
//  E1 (324-329): «aliado»/«enemigo»: en partida real, al elegir objetivo de una capacidad activa («un aliado…», «una unidad enemiga…»), todas las opciones ofrecidas son de la parte correcta: aliadas = controladas por el mismo jugador; enemigas = controladas por el adversario. Además cada personaje creado pertenece al jugador que controla su unidad (325-326, 328).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={unidades:0,principales:0,secundarias:0,apoyo:0,indiv:0,e1:0,e1Aliado:0,e1Enemigo:0,opciones:0,chars:0};
const bad=(p,o)=>{if(V.length<14)V.push({p,...o});};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const units=Object.keys(D).filter(n=>D[n].stanceData&&Object.keys(D[n].stanceData).length);
// D1/D2
for(const n of units){const d=D[n];cnt.unidades++;
 if(!['Primary','Secondary','Supporting'].includes(d.role))bad('D1 tipo de unidad',{n,role:d.role});
 if(!(d.chars>=1))bad('D1 sin personajes',{n,chars:d.chars});
 if(d.role==='Primary'){cnt.principales++;if(d.chars!==1)bad('D1 principal con varios personajes',{n,chars:d.chars});}
 if(d.role==='Secondary'){cnt.secundarias++;if(d.chars!==1)bad('D1 secundaria con varios personajes',{n,chars:d.chars});}
 if(d.role==='Supporting'){cnt.apoyo++;if(d.chars>2)bad('D1 apoyo con demasiados personajes',{n,chars:d.chars});}
 if(d.chars===1)cnt.indiv++;
 if(!d.card&&!d.img)bad('D2 sin carta de Perfil',{n});
 if(!(d.base>0))bad('D2 sin peana',{n,base:d.base});}
if(cnt.indiv*2<=cnt.unidades)bad('D1 la mayoría de las unidades son individuales',{indiv:cnt.indiv,total:cnt.unidades});
// E1
function toMenu(g){let la=legalActions(g);for(let k=0;k<15&&!la.some(x=>x.type==='USE_ABILITY');k++){const a=la.find(x=>x.type!=='FLIP'&&!/END_ACT/.test(x.type))||la[0];apply(g,a);skipFx(g);la=legalActions(g);}return la;}
for(const u of units){
 for(const ab of D[u].abilityImpl.filter(a=>a.kind==='A'&&a.status==='auto'&&a.impl&&a.impl.type==='active_ops'&&a.impl.ops&&a.impl.ops[0]&&a.impl.ops[0].op==='choose'&&a.impl.ops[0].what&&['allied','enemy'].includes(a.impl.ops[0].what.rel))){
  const rel=ab.impl.ops[0].what.rel;
  try{const g=mkg({seed:3,a:[[u,[{x:300,y:300}]],['Nossor Ri',[{x:340,y:300}]],['B2 Battle Droids',[{x:360,y:340},{x:400,y:340}]]],b:[['B1 Battle Droids',[{x:380,y:300},{x:420,y:300}]],['General Obi-Wan Kenobi',[{x:400,y:360}]]],force:6});
   for(const c of Object.values(g.chars)){cnt.chars++;const own=c.id.split(':')[0];if(String(c.owner)!==own)bad('E1 el personaje no pertenece al jugador de su unidad',{id:c.id,owner:c.owner});}
   g.players[0].deck=[{kind:'unit',unit:u},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');
   const la=toMenu(g);const use=la.find(x=>x.type==='USE_ABILITY'&&x.id===ab.id);if(!use)continue;apply(g,use);
   const sub=g.pending&&g.pending.sub;if(!sub||!Array.isArray(sub.options))continue;
   cnt.e1++;if(rel==='allied')cnt.e1Aliado++;else cnt.e1Enemigo++;
   for(const o of sub.options){cnt.opciones++;if(o.owner===undefined)continue;const ok=rel==='allied'?o.owner===0:o.owner===1;if(!ok)bad('E1 opción de parte equivocada',{u,ab:ab.name,rel,option:JSON.stringify(o).slice(0,100)});}
  }catch(e){cnt.err=(cnt.err||0)+1;cnt.err1=cnt.err1||(u+': '+String(e).slice(0,100));}}}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,8)},null,1));process.exit(V.length?1:0);
