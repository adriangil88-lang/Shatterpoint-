import {mkg,R,fin,act,D,legalActions,apply} from './rt.mjs';
import {resolveDice} from '../ui/engine/dice.js';
const OBI='General Obi-Wan Kenobi',B1='B1 Battle Droids';
const stOf=n=>D[n].stanceData[Object.keys(D[n].stanceData)[0]];
const begin=(seed,opts={})=>{const g=mkg({seed,a:[[OBI,[{x:300,y:300}]]],b:[[B1,[{x:330,y:300}]]]});g.players[0].deck=[{kind:'unit',unit:OBI},{kind:'shatterpoint'}];if(opts.pre)opts.pre(g);act(g,'REVEAL');let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<5){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}act(g,'ACTIVATE');
 if(opts.focus){act(g,'ACTION',{action:'FOCUS'});k=0;while(g.pending&&g.pending.sub&&k++<10){const la=legalActions(g);apply(g,la.find(x=>/SKIP|NO|PASS/.test(x.type))||la[0]);}}
 act(g,'ACTION',{action:'COMBAT'});return g;};
const lastRoll=g=>[...g.log].reverse().find(l=>l.t==='roll');
// 685/861/967: se declara el tipo (cuerpo a cuerpo/distancia) y 689/865: el objetivo; 690/691/866/867: atacante y defensor quedan identificados
{const g=begin(3);const a=legalActions(g).filter(x=>x.type==='ATTACK');R(685,a.every(x=>x.kind==='melee'||x.kind==='ranged')&&a.length>0,'tipo declarado');R(861,a.length>0,'');R(967,a.every(x=>['melee','ranged'].includes(x.kind)),'');
 R(689,a.every(x=>x.target&&x.target.startsWith('1:')),'objetivo elegible');R(865,a.every(x=>x.target),'');
 apply(g,a[0]);const r=lastRoll(g);R(690,r&&r.att===OBI,'atacante '+(r&&r.att));R(866,r&&r.att===OBI,'');R(691,r&&r.tgt===B1,'defensor '+(r&&r.tgt));R(867,r&&r.tgt===B1,'');}
// 697/873: el defensor añade tantos dados de defensa como su Defensa; 695/871: efectos que añaden dados (Concentración +1)
{let defOk=true,n=0;for(let s=1;s<=30;s++){const g=begin(s);apply(g,legalActions(g).find(x=>x.type==='ATTACK'));const r=lastRoll(g);n++;if(r.def.length!==stOf(B1).melee.def)defOk=false;}
 R(697,n===30&&defOk,'dados de defensa = Defensa ('+stOf(B1).melee.def+')');R(873,defOk,'');
 let foc=true;for(let s=1;s<=30;s++){const g=begin(s,{focus:true});const a=legalActions(g).find(x=>x.type==='ATTACK');if(!a){foc=false;break;}apply(g,a);const r=lastRoll(g);if(r.atk.length!==stOf(OBI).melee.atk+1)foc=false;}
 R(695,foc,'Concentración añade 1 dado a la tirada de ataque (ataque '+stOf(OBI).melee.atk+'+1)');R(871,foc,'');}
// 698/874: Resguardo [1] añade dados a la tirada de defensa de un ataque a distancia
{const shootB=(seed,cov)=>{const g=mkg({seed,a:[[B1,[{x:300,y:300}]]],b:[[OBI,[{x:500,y:300}]]]});g.players[0].deck=[{kind:'unit',unit:B1},{kind:'shatterpoint'}];if(cov)g.players[1].units[OBI].cover=cov;act(g,'REVEAL');let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<5){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}act(g,'ACTIVATE');act(g,'ACTION',{action:'COMBAT'});apply(g,legalActions(g).find(x=>x.type==='ATTACK'&&x.kind==='ranged'));let q=0;while(!lastRoll(g)&&q++<8){const la=legalActions(g);apply(g,la.find(x=>/SKIP|NO|PASS/.test(x.type))||la[0]);}return lastRoll(g).def.length;};
 const b=shootB(4,0),c=shootB(4,1),c2=shootB(4,2);R(698,c===b+1&&c2===b+2,'Resguardo [1] por ficha añade 1 dado de defensa a distancia: '+b+'/'+c+'/'+c2);R(874,c===b+1,'');}
