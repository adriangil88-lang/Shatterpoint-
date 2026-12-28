// ORÁCULO 71 (independiente): clúster TURNO (frases 866-917 y 1471-1543). Modelo escrito sólo desde el texto:
//  T1 (873-880): el jugador activo revela la 1ª carta del mazo; si el mazo está vacío y hay carta en reserva DEBE elegir la reserva; una carta de Orden de Unidad derrotada se retira de la partida y se revela otra.
//  T2 (1474-1481): al principio de la activación: si la Unidad está Herida → la ficha pasa a Lesión (injuries+1, wounded=false), se retira todo el daño y se retira UN estado; en cualquier caso se retiran TODAS las fichas de Resguardo; después las capacidades tácticas.
//      Una Unidad NO Herida conserva daño y estados y no cambia sus Lesiones.
//  T3 (910-911): al final del turno la ficha de Confrontación se mueve una casilla por cada objetivo activo controlado; en el primer turno de la partida se omite.
//  T4 (913): al final del turno, la Unidad activada con tantas Lesiones como su Resistencia queda Derrotada.
//  T5 (915-917): el adversario pasa a ser el jugador activo; al jugador cuyo turno acabó sin cartas en mazo ni reserva se le renueva el mazo.
import {mkg,act,legalActions,apply} from './rt.mjs';
const V=[],cnt={t1:0,t1b:0,t1c:0,t2:0,t2n:0,t2t:0,t3:0,t4:0,t5:0,t6:0};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const A='General Obi-Wan Kenobi',B='B1 Battle Droids';
const base=(seed,over)=>mkg({seed,a:[[A,[{x:300,y:300}]]],b:[[B,[{x:700,y:700}]]],force:5,...(over||{})});
// T1a: mazo vacío + reserva (jugador 2, tras acabar el turno del jugador 1) → sólo se ofrece la reserva
const endTurn0=g=>{let k=0;while(g.pending&&g.active===0&&k++<80){const la=legalActions(g);if(!la.length)break;apply(g,la.find(x=>x.type==='END_ACTIVATION')||la.find(x=>/PICK_STATUS|SKIP|PASS|EFFECT_SKIP|REACT_SKIP/.test(x.type))||la[0]);}};
for(let seed=1;seed<=12;seed++){try{const g=base(seed);g.players[0].deck=[{kind:'unit',unit:A},{kind:'shatterpoint'}];const Q=g.players[1];Q.deck=[];Q.reserve={kind:'unit',unit:B};
 act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');endTurn0(g);
 const la=legalActions(g);cnt.t1++;if(g.active!==1){cnt.t1_noturn=(cnt.t1_noturn||0)+1;continue;}
 if(la.some(x=>x.type==='REVEAL'))V.push({t:'T1a',seed,motivo:'se ofrece revelar con el mazo vacío y reserva',la:la.map(x=>x.type)});
 if(!la.some(x=>x.type==='TAKE_RESERVE'))V.push({t:'T1a',seed,motivo:'no se ofrece elegir la reserva',la:la.map(x=>x.type)});}catch(e){cnt.e=(cnt.e||0)+1;cnt.e1=String(e).slice(0,100);}}
// T1b: carta de Unidad derrotada → se retira de la partida y se revela otra
for(let seed=1;seed<=12;seed++){try{const g=mkg({seed,a:[[A,[{x:300,y:300}]],['Nossor Ri',[{x:350,y:300}]]],b:[[B,[{x:700,y:700}]]],force:5});const P=g.players[0];
 P.units['Nossor Ri'].defeated=true;for(const c of Object.values(g.chars))if(c.unit==='Nossor Ri')c.defeated=true;
 P.deck=[{kind:'unit',unit:'Nossor Ri'},{kind:'unit',unit:A},{kind:'shatterpoint'}];
 act(g,'REVEAL');cnt.t1b++;const rev=g.pending&&(g.pending.unit||g.pending.revealed);
 const inDeck=P.deck.some(c=>c.unit==='Nossor Ri'),inDisc=P.discard.some(c=>c.unit==='Nossor Ri'),removed=(P.removed||[]).some(c=>c.unit==='Nossor Ri');
 if(inDeck||inDisc||!removed)V.push({t:'T1b',seed,motivo:'la carta de la Unidad derrotada no se retira de la partida',inDeck,inDisc,removed});
 const la=legalActions(g);if(!la.some(x=>x.type==='ACTIVATE'))V.push({t:'T1b',seed,motivo:'no se revela una carta nueva'});}catch(e){cnt.e=(cnt.e||0)+1;cnt.e1=String(e).slice(0,100);}}
