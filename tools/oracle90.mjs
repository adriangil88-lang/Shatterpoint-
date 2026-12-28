// ORÁCULO 90 (independiente): clúster CARTAS-MISION (frases 278-289). Modelo propio desde el texto:
//  C1 (278-282, 288): una misión (Set) tiene sus posiciones de objetivos (fracciones del campo de 900 mm); la partida coloca exactamente esas fichas en esos sitios, dentro del campo.
//  C2 (283-285, 288-289): el mazo de Misión tiene UNA carta de Confrontación por fase (I, II, III), tomada de las cartas de ESA fase del Set; cada mapa de cada carta indica fichas (de las del Set) que están activas; con la confrontación en curso sólo esas fichas están activas.
//  C3 (286, 285): cuando una carta tiene más de un mapa, elige el mapa el jugador que PERDIÓ la confrontación anterior (opciones = nº de mapas); con un solo mapa no hay elección; tras elegir, quedan activas sólo las fichas del mapa elegido.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
import {MISSIONS as M} from '../ui/engine/missions.js';
import {newGame} from '../ui/engine/game.js';
const V=[],cnt={c1:0,c1pos:0,c2:0,c2cartas:0,c3:0,c3multi:0,c3uno:0,c3pick:0,c3gana:[0,0]};
const bad=(p,o)=>{if(V.length<16)V.push({regla:p,...o});};
const FIELD=900;
let s=20261232;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const actives=g=>g.objectives.filter(o=>o.active).map(o=>o.id).sort();
const eqS=(a,b)=>JSON.stringify([...a].sort())===JSON.stringify([...b].sort());
// ---------- C1 + C2: datos y mazo de la partida ----------
for(const id of Object.keys(M)){const m=M[id];
 const ids=Object.keys(m.pos);
 // datos de las cartas
 if(m.phases.length!==3)bad('C2 tres fases por Set',{id,n:m.phases.length});
 m.phases.forEach((ph,i)=>{cnt.c2cartas+=ph.length;const nom=new Set(ph.map(c=>c.name+JSON.stringify(c.maps)));if(nom.size!==ph.length)bad('C2 cartas distintas en una fase',{id,fase:i+1});
  for(const c of ph){if(!c.maps||!c.maps.length||c.maps.length>2)bad('C3 una carta tiene 1 o 2 mapas',{id,carta:c.name,n:c.maps&&c.maps.length});
   for(const mp of c.maps){if(!mp.active.length)bad('C2 cada mapa activa alguna ficha',{id,carta:c.name});if(!mp.active.every(x=>ids.includes(x)))bad('C2 las fichas activas son de las del Set',{id,carta:c.name,act:mp.active});}}});
 for(const k of ids){const [u,v]=m.pos[k];if(!(u>=0&&u<=1&&v>=0&&v<=1))bad('C1 posición dentro del campo',{id,k,u,v});}
 for(let sd=1;sd<=10;sd++){
  const g=newGame({seed:sd*7919+11,players:[{units:[],force:3},{units:[],force:3}],objectives:[],missionSets:[id,id]});cnt.c1++;
  if(!eqS(g.objectives.map(o=>o.id),ids))bad('C1 las fichas del Set',{id,got:g.objectives.map(o=>o.id)});
  for(const o of g.objectives){const [u,v]=m.pos[o.id]||[NaN,NaN];cnt.c1pos++;if(Math.abs(o.x-u*FIELD)>0.51||Math.abs(o.y-v*FIELD)>0.51)bad('C1 posición de la ficha = carta × campo',{id,o:o.id,x:o.x,y:o.y,exp:[u*FIELD,v*FIELD]});}
  cnt.c2++;
  if(g.mission.deck.length!==3)bad('C2 una carta por fase',{id,n:g.mission.deck.length});
  g.mission.deck.forEach((c,i)=>{if(!m.phases[i].some(x=>x.name===c.name))bad('C2 la carta de la fase i es de la fase i del Set',{id,fase:i+1,carta:c.name});});
  const c0=g.mission.deck[0];if(c0.maps.length===1&&!eqS(actives(g),c0.maps[0].active))bad('C2 sólo las fichas del mapa están activas',{id,got:actives(g),exp:c0.maps[0].active});
 }
}
// ---------- C3: cambio de confrontación y elección de mapa ----------
function playToConfChange(g,win){const c0=g.mission.conf;g.pendingWin=win;
 if(g.pending&&g.pending.type==='MAP_CHOICE'){cnt.c3primera=(cnt.c3primera||0)+1;apply(g,legalActions(g).find(x=>x.type==='MAP_PICK'));skipFx(g);}
 {const P=g.players[g.active],u=Object.values(P.units).find(x=>!x.defeated);P.deck=[{kind:'unit',unit:u.id},{kind:'shatterpoint'}];}
 act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);let k=0;
 while(g.mission.conf===c0&&!g.winner&&k++<60){const la=legalActions(g);if(!la.length)break;const e=la.find(x=>x.type==='END_ACTIVATION');if(e)apply(g,e);else apply(g,la.find(x=>x.type==='SKIP_CHAR'||x.type==='TACTIC_SKIP'||x.type==='EFFECT_SKIP')||la[0]);skipFx(g);}
 return g.mission.conf!==c0;}
