// ORÁCULO 70 (independiente): FAQ y erratas SWP46 (01/09/26) no cubiertas por test_rules_faq.mjs, escena a escena, 24 semillas cada una.
//  F1 Inmovilizado en Unidad de varios personajes: el PRIMER personaje que fuera a avanzar/correr/trepar/saltar no se mueve y la Unidad pierde el estado; los siguientes se mueven.
//  F2 Se puede atacar a una Unidad Herida: no sufre más daño (la reserva de daño no la modifica) pero puede ganar condiciones.
//  F4 Refrescar el Mazo de Órdenes con una carta en Reserva: la carta de Reserva se baraja en el nuevo Mazo.
import {mkg,act,legalActions,apply,D,mk} from './rt.mjs';
const V=[],cnt={f1:0,f2:0,f3:0,f4:0};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const toMove=g=>{act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');let w=0;while(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='MOVE')&&w++<8){const l=legalActions(g);apply(g,l.find(x=>x.type==='TACTIC')||l.find(x=>x.type==='SKIP_CHAR')||l[0]);}return legalActions(g).find(x=>x.type==='ACTION'&&x.action==='MOVE');};
// F1
for(let seed=1;seed<=24;seed++){try{
 const g=mkg({seed,a:[['B1 Battle Droids',[{x:300,y:300},{x:340,y:300}]]],b:[['General Obi-Wan Kenobi',[{x:700,y:700}]]],force:5});
 g.players[0].deck=[{kind:'unit',unit:'B1 Battle Droids'},{kind:'shatterpoint'}];
 const U=g.players[0].units['B1 Battle Droids'];U.status.PIN=1;
 const mv=toMove(g);if(!mv)continue;apply(g,mv);
 const ids=Object.values(g.chars).filter(c=>c.unit==='B1 Battle Droids').map(c=>c.id),pos0=Object.fromEntries(ids.map(i=>[i,[g.chars[i].x,g.chars[i].y]]));
 // mover el primero (cualquier avance), luego el segundo
 const seq=[];for(let k=0;k<2;k++){const m=legalActions(g).filter(x=>x.type==='MOVE_CHAR'&&x.kind==='advance');if(!m.length)break;const a=m[0],cid=g.pending.sub.queue[0];apply(g,a);seq.push({char:cid,moved:g.chars[cid].x!==pos0[cid][0]||g.chars[cid].y!==pos0[cid][1],pin:!!U.status.PIN});}
 if(seq.length<2)continue;cnt.f1++;
 if(seq[0].moved)V.push({f:'F1',seed,motivo:'el primer personaje Inmovilizado se mueve'});
 if(seq[0].pin)V.push({f:'F1',seed,motivo:'conserva Inmovilizado tras el primero'});
 if(!seq[1].moved)V.push({f:'F1',seed,motivo:'el segundo personaje no se mueve'});
 }catch(e){cnt.e=(cnt.e||0)+1;cnt.e1=String(e).slice(0,120);}}

// F2
const drive=(g,pick)=>{let k=0;while(g.pending&&k++<60){const la=legalActions(g);if(!la.length)break;if(g.pending.type==='ACTIVATION'&&!g.pending.sub&&la.some(x=>x.type==='END_ACTIVATION'))break;apply(g,pick(la));}};
for(let seed=1;seed<=24;seed++){try{
 const g=mkg({seed,a:[['General Obi-Wan Kenobi',[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:300+60+(seed%3)*3,y:300}]]],force:5});
 g.players[0].deck=[{kind:'unit',unit:'General Obi-Wan Kenobi'},{kind:'shatterpoint'}];
 const T=g.players[1].units['B1 Battle Droids'];T.damage=T.stamina;T.wounded=true;const dm0=T.damage;
 act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');let w=0;while(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT')&&w++<8){const l=legalActions(g);apply(g,l.find(x=>x.type==='TACTIC')||l.find(x=>x.type==='SKIP_CHAR')||l[0]);}
 const ca=legalActions(g).find(x=>x.type==='ACTION'&&x.action==='COMBAT');if(!ca)continue;apply(g,ca);
 let offered=false,k=0;while(g.pending&&k++<60){const la=legalActions(g);if(!la.length)break;if(la.some(x=>x.type==='TARGET_PICK'||x.type==='ATTACK_TARGET'))offered=true;if(g.pending.type==='ACTIVATION'&&!g.pending.sub&&la.some(x=>x.type==='END_ACTIVATION'))break;
  apply(g,la.find(x=>/TARGET|ATTACK|TREE_PICK|ROLL/.test(x.type))||la.find(x=>!/SKIP|PASS|NO/.test(x.type))||la[0]);}
 const attacked=(g.log||[]).some(e=>e&&/ataca|dados de ataque|Reserva de ataque/i.test(e.text||''));
 if(!attacked)continue;cnt.f2++;
 if(T.damage!==dm0)V.push({f:'F2',seed,motivo:'una Unidad Herida sufre más daño',antes:dm0,despues:T.damage});
 if(!T.wounded)V.push({f:'F2',seed,motivo:'deja de estar Herida'});
 }catch(e){cnt.e=(cnt.e||0)+1;cnt.e1=String(e).slice(0,120);}}