// 885/709/888/712: un Bloqueo elimina un Impacto (no los Críticos); éxitos = Críticos + Impactos restantes
{R(885,resolveDice(['HIT','HIT','CRIT'],['BLOCK']).successes===2&&resolveDice(['CRIT'],['BLOCK','BLOCK']).successes===1,'1 bloqueo quita 1 impacto, nunca críticos');
 let ok=0,n=0;for(let s=1;s<=3000&&n<25;s++){const g=begin(s);apply(g,legalActions(g).find(x=>x.type==='ATTACK'));const r=lastRoll(g);if(r.atk.includes('XP')||r.def.includes('XP'))continue;
  const la=legalActions(g);apply(g,la[0]);const rq=g.pending.sub&&g.pending.sub.request;if(!rq||rq.type!=='TREE_OPTION')continue;n++;
  const crits=r.atk.filter(f=>f==='CRIT').length,hits=r.atk.filter(f=>f==='HIT').length,bl=r.def.filter(f=>f==='BLOCK').length;if(rq.remaining===crits+Math.max(0,hits-bl))ok++;}
 R(712,n>=10&&ok===n,'éxitos del árbol = Críticos + Impactos restantes: '+ok+'/'+n);R(888,n>=10&&ok===n,'');}
// 670-674 y 618: Efectos personales de una Opción (Avanzar, Trepar, Correr, Saltar, Reposicionarse) y obligación de aplicar todos los efectos de la Opción elegida
{const base=stOf(OBI);const tree={start:['a'],nodes:{a:[0,0,'ADVANCE+D1'],b:[1,0,'CLIMB+D1'],c:[2,0,'DASH+D1'],d:[3,0,'JUMP+D1'],e:[4,0,'REPOSITION+D1']},edges:[['a','b','='],['b','c','='],['c','d','='],['d','e','=']],exact:true};
 const st={...base,melee:{...base.melee,atk:30},tree};
 const g=mkg({seed:9,a:[[OBI,[{x:300,y:300}],{stances:{[Object.keys(D[OBI].stanceData)[0]]:st},stance:st}]],b:[[B1,[{x:330,y:300}]]]});g.players[0].deck=[{kind:'unit',unit:OBI},{kind:'shatterpoint'}];act(g,'REVEAL');let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<5){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}act(g,'ACTIVATE');act(g,'ACTION',{action:'COMBAT'});act(g,'ATTACK',{kind:'melee'});
 const seen={};k=0;let want=['a','b','c','d','e'],dmg0=g.players[1].units[B1].damage;
 while(g.pending&&g.pending.sub&&g.pending.sub.action==='COMBAT'&&k++<80){const la=legalActions(g);const pm=la.filter(x=>x.type==='PERSONAL_MOVE');
  if(pm.length){const rq=g.pending.sub.request;seen[rq.token]=[...new Set(pm.map(x=>x.kind))];apply(g,pm[0]);continue;}
  const tp=la.find(x=>x.type==='TREE_PICK'&&x.id!=='stop');if(tp){apply(g,tp);continue;}apply(g,la.find(x=>x.type==='DISPLACE_NO')||la[0]);}
 R(670,(seen.ADVANCE||[]).includes('run'),'ADVANCE estando Enzarzado → se convierte en correr (502, engageFix): '+JSON.stringify(seen.ADVANCE));R(671,!(seen.CLIMB||[]).length,'CLIMB estando Enzarzado → no se puede trepar (505): '+JSON.stringify(seen.CLIMB));
 R(672,(seen.DASH||[]).includes('run'),'DASH → correr: '+JSON.stringify(seen.DASH));R(673,(seen.JUMP||[]).includes('jump'),'JUMP → saltar: '+JSON.stringify(seen.JUMP));
 R(674,(seen.REPOSITION||[]).includes('advance'),'REPOSITION → avanzar aun Enzarzado: '+JSON.stringify(seen.REPOSITION));
 const dm=g.players[1].units[B1].damage;R(618,['ADVANCE','DASH','JUMP','REPOSITION'].every(t=>seen[t])&&dm-dmg0===5,'se aplican todos los efectos de cada Opción elegida (5 opciones × (efecto personal + D1)): daño '+(dm-dmg0));}
