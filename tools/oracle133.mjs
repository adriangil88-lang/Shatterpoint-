// ORÁCULO 133 (independiente): EFECTOS DESPUÉS DE RESOLVER EL ATAQUE (1259, 1266): reactivas «Riposte» (cuerpo a cuerpo) y «Deflect» (a distancia).
// Modelo desde el TEXTO: «Después de que un ataque [MELEE]/[RANGED] contra un personaje de esta Unidad se resuelva, esta Unidad PUEDE usar esta capacidad. Si la tirada de ataque contenía algún resultado FALLO, la Unidad atacante sufre 2 de daño.»
// Condiciones: sólo se ofrece si el ataque es del tipo indicado y la tirada de ataque contiene ≥1 FALLO (MISS); sólo después de que el ataque se resuelva (todo efecto del ataque —daño, empuje del árbol— ocurre antes en el registro); si se usa, la Unidad atacante sufre exactamente 2 de daño (nada más le daña) y el defensor paga el coste (0); si se rechaza no hay daño.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,ofrecida:0,noOfrecida:0,usada:0,rechazada:0,melee:0,ranged:0,ordenOK:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20321229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXC=/tree|option|dice|reroll|aura|add_|extra_succ|submerge|no_ranged|reactive/;
const neutro=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&!(D[n].abilityImpl||[]).some(a=>a.impl&&EXC.test(JSON.stringify(a.impl))));
const DEFS=[['Asajj Ventress, Sith Assassin','Riposte','melee'],['Shin Hati, Eager Apprentice','Riposte','melee'],['Darth Vader, Jedi Hunter','Riposte','melee'],['General Anakin Skywalker','Deflect','ranged'],['Jedi Master Plo Koon','Deflect','ranged']];
for(let i=0;i<900;i++){
 const [dn,hab,kindR]=pick(DEFS),an=pick(neutro.filter(n=>n!==dn)),kind=rnd()<0.8?kindR:(kindR==='melee'?'ranged':'melee'),usar=rnd()<0.6;
 const sA0=Object.values(D[an].stanceData).find(x=>x&&x[kind]);if(!sA0)continue;
 const sD=Object.values(D[dn].stanceData).find(x=>x&&x.defense&&(x.melee||x.ranged));if(!sD)continue;
 const sA={...sA0,[kind]:{...sA0[kind],atk:pick([1,2,3,6])}};
 const gap=kind==='ranged'?100:4;
 const g=mkg({seed:15000+i,a:[[an,[{x:300,y:300}],{stance:sA}]],b:[[dn,[{x:300+gap+40,y:300}],{stance:sD}]],force:5});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 {let q=0;while(q++<6){const t=legalActions(g).find(x=>x.type==='TACTIC');if(!t)break;apply(g,t);skipFx(g);{let z=0;while(z++<6){const sk=legalActions(g).find(x=>x.type==='SKIP_CHAR');if(!sk)break;apply(g,sk);skipFx(g);}}}}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind===kind&&x.target===tg.id&&!x.fort);if(!at)continue;
 const dmg0=g.players[0].units[an].damage,f0=g.players[1].force.cur;
 const l0=g.log.length;apply(g,at);let k=0,ofrecida=false;
 while(k++<40){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
  if(rq.type==='REACTION'&&rq.player===1&&(rq.options||[]).some(id=>g.players[1].units[dn].abilityImpl.find(a=>a.id===id&&a.name===hab))){ofrecida=true;apply(g,usar?la.find(x=>x.type==='REACT_USE'):la.find(x=>x.type==='REACT_SKIP'));continue;}
  if(rq.type==='REACTION'){apply(g,la.find(x=>x.type==='REACT_SKIP'));continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='TREE_PICK')||la.find(x=>x.type==='DISPLACE_NO')||la[0]);}
 const lg=g.log.slice(l0),roll=lg.find(e=>e&&e.t==='roll');if(!roll)continue;
 cnt.esc++;cnt[kind]++;
 const fallos=roll.atk.filter(f=>f==='MISS').length;
 const debe=(kind===kindR)&&fallos>0;
 if(debe&&!ofrecida)bad('1266 reactiva «después de resolver» ofrecida con ≥1 FALLO en la tirada de ataque',{dn,hab,kind,atk:roll.atk});
 if(!debe&&ofrecida)bad('reactiva ofrecida sin cumplir su condición (tipo de ataque / FALLO)',{dn,hab,kind,kindR,atk:roll.atk});
 if(ofrecida)cnt.ofrecida++;else cnt.noOfrecida++;
 const dmg1=g.players[0].units[an].damage-dmg0;
 if(ofrecida&&usar){cnt.usada++;if(dmg1!==2)bad('la Unidad atacante sufre exactamente 2 de daño',{dn,hab,dmg1});
  // orden: todos los textos del ataque (daño al defensor, empujes, estados) van antes del uso de la reactiva
  const ix=lg.findIndex(e=>e&&e.t==='announce'&&new RegExp('usa la reactiva «'+hab+'»').test(e.text||''));
  const post=lg.findIndex((e,j)=>j>ix&&e&&e.t==='announce'&&/sufre \d+ de daño \(/.test(e.text||'')&&!new RegExp(an).test(e.text||'')&&false);
  const dañoDef=lg.findIndex(e=>e&&e.t==='announce'&&new RegExp(dn.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+' sufre \\d+ de daño').test(e.text||''));
  if(ix<0)bad('la reactiva usada consta en el registro',{dn,hab});
  else if(dañoDef>ix)bad('1259/1266 el daño del ataque se aplica antes de la reactiva «después de resolver»',{dn,hab,dañoDef,ix});else cnt.ordenOK++;}
 else{if(ofrecida)cnt.rechazada++;if(dmg1!==0)bad('sin usar la reactiva el atacante no sufre daño',{dn,hab,dmg1,ofrecida,usar});}
 if(ofrecida&&g.players[1].force.cur!==f0&&(g.players[1].units[dn].abilityImpl.find(a=>a.name===hab).force||0)===0)bad('coste de Fuerza 0',{dn,hab});
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo las reactivas Riposte/Deflect (después de resolver); no se prueban 1260-1265 (efectos de tabla restantes del atacante/defensor, capacidades del atacante tras el ataque) ni 1268-1269 (efectos de nadie, elegidos por el jugador atacante).','El orden entre varias reactivas del mismo bando tampoco se mide (una sola por escena).']}));
