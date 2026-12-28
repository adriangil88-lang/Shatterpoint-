// ORÁCULO 60 (independiente): choose_tags «Al final de la preparación, elige uno: …Esta Unidad tiene las Etiquetas X» (Kallus Uncertain Loyalties, Boba Fett Hired Hand).
// Del texto: se ofrecen exactamente las 2 opciones nombradas y, al elegir una, la Unidad conserva sus Etiquetas base y gana exactamente las de esa opción (no las de la otra).
import {D,mk,OBJ,newGame,startGame,legalActions,apply} from './rt.mjs';
const T={'Agent Kallus, Inside Man':[['Loyal Servant',['Galactic Empire','Spy','Trooper']],['Double Agent',['Rebel Alliance','Scoundrel','Spectre']]],
 'Boba Fett, On Contract':[['As You Wish',['Galactic Empire']],["He's Worth a Lot to Me",['Scoundrel']]]};
const V=[];let esc=0;
for(const n of Object.keys(T)){const nm=Object.keys(D).find(k=>k===n)||Object.keys(D).find(k=>k.startsWith(n.split(',')[0]));
 for(let seed=1;seed<=6;seed++)for(let pick=0;pick<2;pick++){
  const g=startGame(newGame({seed,players:[{units:[mk(nm,[{x:450,y:420}],{positions:undefined})],force:3},{units:[mk('B1 Battle Droids',[{x:450,y:480}],{positions:undefined})],force:3}],objectives:JSON.parse(JSON.stringify(OBJ())),objectiveSets:[['c']],terrain:[],deploy:true}));
  const allc=new Set(T[n].flatMap(x=>x[1])),base=(D[nm].tags||[]).filter(t=>!allc.has(t));
  let la=legalActions(g),w=0,offered=null;
  while(w++<400){la=legalActions(g);const ep=la.filter(x=>x.type==='EFFECT_PICK'&&x.idx!==undefined);
   if(ep.length){offered=ep.map(x=>x.label);apply(g,ep[pick]);break;}
   const t=la[0];if(!t)break;apply(g,t);}
  esc++;
  const U=Object.values(g.players[0].units).find(u=>u.name===nm)||Object.values(g.players[0].units)[0];
  const want=T[n][pick][1],other=T[n][1-pick][1];
  const okOff=offered&&offered.length===2&&T[n].every(([l],i)=>offered[i]===l);
  const tags=U.tags||[];
  const okTags=want.every(t=>tags.includes(t))&&base.every(t=>tags.includes(t))&&other.filter(t=>!want.includes(t)&&!base.includes(t)).every(t=>!tags.includes(t));
  if(!okOff||!okTags)V.push({n,pick,offered,tags});
 }}
console.log(JSON.stringify({escenas:esc,violaciones:V.length,ejemplo:V[0]||null},null,1));process.exit(V.length?1:0);
