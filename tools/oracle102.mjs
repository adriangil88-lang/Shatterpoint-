// ORÁCULO 102 (independiente): DAÑO A UNIDADES / HERIDA / DERROTA (frases 1310-1314, 1322-1326) sobre escenas reales con unidades de los datos.
// W1 (1310) el daño suma tantas fichas como la cantidad sufrida; W2 (1311) la Unidad queda Herida exactamente cuando daño ≥ Vigor (aguante); W3 (1312) el adversario añade 1 Predominio en su siguiente casilla libre hacia el centro (una por Herida);
// W4 (1313) una Unidad herida no sufre daño ni se le retira daño (acción Recuperar no ofrece curar daño); W5 (1314) si una Unidad queda herida durante su activación, ésta termina;
// W6 (1322, 1323) tras la activación, Lesiones ≥ Resistencia → derrotada y sus personajes se retiran; W7 (1324) su carta de Orden fuera del mazo (revelada/descartes/reserva) se retira de la partida; W8 (1325, 1326) con la carta en el mazo, al revelarla se retira y se revela la siguiente.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
import {applyDamage} from '../ui/engine/effects.js';
const V=[],cnt={w1:0,w2:0,w3:0,w4:0,w4r:0,w5:0,w6:0,w7:0,w8:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20269902;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const names=Object.keys(D).filter(n=>D[n].chars===1&&!(D[n].abilityImpl||[]).some(a=>/defeat|wound|damage|injur/i.test(JSON.stringify(a.impl||{}))));
const sq=(p,k)=>(p===0?1:-1)*k;
function scene(n,m='B2 Battle Droids'){const g=mkg({seed:1+Math.floor(rnd()*1e6),a:[[n,[{x:300,y:300}]],],b:[[m,[{x:700,y:700}]]],force:5});return g;}
for(let i=0;i<400;i++){
 const n=pick(names),own=i%2,g=scene(own===0?n:'B1 Battle Droids',own===1?n:'B2 Battle Droids');
 const U=g.players[own].units[own===0?n:n];const st=+D[n].stamina;
 const dom0=[...g.meter.dom[1-own]];
 // W1/W2/W3: daño en dos pasos que cruzan el Vigor
 const a=1+Math.floor(rnd()*Math.max(1,st-1)),b=st-a; // a < st, a+b = st
 applyDamage(g,own,U.id,a);cnt.w1++;
 if(U.damage!==a)bad('W1 (1310) las fichas de daño suman la cantidad sufrida',{n,a,damage:U.damage});
 if(a<st&&U.wounded)bad('W2 (1311) no hay Herida con menos daño que Vigor',{n,a,st});
 if(JSON.stringify(g.meter.dom[1-own])!==JSON.stringify(dom0))bad('W3 (1312) sin Herida no hay Predominio',{n});
 if(b>0)applyDamage(g,own,U.id,b-1>0?b-1:0);
 if(b>1&&U.wounded)bad('W2 (1311) sólo se hiere al llegar al Vigor',{n,damage:U.damage,st});
 applyDamage(g,own,U.id,b>1?1:b);cnt.w2++;
 if(U.damage<st&&b>=1&&false){}
 if(!U.wounded||U.damage<st)bad('W2 (1311) con daño ≥ Vigor queda Herida inmediatamente',{n,damage:U.damage,st,wounded:U.wounded});
 const dom1=g.meter.dom[1-own],exp=[...dom0,sq(1-own,8-dom0.length)];
 if(JSON.stringify(dom1)!==JSON.stringify(exp))bad('W3 (1312) el adversario añade 1 Predominio en la siguiente casilla hacia el centro',{n,dom0,dom1,exp});else cnt.w3++;
 // W4: herida no sufre daño más
 const d0=U.damage;applyDamage(g,own,U.id,3);if(U.damage!==d0)bad('W4 (1313) una Unidad herida no sufre daño',{n,d0,d1:U.damage});cnt.w4++;
 if(JSON.stringify(g.meter.dom[1-own])!==JSON.stringify(dom1))bad('W3 una Unidad herida no da más Predominio',{n});
}
// W4 Recuperar: una Unidad herida no puede curar daño (sólo estados/Herida)
for(let i=0;i<60;i++){const n=pick(names);const g=mkg({seed:3+i,a:[[n,[{x:300,y:300}]]],b:[['B2 Battle Droids',[{x:700,y:700}]]],force:5});
 g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 if(legalActions(g).some(x=>x.type==='TACTIC'))continue;
 const U=g.players[0].units[n];U.wounded=true;U.damage=+D[n].stamina;
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='RECOVER'))continue;apply(g,{type:'ACTION',action:'RECOVER'});cnt.w4r++;
 const h=legalActions(g).filter(x=>x.type==='HEAL_CHAR'&&x.what==='damage');if(h.length)bad('W4 (1313) no se puede retirar daño de una Unidad herida',{n,h:h.length});}