// F4
import {renewDeck} from '../ui/engine/game.js';
for(let seed=1;seed<=24;seed++){try{
 const g=mkg({seed,a:[['General Obi-Wan Kenobi',[{x:300,y:300}]],['Nossor Ri',[{x:350,y:300}]]],b:[['B1 Battle Droids',[{x:700,y:700}]]],force:5});
 const P=g.players[0];P.deck=[{kind:'unit',unit:'Nossor Ri'},{kind:'shatterpoint'}];P.discard=[{kind:'unit',unit:'x'}];P.reserve={kind:'unit',unit:'General Obi-Wan Kenobi'};
 const n0=P.deck.length+P.discard.length+1,keys=[...P.deck,...P.discard,P.reserve].map(c=>c.unit||c.kind).sort().join();
 renewDeck(g,0);cnt.f4++;
 const keys1=P.deck.map(c=>c.unit||c.kind).sort().join();
 if(P.reserve)V.push({f:'F4',seed,motivo:'la carta en reserva sigue en reserva'});
 if(keys1!==keys||P.deck.length!==n0)V.push({f:'F4',seed,motivo:'el nuevo mazo no contiene todas las cartas (incluida la de reserva)',keys,keys1});
 if(P.discard.length)V.push({f:'F4',seed,motivo:'el descarte no queda vacío'});
 }catch(e){cnt.e=(cnt.e||0)+1;cnt.e1=String(e).slice(0,120);}}

// F5 FAQ: Jet Pack (salto) no es una acción de Movimiento → no dispara «Mandalorians are Stronger Together»; una acción de Movimiento real sí lo ofrece.
for(const [U0,AB,ST] of [['Bo-Katan Kryze',30,31],['Clan Kryze Mandalorians',462,463],['Gar Saxon, Merciless Commander',416,417]])for(let seed=1;seed<=6;seed++){try{
 const g=mkg({seed,a:[[U0,[{x:300,y:300}]],['Covert Mandalorians',[{x:340,y:300}]]],b:[['B1 Battle Droids',[{x:700,y:700}]]],force:5});g.players[0].deck=[{kind:'unit',unit:U0},{kind:'shatterpoint'}];
 const sameU=g.players[0].units[U0];if(!sameU)continue;
 act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');let w=0;while(!legalActions(g).some(x=>x.type==='USE_ABILITY'&&x.id===AB)&&w++<8){const l=legalActions(g);apply(g,l.find(x=>x.type==='TACTIC')||l.find(x=>x.type==='TACTIC_CHOOSE')||l.find(x=>x.type==='SKIP_CHAR')||l.find(x=>x.type==='END_ACTIVATION'&&0)||l[0]);}
 const ua=legalActions(g).find(x=>x.type==='USE_ABILITY'&&x.id===AB);if(!ua)continue;
 const g2=JSON.parse(JSON.stringify(g));
 // (a) Jet Pack
 apply(g,ua);let k=0,offered=false;while(g.pending&&k++<12){const la=legalActions(g);if(la.some(x=>x.type==='AFTER_USE'&&x.id===ST))offered=true;if(la.some(x=>x.type==='END_ACTIVATION')&&g.pending.type==='ACTIVATION'&&!g.pending.sub)break;apply(g,la.find(x=>x.type==='MOVE_CHAR')||la.find(x=>x.type==='AFTER_SKIP')||la[0]);}
 cnt.f5=(cnt.f5||0)+1;if(offered)V.push({f:'F5',U0,seed,motivo:'Jet Pack ofrece Stronger Together'});
 // (b) acción de Movimiento real
 const mv=legalActions(g2).find(x=>x.type==='ACTION'&&x.action==='MOVE');if(!mv)continue;apply(g2,mv);k=0;let off2=false;
 while(g2.pending&&k++<12){const la=legalActions(g2);if(la.some(x=>x.type==='AFTER_USE'&&x.id===ST)){off2=true;break;}if(la.some(x=>x.type==='END_ACTIVATION')&&!g2.pending.sub)break;apply(g2,la.find(x=>x.type==='MOVE_CHAR'&&x.kind==='advance')||la.find(x=>x.type==='MOVE_CHAR')||la[0]);}
 cnt.f5b=(cnt.f5b||0)+1;if(!off2)cnt.f5b_noof=(cnt.f5b_noof||0)+1;
 }catch(e){cnt.e=(cnt.e||0)+1;cnt.e1=String(e).slice(0,120);}}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,4)},null,1));process.exit(V.length?1:0);
