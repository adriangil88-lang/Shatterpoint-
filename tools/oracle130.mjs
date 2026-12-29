// ORÁCULO 130 (independiente): EFECTOS QUE AÑADEN DADOS A LA RESERVA DE ATAQUE ANTES DE TIRAR (1216; 1213 suma) con efectos reales de unidades.
// Modelo desde el TEXTO de las capacidades (no del impl): 
//  · The Mandalorian / Paploo («Fearless and Inventive», reactiva): en un ataque CUERPO A CUERPO de acción de combate, antes de tirar, la Unidad PUEDE usarla: +2 dados por cada personaje enemigo, distinto del blanco, que no esté Herido y esté Trabado con algún personaje de la Unidad.
//  · Savage Opress («Overpowering Monster», inherente): al atacar a un personaje Primary, +2 dados SIEMPRE (a distancia o cuerpo a cuerpo).
//  · CC-3714 Fil («We Can Take Him Down Easy», reactiva): al atacar a un personaje enemigo Primary la Unidad PUEDE usarla: +2 dados.
// Dados totales de ataque = puntuación del arma + las aportaciones; si la reactiva se rechaza no se añade nada; no afectan a la reserva de defensa.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,mando:0,savage:0,fil:0,usada:0,rechazada:0,conExtra:0,porRol:{}};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20291229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXC=/tree|option|dice|reroll|aura|add_|extra_succ|submerge|no_ranged/;
const foes=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&!(D[n].abilityImpl||[]).some(a=>a.impl&&EXC.test(JSON.stringify(a.impl))));
const foesP=foes.filter(n=>D[n].role==='Primary'),foesN=foes.filter(n=>D[n].role!=='Primary');
const CASOS=[['The Mandalorian','mando'],['Paploo, Curious Creature','mando'],['Savage Opress','savage'],['CC-3714 Clone Commander Fil','fil']];
for(let i=0;i<500;i++){
 const [an,tipo]=pick(CASOS);const kinds=Object.values(D[an].stanceData);
 const kind=tipo==='mando'?'melee':(rnd()<0.5?'ranged':'melee');
 const st=kinds.find(x=>x&&x[kind]);if(!st)continue;
 const nOtros=tipo==='mando'?Math.floor(rnd()*4):0;
 const blancoPrim=rnd()<0.5;const bn=pick(blancoPrim?foesP:foesN);
 const otros=[];for(let j=0;j<nOtros;j++)otros.push({n:pick(foes.filter(f=>f!==bn&&!otros.some(o=>o.n===f))),herido:rnd()<0.4,lejos:rnd()<0.3});
 const gap=kind==='ranged'?100:4;const A={x:400,y:400};
 const pos=(k)=>({x:A.x+44*Math.cos(k*1.2),y:A.y+44*Math.sin(k*1.2)});
 const bpos=kind==='ranged'?{x:A.x+gap+40,y:A.y}:pos(0);
 const b=[[bn,[bpos]],...otros.map((o,j)=>{const p=o.lejos?{x:A.x-300+j*5,y:A.y+200+j*60}:pos(j+1);return [o.n,[p]];})];
 const g=mkg({seed:9000+i,a:[[an,[A],{stance:st}]],b,force:5});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 otros.forEach(o=>{if(o.herido)g.players[1].units[o.n].wounded=true;});
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1&&c.unit===bn);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind===kind&&x.target===tg.id&&!x.fort);if(!at)continue;
 const usar=rnd()<0.6;const l0=g.log.length;apply(g,at);let k=0,ofrecida=false;
 while(k++<40){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
  if(rq.type==='REACTION'&&rq.kind==='pre'){ofrecida=true;apply(g,usar?la.find(x=>x.type==='REACT_USE'):la.find(x=>x.type==='REACT_SKIP'));continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='REACT_SKIP')||la.find(x=>x.type==='TREE_PICK')||la[0]);}
 const roll=g.log.slice(l0).find(e=>e&&e.t==='roll');if(!roll)continue;
 // esperado
 const base=st[kind].atk;let extra=0,debeOfrecer=false;
 const enf=otros.filter(o=>!o.herido&&!o.lejos).length;
 if(tipo==='mando'){extra=enf*2;debeOfrecer=enf>0;}
 if(tipo==='savage'&&D[bn].role==='Primary'){extra=2;}
 if(tipo==='fil'&&D[bn].role==='Primary'){extra=2;debeOfrecer=true;}
 cnt.esc++;cnt[tipo]++;cnt.porRol[D[bn].role]=(cnt.porRol[D[bn].role]||0)+1;
 const opcional=tipo!=='savage';let esperado=base;
 if(opcional){if(debeOfrecer&&!ofrecida)bad('1216 reactiva ofrecida cuando su condición se cumple',{an,enf,rol:D[bn].role});
   if(!debeOfrecer&&ofrecida&&extra===0)cnt.ofrecidaSinEfecto=(cnt.ofrecidaSinEfecto||0)+1;
   if(ofrecida&&usar){esperado+=extra;cnt.usada++;if(extra)cnt.conExtra++;}else if(ofrecida)cnt.rechazada++;}
 else{esperado+=extra;if(extra)cnt.conExtra++;}
 if(roll.atk.length!==esperado)bad('1213/1216 dados de ataque = arma + dados añadidos por efectos',{an,tipo,kind,base,extra,usar,ofrecida,esperado,tirados:roll.atk.length,rolBlanco:D[bn].role,enf});
 const baseD=null;
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo tres capacidades que añaden dados al ataque (Mandalorian/Paploo, Savage, Fil); no se prueban efectos que RETIRAN dados (1218, 1225), los que añaden dados de defensa (1223) ni el orden de resolución entre varios efectos (1216-1226).','El modelo de «Herido» usa el estado de unidad; un personaje Herido y «Trabado con la Unidad» se simplifican a distancia 44 mm / 300 mm.']}));