function resolveTransition(g,win,etiqueta){
 const c=g.mission.deck[g.mission.conf],multi=c.maps.length>1;cnt.c3++;
 if(multi){cnt.c3multi++;
  if(!g.pending||g.pending.type!=='MAP_CHOICE'){bad('C3 una carta con 2 mapas pide elegir mapa',{etiqueta,pend:g.pending&&g.pending.type});return false;}
  if(g.pending.player!==1-win)bad('C3 elige el jugador que perdió la confrontación anterior',{etiqueta,win,elige:g.pending.player});
  const opts=legalActions(g).filter(x=>x.type==='MAP_PICK').map(x=>x.idx);if(!eqS(opts,c.maps.map((_,i)=>i)))bad('C3 una opción por mapa',{etiqueta,opts});
  const idx=Math.floor(rnd()*c.maps.length);apply(g,legalActions(g).find(x=>x.type==='MAP_PICK'&&x.idx===idx));cnt.c3pick++;skipFx(g);
  if(!eqS(actives(g),c.maps[idx].active))bad('C3 tras elegir sólo están activas las fichas del mapa elegido',{etiqueta,idx,got:actives(g),exp:c.maps[idx].active});
 }else{cnt.c3uno++;
  if(g.pending&&g.pending.type==='MAP_CHOICE')bad('C3 con un solo mapa no hay elección',{etiqueta});
  if(!eqS(actives(g),c.maps[0].active))bad('C3 con un solo mapa se activan sus fichas',{etiqueta,got:actives(g),exp:c.maps[0].active});}
 return true;}
for(const id of Object.keys(M)){const m=M[id];
 for(let i=0;i<m.phases[1].length;i++)for(const win of [0,1]){
  const g=mkg({seed:40+i,extra:{missionSets:[id,id]}});g.mission.deck[1]=m.phases[1][i];g.mission.deck[2]=m.phases[2][(i+win)%m.phases[2].length];
  // la primera confrontación: carta 0 con un solo mapa (si no, el Primer Jugador elige: caso aparte)
  if(g.mission.deck[0].maps.length>1){const ph0=m.phases[0].find(c=>c.maps.length===1);if(ph0)g.mission.deck[0]=ph0;}
  if(!playToConfChange(g,win)){bad('C3 la confrontación cambia al reclamarla',{id,i,win});continue;}
  cnt.c3gana[win]++;
  if(!resolveTransition(g,win,id+' conf2 gana J'+(win+1)))continue;
  if(g.winner!=null)continue;
  // tercera: gana el otro jugador (nadie llega a 2)
  const w2=1-win;if(!g.pending||g.pending.type!=='MAP_CHOICE'){if(playToConfChange(g,w2)&&!g.winner)resolveTransition(g,w2,id+' conf3 gana J'+(w2+1));}
 }
}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,10)},null,1));process.exit(V.length?1:0);
