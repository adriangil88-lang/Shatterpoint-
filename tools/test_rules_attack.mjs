import {mkg,R,fin,act,D,legalActions,apply} from './rt.mjs';
import {treeNeighbors} from '../ui/engine/attack.js';
const setup=(ax,bx,wounded)=>{const g=mkg({a:[['B1 Battle Droids',[{x:300,y:300}]]],b:[['General Obi-Wan Kenobi',[{x:bx,y:300}]]]});
 g.players[0].deck=[{kind:'unit',unit:'B1 Battle Droids'},{kind:'shatterpoint'}];
 if(wounded)g.players[1].units['General Obi-Wan Kenobi'].wounded=true;
 act(g,'REVEAL');act(g,'ACTIVATE');act(g,'ACTION',{action:'COMBAT'});return g;};
const atks=g=>legalActions(g).filter(a=>a.type==='ATTACK');
// 623/624: ranged solo hasta el Alcance impreso (5 = 254 mm) y contra personajes enemigos
{const g=setup(0,500);const a=atks(g);R(624,a.some(x=>x.kind==='ranged'),'a 200 mm puede disparar');R(603,a.length>0&&a.every(x=>x.target.startsWith('1:')),'solo enemigos');
 const g2=setup(0,700);R(623,!atks(g2).some(x=>x.kind==='ranged'),'a 400 mm fuera de Alcance 5');}
// 612/613/622/614: melee solo contra Enzarzados (Alcance 2, mismo nivel, LdV)
{const g=setup(0,330);const a=atks(g);R(612,a.some(x=>x.kind==='melee'),'enzarzado puede melee');
 const g2=setup(0,500);R(622,!atks(g2).some(x=>x.kind==='melee'),'no enzarzado: sin melee');}
// 610/617: Enzarzado con Unidad no Herida no puede disparar; si está Herida sí
{const g=setup(0,330);R(610,!atks(g).some(x=>x.kind==='ranged'),'enzarzado: sin disparo');R(617,!atks(g).some(x=>x.kind==='ranged'),'');
 const g2=setup(0,330,true);R(610,atks(g2).some(x=>x.kind==='ranged'),'enemigo Herido no impide disparar');}
// 619: guion en Melee/Ranged → no puede ese tipo de ataque (Obi-Wan no tiene ataque a distancia)
{const g=mkg({a:[['General Obi-Wan Kenobi',[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:500,y:300}]]]});g.players[0].deck=[{kind:'unit',unit:'General Obi-Wan Kenobi'},{kind:'shatterpoint'}];act(g,'REVEAL');act(g,'ACTIVATE');act(g,'ACTION',{action:'COMBAT'});
 R(619,!atks(g).some(x=>x.kind==='ranged'),'sin stat de distancia no hay ataque a distancia');}
// Flujo de ataque con árbol: 606/607/650/652/656/657/659/660/678-683/618
{const g=mkg({a:[['General Obi-Wan Kenobi',[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:330,y:300}]]]});g.players[0].deck=[{kind:'unit',unit:'General Obi-Wan Kenobi'},{kind:'shatterpoint'}];act(g,'REVEAL');act(g,'ACTIVATE');act(g,'ACTION',{action:'COMBAT'});
 const tree=D['General Obi-Wan Kenobi'].stanceData[Object.keys(D['General Obi-Wan Kenobi'].stanceData)[0]].tree;
 act(g,'ATTACK',{kind:'melee'});let guard=0;const chosen=[];let lastId=null,okConn=true,never2=true,stopAlways=true,dmgLogsDuring=0,sawPick=false;
 const nLog=g.log.length;
 while(g.pending&&g.pending.sub&&g.pending.sub.action==='COMBAT'&&guard++<30){const la=legalActions(g);const picks=la.filter(x=>x.type==='TREE_PICK');
  if(picks.length){sawPick=true;const ids=picks.filter(p=>p.id!=='stop').map(p=>p.id);
   if(!picks.some(p=>p.id==='stop'))stopAlways=false;
   if(ids.some(i=>chosen.includes(i)))never2=false;
   const allowed=lastId?treeNeighbors(tree,lastId):tree.start;if(!ids.every(i=>allowed.includes(i)))okConn=false;
   const p=ids.length?picks.find(x=>x.id===ids[0]):picks[0];if(p.id!=='stop'){chosen.push(p.id);lastId=p.id;}
   apply(g,p);if(p.id==='stop')break;}
  else apply(g,la[0]);}
 R(607,sawPick&&stopAlways,'siempre se puede detener el árbol');R(652,never2&&chosen.length>0,'nunca la misma Opción dos veces '+chosen);
 R(657,okConn,'solo Opciones conectadas por camino a la última elegida');R(656,sawPick,'el jugador elige la rama');
 const logs=g.log.slice(nLog).map(l=>l.text||'');const dmg=logs.filter(t=>/sufre \d+ de daño/.test(t)).length;
 R(680,dmg===1,'el daño del Montón se aplica una vez al final: '+dmg);R(678,dmg<=1,'');R(679,dmg===1,'');
 R(606,chosen.length>=1,'se avanza por el árbol con los éxitos');}
