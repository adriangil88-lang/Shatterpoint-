// ORÁCULO 92 (independiente): clúster ORDEN-RESERVA (frases 918-927). Modelo propio desde el texto:
//  R1 (918, 921, 919, 920): una vez por turno, tras revelar una carta de Orden de unidad, el jugador puede gastar 1 de Fuerza para ponerla en reserva (sólo una carta en reserva a la vez; se queda boca arriba); esa unidad NO se activa: se revela de inmediato la siguiente carta y se activa esa unidad.
//  R2 (923-925): el Punto de fractura nunca puede ponerse en reserva; en su lugar, tras revelarlo, puede gastar 1 de Fuerza para revelar la siguiente carta y luego devolver el Punto de fractura al mazo y barajarlo; la unidad revelada debe activarse y su carta no puede ponerse en reserva.
//  R3 (922, 926-927): con una carta en reserva al principio del turno, se puede activar su unidad en vez de revelar la primera carta del mazo (el mazo no se toca); las cartas reservadas se eligen antes de renovar el mazo (con el mazo vacío y reserva, hay que activar la reserva antes de renovar).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={r1:0,r1ofrece:0,r1niega:0,r1ocupada:0,r1sp:0,r2:0,r2sinF:0,r3:0,r3vacio:0,exc:0};
const bad=(p,o)=>{if(V.length<16)V.push({regla:p,...o});};
let s=20261234;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXC=/reserve|submerge|sabacc|peek|owtf|shatter|deck|order|patience|redeploy|setup|advantage|start_activation|reveal/i;   // capacidades que cambian la reserva o la revelación (otras reglas)
const pool=Object.keys(D).filter(n=>!EXC.test(JSON.stringify((D[n].abilityImpl||[]).map(a=>a.impl||{}))));cnt.exc=Object.keys(D).length-pool.length;
const types=g=>legalActions(g).map(x=>x.type);
function scene(){
 let a1=pick(pool),a2=pick(pool),a3=pick(pool);while(a2===a1)a2=pick(pool);while(a3===a1||a3===a2)a3=pick(pool);
 const mp=n=>Array.from({length:D[n].chars||1},(_,i)=>({x:60+i*40,y:60}));
 const g=mkg({seed:1+Math.floor(rnd()*1e6),a:[[a1,mp(a1)],[a2,mp(a2).map(p=>({x:p.x,y:p.y+60}))],[a3,mp(a3).map(p=>({x:p.x,y:p.y+120}))]],b:[['B1 Battle Droids',[{x:700,y:800}]]],force:5});
 return{g,a1,a2,a3};}
