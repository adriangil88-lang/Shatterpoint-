// ORÁCULO 97 (independiente): clúster FUERZA-RESERVA (frases 715-717, 720-725). Modelo propio desde el texto:
//  R1 (715-717): al empezar, la reserva tiene tantas fichas como la suma de Afinidad (V) y todas están preparadas (cur = max).
//  R2 (720-721, 724): gastar Fuerza = pasar fichas preparadas a gastadas: nunca se gasta más de lo preparado (cur ≥ 0).
//  R3 (722-723, 725): renovar = pasar gastadas a preparadas; renovar más de lo gastado deja todo preparado y NO añade fichas (cur ≤ max, max constante).
//  Se comprueba con partidas aleatorias completas (política al azar sobre las acciones legales) y con refrescos dirigidos (cur cerca de max).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
import {fok,fpay} from '../ui/engine/fpay.js';
const V=[],cnt={juegos:0,pasos:0,sube:0,baja:0,sinLog:0,refDir:0,exc:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20269797;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const EXC=/Strong with the Force|force_max|attribute/i;
const names=Object.keys(D).filter(n=>D[n].chars&&!EXC.test(JSON.stringify(D[n].abilityImpl||[])));
const mp=(n,x0,y0)=>Array.from({length:D[n].chars||1},(_,i)=>({x:x0+i*40,y:y0}));
const FRE=/fuerza|renueva|recupera|refresca|refresc/i;
for(let i=0;i<40;i++){
 const u=[pick(names),pick(names),pick(names)].filter((x,k,a)=>a.indexOf(x)===k),v=[pick(names),pick(names)].filter((x,k,a)=>a.indexOf(x)===k);
 const g=mkg({seed:1+Math.floor(rnd()*1e6),a:u.map((n,k)=>[n,mp(n,100+k*10,100+k*70)]),b:v.map((n,k)=>[n,mp(n,200+k*10,130+k*70)]),force:3});
 const mx=g.players.map(P=>P.force.max),c0=g.players.map(P=>P.force.cur);cnt.juegos++;
 if(c0[0]!==mx[0]||c0[1]!==mx[1])bad('R1 al empezar todas las fichas están preparadas',{c0,mx});
 let steps=0;
 while(steps++<260&&g.pending!==null&&!g.over&&!g.winner){
  const la=legalActions(g);if(!la.length)break;
  const non=la.filter(x=>!/END_ACTIVATION|SKIP/.test(x.type));const a=rnd()<0.7&&non.length?pick(non):pick(la);
  const before=g.players.map(P=>P.force.cur),lg=g.log.length;
  try{apply(g,a);}catch(e){break;}cnt.pasos++;
  for(const p of [0,1]){const P=g.players[p],b=before[p];
   if(P.force.cur<0)bad('R2 nunca se gasta más Fuerza de la preparada',{p,cur:P.force.cur,a:a.type});
   if(P.force.cur>P.force.max)bad('R3 renovar más de lo gastado no añade fichas (cur ≤ max)',{p,cur:P.force.cur,max:P.force.max,a:a.type});
   if(P.force.max!==mx[p])bad('R3 la reserva no gana fichas durante la partida',{p,max:P.force.max,inicial:mx[p],a:a.type});
   {const nuevo2=g.log.slice(lg).map(x=>x.text||'').join(' ');if(nuevo2.includes(`Jugador ${p+1} renueva su mazo de Orden`)){cnt.renov=(cnt.renov||0)+1;if(P.force.cur!==P.force.max)bad('R3 al renovar el mazo se renueva toda la Fuerza',{p,cur:P.force.cur,max:P.force.max});}}
   if(P.force.cur!==b){const nuevo=g.log.slice(lg).map(x=>x.text||'').join(' ');if(P.force.cur>b)cnt.sube++;else cnt.baja++;if(!FRE.test(nuevo))cnt.sinLog++;}}
 }}
// gastar (720, 724): no se puede pagar más de lo preparado
{const g=mkg({seed:3,force:3});const P=g.players[0],U=Object.values(g.players[0].units)[0];
 for(let cur=0;cur<=6;cur++)for(let c=0;c<=6;c++){P.force.max=Math.max(6,cur);P.force.cur=cur;cnt.dir=(cnt.dir||0)+1;
  if(fok(g,P,U,c)!==(cur>=c))bad('R2 se puede pagar sólo con Fuerza preparada suficiente',{cur,c});
  try{fpay(g,P,U,c);}catch(e){}
  if(cur>=c&&P.force.cur!==cur-c)bad('R2 pagar gasta exactamente el coste',{cur,c,despues:P.force.cur});
  if(cur<c&&P.force.cur<0)bad('R2 nunca se gasta más Fuerza de la preparada',{cur,c,despues:P.force.cur});}}
// refrescos dirigidos: cualquier recuperación con la reserva casi llena nunca pasa del máximo
for(const n of names.filter(n=>(D[n].abilityImpl||[]).some(a=>/refresh|force/.test(JSON.stringify(a.impl||{}))&&a.status==='auto'))){
 for(const gastadas of [0,1]){
  const g=mkg({seed:1+Math.floor(rnd()*1e6),a:[[n,mp(n,300,300)]],b:[['B1 Battle Droids',[{x:300,y:346}]]],force:4});
  const P=g.players[0];g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];P.force.cur=P.force.max-gastadas;const mx=P.force.max;cnt.refDir++;
  let k=0;try{act(g,'REVEAL');for(let j=0;j<8&&g.pending&&g.pending.type==='EFFECT_OPT';j++){const la=legalActions(g);apply(g,la[0]);}
   while(k++<60&&g.pending&&g.pending.player===0){const la=legalActions(g);if(!la.length)break;const a=la.find(x=>x.type==='ACTIVATE')||la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='USE_ABILITY')||la.find(x=>x.type==='TREE_PICK')||la[0];apply(g,a);
    if(P.force.cur>P.force.max||P.force.max!==mx||P.force.cur<0)bad('R3 refrescar más de lo gastado deja todo preparado sin añadir fichas',{n,cur:P.force.cur,max:P.force.max,mx});
    if(a.type==='END_ACTIVATION')break;}}catch(e){}
 }}
console.log(JSON.stringify({cnt,violaciones:V.length}));console.log(JSON.stringify({violaciones:V.length,detalle:V.slice(0,10)}).slice(0,2500));
