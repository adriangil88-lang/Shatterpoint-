// ORÁCULO 136 (independiente): COSTE EN FUERZA DE CAPACIDADES REACTIVAS CON COSTE VARIABLE (433-438) con «Surely You Can Do Better» de Count Dooku.
// Modelo desde el TEXTO: «Cuando un personaje de esta Unidad defiende, durante Modificar Tiradas, esta Unidad PUEDE gastar 1-3 FUERZA para usar esta capacidad. Cambia un resultado HIT a FALLO por cada FUERZA gastada.»
//  · 433: tiene coste en Fuerza (aquí variable, base 0); 435/436: para usarla hay que tener Fuerza preparada para pagar; sin Fuerza suficiente no puede usarla.
//  · 437: además 1 Fuerza por cada ficha de Herida y de Lesión (coste adicional). 438: esa Fuerza adicional NO cuenta como la Fuerza «variable» gastada (los HIT cambiados = la Fuerza variable elegida, no más).
//  · Se puede gastar como máximo min(3, Fuerza − adicional, HIT de la tirada de ataque); se ofrece sólo si ese máximo ≥ 1. Pagado = variable + adicional.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,ofrecida:0,noOfrecida:0,usada:0,porN:{},extra:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20361229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXC=/option|dice|reroll|aura|add_|extra_succ|submerge|static_keywords/;
const neutro=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&!(D[n].abilityImpl||[]).some(a=>a.impl&&EXC.test(JSON.stringify(a.impl))));
if(!neutro.length)throw new Error('pool vacío');
const dk='Count Dooku, Separatist Leader';
for(let i=0;i<900;i++){
 const an=pick(neutro.filter(n=>n!==dk)),kind='melee',force=Math.floor(rnd()*7),herido=rnd()<0.4,les=Math.floor(rnd()*3),usar=rnd()<0.7;
 const sA0=Object.values(D[an].stanceData).find(x=>x&&x[kind]),sD0=Object.values(D[dk].stanceData).find(x=>x&&x[kind]&&x.defense);if(!sA0||!sD0)continue;
 const sA={...sA0,[kind]:{...sA0[kind],table:[],atk:pick([3,5,8])}},sD={...sD0,[kind]:{...sD0[kind],def:0},defense:{...sD0.defense,table:[]}};
 const g=mkg({seed:18000+i,a:[[an,[{x:300,y:300}],{stance:sA}]],b:[[dk,[{x:344,y:300}],{stance:sD}]],force:5});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 {let q=0;while(q++<6){const t=legalActions(g).find(x=>x.type==='TACTIC');if(!t)break;apply(g,t);skipFx(g);{let z=0;while(z++<6){const sk=legalActions(g).find(x=>x.type==='SKIP_CHAR');if(!sk)break;apply(g,sk);skipFx(g);}}}}
 const U=g.players[1].units[dk];U.wounded=herido;U.injuries=les;g.players[1].force.cur=force;
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind===kind&&x.target===tg.id&&!x.fort);if(!at)continue;
 let res=null;const prev=globalThis.__ORACLE;globalThis.__ORACLE=(g2,r)=>{if(prev)prev(g2,r);if(!res)res=r;};
 const l0=g.log.length;apply(g,at);let k=0,ofrecida=false,maxOfr=0,elegido=0;const ab=U.abilityImpl.find(a=>a.impl&&a.impl.type==='force_hit_to_miss');
 const nElegir=1+Math.floor(rnd()*3);
 while(k++<40){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
  if(rq.type==='REACTION'&&rq.player===1&&(rq.options||[]).includes(ab.id)){ofrecida=true;apply(g,usar?la.find(x=>x.type==='REACT_USE'):la.find(x=>x.type==='REACT_SKIP'));continue;}
  if(rq.type==='TARGET_CHOICE'&&rq.player===1&&rq.options.some(o=>/^f\d+$/.test(o.id))){maxOfr=rq.options.length;const o=rq.options.find(o=>o.id==='f'+Math.min(nElegir,maxOfr));elegido=+o.id.slice(1);apply(g,la.find(x=>x.id===o.id));continue;}
  if(rq.type==='REACTION'){apply(g,la.find(x=>x.type==='REACT_SKIP'));continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='TREE_PICK')||la[0]);}
 globalThis.__ORACLE=prev;const roll=g.log.slice(l0).find(e=>e&&e.t==='roll');if(!roll||!res||!res.atk)continue;
 cnt.esc++;
 const nh=roll.atk.filter(f=>f==='HIT').length,XW=(herido?1:0)+les,mx=Math.min(3,force-XW,nh);
 if((mx>0)!==ofrecida)bad('435/436/437 se ofrece sólo si hay Fuerza para pagar la variable + el coste adicional (1 por Herida/Lesión) y HIT que cambiar',{force,herido,les,nh,mx,ofrecida});
 if(ofrecida)cnt.ofrecida++;else cnt.noOfrecida++;
 if(!ofrecida)continue;
 if(usar&&mx>1&&maxOfr!==mx)bad('438 las opciones de Fuerza variable no incluyen la adicional: máximo = min(3, Fuerza−adicional, HIT)',{force,XW,nh,mx,maxOfr});
 const hitsFin=res.atk.filter(f=>f==='HIT').length,pagado=force-g.players[1].force.cur;
 if(!usar){if(hitsFin!==nh||pagado!==0)bad('sin usar no se cambia ni se paga',{nh,hitsFin,pagado});continue;}
 const n=mx>1?elegido:1;cnt.usada++;cnt.porN[n]=(cnt.porN[n]||0)+1;if(XW)cnt.extra++;
 if(nh-hitsFin!==n)bad('433/438 un HIT cambia a FALLO por cada FUERZA variable gastada (la adicional no cuenta)',{n,nh,hitsFin,XW});
 if(g.log.slice(l0).some(e=>e&&/«Brave, but Foolish» se activa/.test(e.text||''))){cnt.excluidaRecupera=(cnt.excluidaRecupera||0)+1;continue;} // el motor devuelve Fuerza a Dooku tras quedar Herido (otra capacidad): no medible por saldo
 if(pagado!==n+XW)bad('437 coste total = variable + 1 por cada ficha de Herida y Lesión',{i,an,n,XW,pagado,force,herido,les,log:g.log.slice(l0).map(e=>e.text||e.t).filter(x=>typeof x==='string'&&/Fuerza|Dooku/.test(x))});
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo Dooku («Surely You Can Do Better», coste variable 1-3); no se mide Mace Windu (gasta Fuerza antes de tirar), ni el coste fijo de todas las capacidades (oracle125), ni 433 como propiedad de los datos (147 activas con coste numérico; reactivas con coste «false» se leen como 0, ver dudas).','Una sola capacidad reactiva por evento y una vez por turno: oracle124 / oracle83.']}));
