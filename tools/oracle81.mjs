// ORÁCULO 81 (independiente): clúster MEDIDOR (frases 824-843). Modelo propio de la ficha de Confrontación (conf) y las fichas de Predominio sobre casillas -8..+8 (jugador 1 = lado positivo, jugador 2 = lado negativo, convención del motor):
//  P1 (830-831, 838): preparar/volver al estado inicial: conf en la casilla 0 y UNA ficha de Predominio de cada jugador en la casilla 8 de su lado.
//  P2 (832, 825, 827, 835, 836): la ficha de Confrontación se mueve casilla a casilla hacia el lado del jugador; el jugador gana en cuanto la ficha va a ocupar una casilla con una de sus fichas de Predominio (no se mueve más).
//  P3 (825, 827, 828): al poner una ficha de Predominio en la casilla de la ficha de Confrontación el jugador gana; nunca en la casilla central (0); no se repite casilla.
//  G1 (832): en partida real, al final del turno de un jugador (desde su 2º turno) la ficha se mueve tantas casillas como objetivos activos controla; en el primer turno del juego no se mueve.
//  G2 (824, 826, 836-838, 842): quien gana reclama la carta (contador +1); al final de ese turno se retiran las fichas de Predominio y Control, se vuelven inactivos los objetivos, el medidor vuelve al estado inicial y se activan los de la nueva confrontación; con 2 cartas reclamadas gana la partida.
import {mkg,act,legalActions,apply} from './rt.mjs';
import {newMeter,resetMeter,moveConf,addDominance} from '../ui/engine/meter.js';
const V=[],cnt={p1:0,mov:0,movGana:0,dom:0,domGana:0,g1:0,g1Mov:0,g2Gana:0,g2Fin:0};
let s=20261230;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const bad=(p,o)=>{if(V.length<14)V.push({p,...o});};
const side=p=>p===0?1:-1;   // lado del jugador: p0 positivo, p1 negativo
const ini=m=>m.conf===0&&JSON.stringify([...m.dom[0]].sort())==='[8]'&&JSON.stringify([...m.dom[1]].sort())==='[-8]';
// P1
{const m=newMeter();cnt.p1++;if(!ini(m))bad('P1 inicio',{m:JSON.stringify(m)});
 for(let i=0;i<300;i++){m.conf=Math.floor(rnd()*17)-8;m.dom[0]=[8,pick([1,2,3]),pick([4,5])];m.dom[1]=[-8,-pick([1,2]),-pick([4,6])];resetMeter(m);cnt.p1++;if(!ini(m))bad('P1 reinicio',{m:JSON.stringify(m)});}}
