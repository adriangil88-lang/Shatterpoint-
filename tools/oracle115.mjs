// ORÁCULO 115 (independiente): RESERVA DE FUERZA (716, 717, 722, 723; 434).
// Modelo desde el texto: (716) cada jugador crea su reserva con tantas fichas como la suma de las Afinidades con la Fuerza de las cartas de Perfil de sus unidades; (717) todas boca arriba (preparadas): Fuerza actual = reserva.
// (722, 723) renovar Fuerza = dar la vuelta a fichas gastadas hasta como máximo el tamaño de la reserva: con j fichas gastadas y n renovaciones, Fuerza = min(reserva, reserva - j + n); nunca más que la reserva.
// (434) un coste en Fuerza reducido nunca baja de cero.
// A) 150 equipos aleatorios (2-5 unidades reales de game_data.json, Afinidad = squad.force) con newGame sin Fuerza explícita: reserva = suma y Fuerza actual = reserva, para ambos jugadores.
// B) Hondo («That's Just Good Business», 1 renovación por objetivo activo controlado por otro jugador al inicio de su activación): 0..3 objetivos y 0..5 fichas gastadas; resultado = min(reserva, actual + objetivos).
import {mkg,act,legalActions,apply,D,newGame,startGame,mk} from './rt.mjs';
import {coverDisc} from '../ui/engine/xc.js';
const V=[],cnt={A:0,B:0,tope:0,cero:0};
const bad=(r,o)=>{if(V.length<20)V.push({regla:r,...o});};
let s=20261115;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const names=Object.keys(D).filter(n=>D[n]&&D[n].stances&&D[n].stamina);
const aff=n=>(D[n].squad&&D[n].squad.force)||0;
for(let i=0;i<150;i++){
 const T=[0,1].map(()=>{const k=2+Math.floor(rnd()*4),t=[];while(t.length<k){const n=pick(names);if(!t.includes(n))t.push(n);}return t;});
 let g;try{g=startGame(newGame({seed:i+1,players:T.map(t=>({units:t.map((n,j)=>{const u=mk(n,[{x:100+j*60+(T===0?0:0),y:100}]);u.forcePts=aff(n);return u;})})),objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']]}));}catch(e){continue;}
 cnt.A++;
 for(const p of [0,1]){const exp=T[p].reduce((t,n)=>t+aff(n),0),F=g.players[p].force;
  if(F.max!==exp)bad('716 la reserva tiene tantas fichas como la suma de Afinidades de las unidades',{p,exp,max:F.max,team:T[p]});
  if(F.cur!==F.max)bad('717 las fichas de la reserva empiezan preparadas (boca arriba)',{p,cur:F.cur,max:F.max});}
}
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const H='Hondo, Honest Businessman';
for(let i=0;i<48;i++){
 const ap=0,nObj=i%4,gast=(i>>2)%6,R=5;
 const g=mkg({seed:60+i,a:[[H,[{x:300,y:300}]]],b:[['B2 Battle Droids',[{x:800,y:850}]]],force:R});
 const ctl=[1,1,1,0];const ids=['c','l','r','q'];
 g.objectives=ids.map((id,k)=>({id,x:450+k*50,y:450,z:0,active:true,control:k<nObj?1:0}));
 if(i%2)g.objectives.push({id:'z',x:150,y:150,z:0,active:false,control:1}); // un objetivo INACTIVO controlado por el rival no cuenta
 const start=Math.max(0,R-gast);g.players[ap].force.cur=start;
 g.players[ap].deck=[{kind:'unit',unit:H},{kind:'shatterpoint'}];
 act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 const t=legalActions(g).find(x=>x.type==='TACTIC');if(!t)continue;apply(g,t);skipFx(g);
 const exp=Math.min(g.players[ap].force.max,start+nObj);cnt.B++;
 if(g.players[ap].force.cur!==exp)bad('722-723 renovar Fuerza da la vuelta a las fichas gastadas, sin pasar de la reserva',{nObj,start,exp,got:g.players[ap].force.cur});
 if(start+nObj>R)cnt.tope++;
}
for(let c=0;c<=5;c++)for(let cov=0;cov<=4;cov++){const U={cover:cov,abilityImpl:[{status:'auto',impl:{type:'cover_discount'}}]};const d=coverDisc(U,c);cnt.cero++;
 if(c-d<0||d<0)bad('434 el coste en Fuerza no baja de cero',{c,cov,d});}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['La Afinidad se toma de squad.force de game_data.json (carta de Perfil de unidad); el motor la recibe como forcePts desde la interfaz: la suma sobre el equipo se mide en newGame, no la lectura de la carta.','«Boca arriba/abajo» no existe como objeto: se mide como contador cur/max.','Sólo se mide la renovación de Hondo y el descuento de Resguardo (434); otras renovaciones (reactivas) las miden oracle13 y oracle15.','433, 438 y 440 siguen cubiertas por oracle13/15 sin ancla propia.']}));
