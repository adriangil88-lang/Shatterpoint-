// ORÁCULO 88 (independiente): clúster ORDEN-MAZO (frases 401-407, 411, 943-945). Modelo propio desde el texto:
//  O1 (402, 404-406, 943-944): el mazo de Orden de cada jugador = UNA carta de Orden de unidad por cada unidad de su equipo + UNA carta de Punto de fractura (ni más ni menos, sin repetir), y es independiente del mazo del rival.
//  O2 (406, 944): se baraja: con muchas semillas aparecen todas las ordenaciones posibles, la posición del Punto de fractura es uniforme (χ²) y el mazo de cada jugador se baraja por separado.
//  O3 (407): los jugadores no pueden mirar las cartas del mazo salvo que una regla lo permita: en el modo en red el mazo del rival llega oculto; sólo se ofrece mirar la carta superior si una unidad viva lo permite («peek_top»).
//  O4 (945, 943, 403, 401): cada turno se revela la carta superior y se activa la unidad que le corresponde; la de Punto de fractura es un comodín: se puede elegir CUALQUIER unidad no derrotada (y sólo esas) y se activa la elegida.
//  O5 (411): una unidad sin capacidad táctica (icono k) nunca ofrece tácticas al empezar su activación; las tácticas ofrecidas provienen sólo de capacidades tácticas de su propia carta.
import {mkg,act,legalActions,apply,D,newGame,startGame,mk,OBJ} from './rt.mjs';
const V=[],cnt={o1:0,o1bt:0,o2seeds:0,o2perms:0,o3:0,o3peek:0,o4:0,o4sp:0,o4def:0,o5:0,o5textoU:0,o5con:0,o5ofrece:0};
const bad=(p,o)=>{if(V.length<16)V.push({regla:p,...o});};
let s=20261230;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};
const names=Object.keys(D);
const hasBT=n=>(D[n].abilityImpl||[]).some(a=>a.impl&&a.impl.type==='battle_tactics');
const plain=names.filter(n=>!hasBT(n));
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const roster=(k,pool=plain)=>{const out=[];const used=new Set();while(out.length<k){const n=pool[Math.floor(rnd()*pool.length)];if(used.has(n))continue;used.add(n);out.push([n,[{x:80+out.length*60,y:100}]]);}return out;};
const posB=(l)=>l.map(([n],i)=>[n,[{x:80+i*60,y:800}]]);
// ---------- O1: composición ----------
for(let i=0;i<150;i++){
 const ka=1+Math.floor(rnd()*6),kb=1+Math.floor(rnd()*6);const A=roster(ka),B=posB(roster(kb));
 const g=mkg({seed:100+i,a:A,b:B});cnt.o1++;
 [[A,0],[B,1]].forEach(([R,p])=>{const deck=g.players[p].deck;const units=deck.filter(c=>c.kind==='unit').map(c=>c.unit).sort(),sp=deck.filter(c=>c.kind==='shatterpoint').length,otros=deck.filter(c=>c.kind!=='unit'&&c.kind!=='shatterpoint').length;
  const exp=R.map(r=>r[0]).sort();
  if(JSON.stringify(units)!==JSON.stringify(exp))bad('O1 una carta de Orden de unidad por cada unidad',{p,exp,units});
  if(sp!==1)bad('O1 exactamente una carta de Punto de fractura',{p,sp});
  if(otros)bad('O1 cartas extra sin unidad con Tácticas de Batalla',{p,otros});
  if(deck.length!==R.length+1)bad('O1 tamaño del mazo = unidades + 1',{p,n:deck.length,exp:R.length+1});});
}
// unidad con Tácticas de Batalla (Apéndice D): sus cartas extra van en el mazo (otra regla); se cuenta pero no se juzga aquí
for(const n of names.filter(hasBT).slice(0,6)){const g=mkg({a:[[n,[{x:100,y:100}]]],b:[['B1 Battle Droids',[{x:700,y:700}]]]});cnt.o1bt++;if(g.players[0].deck.filter(c=>c.kind==='unit').length!==1||g.players[0].deck.filter(c=>c.kind==='shatterpoint').length!==1)bad('O1 unidad con BT: la carta de unidad y el Punto de fractura siguen siendo una',{n});}
// ---------- O2: barajado ----------
{const A=[['General Obi-Wan Kenobi',[{x:100,y:100}]],['B1 Battle Droids',[{x:160,y:100}]],['B2 Battle Droids',[{x:220,y:100}]],['Nossor Ri',[{x:280,y:100}]]];
 const B=posB(A);const perms=new Set(),perms1=new Set(),posSP=[0,0,0,0,0],first=[0,0,0,0,0],same=[0];const N=1200;
 for(let sd=1;sd<=N;sd++){const g=mkg({seed:sd,a:A,b:B});cnt.o2seeds++;const d=g.players[0].deck,e=g.players[1].deck;
  perms.add(d.map(c=>c.kind==='unit'?c.unit:'SP').join('|'));perms1.add(e.map(c=>c.kind==='unit'?c.unit:'SP').join('|'));posSP[d.findIndex(c=>c.kind==='shatterpoint')]++;
  if(d.map(c=>c.unit||'SP').join()===e.map(c=>c.unit||'SP').join())same[0]++;}
 cnt.o2perms=perms.size;
 if(perms1.size!==120)bad('O2 el mazo del segundo jugador también se baraja (120 ordenaciones)',{vistas:perms1.size});
 if(perms.size!==120)bad('O2 todas las ordenaciones posibles (5! = 120)',{vistas:perms.size});
 const E=N/5;const chi=posSP.reduce((a,x)=>a+(x-E)**2/E,0);cnt.o2chi=+chi.toFixed(2);cnt.o2posSP=posSP;if(chi>18.5)bad('O2 posición del Punto de fractura uniforme (χ² 4 gl, p=0,001)',{chi,posSP});
 // independencia: P(mazos idénticos) ≈ 1/120 (los jugadores tienen nombres distintos de unidad sólo si son los mismos; aquí mismas unidades → mismas cartas)
 cnt.o2iguales=same[0];if(same[0]>N/120*4||same[0]<N/120/4)bad('O2 los dos mazos se barajan por separado (coincidencia ≈ 1/120)',{same:same[0],esperado:N/120});
 const a1=mkg({seed:77,a:A,b:B}),a2=mkg({seed:77,a:A,b:B});if(JSON.stringify(a1.players[0].deck)!==JSON.stringify(a2.players[0].deck))bad('O2 misma semilla = mismo mazo (reproducible)',{});
}
// ---------- O3: mazo oculto y mirar ----------
for(let i=0;i<40;i++){
 const A=roster(1+Math.floor(rnd()*4)),B=posB(roster(1+Math.floor(rnd()*4)));
 const g=mkg({seed:300+i,a:A,b:B,extra:{viewer:0,privateSeed:900+i}});cnt.o3++;
 const rival=g.players[1].deck;if(rival.some(c=>!c.hidden||c.unit!==undefined||c.kind!==undefined))bad('O3 el mazo del rival llega oculto',{n:rival.length,ej:JSON.stringify(rival[0])});
 const mine=g.players[0].deck;if(mine.some(c=>c.hidden))bad('O3 el propio mazo no está oculto para su dueño',{});
}
for(const n of names){ // sólo se ofrece mirar la carta superior si una unidad viva tiene esa capacidad
 const g=mkg({a:[[n,[{x:100,y:100}]]],b:[['B1 Battle Droids',[{x:700,y:700}]]]});g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];
 const peekAb=(D[n].abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&(ab.impl.type==='multi'?ab.impl.parts:[ab.impl]).some(q=>q.type==='peek_top'));
 const of=legalActions(g).some(x=>x.type==='PEEK_DECK');cnt.o3++;if(of)cnt.o3peek++;
 if(of!==peekAb)bad('O3 mirar el mazo sólo si una regla lo permite',{n,peekAb,of});
}
// ---------- O4: revelar y activar; comodín ----------
for(let i=0;i<160;i++){
 const k=2+Math.floor(rnd()*3);const A=roster(k);const g=mkg({seed:500+i,a:A,b:posB(roster(2))});
 const P=g.players[0];const defeat=i%4===2?A[Math.floor(rnd()*k)][0]:null;if(defeat)P.units[defeat].defeated=true;
 const sp=i%2===0;const deck=P.deck.slice();const top=sp?{kind:'shatterpoint'}:{kind:'unit',unit:A.map(a=>a[0]).filter(n=>n!==defeat)[0]};
 P.deck=[top,...deck.filter(c=>!(c.kind===top.kind&&c.unit===top.unit))];const n0=P.deck.length;
 g.active=0;try{act(g,'REVEAL');skipFx(g);}catch(e){bad('O4 excepción',{e:String(e).slice(0,70)});continue;}cnt.o4++;
 if(P.deck.length!==n0-1)bad('O4 se revela UNA carta de la parte superior',{n0,n:P.deck.length});
 if(sp){cnt.o4sp++;
  if(!g.pending||g.pending.type!=='SHATTERPOINT'){bad('O4 el Punto de fractura abre la elección de unidad',{p:g.pending&&g.pending.type});continue;}
  const alive=A.map(a=>a[0]).filter(n=>!P.units[n].defeated).sort(),offered=legalActions(g).filter(x=>x.type==='PICK_UNIT').map(x=>x.unit).sort();if(defeat)cnt.o4def++;
  if(JSON.stringify(alive)!==JSON.stringify(offered))bad('O4 el comodín permite elegir cualquier unidad no derrotada (y sólo ésas)',{alive,offered});
  const pick=alive[Math.floor(rnd()*alive.length)];apply(g,legalActions(g).find(x=>x.type==='PICK_UNIT'&&x.unit===pick));skipFx(g);
  if(!g.pending||g.pending.type!=='ACTIVATION'||g.pending.unit!==pick)bad('O4 se activa la unidad elegida con el comodín',{pick,pend:g.pending&&g.pending.type,u:g.pending&&g.pending.unit});
 }else{
  if(!g.pending||g.pending.type!=='REVEALED_UNIT'||g.pending.unit!==top.unit){bad('O4 se muestra la unidad de la carta revelada',{exp:top.unit,pend:g.pending&&g.pending.type,u:g.pending&&g.pending.unit});continue;}
  act(g,'ACTIVATE');skipFx(g);if(!g.pending||g.pending.type!=='ACTIVATION'||g.pending.unit!==top.unit)bad('O4 se activa la unidad de la carta revelada',{exp:top.unit,pend:g.pending&&g.pending.type,u:g.pending&&g.pending.unit});}
}
// ---------- O5: icono de Táctica ----------
const isT=ab=>ab.kind==='T'||/start of (this unit's|its) activation/i.test(ab.text||'');   // 2 capacidades (Veers, Hera) llevan texto de táctica pero tipo U en los datos: duda 411
for(const n of names){
 const g=mkg({a:[[n,[{x:100,y:100}]]],b:[['B1 Battle Droids',[{x:700,y:700}]]]});g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];
 let ok=true;try{act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');}catch(e){ok=false;}if(!ok||!g.pending||g.pending.type!=='ACTIVATION')continue;
 cnt.o5++;cnt.o5textoU+=(D[n].abilityImpl||[]).filter(a=>a.kind!=='T'&&isT(a)).length;const tacs=g.pending.tactics||[],tab=(D[n].abilityImpl||[]).filter(isT);
 if(tab.length)cnt.o5con++;if(tacs.length)cnt.o5ofrece++;
 if(!tab.length&&tacs.length)bad('O5 una unidad sin capacidad táctica no ofrece tácticas',{n,tacs});
 if((D[n].abilityImpl||[]).some(x=>x.kind==='T')&&!tacs.length)bad('O5 una unidad con capacidad táctica ofrece su táctica al empezar la activación',{n});
 for(const id of tacs)if(!tab.some(a=>a.id===id))bad('O5 la táctica ofrecida es de la carta de la unidad',{n,id});
}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,10)},null,1));process.exit(V.length?1:0);