// P2: modelo propio contra moveConf
for(let i=0;i<20000;i++){
 const p=pick([0,1]),q=1-p,toks={0:[8],1:[-8]};
 for(const x of [0,1]){const k=Math.floor(rnd()*4);for(let j=0;j<k;j++){const sq=side(x)*(1+Math.floor(rnd()*8));if(!toks[x].includes(sq))toks[x].push(sq);}}
 // estado válido: la ficha no está en una casilla con Predominio de nadie y no ha cruzado fichas del rival (partida real)
 let conf=Math.floor(rnd()*13)-6;if(toks[0].includes(conf)||toks[1].includes(conf))continue;
 const lo=toks[1].length?Math.max(...toks[1].filter(x=>x<=conf).concat([-9])):-9,hi=toks[0].length?Math.min(...toks[0].filter(x=>x>=conf).concat([9])):9;
 if(toks[0].some(x=>x<=conf)||toks[1].some(x=>x>=conf))continue; // estado alcanzable: la ficha no ha pasado ninguna ficha de Predominio
 // no puede haber fichas de un jugador por el lado contrario del que la ficha ya pasó: sólo se admiten estados donde cada token propio está más lejos del centro que la ficha por su lado
 if(toks[0].some(x=>x<conf)&&conf>0&&false)continue;
 const n=pick([0,1,2,3,4,5,8,10]);
 // modelo
 let c=conf,win=null;for(let k=0;k<n;k++){const nx=c+side(p);if(Math.abs(nx)>8)break;c=nx;if(toks[p].includes(c)){win=p;break;}if(toks[q].includes(c)){win=q;break;}}
 const m={conf,dom:{0:[...toks[0]],1:[...toks[1]]},claimed:{0:0,1:0}};const r=moveConf(m,p,n,[]);cnt.mov++;if(win!==null)cnt.movGana++;
 const got=r&&r.win!==undefined?r.win:null;
 if(got!==win||m.conf!==(win!==null&&win===p?m.conf:c)&&win===null)bad('P2 moveConf',{p,n,conf,toks:JSON.stringify(toks),esperado:{win,c},motor:{win:got,conf:m.conf}});
 else if(win===null&&m.conf!==c)bad('P2 posición',{p,n,conf,esperado:c,motor:m.conf});
}
// P3: poner Predominio
for(let i=0;i<8000;i++){
 const p=pick([0,1]);const m={conf:Math.floor(rnd()*17)-8,dom:{0:[8],1:[-8]},claimed:{0:0,1:0}};
 const k=Math.floor(rnd()*8);for(let j=0;j<k;j++){addDominance(m,p,[]);if(m.dom[p].includes(m.conf)){m.conf=0;}}
 if(m.dom[0].includes(m.conf)||m.dom[1].includes(m.conf))continue;
 const before=JSON.stringify(m.dom);const log=[];const r=addDominance(m,p,log);cnt.dom++;
 // modelo: la casilla elegida es la más alejada libre de su lado (p.20); gana si es la de la ficha
 let sq=null;for(let a=8;a>=1;a--){const x=side(p)*a;if(!JSON.parse(before)[p].includes(x)){sq=x;break;}}
 const expWin=sq!==null&&sq===m.conf;if(expWin)cnt.domGana++;
 const gotWin=!!(r&&r.win!==undefined);if(gotWin!==expWin)bad('P3 victoria por colocar',{p,conf:m.conf,sq,expWin,gotWin});
 for(const x of [0,1])if(m.dom[x].includes(0))bad('P3 casilla central',{x});
 for(const x of [0,1])if(new Set(m.dom[x]).size!==m.dom[x].length)bad('P3 repetida',{x});
 if(!expWin&&sq!==null&&!m.dom[p].includes(sq))bad('P3 no colocada',{p,sq});
}
// G1/G2: partida real
const skip=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g).slice();apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
for(let i=0;i<500;i++){
 const k=pick([0,1,2]);// objetivos activos controlados por el jugador activo (0)
 const pos=[{x:450,y:450},{x:250,y:450}].slice(0,Math.max(1,k===0?1:k));
 const place=k===0?[{x:60,y:60}]:pos;if(k===2)place[1]={x:250,y:450};
 const turn=pick([0,1,1,2]);
 const g=mkg({seed:1+(i%40),a:[['B1 Battle Droids',place.length===1?[place[0],{x:place[0].x+60,y:place[0].y}].slice(0,1):place]],b:[['General Obi-Wan Kenobi',[{x:800,y:800}]]],force:3,extra:{objectiveSets:[['c','l'],['r']]}});
 for(const o of g.objectives)o.active=(o.id==='c'||o.id==='l');
 g.players[0].deck=[{kind:'unit',unit:'B1 Battle Droids'},{kind:'shatterpoint'}];
 g.turn=turn;const conf0=Math.floor(rnd()*9)-4;g.meter.conf=conf0;
 g.meter.dom={0:[8].concat(rnd()<0.6?[pick([1,2,3,4,5])]:[]),1:[-8].concat(rnd()<0.4?[-pick([1,2,3,4,5])]:[])};
 const claimed0=pick([0,1]);g.meter.claimed[0]=claimed0;
 if(g.meter.dom[0].some(x=>x<=conf0)||g.meter.dom[1].some(x=>x>=conf0))continue;   // estado alcanzable
 const toks={0:[...g.meter.dom[0]],1:[...g.meter.dom[1]]};
 try{act(g,'REVEAL');skip(g);act(g,'ACTIVATE');}catch(e){continue;}
 // los objetivos controlados se cuentan en el motor tras el turno: sólo los que tienen un personaje del jugador encima y ningún rival
 const ctl=g.objectives.filter(o=>o.active&&Object.values(g.chars).some(c=>c.owner===0&&!c.defeated&&Math.hypot(c.x-o.x,c.y-o.y)<=c.r+ (o.r||25.4))).length;
 const em=legalActions(g).find(x=>x.type==='END_ACTIVATION');if(!em)continue;
 const n=turn===0?0:ctl;
 let c=conf0,win=null;for(let j=0;j<n;j++){const nx=c+1;if(nx>8)break;c=nx;if(toks[0].includes(c)){win=0;break;}if(toks[1].includes(c)){win=1;break;}}
 apply(g,em);const m=g.meter;cnt.g1++;if(n>0)cnt.g1Mov++;
 if(win===null){ if(m.claimed[0]!==claimed0||g.winner!=null&&claimed0<2)bad('G1 sin victoria reclama',{n,conf0,claimed:m.claimed}); if(m.conf!==c)bad('G1 posición',{n,conf0,esperada:c,motor:m.conf,ctl,turn});
   // tras el movimiento el motor pudo recibir Predominio (p.20, fuera de este clúster): sólo se contrasta la posición de la ficha
 }
 else{cnt.g2Gana++;
  const exp=claimed0+(win===0?1:0)+0;const claimedExp=win===0?claimed0+1:claimed0;
  const gotC=g.meter.claimed;if(gotC[win]!==(win===0?claimed0+1:g.meter.claimed[win]))bad('G2 reclama carta',{win,claimed:JSON.stringify(gotC)});
  if(win===0&&claimed0+1>=2){cnt.g2Fin++;if(g.winner!==0||g.phase!=='over')bad('G2 fin a las 2 cartas',{winner:g.winner,phase:g.phase});}
  else if(win===1){ /* gana el rival: se reclama una carta suya */ if(gotC[1]!==1)bad('G2 carta del rival',{claimed:JSON.stringify(gotC)}); }
  if(g.winner==null){
   if(!ini(m))bad('G2 medidor no vuelve al estado inicial',{m:JSON.stringify(m)});
   if(g.objectives.some(o=>o.control!=null))bad('G2 fichas de Control no retiradas',{obj:JSON.stringify(g.objectives)});
   const act2=g.objectives.filter(o=>o.active).map(o=>o.id).sort().join(',');if(!['r','c,l'].includes(act2))bad('G2 objetivos nuevos',{act2});
   if(act2==='c,l'&&claimed0+(win===0?1:0)+(win===1?1:0)===0)bad('G2 sin cambio de objetivos',{});
  }}
}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,8)},null,1));process.exit(V.length?1:0);
