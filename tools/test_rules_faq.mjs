import {mkg,R,fin,act,D,mk,legalActions,apply} from './rt.mjs';
import {gainCover} from '../ui/engine/cover.js';
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const mkact=(a,b,pre,action,seed)=>{const g=mkg({seed,a,b,force:5});g.players[0].deck=[{kind:'unit',unit:a[0][0]},{kind:'shatterpoint'}];if(pre)pre(g);act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');
 let n=0;while(g.pending&&!legalActions(g).some(x=>x.type==='END_ACTIVATION')&&n++<30){const la=legalActions(g);apply(g,la.find(x=>/^TACTIC/.test(x.type))||la.find(x=>!/FLIP|SKIP/.test(x.type))||la[0]);}
 if(action)act(g,'ACTION',{action});return g;};
const FOE=[['B1 Battle Droids',[{x:700,y:700}]]];
const fin2=g=>{let k=0;while(g.pending&&g.pending.sub&&k++<10){const la=legalActions(g);apply(g,la.find(x=>/SKIP|NO|PASS/.test(x.type))||la[0]);}};
// 1003: Recuperar quita Extenuado antes de «después de resolver el efecto» → sin daño
{const g=mkact([['B1 Battle Droids',[{x:300,y:300}]]],FOE,g=>{const U=g.players[0].units['B1 Battle Droids'];U.status.STRAIN=1;},'RECOVER');const U=g.players[0].units['B1 Battle Droids'];
 const h=legalActions(g).find(x=>x.type==='HEAL_CHAR'&&x.what==='STRAIN');R(1003,!!h,'puede curar Strained');apply(g,h);fin2(g);R(1003,!U.status.STRAIN&&U.damage===0,'sin daño: '+U.damage);}
// 1004: Movimiento multipersonaje: cada personaje un único movimiento, no necesariamente del mismo tipo
{const g=mkact([['B1 Battle Droids',[{x:300,y:300},{x:340,y:300}]]],FOE,null,'MOVE');const kinds=[];
 for(let i=0;i<2;i++){const la=legalActions(g).filter(x=>x.type==='MOVE_CHAR');const ks=[...new Set(la.map(x=>x.kind))];kinds.push(ks);apply(g,la.find(x=>x.kind===(i?ks[0]:ks[ks.length-1])));}
 R(1004,kinds[0].length>=1&&kinds[1].length>=1&&g.pending.actionsUsed.includes('MOVE'),'el segundo personaje elige tipo libre: '+JSON.stringify(kinds));}

// 1006: varias fichas de Resguardo
{const g=mkg();const U=g.players[0].units['Nossor Ri'];for(const c of Object.values(g.chars))if(c.owner===1){c.x=800;c.y=800;}gainCover(g,0,'Nossor Ri',1);gainCover(g,0,'Nossor Ri',1);R(1006,U.cover===2,'dos fichas: '+U.cover);}
// 1012: Sustained by Rage — se puede pagar con daño aunque no haya Fuerza Lista
{const g=mkact([['Lord Maul',[{x:300,y:300}]]],FOE,g=>{g.players[0].force.cur=0;g.players[0].units['Lord Maul'].injuries=1;});
 const pay=legalActions(g).filter(x=>x.type==='USE_ABILITY'&&x.pay==='damage');const noF=legalActions(g).filter(x=>x.type==='USE_ABILITY'&&!x.pay);
 R(1012,pay.length>0&&noF.every(x=>true),'con 0 Fuerza Lista sigue pudiendo pagar con daño: '+pay.map(x=>x.id));}
// 1014: Punto de fractura barajado ANTES de resolver la carta revelada (la siguiente nunca es el propio Punto de fractura)
{let bad=0,n=0;for(let seed=1;seed<=60;seed++){const g=mkg({seed,force:3});const P=g.players[0];P.deck=[{kind:'shatterpoint'},{kind:'unit',unit:'General Obi-Wan Kenobi'},{kind:'unit',unit:'Nossor Ri'}];P.discard=[];
  act(g,'REVEAL');if(g.pending.type!=='SHATTERPOINT')continue;act(g,'SPEND_FORCE_REROLL');n++;
  const cur=g.current!==null&&g.current!==undefined?g.current:null;const ru=P.revealed;if(ru&&ru.kind==='shatterpoint')bad++;}
 R(1014,n===60&&bad===0,'la carta revelada nunca es el Punto de fractura devuelto: '+bad+'/'+n);}