// 138: Aurra Sing — tras un ataque de acción de combate, un ataque de 5 dados contra una Unidad enemiga distinta
{const AS='Aurra Sing';let done=false;
 for(let seed=1;seed<=40&&!done;seed++){const g=mkg({seed,a:[[AS,[{x:300,y:300}]]],b:[[B1,[{x:330,y:300}]],['Nossor Ri',[{x:340,y:340}]]],force:5});g.players[0].deck=[{kind:'unit',unit:AS},{kind:'shatterpoint'}];act(g,'REVEAL');let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<5){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}act(g,'ACTIVATE');
  k=0;while(!legalActions(g).some(x=>x.type==='END_ACTIVATION')&&k++<20){const la=legalActions(g);apply(g,la.find(x=>/^TACTIC/.test(x.type))||la[0]);}
  act(g,'ACTION',{action:'COMBAT'});const first=legalActions(g).find(x=>x.type==='ATTACK'&&x.target.includes(B1));if(!first)continue;apply(g,first);
  k=0;let usedR=false,second=null;while(g.pending&&k++<60){const la=legalActions(g);
   const ru=la.find(x=>x.type==='AFTER_USE'&&x.id===120)||la.find(x=>x.type==='REACT_USE'&&x.id===120);if(ru&&!usedR){usedR=true;apply(g,ru);continue;}
   const at=la.filter(x=>x.type==='ATTACK');if(usedR&&at.length){second=at;break;}
   if(la.some(x=>x.type==='END_ACTIVATION')&&!g.pending.sub)break;
   apply(g,la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>/SKIP|NO|PASS/.test(x.type))||la[0]);}
  if(second){done=true;apply(g,second[0]);let q=0;const nrolls=g.log.filter(l=>l.t==='roll').length;while(q++<10&&g.log.filter(l=>l.t==='roll').length===nrolls){const la=legalActions(g);apply(g,la.find(x=>/SKIP|NO|PASS/.test(x.type))||la[0]);}const rr=[...g.log].reverse().find(l=>l.t==='roll');R(138,rr&&rr.atk.length===5,'ataque de 5 dados: '+(rr&&rr.atk.length));R(138,second.length>0&&second.every(x=>!x.target.includes(B1))&&second.every(x=>x.target.includes('Nossor Ri')),'solo otra Unidad enemiga: '+second.map(x=>x.target));}}
 if(!done)R(138,false,'no se llegó a la reactiva');}
// 650/660: con éxitos restantes se elige una Opción; al llegar al final del árbol los éxitos sobrantes se pierden
{const base=stOf(OBI);const tree={start:['a'],nodes:{a:[0,0,'D1']},edges:[],exact:true};const st={...base,melee:{...base.melee,atk:30},tree};
 const g=mkg({seed:9,a:[[OBI,[{x:300,y:300}],{stances:{[Object.keys(D[OBI].stanceData)[0]]:st},stance:st}]],b:[[B1,[{x:330,y:300}]]]});g.players[0].deck=[{kind:'unit',unit:OBI},{kind:'shatterpoint'}];act(g,'REVEAL');act(g,'ACTIVATE');act(g,'ACTION',{action:'COMBAT'});act(g,'ATTACK',{kind:'melee'});
 apply(g,legalActions(g).find(x=>x.type==='MODIFY_PASS'));const rq=g.pending.sub.request;R(650,rq.type==='TREE_OPTION'&&rq.remaining>1&&rq.options.length===1,'con '+rq.remaining+' éxitos se ofrece elegir Opción');
 apply(g,legalActions(g).find(x=>x.type==='TREE_PICK'&&x.id==='a'));let k=0;while(g.pending&&g.pending.sub&&g.pending.sub.action==='COMBAT'&&k++<10)apply(g,legalActions(g)[0]);
 R(660,g.players[1].units[B1].damage===1&&g.log.some(l=>/los éxitos restantes se pierden/.test(l.text||'')),'los éxitos sobrantes se pierden: daño '+g.players[1].units[B1].damage);}
// 684/859/860/876/970/971: orden de los pasos del ataque (traza del motor) en partidas aleatorias
{const ORDER=['declare','targeted','pools','roll','modify','expertise','blocks','tree','damage','after'];const names=Object.keys(D).filter(n=>Object.values(D[n].stanceData||{}).some(x=>x&&(x.melee||x.ranged)));
 let attacks=0,okOrder=true,full=0,bad=null;const seen=new Set();
 for(let seed=1;seed<=70;seed++){const A=names[(seed*7)%names.length],Bn=names[(seed*13+5)%names.length];if(A===Bn)continue;let g;try{g=mkg({seed,a:[[A,[{x:300,y:300},{x:340,y:300}].slice(0,D[A].chars||1)]],b:[[Bn,[{x:350,y:330},{x:390,y:330}].slice(0,D[Bn].chars||1)]],force:4});}catch(e){continue;}
  let n=0,rng=seed;const nx=()=>(rng=(rng*1103515245+12345)&0x7fffffff)/0x7fffffff;let last=null;
  while(!g.winner&&n++<1500){const la=legalActions(g);if(!la.length)break;const a=la[Math.floor(nx()*la.length)];try{apply(g,a);}catch(e){break;}
   const tr=g.atkTrace;if(tr&&tr!==last&&tr.includes('after')){last=tr;attacks++;const idx=tr.map(x=>ORDER.indexOf(x));if(idx.some((v,i)=>v<0||(i&&v<=idx[i-1]))){okOrder=false;bad=tr.join('>');}if(tr.length===ORDER.length)full++;}}}
 R(684,attacks>30&&okOrder,'pasos en orden en '+attacks+' ataques '+(bad||''));R(859,attacks>30&&okOrder,'');R(860,okOrder&&full>10,'ataques completos con los 10 pasos: '+full);
 R(970,attacks>30&&okOrder,'tirada inicial tras reservas y antes de modificar');R(971,okOrder,'');R(876,okOrder,'');}
fin('steps');
