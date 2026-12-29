// ORÁCULO 141 (independiente): UNA SOLA REACTIVA POR EVENTO INICIADOR Y JUGADOR (440).
// Modelo desde el TEXTO: las reactivas sólo se usan en respuesta a un evento iniciador y cada jugador sólo puede usar UNA capacidad reactiva por cada evento iniciador.
// Escena: el rival tiene dos unidades con reactiva al MISMO evento («cuando una Unidad enemiga Primaria hace una acción de movimiento, tras resolver los movimientos»): «Clone Sergeant Hunter» y «Nahdar Vebb, Jedi Knight» (ambas coste 0). El jugador activo mueve una unidad Primaria. Se barren: orden de decisión (usar la 1ª / rechazar la 1ª), Fuerza 0..3 y posiciones.
// Esperado: si el jugador usa una reactiva, NO se le ofrece ninguna otra reactiva de ese mismo evento; si rechaza la primera, se le ofrece la segunda (un jugador puede elegir cuál); en total nunca se usan 2.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,usa1:0,rechaza1:0,ofrecidas2:0,usadas:0,dobles:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20501229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXC=/reactive|move_all|aura/;
const pool=Object.keys(D).filter(n=>D[n].chars===1&&D[n].role==='Primary'&&D[n].stanceData&&(D[n].stances||[]).length&&!(D[n].abilityImpl||[]).some(a=>a.impl&&a.impl.type==='reactive'));
if(pool.length<4)throw new Error('pool vacío '+pool.length);
const H='Clone Sergeant Hunter',N='Nahdar Vebb, Jedi Knight';
for(let i=0;i<400;i++){
 const an=pick(pool),usar1=rnd()<0.5,fz=Math.floor(rnd()*4);
 const swap=rnd()<0.5; // orden de listado de las dos unidades
 const dx=pick([180,220,260]),dy=pick([-80,0,80]);
 const b=swap?[[N,[{x:300+dx,y:300+dy}]],[H,[{x:300+dx,y:420+dy}]]]:[[H,[{x:300+dx,y:300+dy}]],[N,[{x:300+dx,y:420+dy}]]];
 const g=mkg({seed:31000+i,a:[[an,[{x:300,y:300}]]],b,force:5});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 {let q=0;while(q++<6){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;const t=la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0];apply(g,t);skipFx(g);}}
 g.players[1].force.cur=fz;
 const mv=legalActions(g).find(x=>x.type==='ACTION'&&x.action==='MOVE');if(!mv)continue;apply(g,mv);
 let k=0,reactOfr=[],usadas=0,primera=true,tras=0;
 while(k++<60){const la=legalActions(g);const rq=g.pending&&g.pending.sub&&g.pending.sub.request;
  if(rq&&rq.type==='REACTION'&&rq.player===1){reactOfr.push(rq.options.join(','));
    if(usadas>0)tras++; // oferta DESPUÉS de haber usado una reactiva en el mismo evento
    if(primera){primera=false;if(usar1){apply(g,la.find(x=>x.type==='REACT_USE'));usadas++;}else apply(g,la.find(x=>x.type==='REACT_SKIP'));}
    else{const u=la.find(x=>x.type==='REACT_USE');if(u){apply(g,u);usadas++;}else apply(g,la.find(x=>x.type==='REACT_SKIP'));}continue;}
  if(la.some(x=>x.type==='END_ACTIVATION')||!la.length)break;
  const s2=la.find(x=>/^(MOVE_CHAR|SKIP_CHAR|PERSONAL_SKIP|MOVE_DONE|MOVE_SKIP)$/.test(x.type)&&/SKIP|DONE/.test(x.type))||la.find(x=>x.type==='MOVE_CHAR')||la.find(x=>/SKIP|PASS|DONE/.test(x.type))||la[0];apply(g,s2);}
 cnt.esc++;
 if(usadas>1){cnt.dobles++;bad('440 un jugador sólo puede usar una reactiva por evento iniciador',{an,usar1,reactOfr,usadas});}
 if(tras>0)bad('440 tras usar una reactiva no se ofrece otra del mismo evento',{an,reactOfr});
 if(usar1)cnt.usa1++;else{cnt.rechaza1++;if(reactOfr.length>=2)cnt.ofrecidas2++;}
 if(reactOfr.length===0)cnt.sinOferta=(cnt.sinOferta||0)+1;
 cnt.usadas+=usadas;
}
if(cnt.usa1<50||cnt.rechaza1<50)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo un evento (movimiento de unidad Primaria enemiga) con dos reactivas de coste 0 del mismo jugador; otros eventos (ally_attack, ally_wounds, after_attack_resolved…) comparten bucles análogos del motor y no se miden aquí.','Interpretación: «un jugador sólo puede usar una capacidad reactiva por evento iniciador» se aplica a todas las reactivas (kind R) del jugador que responden al mismo evento.']}));