// T2: principio de la activación
for(const wounded of [true,false])for(const nst of [0,1,2])for(const cover of [0,2])for(let seed=1;seed<=3;seed++){try{
 const g=base(seed);const P=g.players[0];P.deck=[{kind:'unit',unit:A},{kind:'shatterpoint'}];const U=P.units[A];
 U.wounded=wounded;U.damage=wounded?U.stamina:3;U.injuries=1;U.cover=cover;const sts=['DISARM','PIN'].slice(0,nst);for(const s of sts)U.status[s]=1;
 act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');
 let k=0;while(g.pending&&legalActions(g).some(x=>x.type==='PICK_STATUS')&&k++<3)apply(g,legalActions(g).find(x=>x.type==='PICK_STATUS'));
 cnt.t2++;const left=Object.keys(U.status).length;
 if(wounded){if(U.wounded||U.injuries!==2||U.damage!==0)V.push({t:'T2',seed,wounded,nst,cover,motivo:'Herida→Lesión/daño',w:U.wounded,inj:U.injuries,dmg:U.damage});
  if(left!==Math.max(0,nst-1))V.push({t:'T2',seed,wounded,nst,cover,motivo:'debe retirarse exactamente un estado',left});}
 else{cnt.t2n++;if(U.injuries!==1||U.damage!==3||left!==nst)V.push({t:'T2n',seed,wounded,nst,cover,motivo:'Unidad no Herida modificada',inj:U.injuries,dmg:U.damage,left});}
 if(U.cover!==0)V.push({t:'T2',seed,wounded,nst,cover,motivo:'no se retira el Resguardo',cover:U.cover});
 }catch(e){cnt.e=(cnt.e||0)+1;cnt.e1=String(e).slice(0,100);}}
// T2t: orden — cuando se ofrece la capacidad táctica (Bo-Katan) ya se resolvió lo anterior
for(let seed=1;seed<=6;seed++){try{const g=mkg({seed,a:[['Bo-Katan Kryze',[{x:300,y:300}]],['Clan Kryze Mandalorians',[{x:340,y:300}]]],b:[[B,[{x:700,y:700}]]],force:5});const P=g.players[0];P.deck=[{kind:'unit',unit:'Bo-Katan Kryze'},{kind:'shatterpoint'}];
 const U=P.units['Bo-Katan Kryze'];U.wounded=true;U.damage=U.stamina;U.cover=2;U.status.PIN=1;
 act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');let k=0,seen=false;while(g.pending&&k++<8){const la=legalActions(g);
  if(la.some(x=>x.type==='TACTIC'||x.type==='TACTIC_CHOOSE')){seen=true;cnt.t2t++;if(U.wounded||U.damage!==0||U.cover!==0||Object.keys(U.status).length)V.push({t:'T2t',seed,motivo:'la capacidad táctica se resuelve antes de terminar el principio de la activación',w:U.wounded,dmg:U.damage,cover:U.cover,st:Object.keys(U.status)});break;}
  apply(g,la.find(x=>x.type==='PICK_STATUS')||la[0]);}
 if(!seen)cnt.t2t_sin=(cnt.t2t_sin||0)+1;}catch(e){cnt.e=(cnt.e||0)+1;cnt.e1=String(e).slice(0,100);}}
// T3/T4/T5: final de turno
const endTurn=g=>{let k=0;while(g.pending&&g.active===0&&k++<80){const la=legalActions(g);if(!la.length)break;const a=la.find(x=>x.type==='END_ACTIVATION')||la.find(x=>/PICK_STATUS|SKIP|PASS|EFFECT_SKIP|REACT_SKIP/.test(x.type))||la[0];apply(g,a);}};
for(let seed=1;seed<=10;seed++){try{
 const g=base(seed);const P=g.players[0];P.deck=[{kind:'unit',unit:A},{kind:'shatterpoint'}];g.players[1].deck=[{kind:'unit',unit:B},{kind:'shatterpoint'}];
 const conf0=g.meter.conf,ctl=g.objectives.filter(o=>o.active&&o.control===0).length;
 act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');endTurn(g);cnt.t3++;
 // primer turno de la partida: se omite el movimiento de la ficha de Confrontación (911)
 if(g.meter.conf!==conf0)V.push({t:'T3',seed,motivo:'primer turno: la Confrontación se mueve',conf0,conf:g.meter.conf});
 if(g.active!==1)V.push({t:'T5',seed,motivo:'el adversario no pasa a ser el activo',active:g.active});cnt.t5++;
 }catch(e){cnt.e=(cnt.e||0)+1;cnt.e1=String(e).slice(0,100);}}