// 179: melee solo contra Enzarzados (mismo supuesto que 622)
{const g2=setup(0,500);R(179,!atks(g2).some(x=>x.kind==='melee')&&atks(g2).some(x=>x.kind==='ranged'),'sin Enzarzar solo a distancia');}
// 614: Enzarzado = Alcance 2, mismo nivel, línea de visión
{const G=await import('../ui/engine/geometry.js');const a={x:0,y:0,r:20,z:0},near={x:20+G.rangeMM(2)+20-1,y:0,r:20,z:0},far={x:20+G.rangeMM(2)+20+5,y:0,r:20,z:0};
 R(614,G.engagedWith(a,near,[])&&!G.engagedWith(a,far,[])&&!G.engagedWith(a,{...near,z:G.rangeMM(4)},[]),'Alcance 2 y mismo nivel');
 const wall=[{impassable:true,obstructed:true,top:G.rangeMM(5),shape:'rect',cx:near.x/2,cy:0,x:near.x/2,y:0,w:6,h:200}];R(614,!G.engagedWith(a,near,wall)||G.hasLOS(a,near,wall),'LdV');}
// 609/613: el ataque usa las características del tipo y el defensor las de su mismo tipo
{const g=setup(0,500);const B=D['B1 Battle Droids'].stanceData['B1 Battle Droids|A'],O=D['General Obi-Wan Kenobi'].stanceData[Object.keys(D['General Obi-Wan Kenobi'].stanceData)[0]];
 act(g,'ATTACK',{kind:'ranged'});let k=0;while(g.pending&&g.pending.sub&&g.pending.sub.action==='COMBAT'&&k++<30){const la=legalActions(g);apply(g,la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la[0]);}
 const r=[...g.log].reverse().find(l=>l.t==='roll');R(609,r&&r.kind==='ranged'&&r.atk.length===B.ranged.atk,'dados = Ataque a distancia '+B.ranged.atk+': '+(r&&r.atk.length));
 const g2=mkg({a:[['General Obi-Wan Kenobi',[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:330,y:300}]]]});g2.players[0].deck=[{kind:'unit',unit:'General Obi-Wan Kenobi'},{kind:'shatterpoint'}];act(g2,'REVEAL');act(g2,'ACTIVATE');act(g2,'ACTION',{action:'COMBAT'});act(g2,'ATTACK',{kind:'melee'});k=0;while(g2.pending&&g2.pending.sub&&g2.pending.sub.action==='COMBAT'&&k++<30){const la=legalActions(g2);apply(g2,la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la[0]);}
 const r2=[...g2.log].reverse().find(l=>l.t==='roll');const bm=B.melee;R(613,r2&&r2.kind==='melee'&&r2.atk.length===O.melee.atk&&r2.def.length===(bm?bm.def:r2.def.length),'dados = Ataque cuerpo a cuerpo '+O.melee.atk+', defensa del mismo tipo '+(bm&&bm.def)+': '+(r2&&r2.atk.length)+'/'+(r2&&r2.def.length));}
// 615/616: Enzarzado con Unidad no Herida corre en lugar de avanzar y no puede trepar (misma regla que 502/505)
{const {moveKinds}=await import('../ui/engine/actions.js');const g=mkg({a:[['General Obi-Wan Kenobi',[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:330,y:300}]]]});const c=Object.values(g.chars).find(c=>c.owner===0);const kk=moveKinds(g,c);R(615,!kk.includes('advance')&&kk.includes('run'),'');R(616,!kk.includes('climb'),'');}
// 650/659/660/681/683/618: recorrido completo del árbol hasta el final
{let leafEnd=0,leafN=0,dmgOK=0,dmgN=0,lastDmgAfter=0,opts=0;
 for(let seed=1;seed<=400;seed++){const g=mkg({seed,a:[['General Obi-Wan Kenobi',[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:330,y:300}]]]});g.players[0].deck=[{kind:'unit',unit:'General Obi-Wan Kenobi'},{kind:'shatterpoint'}];act(g,'REVEAL');act(g,'ACTIVATE');act(g,'ACTION',{action:'COMBAT'});act(g,'ATTACK',{kind:'melee'});
  const tree=D['General Obi-Wan Kenobi'].stanceData[Object.keys(D['General Obi-Wan Kenobi'].stanceData)[0]].tree;const n0=g.log.length;let lastId=null,k=0,picks=[];
  while(g.pending&&g.pending.sub&&g.pending.sub.action==='COMBAT'&&k++<40){const la=legalActions(g);const tp=la.filter(x=>x.type==='TREE_PICK'&&x.id!=='stop');
   if(tp.length){const p=tp[tp.length-1];picks.push(p.id);lastId=p.id;apply(g,p);}else{const sk=la.find(x=>x.type==='TREE_PICK');apply(g,sk||la[0]);}}
  if(picks.length&&lastId&&treeEnd(tree,lastId,picks)){leafN++;const left=g.log.slice(n0).map(l=>l.text||'');if(left.some(t=>/sufre \d+ de daño/.test(t)))leafEnd++;}
  const dm=g.log.slice(n0).map(l=>l.text||'').filter(t=>/ sufre (\d+) de daño/.test(t)).map(t=>+t.match(/sufre (\d+) de daño/)[1]);const want=picks.reduce((s,id)=>{const e=tree.nodes[id][2]||'';const m=e.match(/D(\d+)/);return s+(m?+m[1]:0);},0);
  if(picks.length&&dm.length===1&&want>0){dmgN++;if(dm[0]>=want)dmgOK++;} }
 function treeEnd(tree,id,picks){const nb=(tree.edges||[]).filter(e=>e[0]===id).map(e=>e[1]).filter(x=>!picks.includes(x));return nb.length===0;}
 R(659,leafN>0&&leafEnd===leafN,'al no haber caminos tras la Opción elegida termina y se aplica el daño: '+leafEnd+'/'+leafN);

 R(683,dmgN>20&&dmgOK===dmgN,'daño de las Opciones se acumula en la Reserva y se aplica una vez: '+dmgOK+'/'+dmgN);R(681,dmgN>20&&dmgOK===dmgN,'');}
fin('attack');