// 1020: Gar Saxon — la fila inferior (bt–bt2–bt3) está conectada por líneas horizontales
{const k=Object.keys(D['Gar Saxon, Merciless Commander'].stanceData)[0];const t=D['Gar Saxon, Merciless Commander'].stanceData[k].tree;const has=(a,b)=>t.edges.some(e=>e[0]===a&&e[1]===b);
 R(1020,has('bt','bt2')&&has('bt2','bt3')&&t.nodes.bt[1]===t.nodes.bt2[1]&&t.nodes.bt2[1]===t.nodes.bt3[1],'fila inferior conectada');}
// 1021: nombres de la errata; Luminara primera frase
{R(1021,!!D['CC-7567 Captain Rex']&&!D['CT-7567 Captain Rex']&&!!D['Fourth Sister'],'CC-7567 Captain Rex y Fourth Sister');
 const lum=D['Jedi Master Luminara Unduli'].abilityImpl.find(a=>a.name==='Flow of the Force');R(1021,/^Once per Turn, when an enemy Unit becomes Wounded, after the effect is resolved, one allied character may \[DASH\]/.test(lum.text),'texto');}
// 1018: Paz Vizsla — texto de la errata (Alcance 2, Heavy Firepower, salto + ataque a distancia de 5 dados)
{const ab=D['Paz Vizsla'].abilityImpl.find(a=>a.id===14);R(1018,/within \[RANGE\]2/.test(ab.text)&&/Heavy Firepower/.test(ab.text)&&/5 dice \[RANGED\]/.test(ab.text),'texto de la errata');}
// 244-250: efectos apilables [X]: se suman; al expirar se resta el valor; nunca por debajo de 0
{const n='Agent Kallus, Inside Man';const g=mkact([[n,[{x:300,y:300}]]],FOE,g=>{g.players[0].units[n].kwArg={...(g.players[0].units[n].kwArg||{}),Sharpshooter:1};},null);const U=g.players[0].units[n];
 const u=legalActions(g).find(x=>x.type==='USE_ABILITY'&&x.id===76);R(245,!!u,'disponible');apply(g,u);let k=0;while(g.pending&&g.pending.sub&&k++<10){const la=legalActions(g);apply(g,la.find(x=>/SKIP|NO|PASS/.test(x.type))||la[0]);}
 R(246,U.kwArg.Sharpshooter===3&&U.kwArg.Impact===2,'se suma al valor existente [1]+[2]=[3]: '+JSON.stringify(U.kwArg));R(248,U.kwArg.Sharpshooter===3,'añade el número de la nueva instancia');
 // fin de turno: se pierde el efecto temporal entero, quedando el valor previo
 let m=0;while(g.pending&&!(g.pending.type==='ORDER_CHOICE'&&g.active===1)&&m++<20){const la=legalActions(g);apply(g,la.find(x=>x.type==='END_ACTIVATION')||la.find(x=>!/FLIP/.test(x.type))||la[0]);}
 R(249,U.kwArg.Sharpshooter===1&&!U.kwArg.Impact,'al expirar se resta el valor entero: '+JSON.stringify(U.kwArg));R(250,Object.values(U.kwArg).every(v=>v>=0),'nunca menor que cero');}
// 1009: «Coordinated Fire: [STRAIN]» — el icono del nombre no aplica Strained a quien la usa; el coste es Fuerza; el efecto (Strained al objetivo) está en el texto
{const W='104th Wolfpack Troopers',O='General Obi-Wan Kenobi';const g=mkg({a:[[O,[{x:300,y:300}]],[W,[{x:340,y:340},{x:380,y:340}]]],b:[['B1 Battle Droids',[{x:330,y:300}]]],force:5});g.players[0].deck=[{kind:'unit',unit:O},{kind:'shatterpoint'}];
 act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');let n=0;while(!legalActions(g).some(x=>x.type==='END_ACTIVATION')&&n++<20){const la=legalActions(g);apply(g,la.find(x=>/^TACTIC/.test(x.type))||la[0]);}
 act(g,'ACTION',{action:'COMBAT'});apply(g,legalActions(g).find(x=>x.type==='ATTACK'));const f0=g.players[0].force.cur;let used=false;n=0;
 while(g.pending&&n++<30){const la=legalActions(g);const ru=la.find(x=>x.id===89&&/REACT_USE|AFTER_USE/.test(x.type));if(ru){apply(g,ru);used=true;break;}if(!g.pending.sub||la.some(x=>x.type==='END_ACTIVATION'))break;apply(g,la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>/SKIP|NO|PASS/.test(x.type))||la[0]);}
 const Wu=g.players[0].units[W],Bu=g.players[1].units['B1 Battle Droids'];
 R(1009,used&&!Wu.status.STRAIN&&g.players[0].force.cur===f0&&!!Bu.status.STRAIN,'sin Strained propio, coste de Fuerza '+(f0-g.players[0].force.cur)+', el objetivo gana Strained: '+JSON.stringify(Bu.status));}
fin('faq');