// T4: Lesiones = Resistencia → Derrotada al final del turno
for(let seed=1;seed<=8;seed++){try{const g=base(seed);const P=g.players[0];P.deck=[{kind:'unit',unit:A},{kind:'shatterpoint'}];const U=P.units[A];
 U.injuries=(+U.durability)-1;U.wounded=true;U.damage=U.stamina;act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');
 const dur=+U.durability;let k=0;while(g.pending&&legalActions(g).some(x=>x.type==='PICK_STATUS')&&k++<3)apply(g,legalActions(g).find(x=>x.type==='PICK_STATUS'));
 cnt.t4++;if(U.injuries!==dur)V.push({t:'T4',seed,motivo:'Lesiones previstas',inj:U.injuries,dur});endTurn(g);
 if(!U.defeated)V.push({t:'T4',seed,motivo:'Lesiones = Resistencia y no queda Derrotada',inj:U.injuries,dur});}catch(e){cnt.e=(cnt.e||0)+1;cnt.e1=String(e).slice(0,100);}}
// T5b: sin cartas en mazo ni reserva al acabar el turno → se renueva el mazo
for(let seed=1;seed<=8;seed++){try{const g=base(seed);const P=g.players[0];P.deck=[{kind:'unit',unit:A}];P.discard=[{kind:'unit',unit:'x'},{kind:'shatterpoint'}];
 g.players[1].deck=[{kind:'unit',unit:B},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');endTurn(g);cnt.t6++;
 if(P.deck.length!==3||P.discard.length!==0)V.push({t:'T5b',seed,motivo:'el mazo no se renueva al quedarse sin cartas',deck:P.deck.length,disc:P.discard.length});}catch(e){cnt.e=(cnt.e||0)+1;cnt.e1=String(e).slice(0,100);}}

// T3b: segundo turno: la Confrontación se mueve 1 casilla por objetivo activo controlado hacia las fichas de Predominio del jugador activo
const endAny=(g,who)=>{let k=0;while(g.pending&&g.active===who&&k++<80){const la=legalActions(g);if(!la.length)break;apply(g,la.find(x=>x.type==='END_ACTIVATION')||la.find(x=>/PICK_STATUS|SKIP|PASS|EFFECT_SKIP|REACT_SKIP/.test(x.type))||la[0]);}};
for(const [ctl,seed] of [[true,1],[true,2],[false,3],[false,4],[true,5],[false,6]]){try{
 const g=mkg({seed,a:[[A,[{x:100,y:100}]]],b:[[B,[ctl?{x:450,y:450}:{x:800,y:800}]]],force:5});
 g.players[0].deck=[{kind:'unit',unit:A},{kind:'shatterpoint'}];g.players[1].deck=[{kind:'unit',unit:B},{kind:'shatterpoint'}];
 act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');endAny(g,0);if(g.active!==1)continue;
 const c0=g.meter.conf;act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');endAny(g,1);cnt.t3b=(cnt.t3b||0)+1;(cnt.deltas=cnt.deltas||[]).push(ctl+":"+(g.meter.conf-c0));
 const n=g.objectives.filter(o=>o.active&&o.control===1).length,exp=ctl?1:0;
 if(Math.abs(g.meter.conf-c0)!==exp&&!(g.pending&&g.pending.type!=='ORDER_CHOICE'))V.push({t:'T3b',seed,ctl,motivo:'movimiento de la Confrontación',c0,c1:g.meter.conf,exp,ctrl:n});
 if(exp&&g.meter.conf-c0>0)V.push({t:'T3b',seed,motivo:'dirección hacia el jugador 2 incorrecta',c0,c1:g.meter.conf});
 }catch(e){cnt.e=(cnt.e||0)+1;cnt.e1=String(e).slice(0,100);}}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,6)},null,1));process.exit(V.length?1:0);
