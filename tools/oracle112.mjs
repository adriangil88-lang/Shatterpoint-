// ORÁCULO 112 (independiente): MEDICION de movimiento (734, 735) — plantillas de movimiento de avance (x) y carrera (H).
// Modelo: dos plantillas; la de avance (150 mm) y la de carrera (84,1 mm) se apoyan con su extremo en la peana, así que el centro del personaje queda a ≤ L+2r del inicio.
// Avanzar usa la plantilla de avance; correr y trepar la de carrera (trepar de «mover» con la de carrera); saltar usa la de carrera salvo «Into the Fray» (avance). No existen más tipos de movimiento libre.
// Se mide con movimientos reales de personajes de varias peanas: lo máximo ofrecido ≈ L+2r (cobertura) y nada lo supera; avance > carrera; sólo kinds advance/run/climb en el menú Movimiento.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,advance:0,run:0,climb:0};
const bad=(r,o)=>{if(V.length<20)V.push({regla:r,...o});};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const names=Object.keys(D).filter(n=>D[n]&&typeof D[n]==='object');
const L={advance:150,run:84.1,climb:84.1};
let s=77,rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};
const cand=['B1 Battle Droids','B2 Battle Droids','Aqua Droids','ARF Clone Troopers','501st Clone Troopers','212th Clone Troopers','104th Wolfpack Troopers'].filter(n=>D[n]);
for(let i=0;i<70;i++){
 const A=cand[i%cand.length],x=300+rnd()*300,y=300+rnd()*300;
 let g;try{g=mkg({seed:11+i,a:[[A,[{x,y}]]],b:[['B2 Battle Droids',[{x:850,y:870}]]],force:5});}catch(e){continue;}
 g.players[0].deck=[{kind:'unit',unit:A},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 let la=legalActions(g);if(!la.some(a=>a.type==='ACTION'&&a.action==='MOVE'))continue;
 apply(g,{type:'ACTION',action:'MOVE'});cnt.esc++;
 const ch=Object.values(g.chars).find(c=>c.owner===0);const mx={};
 for(const a of legalActions(g)){if(a.type!=='MOVE_CHAR')continue;
  if(!(a.kind in L)){bad('734/735 sólo hay plantillas de avance y de carrera (más trepar con la de carrera)',{kind:a.kind,A});continue;}
  const d=Math.hypot(a.dest.x-ch.x,a.dest.y-ch.y);mx[a.kind]=Math.max(mx[a.kind]||0,d);
  if(d>L[a.kind]+2*ch.r+1e-6)bad('735 el movimiento no supera la longitud de su plantilla',{kind:a.kind,d,A});}
 for(const k of Object.keys(L)){if(mx[k]===undefined){if(k==='advance'||k==='run')bad('734 avanzar y correr se ofrecen en campo abierto',{k,A});continue;}
  cnt[k]++;if(mx[k]<L[k]+2*ch.r-0.5)bad('735 el movimiento alcanza la longitud completa de su plantilla',{k,max:mx[k],esperado:L[k]+2*ch.r,A});}
 if(mx.advance!==undefined&&mx.run!==undefined&&!(mx.advance>mx.run))bad('735 la plantilla de avance es más larga que la de carrera',{A});
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Las longitudes de plantilla (150 y 84,1 mm) proceden de los componentes, no del texto de 734/735.','726, 729, 736, 737, 738 y 741 describen utensilios físicos (una plantilla de cada tipo, icono, plantilla de desplazamiento, sostener la plantilla en el aire): no son comprobables en un motor digital y no se anclan.','Saltar no se mide en la acción de Movimiento; el desplazamiento (P) lo miden los oráculos 76, 79 y 109.']}));
