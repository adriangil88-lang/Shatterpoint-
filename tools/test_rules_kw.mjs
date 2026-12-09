import {mkg,R,fin,act,D,mk,legalActions,apply} from './rt.mjs';
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
// 309: Unidades Secundarias y de Apoyo tienen coste en puntos
{const bad=Object.entries(D).filter(([n,d])=>(d.role==='Secondary'||d.role==='Supporting')&&!(d.squad&&d.squad.points>0));const tot=Object.values(D).filter(d=>d.role==='Secondary'||d.role==='Supporting').length;
 R(309,tot>40&&bad.length===0,'sin coste: '+bad.map(x=>x[0]).join(',')+' / '+tot);}
// 944/947: Protección (-1 de la Reserva de Daño) y Tenaz (ignora el primer Empujón)
const runAtk=(seed,kw,pickDisplace)=>{const g=mkg({seed,a:[['General Obi-Wan Kenobi',[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:330,y:300}]]]});if(kw)g.players[1].units['B1 Battle Droids'].keywords=[kw];g.players[0].deck=[{kind:'unit',unit:'General Obi-Wan Kenobi'},{kind:'shatterpoint'}];
 act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');act(g,'ACTION',{action:'COMBAT'});act(g,'ATTACK',{kind:'melee'});let k=0;while(g.pending&&g.pending.sub&&g.pending.sub.action==='COMBAT'&&k++<40){const la=legalActions(g);apply(g,la.find(x=>x.type==='TREE_PICK'&&x.id==='s')||la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='DISPLACE_YES')||la[0]);}
 return g;};
{let n=0,ok=0,lost=0;for(let seed=1;seed<=300;seed++){const a=runAtk(seed),b=runAtk(seed,'Protection');const da=a.players[1].units['B1 Battle Droids'].damage,db=b.players[1].units['B1 Battle Droids'].damage;
  if(da>0){n++;if(db===da-1)ok++;}}
 R(944,n>20&&ok===n,'Protección resta exactamente 1 daño de la Reserva: '+ok+'/'+n);}
{let n=0,ok=0;for(let seed=1;seed<=200;seed++){const a=runAtk(seed,null),b=runAtk(seed,'Steadfast');const ta=a.log.filter(l=>/es empujado/.test(l.text||'')).length,tb=b.log.filter(l=>/es empujado/.test(l.text||'')).length,sb=b.log.some(l=>/no es movido por el primer desplazamiento/.test(l.text||''));
  if(ta>0){n++;if(sb&&tb===ta-1)ok++;}}
 R(947,n>5&&ok===n,'Tenaz ignora solo el primer Empujón: '+ok+'/'+n);}
// 469: una acción concedida por un efecto no cuenta como una de las dos acciones de la Unidad
{const nm='Agent Kallus, Inside Man';const g=mkg({a:[[nm,[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:700,y:700}]]],force:5});g.players[0].deck=[{kind:'unit',unit:nm},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');
 let n=0;while(!legalActions(g).some(x=>x.type==='END_ACTIVATION')&&n++<20){const la=legalActions(g);apply(g,la.find(x=>/^TACTIC/.test(x.type))||la[0]);}
 const u=legalActions(g).find(x=>x.type==='USE_ABILITY'&&x.id===76);apply(g,u);n=0;while(g.pending&&g.pending.sub&&n++<12){const la=legalActions(g);apply(g,la.find(x=>/SKIP|NO|PASS|FOCUS/.test(x.type))||la[0]);}
 R(469,g.pending.actionsUsed.length===0,'la Concentración concedida no consume acción: '+JSON.stringify(g.pending.actionsUsed));}
// 1010: el Salto de Jet Pack no activa «Mandalorians are Stronger Together» (requiere una acción de movimiento)
{const n='Mandalorian Super Commandos';const trace=(mode)=>{const g=mkg({a:[[n,[{x:300,y:300},{x:340,y:300}]]],b:[['B1 Battle Droids',[{x:700,y:700}]]],force:5});g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');
  let k=0;while(!legalActions(g).some(x=>x.type==='END_ACTIVATION')&&k++<20){const la=legalActions(g);apply(g,la.find(x=>/^TACTIC/.test(x.type))||la[0]);}
  if(mode==='move')act(g,'ACTION',{action:'MOVE'});else apply(g,legalActions(g).find(x=>x.type==='USE_ABILITY'&&x.id===488));
  k=0;while(g.pending&&k++<30){const la=legalActions(g);if(la.some(x=>x.id===489))return true;if(la.some(x=>x.type==='END_ACTIVATION')&&!g.pending.sub)return false;apply(g,la.find(x=>x.type==='MOVE_CHAR')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);}return false;};
 R(1010,trace('move')===true&&trace('jet')===false,'tras una acción de Movimiento se ofrece; tras Jet Pack no');}
// 244: un efecto que permanece solo afecta una vez (ganar de nuevo la misma condición no la duplica)
{const {giveStatus}=await import('../ui/engine/effects.js');const g=mkg();const U=g.players[0].units['Nossor Ri'];giveStatus(g,0,'Nossor Ri','PIN');const v=U.status.PIN;giveStatus(g,0,'Nossor Ri','PIN');R(244,U.status.PIN===v&&Object.keys(U.status).length===1,'la condición repetida no se acumula: '+JSON.stringify(U.status));}
// 437: al Renovar el Mazo al intentar revelar, se continúa con el efecto (se revela la carta)
{const g=mkg();const P=g.players[0];P.discard=[{kind:'unit',unit:'Nossor Ri'}];P.deck=[];g.pending.deckEmpty=true;act(g,'REVEAL');R(437,P.revealed&&P.revealed.unit==='Nossor Ri'&&(g.pending.type==='REVEALED_UNIT'||g.pending.type==='EFFECT_OPT')&&P.discard.length===0,'se renueva y se revela: '+g.pending.type);}
fin('kw');