// W5: Unidad que queda herida en su activación → la activación termina
for(let i=0;i<60;i++){const n=pick(names);const g=mkg({seed:5+i,a:[[n,[{x:300,y:300}]]],b:[['B2 Battle Droids',[{x:700,y:700}]]],force:5});
 g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 const U=g.players[0].units[n];applyDamage(g,0,n,+D[n].stamina);cnt.w5++;
 if(!U.wounded)bad('W5 prepara Herida',{n});
 if(g.activationEnded!==true)bad('W5 (1314) herida durante su activación: la activación finaliza',{n,ae:g.activationEnded});}
// W6/W7: derrota tras la activación
for(let i=0;i<60;i++){const n=pick(names);const g=mkg({seed:9+i,a:[[n,[{x:300,y:300}]]],b:[['B2 Battle Droids',[{x:700,y:700}]]],force:5});
 const loc=i%3; // 0 revelada, 1 en descartes (tras 2º turno), 2 en reserva
 g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);
 if(loc===2){if(!legalActions(g).some(x=>x.type==='PUT_IN_RESERVE'))continue;apply(g,{type:'PUT_IN_RESERVE'});
   let k=0;while(!(g.pending&&g.pending.type==='ORDER_CHOICE'&&g.pending.player===0)&&k++<10){const la=legalActions(g);apply(g,la.find(x=>x.type==='REVEAL')||la.find(x=>x.type==='END_ACTIVATION')||la.find(x=>x.type==='ACTIVATE')||la[0]);skipFx(g);}
   const la=legalActions(g);const tk=la.find(x=>x.type==='TAKE_RESERVE');if(!tk)continue;apply(g,tk);skipFx(g);}
 else act(g,'ACTIVATE');skipFx(g);
 const U=g.players[0].units[n];if(g.pending&&g.pending.type!=='ACTIVATION')continue;U.injuries=+D[n].durability;
 if(!legalActions(g).some(x=>x.type==='END_ACTIVATION'))continue;
 apply(g,{type:'END_ACTIVATION'});skipFx(g);
 cnt.w6++;if(!U.defeated)bad('W6 (1322) Lesiones ≥ Resistencia tras la activación: derrotada',{n,inj:U.injuries,dur:D[n].durability});
 if(Object.values(g.chars).some(c=>c.owner===0&&c.unit===n&&!c.defeated))bad('W6 (1323) los personajes de la Unidad derrotada se retiran',{n});
 const P=g.players[0];cnt.w7++;if([...P.deck,...P.discard,...(P.reserve?[P.reserve]:[])].some(c=>c.kind==='unit'&&c.unit===n))bad('W7 (1324) la carta de Orden de la Unidad derrotada fuera del mazo se retira',{n,loc});}
// W8: carta de la Unidad derrotada en el mazo: al revelarla se retira y se revela la siguiente
for(let i=0;i<60;i++){const n=pick(names),m=pick(names.filter(x=>x!==n));const g=mkg({seed:11+i,a:[[n,[{x:300,y:300}],],[m,[{x:400,y:400}]]],b:[['B2 Battle Droids',[{x:700,y:700}]]],force:5});
 g.players[0].deck=[{kind:'unit',unit:n},{kind:'unit',unit:m},{kind:'shatterpoint'}];g.players[0].units[n].defeated=true;
 if(!legalActions(g).some(x=>x.type==='REVEAL'))continue;
 act(g,'REVEAL');cnt.w8++;const P=g.players[0];
 const rv=P.revealed&&P.revealed.unit;if(rv===n)bad('W8 (1326) la carta de una Unidad derrotada no se revela: se retira y se revela otra',{n,m,rv});
 if(!(P.removed||[]).some(c=>c.unit===n)&&!P.deck.some(c=>c.unit===n)&&rv!==n)bad('W8 (1325) la carta revelada de la Unidad derrotada se retira de la partida',{n});}
console.log(JSON.stringify({cnt,violaciones:V.length}));console.log(JSON.stringify({violaciones:V.length,detalle:V.slice(0,10)}).slice(0,2500));
