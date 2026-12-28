// ORÁCULO 111 (independiente): PUNTOS-ACCESO (frases 1374, 1375, 1377, 1378) con movimientos reales de Avanzar/Correr/Trepar.
// A (1377) tras terminar el movimiento a Alcance 1 de un punto de acceso (y a su nivel) el personaje puede usarlo (ACCESS_USE) o no (ACCESS_SKIP); si termina lejos no se ofrece nada.
// B (1375, 1378) el personaje se coloca a Alcance 1 de CUALQUIER otro punto con el que esté conectado (grupos de 2 y de 3 puntos), nunca de uno de otro grupo ni del propio punto; ofrece al menos una colocación por cada punto conectado alcanzable (a otro nivel, p.37).
// C (1378) tras usarlo su movimiento termina (el personaje no vuelve a moverse con esa acción) y queda a Alcance 1 y al nivel del punto elegido; (1374) cruza una distancia vertical cualquiera.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,ofrece:0,lejos:0,usa:0,salta:0,g3:0,tres:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20269911;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const G1=25.4,G2=76.2;
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)-a.r-(b.r||0);
const A='B1 Battle Droids';
for(let i=0;i<300;i++){
 const three=i%2===0;
 const zs=three?[[0,150,300],[0,300,150],[150,0,300]][i%3]:[[0,[100,250,400][i%3]]][0];
 const px=250+rnd()*100,py=250+rnd()*100;
 const pts=[{id:'P0',x:px,y:py,z:zs[0],group:1}];
 for(let k=1;k<zs.length;k++)pts.push({id:'P'+k,x:550+k*120,y:200+k*150,z:zs[k],group:1});
 pts.push({id:'X',x:700,y:700,z:150,group:2});pts.push({id:'Y',x:700,y:760,z:300,group:2}); // otro grupo, nunca debe aparecer
 const terr=pts.filter(p=>p.z>0).map(p=>({shape:'rect',x:p.x-60,y:p.y-60,w:120,h:120,top:p.z}));
 const g=mkg({seed:5+i,a:[[A,[{x:px-40,y:py}]]],b:[['B2 Battle Droids',[{x:800,y:850}]]],force:5,terrain:terr});
 g.access=pts.map(p=>({...p}));
 g.players[0].deck=[{kind:'unit',unit:A},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='MOVE'))continue;apply(g,{type:'ACTION',action:'MOVE'});cnt.esc++;
 const ch=Object.values(g.chars).find(c=>c.owner===0);
 const ms=legalActions(g).filter(x=>x.type==='MOVE_CHAR');
 const near=ms.filter(m=>gap({x:m.dest.x,y:m.dest.y,r:ch.r},{x:px,y:py,r:0})<=G1-0.5&&Math.abs((m.dest.z||0)-pts[0].z)<=G2);
 const far=ms.filter(m=>gap({x:m.dest.x,y:m.dest.y,r:ch.r},{x:px,y:py,r:0})>G1+1);
 const wantNear=near.length&&(i%5!==0);
 const m=wantNear?pick(near):(far.length?pick(far):null);if(!m)continue;
 apply(g,m);
 const la=legalActions(g),uses=la.filter(x=>x.type==='ACCESS_USE'),skip=la.some(x=>x.type==='ACCESS_SKIP');
 const nearEnd=gap({x:m.dest.x,y:m.dest.y,r:ch.r},{x:px,y:py,r:0})<=G1+1e-9;
 if(!nearEnd){cnt.lejos++;if(uses.length||skip)bad('A (1377) el punto de acceso sólo se ofrece al terminar a Alcance 1 de él',{k:m.kind});continue;}
 if(!['advance','run','climb'].includes(m.kind))continue;
 // A: se ofrece usarlo (o no)
 if(!uses.length){ // puede no haber destino si todos los demás puntos están al mismo nivel; aquí siempre hay otro nivel
   bad('A (1377) a Alcance 1 de un punto conectado a otro nivel se puede usarlo',{k:m.kind,pts:zs});continue;}
 if(!skip)bad('A (1377) el jugador «puede elegir» usarlo: también puede no usarlo',{});
 cnt.ofrece++;if(three)cnt.g3++;
 // B: destinos
 const valid=new Set(pts.filter(p=>p.group===1&&p.id!=='P0'&&Math.abs(p.z-ch.z)>G2).map(p=>p.id));
 const got=new Set(uses.map(u=>u.point));
 for(const u of uses){const P=pts.find(p=>p.id===u.point);
  if(!P||P.group!==1||P.id==='P0')bad('B (1378) sólo puntos conectados distintos del de origen',{u:u.point});
  else{if(gap({x:u.dest.x,y:u.dest.y,r:ch.r},{x:P.x,y:P.y,r:0})>G1+1e-6)bad('B (1378) queda a Alcance 1 del punto de destino',{u:u.point,d:gap({x:u.dest.x,y:u.dest.y,r:ch.r},P)});
   if(Math.abs((u.dest.z||0)-P.z)>1e-6)bad('B (1378) queda al nivel del punto de destino',{u});}}
 for(const id of valid)if(!got.has(id))bad('B (1375, 1378) se ofrece «cualquier otro punto» conectado (también en grupos de 3)',{falta:id,got:[...got]});
 if(three&&got.size>=2)cnt.tres++;
 // C: usar o no usar; el movimiento termina
 const useIt=i%3!==0;
 if(useIt){const u=pick(uses);apply(g,u);cnt.usa++;
  const c2=g.chars[ch.id];if(Math.abs(c2.z-pts.find(p=>p.id===u.point).z)>1e-6)bad('C (1378) tras usarlo el personaje está al nivel del punto',{});
  if(Math.abs(Math.abs(c2.z-0)-0)>1e6)bad('x',{});cnt.salta+=Math.abs(c2.z-m.dest.z)>G2?1:0;
  const l3=legalActions(g);if(l3.some(x=>x.type==='MOVE_CHAR'&&(g.pending.sub&&g.pending.sub.queue&&g.pending.sub.queue[0]===ch.id)))bad('C (1378) el movimiento termina tras usar el punto de acceso',{});
  if(l3.some(x=>x.type==='ACCESS_USE'||x.type==='ACCESS_SKIP'))bad('C (1378) no se ofrece usarlo otra vez',{});
 }else{if(!skip)continue;apply(g,{type:'ACCESS_SKIP'});const l3=legalActions(g);if(l3.some(x=>x.type==='ACCESS_USE'))bad('A (1377) no usarlo termina igual el movimiento',{});}
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['El requisito de que el destino esté a una Elevación distinta del personaje procede de la p.37 (834-842), no del texto 1378; se mantiene como el motor y se mide.','Saltar (T) y Reposicionar no se mueven en la acción de Movimiento estándar: la oferta tras ellos no se mide aquí.','Sólo grupos de 2 y 3 puntos; cada punto elevado se apoya en una plataforma de terreno de su altura (el motor exige superficie de esa altura bajo el destino); la escalera con niveles de terreno la vigilan los oráculos 14 y 98.','1376 (acuerdo previo de los jugadores) y 1373 (ejemplos) no son comprobables por el motor.']}));
