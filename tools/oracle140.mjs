// ORÁCULO 140 (independiente): COSTE EN FUERZA DE LAS CAPACIDADES (433).
// Modelo desde el TEXTO: las activas y reactivas siempre tienen coste en Fuerza (aunque sea cero); las innatas no. Una reactiva sólo puede usarse si se puede pagar: con Fuerza < coste no se ofrece; con Fuerza ≥ coste se ofrece (si se cumple su condición) y al usarla se gasta exactamente su coste; las de coste 0 se ofrecen con Fuerza 0 y no gastan.
// Datos: (D1) ninguna innata (kind I) cuesta Fuerza; (D2) toda activa (A) y reactiva (R) tiene coste numérico ≥0 o false (= sin número impreso, tratado como 0: se mide que el motor la ofrece con Fuerza 0).
// Escenas: ataque contra «Padawan Learners» (Deflect, coste 1, a distancia), «Jedi Master Plo Koon» (Deflect, coste 0), «Asajj Ventress» (Riposte, force:false, cuerpo a cuerpo), con Fuerza del defensor 0/1/2.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={datosI:0,datosAR:0,falseR:0,esc:0,ofr:0,noOfr:0,gasto:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20401229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
for(const n in D)for(const a of D[n].abilityImpl||[]){
 if(a.kind==='I'){cnt.datosI++;if(a.force>0)bad('433 las innatas no tienen coste',{n,a:a.name,f:a.force});}
 if(a.kind==='A'||a.kind==='R'){cnt.datosAR++;if(!(a.force===false||(typeof a.force==='number'&&a.force>=0)))bad('433 activas y reactivas tienen coste (aunque sea cero)',{n,a:a.name,f:a.force});if(a.force===false)cnt.falseR++;}
}
const EXC=/tree|option|dice|reroll|aura|add_|extra_succ|submerge|no_ranged|reactive/;
const neutro=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&!(D[n].abilityImpl||[]).some(a=>a.impl&&EXC.test(JSON.stringify(a.impl))));
const DEFS=[['Padawan Learners','Deflect','ranged',1],['Jedi Master Plo Koon','Deflect','ranged',0],['Asajj Ventress, Sith Assassin','Riposte','melee',0]];
for(let i=0;i<1500;i++){
 const [dn,hab,kind,coste]=rnd()<0.6?DEFS[0]:pick(DEFS),an=pick(neutro.filter(n=>n!==dn)),fz=Math.floor(rnd()*3);
 const sA0=Object.values(D[an].stanceData).find(x=>x&&x[kind]);if(!sA0)continue;
 const sD=Object.values(D[dn].stanceData).find(x=>x&&x.defense&&(x.melee||x.ranged));if(!sD)continue;
 const sA={...sA0,[kind]:{...sA0[kind],atk:pick([2,3,6])}};
 const gap=kind==='ranged'?100:4;const nd=D[dn].chars;
 const pos=Array.from({length:nd},(_,j)=>({x:300+gap+40,y:300+j*24}));
 const g=mkg({seed:21000+i,a:[[an,[{x:300,y:300}],{stance:sA}]],b:[[dn,pos,{stance:sD}]],force:5});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 {let q=0;while(q++<6){const t=legalActions(g).find(x=>x.type==='TACTIC');if(!t)break;apply(g,t);skipFx(g);{let z=0;while(z++<6){const sk=legalActions(g).find(x=>x.type==='SKIP_CHAR');if(!sk)break;apply(g,sk);skipFx(g);}}}}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 g.players[1].force.cur=fz;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind===kind&&x.target===tg.id&&!x.fort);if(!at)continue;
 const l0=g.log.length;apply(g,at);let k=0,ofr=false,pagado=null;
 while(k++<40){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
  if(rq.type==='REACTION'&&rq.player===1&&(rq.options||[]).some(id=>g.players[1].units[dn].abilityImpl.find(a=>a.id===id&&a.name===hab))){ofr=true;const f0=g.players[1].force.cur;apply(g,la.find(x=>x.type==='REACT_USE'));pagado=f0-g.players[1].force.cur;continue;}
  if(rq.type==='REACTION'){apply(g,la.find(x=>x.type==='REACT_SKIP'));continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='TREE_PICK')||la.find(x=>x.type==='DISPLACE_NO')||la[0]);}
 const roll=g.log.slice(l0).find(e=>e&&e.t==='roll');if(!roll)continue;
 if(!roll.atk.some(f=>f==='MISS'))continue; // sin FALLO la reactiva no procede (1266): no se mide el coste
 cnt.esc++;
 const debe=fz>=coste;
 if(debe&&!ofr)bad('433 reactiva ofrecida si se puede pagar su coste',{dn,hab,fz,coste});
 if(!debe&&ofr)bad('433 reactiva NO ofrecida si no se puede pagar su coste',{dn,hab,fz,coste});
 if(ofr){cnt.ofr++;if(pagado!==coste)bad('433 al usarla se gasta exactamente su coste',{dn,hab,fz,coste,pagado});else cnt.gasto++;}else cnt.noOfr++;
}
if(cnt.ofr<100||cnt.noOfr<40)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo tres reactivas «después de resolver» (Deflect×2, Riposte); otras reactivas y el coste de activas se miden en oracle139 y otros.','Datos: «force:false» se interpreta como coste 0 (sin número impreso); Riposte (false) y Deflect de Plo Koon (0) son inconsistentes entre sí en la codificación: pregunta para una persona: ¿falta el número en la carta?','440 (una sola reactiva por evento iniciador y jugador) no se mide aquí.']}));
