// ORÁCULO 132 (independiente): REPETICIÓN DEL ATACANTE EN «MODIFICAR TIRADA DE ATAQUE» (1233, 1235, 1236) con «Calculated Plans» de IG-88B.
// Modelo desde el TEXTO: «Cuando un personaje de esta Unidad hace un ataque como parte de una acción de combate, durante el paso Modificar Tiradas, esta Unidad PUEDE usar esta capacidad. Repite hasta dos resultados FALLO o PERICIA de la tirada de ataque.»
// Condiciones: sólo se ofrece si la tirada de ataque contiene algún FALLO o PERICIA; el atacante elige 0-2 dados (sólo FALLO/PERICIA, cada uno una vez); el resto de dados no cambia; si se rechaza la tirada queda igual.
// Para medir sin ruido: tabla de pericia vacía y el defensor sin dados de defensa (nada cancela ni añade).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,ofrecida:0,noOfrecida:0,usada:0,rechazada:0,picks:0,exacto2:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20311229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXC=/tree|option|dice|reroll|aura|add_|extra_succ|submerge|no_ranged|reactive/;
const neutro=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&!(D[n].abilityImpl||[]).some(a=>a.impl&&EXC.test(JSON.stringify(a.impl))));
const ig='IG-88B, Created to Succeed';
for(let i=0;i<900;i++){
 const bn=pick(neutro),kind='melee',usar=rnd()<0.65;globalThis.__codicioso=rnd()<0.5;
 const base=Object.values(D[ig].stanceData).find(x=>x&&x[kind]);const sB0=Object.values(D[bn].stanceData).find(x=>x&&x[kind]);if(!base||!sB0)continue;
 const sA={...base,[kind]:{...base[kind],table:[],atk:pick([1,1,2,7])}},sB={...sB0,[kind]:{...sB0[kind],def:0}};
 const g=mkg({seed:14000+i,a:[[ig,[{x:300,y:300}],{stance:sA}]],b:[[bn,[{x:344,y:300}],{stance:sB}]],force:5});
 g.players[0].deck=[{kind:'unit',unit:ig},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 {let q=0;while(q++<6){const t=legalActions(g).find(x=>x.type==='TACTIC');if(!t)break;apply(g,t);skipFx(g);{let z=0;while(z++<6){const sk=legalActions(g).find(x=>x.type==='SKIP_CHAR');if(!sk)break;apply(g,sk);skipFx(g);}}}}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind===kind&&x.target===tg.id&&!x.fort);if(!at)continue;
 let res=null;const prev=globalThis.__ORACLE;globalThis.__ORACLE=(g2,r)=>{if(prev)prev(g2,r);if(!res)res=r;};
 const l0=g.log.length;apply(g,at);let k=0;const picks=[],ofr=[],seq=[];let ofrecida=false;
 while(k++<40){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);seq.push(rq.type+(rq.kind?':'+rq.kind:'')+':p'+rq.player);
  if(rq.type==='REACTION'&&rq.kind==='modify'&&rq.player===0&&(rq.options||[]).some(id=>g.players[0].units[ig].abilityImpl.find(a=>a.id===id&&a.impl.type==='reroll_faces'))){ofrecida=true;apply(g,usar?la.find(x=>x.type==='REACT_USE'):la.find(x=>x.type==='REACT_SKIP'));continue;}
  if(rq.type==='TARGET_CHOICE'&&rq.kind==='choice'&&rq.options.some(o=>/^d\d+$/.test(o.id))){const ds=rq.options.filter(o=>/^d\d+$/.test(o.id));ofr.push(ds.map(o=>o.id+':'+o.label));const o=(!globalThis.__codicioso&&rnd()<0.25)?rq.options.find(o=>o.id==='stop'):pick(ds);apply(g,la.find(x=>x.id===o.id));picks.push(o.id);continue;}
  if(rq.type==='REACTION'){apply(g,la.find(x=>x.type==='REACT_SKIP'));continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='TREE_PICK')||la[0]);}
 globalThis.__ORACLE=prev;const roll=g.log.slice(l0).find(e=>e&&e.t==='roll');if(!roll||!res||!res.atk)continue;
 cnt.esc++;const rolled=roll.atk,fin=res.atk;const cand=rolled.map((f,j)=>f==='MISS'||f==='XP'?j:-1).filter(j=>j>=0);
 if(cand.length&&!ofrecida)bad('1236 se ofrece repetir cuando hay FALLO/PERICIA en la tirada de ataque',{rolled});
 if(!cand.length&&ofrecida)bad('no se ofrece repetir sin FALLO/PERICIA',{rolled});
 if(ofrecida)cnt.ofrecida++;else cnt.noOfrecida++;
 if(rolled.length!==fin.length)bad('repetir no cambia el número de dados',{rolled,fin});
 const dp=picks.filter(x=>/^d\d+$/.test(x)).map(x=>+x.slice(1));
 if(!ofrecida||!usar){if(dp.length)bad('sin usar la capacidad no se repite',{picks});if(fin.join()!==rolled.join())bad('si no se repite la tirada queda igual',{rolled,fin});if(ofrecida)cnt.rechazada++;continue;}
 cnt.usada++;cnt.picks+=dp.length;
 if(dp.length>2)bad('hasta dos resultados',{picks});
 if(new Set(dp).size!==dp.length)bad('un dado no se repite dos veces',{picks});
 if(dp.some(j=>!cand.includes(j)))bad('sólo FALLO o PERICIA se pueden repetir',{rolled,picks});
 if(ofr[0]&&ofr[0].length!==cand.length)bad('se ofrecen exactamente los dados FALLO/PERICIA',{rolled,ofr:ofr[0]});
 for(let j=0;j<rolled.length;j++)if(!dp.includes(j)&&fin[j]!==rolled[j])bad('los dados no elegidos no cambian',{rolled,fin,picks});
 if(globalThis.__codicioso&&dp.length!==Math.min(2,cand.length))bad('repetir sin parar agota el cupo (2)',{rolled,picks});else if(globalThis.__codicioso)cnt.exacto2++;
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo IG-88B («Calculated Plans»); no se prueban Third Sister (repetir según objetivos Activos controlados), Kallus (repetir por Tags compartidos), ni el orden entre repeticiones de varias Unidades.','No se mide el límite «una vez por turno» de las reactivas ni el coste en Fuerza (0 aquí).']}));
