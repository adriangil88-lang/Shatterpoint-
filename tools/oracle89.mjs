// ORÁCULO 89 (independiente): clúster PREPARACION-PARTIDA (frases 856, 859-863, 865). Modelo propio desde el texto:
//  S1 (856): la reserva de Fuerza al empezar = suma de las puntuaciones de Afinidad con la Fuerza de las unidades de cada jugador (todas las fichas disponibles).
//  S2 (859-860, 865): tras crear el campo, el mazo de Misión, los mazos de Orden y las reservas, los jugadores se turnan en desplegar UNA escuadra cada vez empezando por el jugador inicial; para desplegar una escuadra se pone UN personaje de la unidad PRINCIPAL dentro de alcance 2 de SU borde del campo (hueco peana-borde ≤ G2, dentro del campo).
//  S3 (861): luego se ponen TODOS los personajes restantes de la unidad principal, la secundaria y la de apoyo de esa escuadra dentro de alcance 1 del personaje principal recién desplegado. Se comprueban TODAS las posiciones que el motor ofrece, no sólo la elegida.
//  S4 (862): cuando todas las escuadras están desplegadas, empezando por el jugador inicial, cada jugador elige UNA postura activa para cada unidad con carta de doble cara (las opciones son sus posturas).
//  S5 (863): se revela la primera carta del mazo de Misión y las fichas de Objetivo pertinentes pasan a su cara activa (sólo ésas).
//  S6 (865): con esto terminan los preparativos: el primer turno lo juega el jugador inicial, que puede revelar su primera carta de Orden.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
import {MISSIONS,applyMission} from '../ui/engine/missions.js';
import {newGame} from '../ui/engine/game.js';
const V=[],cnt={s1:0,s2:0,s2Primary:0,s2Rest:0,s2OfertasPrimary:0,s2OfertasRest:0,s2far:0,s3:0,s4:0,s4Unidades:0,s5:0,s6:0,exc:0,lados:[0,0]};
const bad=(p,o)=>{if(V.length<16)V.push({regla:p,...o});};
const G1=25.4,G2=76.2,EPS=1e-6,FIELD=900;
let s=20261231;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<12){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXC=/deploy|covert|lie_in_wait|setup|infiltr|scout|advantage/i;   // capacidades que cambian el despliegue (otras reglas)
const exc=n=>EXC.test(JSON.stringify((D[n].abilityImpl||[]).map(a=>a.impl||{})));
const byRole={Primary:[],Secondary:[],Supporting:[]};for(const n of Object.keys(D))if(byRole[D[n].role]&&!exc(n))byRole[D[n].role].push(n);
const squad=(used)=>{const out=[];for(const r of ['Primary','Secondary','Supporting']){let n,k=0;do{n=pick(byRole[r]);}while((used.has(n)||(D[n].unique&&false))&&k++<50);used.add(n);out.push(n);}return out;};
const over=(n,sq)=>({squad:sq,chars:D[n].chars||1,base:D[n].base||40,forcePts:(D[n].squad&&D[n].squad.force)||0});
const aff=n=>(D[n].squad&&D[n].squad.force)||0;
// ---------- S1: reserva de Fuerza ----------
for(let i=0;i<100;i++){
 const used=new Set();const A=[...squad(used),...squad(used)],B=[...squad(new Set()),...squad(new Set())];
 const g=mkg({seed:i+1,a:A.map((n,k)=>[n,[],over(n,k<3?0:1)]),b:B.map((n,k)=>[n,[],over(n,k<3?0:1)])});cnt.s1++;
 const eA=A.reduce((t,n)=>t+aff(n),0),eB=B.reduce((t,n)=>t+aff(n),0);
 const fa=g.players[0].force,fb=g.players[1].force;
 if(fa.max!==eA||fa.cur!==eA)bad('S1 reserva de Fuerza J1 = suma de Afinidad',{exp:eA,max:fa.max,cur:fa.cur});
 if(fb.max!==eB||fb.cur!==eB)bad('S1 reserva de Fuerza J2 = suma de Afinidad',{exp:eB,max:fb.max,cur:fb.cur});
}
// ---------- S2-S4, S6: despliegue completo ----------
for(let i=0;i<60;i++){
 const usedA=new Set(),usedB=new Set();const SA=[squad(usedA),squad(usedA)],SB=[squad(usedB),squad(usedB)];
 const mkP=S=>S.flatMap((sq,k)=>sq.map(n=>[n,[],over(n,k)]));
 const g=mkg({seed:300+i,a:mkP(SA),b:mkP(SB)});
 if(!g.pending||g.pending.type!=='DEPLOY'){bad('S2 la partida empieza por el despliegue',{pend:g.pending&&g.pending.type});continue;}
 cnt.s2++;const first=g.first;
 const squadsPlayed=[];let sideChoice=null;let cur=null;const placed=[];let guard=0;const stOrder=[];
 while(g.pending&&g.pending.type==='DEPLOY'&&guard++<600){
  const pd=g.pending,la=legalActions(g),ph=pd.phase;
  if(ph==='mset'||ph==='pick'||ph==='side'){const a=pick(la);if(ph==='side'){sideChoice={player:pd.player,side:a.side};cnt.lados[a.side]++;}apply(g,a);continue;}
  if(ph==='stance'){const q=pd.stanceQueue[0];const U=g.players[q.p].units[q.unit];const keys=Object.keys(U.stances).sort();const offered=la.map(x=>x.key).sort();
   if(JSON.stringify(keys)!==JSON.stringify(offered))bad('S4 las opciones son las posturas de la unidad',{unit:q.unit,keys,offered});
   stOrder.push({p:q.p,unit:q.unit});const a=pick(la);apply(g,a);if(U.stanceKey!==a.key)bad('S4 la postura elegida queda activa',{unit:q.unit,key:a.key,got:U.stanceKey});continue;}
  // despliegue de personajes
  const c=g.chars[pd.queue[0]],p=pd.player;
  const own=sideChoice&&(p===sideChoice.player?(sideChoice.side===0?FIELD:0):(sideChoice.side===0?0:FIELD));
  if(ph==='primary'){
   // empieza una escuadra: debe tocar al jugador que corresponde y el personaje es de la unidad PRINCIPAL
   cur={p,sq:g.players[p].units[c.unit].squad,chars:[],anchor:null};squadsPlayed.push(p);
   if(g.players[p].units[c.unit].role!=='Primary')bad('S2 el primer personaje desplegado es de la unidad principal',{unit:c.unit,role:g.players[p].units[c.unit].role});
   for(const o of la){cnt.s2OfertasPrimary++;const gap=own===FIELD?FIELD-(o.y+c.r):(o.y-c.r);
    if(gap>G2+EPS||gap<-EPS||o.x-c.r<-EPS||o.x+c.r>FIELD+EPS)bad('S2 dentro de alcance 2 de su borde y dentro del campo',{y:o.y,r:c.r,gap:+gap.toFixed(2),own});}
  }else{
   const an=g.chars[pd.anchor];const sqMap=g.players[p].units[c.unit].squad;if(sqMap!==cur.sq)bad('S3 el resto de personajes es de la misma escuadra',{unit:c.unit});
   for(const o of la){cnt.s2OfertasRest++;if(o.far){cnt.s2far++;continue;}const gap=Math.hypot(o.x-an.x,o.y-an.y)-an.r-c.r;
    if(gap>G1+EPS)bad('S3 dentro de alcance 1 del personaje principal ya desplegado',{gap:+gap.toFixed(2),unit:c.unit});}
  }
  const opt=la.filter(x=>x.type==='DEPLOY');if(!opt.length){bad('S2 hay alguna posición legal',{ph});break;}
  const a=pick(opt);apply(g,a);cur.chars.push(c.id);if(ph==='primary')cnt.s2Primary++;else cnt.s2Rest++;
 }
 // orden de turnos: jugador inicial, el otro, inicial, otro
 const expO=[first,1-first,first,1-first];if(JSON.stringify(squadsPlayed)!==JSON.stringify(expO))bad('S2 los jugadores se turnan empezando por el inicial (una escuadra cada vez)',{exp:expO,got:squadsPlayed,first});
 // todos los personajes colocados
 const todos=Object.values(g.chars);if(todos.some(c=>c.placed===false))bad('S3 todos los personajes quedan desplegados',{faltan:todos.filter(c=>c.placed===false).length});
 // S4: orden de elección de postura: primero el jugador inicial; una elección por unidad con doble cara
 const dobles=[0,1].flatMap(p=>Object.values(g.players[p].units).filter(u=>Object.keys(u.stances).length>1).map(u=>p+'|'+u.id)).sort();
 const hechas=stOrder.map(x=>x.p+'|'+x.unit).sort();cnt.s4++;cnt.s4Unidades+=stOrder.length;
 if(JSON.stringify(dobles)!==JSON.stringify(hechas))bad('S4 una elección de postura por cada unidad con carta de doble cara',{dobles,hechas});
 const ps=stOrder.map(x=>x.p);const k1=ps.indexOf(1-first);if(k1>=0&&ps.slice(k1).includes(first)&&ps.slice(0,k1).includes(1-first))bad('S4 empieza el jugador inicial y no se mezclan',{ps});
 if(ps.length&&ps[0]!==first&&ps.includes(first))bad('S4 empieza eligiendo el jugador inicial',{ps,first});
 // S6: fin de preparativos
 skipFx(g);cnt.s6++;
 if(g.pending&&g.pending.type==='DEPLOY')bad('S6 terminan los preparativos',{pend:g.pending.type});
 else{if(g.active!==first)bad('S6 el primer turno es del jugador inicial',{active:g.active,first});
  const la=legalActions(g);if(!la.some(x=>x.type==='REVEAL'))bad('S6 el jugador inicial puede revelar su primera carta de Orden',{tipos:[...new Set(la.map(x=>x.type))]});}
}
// ---------- S5: carta de Misión ----------
for(const id of Object.keys(MISSIONS)){for(let sd=1;sd<=12;sd++){
 const g=newGame({seed:sd*7919+3,players:[{units:[],force:3},{units:[],force:3}],objectives:[],missionSets:[id,id]});
 if(!g.mission){bad('S5 hay carta de Misión',{id});continue;}cnt.s5++;
 const card=g.mission.deck[0],mp=card.maps[0];const act0=new Set(mp.active);
 for(const o of g.objectives){const exp=act0.has(o.id);if(!!o.active!==exp)bad('S5 sólo las fichas pertinentes de la primera carta están activas',{id,obj:o.id,exp,got:o.active});}
 if(![...act0].every(x=>g.objectives.some(o=>o.id===x&&o.active)))bad('S5 todas las fichas de la primera carta están activas',{id});
}}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,10)},null,1));process.exit(V.length?1:0);
