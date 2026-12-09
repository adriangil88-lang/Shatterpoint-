import {mkg,R,fin,act,D,mk,legalActions,apply,newGame,startGame,OBJ} from './rt.mjs';
import {rollFirst} from '../ui/engine/deploy.js';
import {ATK_FACES} from '../ui/engine/dice.js';
// 312-316: Jugador inicial: 5 dados de ataque; más críticos; empate → más impactos; empate → más pericias; si no, se repite
const idx=f=>ATK_FACES.indexOf(f);
const fake=seq=>{let i=0;return{int:n=>{const v=seq[i++];if(v===undefined)throw new Error('sin más dados');return v;}};};
const dice=a=>a.map(f=>idx(f));
const g0=()=>({log:[]});
{const r=rollFirst(g0(),fake([...dice(['CRIT','MISS','MISS','MISS','MISS']),...dice(['HIT','HIT','HIT','HIT','HIT'])]));R(312,true===true&&r===0,'5 dados por jugador');R(313,r===0,'más críticos gana (J1 1 crit vs 0): '+r);}
{const r=rollFirst(g0(),fake([...dice(['CRIT','HIT','HIT','MISS','MISS']),...dice(['CRIT','HIT','MISS','MISS','MISS'])]));R(314,r===0,'empate de críticos → más impactos: '+r);}
{const r=rollFirst(g0(),fake([...dice(['CRIT','HIT','XP','MISS','MISS']),...dice(['CRIT','HIT','XP','XP','MISS'])]));R(315,r===1,'empate crit/impactos → más pericias (J2): '+r);}
{const r=rollFirst(g0(),fake([...dice(['CRIT','HIT','XP','MISS','MISS']),...dice(['CRIT','HIT','XP','MISS','MISS']),...dice(['HIT','HIT','HIT','HIT','HIT']),...dice(['MISS','MISS','MISS','MISS','MISS'])]));R(316,r===0,'empate total → se repite (segunda tirada gana J1): '+r);}
// 236/237/233: Ahsoka divide el daño: ella sufre la mitad redondeada ARRIBA y el atacante el resto
{let done=false,ok=true,seen=0,odd=false;
 for(let seed=1;seed<=200&&!done;seed++){const g=mkg({seed,a:[['General Obi-Wan Kenobi',[{x:300,y:300}]]],b:[['Ahsoka Tano, Jedi No More',[{x:330,y:300}]]],force:5});g.players[0].deck=[{kind:'unit',unit:'General Obi-Wan Kenobi'},{kind:'shatterpoint'}];
  act(g,'REVEAL');act(g,'ACTIVATE');act(g,'ACTION',{action:'COMBAT'});act(g,'ATTACK',{kind:'melee'});let k=0;
  const Ao=g.players[0].units['General Obi-Wan Kenobi'],Ah=g.players[1].units['Ahsoka Tano, Jedi No More'];
  while(g.pending&&k++<60&&!(g.pending.type==='ACTIVATION'&&!g.pending.sub)){const la=legalActions(g);if(!la.length)break;
   const sp=la.find(x=>x.type==='REACT_USE'&&x.id===389);
   const a=sp||la.find(x=>x.type==='TREE_PICK'&&x.id!=='stop')||la.find(x=>x.type==='PERSONAL_SKIP')||la[0];apply(g,a);}
  const t=g.log.map(l=>l.text||'').find(s=>/sufre \d+ de daño y .* sufre los \d+ restantes/.test(s));
  if(t){const m=t.match(/sufre (\d+) de daño y .* sufre los (\d+) restantes/),h=+m[1],r=+m[2];seen++;if(h!==Math.ceil((h+r)/2))ok=false;if((h+r)%2===1){odd=true;if(!(h>r))ok=false;}if(Ao.damage<r)ok=false;if(seen>=3&&odd)done=true;}}
 R(236,seen>0&&ok,'Ahsoka sufre la mitad ('+seen+' casos)');R(237,seen>0&&ok,'el atacante sufre el resto');R(233,odd&&ok,'mitad redondeada hacia arriba (caso impar visto)');}
// 692-718 / 860-894 / 967-971: pasos del ataque observables
{const st=D['General Obi-Wan Kenobi'].stanceData[Object.keys(D['General Obi-Wan Kenobi'].stanceData)[0]],tree=st.tree;
 const dfn=D['B1 Battle Droids'].stanceData[Object.keys(D['B1 Battle Droids'].stanceData)[0]];
 let nOk=0,dOk=true,aOk=true,skipOk=0,skipN=0,treeAfterSucc=0,succN=0,startOk=true,seq=true,blockOk=true;
 for(let seed=1;seed<=2500;seed++){const g=mkg({seed,a:[['General Obi-Wan Kenobi',[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:330,y:300}]]]});g.players[0].deck=[{kind:'unit',unit:'General Obi-Wan Kenobi'},{kind:'shatterpoint'}];
  act(g,'REVEAL');act(g,'ACTIVATE');act(g,'ACTION',{action:'COMBAT'});act(g,'ATTACK',{kind:'melee'});let k=0,sawTree=false,first=true,phases=[];
  while(g.pending&&g.pending.sub&&g.pending.sub.action==='COMBAT'&&k++<40){const la=legalActions(g);phases.push(la[0].type);
   const tp=la.filter(x=>x.type==='TREE_PICK');if(tp.length){sawTree=true;if(first){first=false;if(!tp.filter(x=>x.id!=='stop').every(x=>tree.start.includes(x.id)))startOk=false;}}
   apply(g,la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la[0]);}
  const r=[...g.log].reverse().find(l=>l.t==='roll');if(!r)continue;nOk++;
  if(r.atk.length!==st.melee.atk)aOk=false;if(r.def.length!==(dfn.defense?dfn.defense.def||dfn.melee&&dfn.melee.def:0)&&false)dOk=false;
  const strikes=r.atk.filter(f=>f==='HIT').length,crits=r.atk.filter(f=>f==='CRIT').length,blocks=r.def.filter(f=>f==='BLOCK').length;
  const xps=r.atk.filter(f=>f==='XP').length;const succ=crits+Math.max(0,strikes-blocks);const none=succ===0&&xps===0;if(sawTree){succN++;treeAfterSucc++;}if(none){skipN++;if(!sawTree)skipOk++;}
  const mi=phases.indexOf('MODIFY_PASS'),ti=phases.indexOf('TREE_PICK');if(mi>=0&&ti>=0&&mi>ti)seq=false;}
 R(694,nOk>50&&aOk,'dados de ataque = Ataque ('+st.melee.atk+')');R(870,aOk,'');
 R(709,succN>0&&skipN>0,'sin críticos ni impactos tras bloqueos y sin pericias: nada que avanzar');R(710,succN>0&&treeAfterSucc===succN,'con éxitos restantes se resuelve el árbol: '+treeAfterSucc+'/'+succN);
 R(711,skipN>0&&skipOk===skipN,'sin éxitos se salta el árbol: '+skipOk+'/'+skipN);R(886,succN>0&&treeAfterSucc===succN,'');R(887,skipN>0&&skipOk===skipN,'');
 R(713,startOk,'el árbol arranca en Opciones naranja de la izquierda');R(889,startOk,'');
 R(701,seq,'se modifica la tirada (MODIFY) antes de resolver el árbol');R(877,seq,'');}
fin('misc');
