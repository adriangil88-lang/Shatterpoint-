// ORÁCULO 122 (independiente): PREPARACIÓN DE LA MISIÓN (789-795) con los 5 Sets de Misión reales.
// Modelo desde el texto: (790) cada Set tiene tres mazos de Confrontación, uno por fase (I, II, III), cada uno con varias cartas; (791) cada mazo se baraja por separado y se roba una carta de cada uno;
// (792-793) las cartas robadas forman, en orden, el mazo de Misión: fase I arriba (índice 0), fase III abajo (índice 2); (795) las demás cartas quedan aparte: el mazo de Misión tiene exactamente 3 cartas, ninguna repetida;
// (789) las fichas de Objetivo se colocan en las posiciones de la carta de Misión (fracción del campo × 900 mm) y empiezan inactivas salvo las que activa la primera carta (794);
// (794) las cartas determinan qué fichas se activan: tras elegir mapa, las activas son exactamente las del mapa de la carta de la confrontación en curso.
// Barrido de 400 semillas por Set: cada carta de cada fase sale con frecuencia razonable (el barajado es por separado: la carta de una fase no depende de la de otra).
import {newGame,mk} from './rt.mjs';
import {MISSIONS as M} from '../ui/engine/missions.js';
const V=[],cnt={sets:0,esc:0,cartas:0,pos:0,act:0,ind:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
const pl=()=>[{units:[mk('General Obi-Wan Kenobi',[{x:60,y:60}])],force:3},{units:[mk('B1 Battle Droids',[{x:840,y:840}])],force:3}];
const FIELD=900;
for(const id of Object.keys(M)){const m=M[id];cnt.sets++;
 if(m.phases.length!==3)bad('790 tres mazos de Confrontación por Set',{id,n:m.phases.length});
 m.phases.forEach((ph,k)=>{if(!ph.length)bad('790 cada mazo tiene cartas',{id,k});});
 const veces=m.phases.map(ph=>new Map(ph.map(c=>[c,0])));const pares=new Map();let N=400;
 for(let sd=1;sd<=N;sd++){
  const g=newGame({seed:sd*7+3,players:pl(),mission:id,objectiveSets:[['x']],terrain:[]});cnt.esc++;
  const d=g.mission.deck;
  if(d.length!==3)bad('792-793 el mazo de Misión tiene tres cartas (una por fase)',{id,n:d.length});
  d.forEach((c,k)=>{if(!m.phases[k].includes(c))bad('791-792 la carta k sale del mazo de la fase k (fase I arriba, III abajo)',{id,k,carta:c&&c.name});else{veces[k].set(c,veces[k].get(c)+1);cnt.cartas++;}});
  if(new Set(d).size!==d.length)bad('795 ninguna carta se repite',{id});
  // 789: posiciones
  const ids=Object.keys(m.pos).sort();if(JSON.stringify(g.objectives.map(o=>o.id).sort())!==JSON.stringify(ids))bad('789 una ficha por posición de la carta de Misión',{id,got:g.objectives.map(o=>o.id)});
  for(const o of g.objectives){const [u,v]=m.pos[o.id];cnt.pos++;if(Math.abs(o.x-u*FIELD)>0.51||Math.abs(o.y-v*FIELD)>0.51)bad('789 posición de la ficha',{id,o:o.id,x:o.x,y:o.y,u,v});}
  // 794: activas = mapa de la primera carta
  const mp=d[0].maps[g.mission.map||0];cnt.act++;const act=g.objectives.filter(o=>o.active).map(o=>o.id).sort().join(),exp=mp.active.slice().sort().join();
  if(act!==exp)bad('794 la carta de Confrontación determina las fichas activas',{id,act,exp});
  // las fichas no nombradas por la carta quedan inactivas (cara inactiva)
  for(const o of g.objectives)if(!mp.active.includes(o.id)&&o.active)bad('789 resto de fichas con la cara inactiva',{id,o:o.id});
  if(sd<=200){const key=d.map(c=>m.phases[d.indexOf(c)].indexOf(c)).join();pares.set(key,(pares.get(key)||0)+1);}
 }
 // 791: barajado separado: frecuencia de cada carta ≈ 1/n (±35 % relativo) y combinaciones (las dependientes darían muchas combinaciones ausentes)
 veces.forEach((mp,k)=>{const n=mp.size;for(const [c,v] of mp){cnt.ind++;if(n>1&&(v/N<(1/n)*0.55||v/N>(1/n)*1.45))bad('791 cada carta del mazo se roba con igual probabilidad',{id,k,carta:c.name,v,N,n});}});
 const nComb=m.phases.reduce((a,p)=>a*p.length,1);if(pares.size<Math.min(nComb,6))bad('791 mazos barajados por separado (combinaciones de cartas distintas)',{id,visto:pares.size,nComb});
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['788 (el jugador inicial decide qué Set se usa) es una decisión de la interfaz/red (missionSets); aquí el Set se pasa como parámetro, no se ancla.','Las cartas «restantes se dejan aparte» (795) se comprueba solo como que el mazo tiene 3 cartas distintas, no que el resto no se use después.','La uniformidad del barajado se mide con 400 semillas y tolerancia ±45 % relativa: detecta sesgos grandes, no pequeños.','El mazo de Misión se guarda en g.mission.deck; el robo físico boca abajo no es observable.']}));
