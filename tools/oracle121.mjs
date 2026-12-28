// ORÁCULO 121 (independiente): COLOCACIÓN DEL TERRENO SOBRE FICHAS DE OBJETIVO (804) y orden de preparación (796, 803, parcial).
// Modelo desde el texto (804): si un elemento de terreno queda solapado con el sitio de una ficha de Objetivo, la ficha se traslada al MAYOR nivel de altura en que queda superpuesta sobre la parte de terreno en contacto
//  (las partes infranqueables no cuentan); sin terreno debajo, la ficha queda a nivel del campo (0). El oráculo calcula la pertenencia de un punto a rectángulo/círculo/polígono con su propia geometría (ray casting) y toma el máximo de alturas.
// 803/796: la ficha de Objetivo se coloca ANTES de crear el campo y el terreno se pone después: se comprueba que la altura final depende del terreno colocado después (misma ficha, con y sin terreno).
import {newGame,startGame,D,mk} from './rt.mjs';
const V=[],cnt={esc:0,fichas:0,elevadas:0,anidadas:0,infr:0,libres:0,poly:0,circ:0,rect:0,mismo:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20271202;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));
const inPoly=(x,y,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)c=!c;}return c;};
const hit=(p,t)=>t.shape==='rect'?(p.x>=t.x&&p.x<=t.x+t.w&&p.y>=t.y&&p.y<=t.y+t.h):t.shape==='circle'?Math.hypot(p.x-t.x,p.y-t.y)<=t.r:inPoly(p.x,p.y,t.pts);
const nearEdge=(p,t)=>{ // evita puntos a menos de 2 mm del borde (ambigüedad de redondeo)
 if(t.shape==='rect')return Math.min(Math.abs(p.x-t.x),Math.abs(p.x-t.x-t.w),Math.abs(p.y-t.y),Math.abs(p.y-t.y-t.h))<2&&true;
 if(t.shape==='circle')return Math.abs(Math.hypot(p.x-t.x,p.y-t.y)-t.r)<2;
 let m=1e9;for(let i=0;i<t.pts.length;i++){const a=t.pts[i],b=t.pts[(i+1)%t.pts.length],dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy,u=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/L));m=Math.min(m,Math.hypot(p.x-a.x-u*dx,p.y-a.y-u*dy));}return m<2;};
const mkT=()=>{const top=[25,50,75][ri(0,2)],imp=rnd()<0.2,k=ri(0,2),x=ri(100,700),y=ri(100,700);
 if(k===0){cnt.rect++;return{shape:'rect',x,y,w:ri(60,260),h:ri(60,260),top,impassable:imp};}
 if(k===1){cnt.circ++;return{shape:'circle',x,y,r:ri(40,150),top,impassable:imp};}
 cnt.poly++;const w=ri(80,240);return{shape:'poly',pts:[{x,y},{x:x+w,y:y+ri(0,40)},{x:x+w+ri(-40,40),y:y+ri(80,200)},{x:x-ri(0,40),y:y+ri(60,180)}],top,impassable:imp};};
const players=()=>[{units:[mk('General Obi-Wan Kenobi',[{x:60,y:60}])],force:3},{units:[mk('B1 Battle Droids',[{x:840,y:840}])],force:3}];
for(let i=0;i<500;i++){
 const T=Array.from({length:ri(1,6)},mkT);
 // fichas: unas sobre partes (aleatorias dentro de una parte), otras libres
 const O=[];for(let k=0;k<ri(1,4);k++){let p;if(rnd()<0.7){const t=T[ri(0,T.length-1)];p=t.shape==='rect'?{x:t.x+rnd()*t.w,y:t.y+rnd()*t.h}:t.shape==='circle'?{x:t.x+(rnd()*2-1)*t.r*0.7,y:t.y+(rnd()*2-1)*t.r*0.7}:{x:t.pts[0].x+rnd()*80,y:t.pts[0].y+rnd()*100};}else p={x:ri(20,880),y:ri(20,880)};
  p.x=Math.round(p.x);p.y=Math.round(p.y);O.push({id:'o'+k,...p,z:0,active:k===0,control:null});}
 if(O.some(o=>T.some(t=>nearEdge(o,t))))continue;
 const g=startGame(newGame({seed:i+1,players:players(),objectives:O.map(o=>({...o})),objectiveSets:[['o0']],terrain:T.map(t=>({...t}))}));cnt.esc++;
 for(const o of O){cnt.fichas++;const exp=Math.max(0,...T.filter(t=>!t.impassable&&hit(o,t)).map(t=>t.top));
  const got=g.objectives.find(q=>q.id===o.id).z;
  if(exp>0)cnt.elevadas++;if(T.filter(t=>!t.impassable&&hit(o,t)).length>=2)cnt.anidadas++;if(T.some(t=>t.impassable&&hit(o,t)))cnt.infr++;if(!T.some(t=>hit(o,t)))cnt.libres++;
  if(got!==exp)bad('804 la ficha de Objetivo se traslada al mayor nivel de altura de la parte de terreno bajo ella (infranqueables no cuentan)',{o,exp,got,T:T.filter(t=>hit(o,t))});}
 // 803/796: la misma ficha sin terreno queda a 0 (el terreno se coloca después y es lo que la eleva)
 if(i%5===0){const g0=startGame(newGame({seed:i+1,players:players(),objectives:O.map(o=>({...o})),objectiveSets:[['o0']],terrain:[]}));cnt.mismo++;
  for(const o of O)if(g0.objectives.find(q=>q.id===o.id).z!==0)bad('803 sin terreno colocado después la ficha queda a nivel del campo',{o,z:g0.objectives.find(q=>q.id===o.id).z});}
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['805 (si no es posible, el elemento de terreno se coloca en otro lugar) es colocación física de los jugadores: el motor no recoloca terreno; no se ancla.','796 y 803 (orden de la preparación) sólo se comprueban por consecuencia en la altura de la ficha, no el orden de los pasos de la UI.','La ficha de Objetivo se modela como punto (no hay radio de ficha en los datos): «la totalidad de la ficha» queda como aproximación por su centro.','Terreno de losas/azoteas con Ingress Points y niveles intermedios: se miden alturas planas 25/50/75 mm; poly cóncavos no se generan.']}));
