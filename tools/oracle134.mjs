// ORÁCULO 134 (independiente): AVANZAR POR EL ÁRBOL DE COMBATE (1105-1108, 1253-1254, 1257).
// Modelo desde el TEXTO: tras retirar 1 impacto por cada bloqueo (1247-1248), el atacante tiene tantos éxitos como críticos e impactos queden (1253). Si hay éxitos avanza por su árbol de izquierda a derecha tantas opciones como éxitos (1105, 1254);
// puede dejar de avanzar cuando quiera aunque le queden éxitos (1106), y detenerse renuncia al resto de éxitos (1107); al elegir una opción debe aplicar TODOS sus efectos (1108); el daño (D) acumulado se aplica al defensor (1257).
// Con tabla de pericia vacía y un defensor sin efectos (sólo cuenta el árbol), el oráculo calcula los éxitos desde la tirada registrada, comprueba el nº de éxitos restantes en cada petición, que «parar» se ofrece siempre, que tras parar no hay más opciones, que sin éxitos no hay árbol, y que el daño al defensor = suma de los D de las opciones elegidas.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,sinExitos:0,conExitos:0,paradas:0,paradasConRestantes:0,opciones:0,dañoMedido:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20331229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXC=/option|dice|reroll|aura|add_|extra_succ|submerge|no_ranged|success|armor|protect|static_keywords/;
const neutro=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&!(D[n].abilityImpl||[]).some(a=>a.impl&&EXC.test(JSON.stringify(a.impl))));
const grande=neutro.filter(n=>D[n].stamina>=14);
const atacantes=neutro.filter(n=>Object.values(D[n].stanceData).some(x=>x&&x.melee&&x.tree&&x.tree.nodes));
for(let i=0;i<900;i++){
 const an=pick(atacantes),bn=pick(grande.length?grande:neutro);if(an===bn)continue;
 const base=Object.values(D[an].stanceData).find(x=>x&&x.melee&&x.tree&&x.tree.nodes);const tree=base.tree;
 const sB0=Object.values(D[bn].stanceData).find(x=>x&&x.melee);if(!sB0)continue;
 const sA={...base,melee:{...base.melee,table:[],atk:pick([2,3,5,8])}},sB={...sB0,melee:{...sB0.melee,def:pick([0,1,2,3,4])},defense:{...(sB0.defense||{}),table:[]}};
 const g=mkg({seed:16000+i,a:[[an,[{x:300,y:300}],{stance:sA}]],b:[[bn,[{x:344,y:300}],{stance:sB}]],force:5});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 {let q=0;while(q++<6){const t=legalActions(g).find(x=>x.type==='TACTIC');if(!t)break;apply(g,t);skipFx(g);{let z=0;while(z++<6){const sk=legalActions(g).find(x=>x.type==='SKIP_CHAR');if(!sk)break;apply(g,sk);skipFx(g);}}}}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind==='melee'&&x.target===tg.id&&!x.fort);if(!at)continue;
 const d0=g.players[1].units[bn].damage;const l0=g.log.length;apply(g,at);let k=0;const elegidas=[],reqs=[];let paro=false,despuesParo=0;const pParo=rnd()<0.5?0.35:0;
 while(k++<60){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
  if(rq.type==='TREE_OPTION'){if(paro)despuesParo++;reqs.push(rq);
   if(!rq.canStop||!la.some(x=>x.type==='TREE_PICK'&&x.id==='stop'))bad('1106 se puede dejar de avanzar aunque queden éxitos',{remaining:rq.remaining});
   if(rnd()<pParo){paro=true;if(rq.remaining>0)cnt.paradasConRestantes++;cnt.paradas++;apply(g,la.find(x=>x.type==='TREE_PICK'&&x.id==='stop'));continue;}
   const o=pick(rq.options);elegidas.push({id:o.id,efectos:o.effects,remaining:rq.remaining});apply(g,la.find(x=>x.type==='TREE_PICK'&&x.id===o.id));continue;}
  if(rq.type==='REACTION'){apply(g,la.find(x=>x.type==='REACT_SKIP'));continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='DISPLACE_NO')||la.find(x=>x.type==='DISPLACE_YES'&&false)||la.find(x=>x.type==='TARGET_PICK'&&x.id==='stop')||la[0]);}
 const roll=g.log.slice(l0).find(e=>e&&e.t==='roll');if(!roll)continue;cnt.esc++;
 const fa=(arr,f)=>arr.filter(x=>x===f).length;
 const exitos=fa(roll.atk,'CRIT')+Math.max(0,fa(roll.atk,'HIT')-fa(roll.def,'BLOCK'));
 if(exitos===0){cnt.sinExitos++;if(reqs.length)bad('1253/1105 sin éxitos no se avanza por el árbol',{exitos,roll:[roll.atk,roll.def]});continue;}
 cnt.conExitos++;
 if(!reqs.length){bad('1105 con éxitos se avanza por el árbol (alguna opción inicial)',{exitos,tree:Object.keys(tree.nodes)});continue;}
 if(reqs[0].remaining!==exitos)bad('1253/1254 tantos éxitos como críticos+impactos tras retirar 1 impacto por bloqueo',{esperado:exitos,visto:reqs[0].remaining,roll:[roll.atk,roll.def]});
 // consumo: cada opción elegida cuesta 1 éxito (1105: tantas opciones como éxitos)
 let rest=exitos,sumaD=0;
 for(const e of elegidas){const cost=1;if(e.remaining!==rest)bad('éxitos restantes coherentes con lo gastado (1105)',{e,rest});rest-=cost;cnt.opciones++;for(const m of String(tree.nodes[e.id][2]).matchAll(/D(\d+)/g))sumaD+=+m[1];}
 if(paro&&despuesParo>0)bad('1107 tras detenerse no se ofrecen más opciones',{despuesParo});
 const delta=g.players[1].units[bn].damage-d0;
 if(!g.players[1].units[bn].defeated){cnt.dañoMedido++;if(delta!==sumaD)bad('1108/1257 se aplican todos los efectos de la opción: daño al defensor = suma de D elegidos',{bn,an,delta,sumaD,exitos,elegidas:elegidas.map(e=>e.id),ef:elegidas.map(e=>e.efectos.join('+')).join(' | '),kw:(D[bn].tags||[]).join()});}
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['No se miden efectos de opción distintos de D (DISPLACE, estados, PIN...) ni opciones condicionales (ramas con «>»/símbolos); los costes/ramas del árbol los cubren oracle101/120.','Sólo ataques cuerpo a cuerpo con defensor sin efectos de defensa que reduzcan daño.']}));