// ---------- R1: reserva ----------
for(let i=0;i<150;i++){
 const {g,a1,a2,a3}=scene();const P=g.players[0];const f=pick([0,1,1,2,5]);P.force.cur=f;P.force.max=Math.max(5,f);
 const occ=i%5===4;if(occ)P.reserve={kind:'unit',unit:a3};
 P.deck=[{kind:'unit',unit:a1},{kind:'unit',unit:a2},{kind:'shatterpoint'}];
 act(g,'REVEAL');skipFx(g);cnt.r1++;
 if(!g.pending||g.pending.type!=='REVEALED_UNIT'||g.pending.unit!==a1){bad('R1 se revela la carta superior',{pend:g.pending&&g.pending.type});continue;}
 const can=types(g).includes('PUT_IN_RESERVE'),exp=f>=1&&!occ;
 if(can!==exp)bad('R1 poner en reserva: cuesta 1 de Fuerza y sólo si no hay otra carta en reserva',{f,occ,can});
 if(occ)cnt.r1ocupada++;if(can)cnt.r1ofrece++;else cnt.r1niega++;
 if(!can)continue;
 apply(g,legalActions(g).find(x=>x.type==='PUT_IN_RESERVE'));skipFx(g);
 if(P.force.cur!==f-1)bad('R1 se gasta exactamente 1 de Fuerza',{antes:f,despues:P.force.cur});
 if(!P.reserve||P.reserve.kind!=='unit'||P.reserve.unit!==a1)bad('R1 la carta queda en reserva, boca arriba (identificada)',{reserve:P.reserve});
 if(P.discard.some(c=>c.unit===a1))bad('R1 la carta en reserva no va al descarte',{});
 // la unidad de la carta reservada NO se activa; se revela la siguiente y se activa esa unidad
 if(!g.pending||g.pending.type!=='ACTIVATION'||g.pending.unit!==a2)bad('R1 se revela de inmediato la siguiente carta y se activa esa unidad',{pend:g.pending&&g.pending.type,unit:g.pending&&g.pending.unit,esperada:a2});
}
// el Punto de fractura revelado tras poner en reserva: no puede ponerse en reserva y se resuelve como Punto de fractura
for(let i=0;i<40;i++){
 const {g,a1,a2}=scene();const P=g.players[0];P.force.cur=3;P.deck=[{kind:'unit',unit:a1},{kind:'shatterpoint'},{kind:'unit',unit:a2}];
 act(g,'REVEAL');skipFx(g);apply(g,legalActions(g).find(x=>x.type==='PUT_IN_RESERVE'));skipFx(g);cnt.r1sp++;
 if(!g.pending||g.pending.type!=='SHATTERPOINT')bad('R1/R2 la siguiente carta es un Punto de fractura y se resuelve como tal',{pend:g.pending&&g.pending.type});
 else if(types(g).includes('PUT_IN_RESERVE'))bad('R2 el Punto de fractura nunca se pone en reserva',{});
}
// ---------- R2: Punto de fractura ----------
for(let i=0;i<120;i++){
 const {g,a1,a2,a3}=scene();const P=g.players[0];const f=pick([0,1,2,4]);P.force.cur=f;
 P.deck=[{kind:'shatterpoint'},{kind:'unit',unit:a2},{kind:'unit',unit:a3},{kind:'unit',unit:a1}];
 act(g,'REVEAL');skipFx(g);cnt.r2++;
 if(!g.pending||g.pending.type!=='SHATTERPOINT'){bad('R2 se revela el Punto de fractura',{pend:g.pending&&g.pending.type});continue;}
 const t=types(g);if(t.includes('PUT_IN_RESERVE'))bad('R2 el Punto de fractura nunca puede ponerse en reserva',{t});
 const re=t.includes('SPEND_FORCE_REROLL');if(re!==(f>=1))bad('R2 alternativa: gastar 1 de Fuerza',{f,re});
 if(!re){cnt.r2sinF++;continue;}
 const deckN=P.deck.length;apply(g,legalActions(g).find(x=>x.type==='SPEND_FORCE_REROLL'));skipFx(g);
 if(P.force.cur!==f-1)bad('R2 gasta exactamente 1 de Fuerza',{antes:f,despues:P.force.cur});
 // se revela la SIGUIENTE carta (a2) y el Punto de fractura vuelve al mazo (que se baraja)
 // (925) la unidad revelada debe activarse (no hay opción de reserva): empieza su activación
 if(!g.pending||g.pending.type!=='ACTIVATION'||g.pending.unit!==a2){bad('R2 (924-925) se revela la siguiente carta del mazo y esa unidad se activa',{pend:g.pending&&g.pending.type,unit:g.pending&&g.pending.unit,esperada:a2});continue;}
 if(P.reserve!==null)bad('R2 (925) la carta revelada no pasa a la reserva',{reserve:P.reserve});
 if(!P.discard.some(c=>c.unit===a2))bad('R2 la carta de la unidad activada va al descarte',{});
 if(P.deck.filter(c=>c.kind==='shatterpoint').length!==1)bad('R2 el Punto de fractura vuelve al mazo',{n:P.deck.filter(c=>c.kind==='shatterpoint').length});
 if(P.discard.some(c=>c.kind==='shatterpoint'))bad('R2 el Punto de fractura no queda en el descarte',{});
 if(P.deck.length!==deckN)bad('R2 el mazo conserva sus cartas (una sale, vuelve el Punto de fractura)',{antes:deckN,despues:P.deck.length});
}
// el mazo se baraja al devolver el Punto de fractura: con muchas semillas aparece en distintas posiciones
{const pos=new Set();for(let i=0;i<60;i++){const {g,a1,a2,a3}=scene();const P=g.players[0];P.force.cur=3;P.deck=[{kind:'shatterpoint'},{kind:'unit',unit:a2},{kind:'unit',unit:a3},{kind:'unit',unit:a1}];
 act(g,'REVEAL');skipFx(g);apply(g,legalActions(g).find(x=>x.type==='SPEND_FORCE_REROLL'));skipFx(g);pos.add(P.deck.findIndex(c=>c.kind==='shatterpoint'));}
 cnt.r2posiciones=[...pos].sort();if(pos.size<2)bad('R2 el mazo se baraja tras devolver el Punto de fractura',{posiciones:[...pos]});}
