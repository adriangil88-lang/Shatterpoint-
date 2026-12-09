import {mkg,R,fin,act,D,mk,legalActions,apply} from './rt.mjs';
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const mkact=(a,b,pre,action,seed)=>{const g=mkg({seed,a,b});g.players[0].deck=[{kind:'unit',unit:a[0][0]},{kind:'shatterpoint'}];if(pre)pre(g);act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');
 let n=0;while(g.pending&&!legalActions(g).some(x=>x.type==='END_ACTIVATION')&&n++<30){const la=legalActions(g);apply(g,la.find(x=>/^TACTIC/.test(x.type))||la.find(x=>!/FLIP|SKIP/.test(x.type))||la[0]);}
 if(action)act(g,'ACTION',{action});return g;};
const FOE=[['B1 Battle Droids',[{x:700,y:700}]]];
const kindOf=(n,id)=>(D[n].abilityImpl.find(a=>a.id===id)||{}).kind;
// 118/119/120/127/126/135/124: tipos de capacidad a lo largo de todo el catálogo
{let bad=0,usedNonA=0,units=0,tacBad=0,noCost=0,withTac=0,tacFirst=0;
 for(const n of Object.keys(D)){const st=Object.values(D[n].stanceData||{}).some(s=>s&&(s.melee||s.ranged));if(!st||!D[n].abilityImpl)continue;units++;
  for(const ab of D[n].abilityImpl){if(ab.kind==='A'&&typeof ab.force!=='number')noCost++;}
  try{const g=mkg({a:[[n,[{x:300,y:300}]]],b:FOE});g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
   const hasT=D[n].abilityImpl.some(a=>a.kind==='T'&&a.status==='auto'&&a.impl);
   if(hasT){withTac++;if(g.pending.tactics&&g.pending.tactics.length)tacFirst++;}
   let k=0;while(g.pending&&g.pending.tactics&&g.pending.tactics.length&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='TACTIC')||la[0]);}
   for(const a of legalActions(g))if(a.type==='USE_ABILITY'){const kd=kindOf(n,a.id);if(kd&&kd!=='A'){usedNonA++;console.log('uso no activa',n,a.id,kd);}}
  }catch(e){bad++;if(bad<4)console.log('error',n,e.message);}}
 R(118,units>100&&usedNonA===0,'solo las Activas se usan a voluntad ('+units+' unidades, '+usedNonA+' usos no-Activa)');
 R(127,noCost===0&&usedNonA===0,'toda Activa tiene coste de Fuerza (aunque sea 0): '+noCost+' sin coste');R(120,noCost===0,'');
 R(135,usedNonA===0,'Innatas/Tácticas/Identidad siempre activas (no se "usan")');R(126,usedNonA===0,'');
 R(124,withTac>0&&tacFirst===withTac,'Tácticas al inicio de la activación: '+tacFirst+'/'+withTac);}
// 118: una Activa puede usarse en cualquier momento: antes y después de una acción
{const n='General Obi-Wan Kenobi';const g=mkact([[n,[{x:300,y:300}]]],FOE);const id=D[n].abilityImpl.find(a=>a.kind==='A').id;const l0=legalActions(g).some(x=>x.type==='USE_ABILITY'&&x.id===id);
 act(g,'ACTION',{action:'FOCUS'});let k=0;while(g.pending.sub&&k++<10){const la=legalActions(g);apply(g,la[0]);}const l1=legalActions(g).some(x=>x.type==='USE_ABILITY'&&x.id===id);R(118,l0&&l1,'antes y después de una acción: '+l0+'/'+l1);}
// 119: «Action:» gasta una acción; las demás no
{const n='Wicket, Intrepid Warrior';const g=mkact([[n,[{x:300,y:300}]]],[['B1 Battle Droids',[{x:450,y:300}]]],g=>{g.players[0].force.cur=5;});
 const id=403;const u=legalActions(g).find(x=>x.type==='USE_ABILITY'&&x.id===id);if(!u)console.log(JSON.stringify(legalActions(g)).slice(0,400));R(119,!!u,'disponible');const n0=g.pending.actionsUsed.length;apply(g,u);
 R(119,g.pending.actionsUsed.length===n0+1,'gasta una acción: '+g.pending.actionsUsed);}
{const n='General Obi-Wan Kenobi';const g=mkact([[n,[{x:300,y:300}]]],FOE,g=>{g.players[0].force.cur=5;});const ab=D[n].abilityImpl.find(a=>a.kind==='A'&&!(a.text||'').startsWith('Action:')&&a.id===196);
 if(ab){const u=legalActions(g).find(x=>x.type==='USE_ABILITY'&&x.id===196);if(u){const n0=g.pending.actionsUsed.length;apply(g,u);let k=0;while(g.pending.sub&&k++<10&&legalActions(g).length){const la=legalActions(g);apply(g,la.find(x=>/SKIP|NO|PASS/.test(x.type))||la[0]);if(g.pending.type!=='ACTIVATION')break;}R(119,g.pending.actionsUsed.length===n0,'una Activa sin «Action:» no gasta acción: '+g.pending.actionsUsed);}}}
// 459/461: Recuperar cura; Cubrirse da Resguardo y empuja Alcance 1
{const g=mkact([['B1 Battle Droids',[{x:300,y:300}]]],FOE,g=>{g.players[0].units['B1 Battle Droids'].damage=4;},'RECOVER');const U=g.players[0].units['B1 Battle Droids'];const d0=U.damage;
 const h=legalActions(g).find(x=>x.type==='HEAL_CHAR'&&x.what==='damage');R(459,!!h,'puede curar');apply(g,h);R(459,U.damage<d0,'cura daño: '+d0+'→'+U.damage);}
{const g=mkact([['B1 Battle Droids',[{x:300,y:300}]]],FOE,null,'COVER');const U=g.players[0].units['B1 Battle Droids'];const c=legalActions(g).find(x=>x.type==='COVER_CHAR');const d=Math.hypot(c.dest.x-300,c.dest.y-300);
 R(461,d<=25.4+1e-6,'Empujón Alcance 1: '+d.toFixed(1));apply(g,c);let k=0;while(g.pending.sub&&k++<6){const la=legalActions(g);apply(g,la[0]);}R(461,U.cover===1,'gana una ficha de Resguardo: '+U.cover);}
// 490/491/493: Unidad multipersonaje — cada personaje resuelve la acción por completo, uno tras otro; cuenta como acción aunque se salte a alguno
{const g=mkact([['B1 Battle Droids',[{x:300,y:300},{x:340,y:300}]]],FOE,null,'MOVE');const ids=g.pending.sub.queue.slice();R(490,ids.length===2,'ambos pueden hacer la acción');
 const first=g.pending.sub.queue[0];const la=legalActions(g);const m=la.find(x=>x.type==='MOVE_CHAR');apply(g,m);R(491,g.pending.sub&&g.pending.sub.queue[0]!==first||g.pending.sub.queue.length===1,'el siguiente personaje solo empieza cuando el primero terminó: '+JSON.stringify(g.pending.sub&&g.pending.sub.queue));}
{const g=mkact([['B1 Battle Droids',[{x:300,y:300},{x:340,y:300}]]],FOE,null,'MOVE');let k=0;while(g.pending.sub&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='SKIP_CHAR')||la[0]);}
 R(493,g.pending.actionsUsed.includes('MOVE'),'se considera hecha la acción aunque se omita: '+g.pending.actionsUsed);}
fin('act');