// ---------- R3: activar desde la reserva ----------
for(let i=0;i<120;i++){
 const {g,a1,a2,a3}=scene();const P=g.players[0];const res=i%6===5?null:a3;
 if(res)P.reserve={kind:'unit',unit:res};P.deck=[{kind:'unit',unit:a1},{kind:'unit',unit:a2},{kind:'shatterpoint'}];const n0=P.deck.length;cnt.r3++;
 const t=types(g);
 if(t.includes('TAKE_RESERVE')!==!!res)bad('R3 con una carta en reserva se puede activar su unidad (y sólo entonces)',{res,t});
 if(!t.includes('REVEAL'))bad('R3 también se puede revelar la primera carta del mazo',{t});
 if(!res)continue;
 apply(g,legalActions(g).find(x=>x.type==='TAKE_RESERVE'));skipFx(g);
 if(!g.pending||g.pending.type!=='ACTIVATION'||g.pending.unit!==res)bad('R3 se activa la unidad de la carta en reserva',{pend:g.pending&&g.pending.type,unit:g.pending&&g.pending.unit});
 if(P.reserve!==null)bad('R3 la reserva queda vacía',{reserve:P.reserve});
 if(P.deck.length!==n0)bad('R3 no se revela ninguna carta del mazo',{antes:n0,despues:P.deck.length});
}
// reserva y mazo vacío (927): hay que elegir la reserva antes de renovar el mazo
function endTurn(g){skipFx(g);if(g.active===1){const Q=g.players[1],u=Object.values(Q.units).find(x=>!x.defeated);Q.deck=[{kind:'unit',unit:u.id},{kind:'shatterpoint'}];}act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);let k=0;const t0=g.turn;
 while(g.turn===t0&&!g.winner&&k++<60){const la=legalActions(g);if(!la.length)break;const e=la.find(x=>x.type==='END_ACTIVATION');if(e)apply(g,e);else apply(g,la.find(x=>x.type==='SKIP_CHAR'||x.type==='TACTIC_SKIP'||x.type==='EFFECT_SKIP')||la[0]);skipFx(g);}
 return g.turn!==t0;}
for(let i=0;i<40;i++){
 const {g,a1,a2,a3}=scene();const P=g.players[0],Q=g.players[1];P.reserve={kind:'unit',unit:a3};P.deck=[{kind:'unit',unit:a1}];
 let ok;try{ok=endTurn(g);}catch(e){bad('R3 excepción',{e:String(e).slice(0,80)});continue;}if(!ok)continue;
 try{ok=endTurn(g);}catch(e){bad('R3 excepción (turno rival)',{e:String(e).slice(0,80)});continue;}if(!ok)continue;
 if(g.active!==0||P.deck.length!==0||!P.discard.length)continue;
 cnt.r3vacio++;const t=types(g);
 if(!t.includes('TAKE_RESERVE'))bad('R3 (927) con el mazo vacío se puede activar la reserva',{t});
 if(t.includes('REVEAL'))bad('R3 (927) con el mazo vacío y una carta en reserva no se renueva el mazo antes de elegirla',{t});
}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,10)},null,1));process.exit(V.length?1:0);
