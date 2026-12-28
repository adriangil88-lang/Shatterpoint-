// ORÁCULO 106 (independiente): MOV-COLOCAR (frases 1096-1100) con el efecto real «Decoy» de Sabé (coloca personajes a Alcance 1).
// C1 (1096,1098) el objeto se coloca EN CUALQUIER SITIO dentro del alcance: el jugador elige; las opciones ofrecidas son todas legales (hueco borde-peana ≤ G1=25.4 mm, dentro del campo, sin solapar peanas del mismo nivel, sin terreno impasable) y cubren todas las direcciones y varias distancias; cualquier otro punto legal elegido a mano también se acepta y uno ilegal se rechaza.
// C2 (1097,1099) el alcance se mide desde el objeto de referencia: los personajes de la Unidad señuelo, desde el Primary elegido (su posición ANTES de moverse); el Primary, desde el objetivo.
// C3 (1100) sin nivel de altura exigido el objeto puede acabar en un nivel superior o inferior: se comprueba contra un terreno de 1" que el nivel final es el del suelo/tejado del punto elegido (independiente) y que no se ofrece colgar en un saliente.
// ERROR REAL ENCONTRADO (corregido): el motor colocaba a los personajes de Decoy automáticamente en un punto que él elegía; ahora el jugador elige (DECOY_PLACE).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,ofr:0,man:0,ilegal:0,terr:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20269906;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const G1=25.4,gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-(b.r||0));
const inF=(x,y,r)=>x-r>=0&&x+r<=900&&y-r>=0&&y+r<=900;
const hit=(t,x,y,r)=>{const dx=Math.max(t.x-x,0,x-t.x-t.w),dy=Math.max(t.y-y,0,y-t.y-t.h);return Math.hypot(dx,dy)<r-1e-9;},inn=(t,x,y,r)=>x-r>=t.x&&x+r<=t.x+t.w&&y-r>=t.y&&y+r<=t.y+t.h;
const terrBad=(T,x,y,r)=>T.some(t=>(t.impassable&&hit(t,x,y,r))||(!t.impassable&&t.top>0&&t.top<=50.8+1e-9&&hit(t,x,y,r)&&!inn(t,x,y,r)));
const lvl=(T,x,y,r)=>{let z=0;for(const t of T)if(!t.impassable&&inn(t,x,y,r))z=Math.max(z,t.top);return z;};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const SB='Sabé, Royal Bodyguard',QP='Queen Padmé Amidala';
for(let i=0;i<260;i++){
 const edge=i%5===0,sx=edge?(i%10===0?30+rnd()*30:840+rnd()*30):200+rnd()*500,sy=200+rnd()*500,px0=sx+(rnd()-.5)*160,py0=sy+(rnd()-.5)*160;const px=Math.max(30,Math.min(870,px0)),py=Math.max(30,Math.min(870,py0));
 const cl=v=>Math.max(30,Math.min(870,v));const ox=cl(px+(rnd()-.5)*120),oy=cl(py+(rnd()-.5)*120);
 const T=[];if(i%2){T.push({shape:'rect',x:ox-60+rnd()*40,y:oy-20,w:60,h:40,top:25.4,impassable:false});if(i%4===1)T.push({shape:'rect',x:ox+25,y:oy-30,w:12,h:60,top:2000,impassable:true});}
 const g=mkg({seed:7+i,a:[[SB,[{x:sx,y:sy}]],[QP,[{x:px,y:py}]]],b:[['B2 Battle Droids',[{x:50,y:850}]]],force:5,terrain:T});
 const ch=Object.values(g.chars).filter(c=>c.owner===0);const sab=ch.find(c=>c.unit.startsWith('Sab')||g.players[0].units[c.unit].name===SB),pad=ch.find(c=>c!==sab);
 if(Math.hypot(sab.x-px,sab.y-py)<sab.r+pad.r)continue;
 g.objectives=[{id:'O1',x:ox,y:oy,z:0,active:true,control:null}];
 if(gap(sab,{x:ox,y:oy,r:0})>76.2)continue;
 g.players[0].deck=[{kind:'shatterpoint'},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);
 const dec=legalActions(g).find(x=>x.type==='DECOY');if(!dec)continue;cnt.esc++;
 const oldPad={x:pad.x,y:pad.y,r:pad.r};
 apply(g,dec);
 const placed=[];let guard=0;
 while(g.pending&&g.pending.decoyPlace&&guard++<4){
  const q=g.pending.decoyPlace.queue[0];const c=g.chars[q.id];const la=legalActions(g);
  if(la.some(x=>x.type!=='DECOY_PLACE')){bad('C1 mientras se coloca sólo hay opciones de colocación',{tipos:[...new Set(la.map(x=>x.type))]});break;}
  const isPad=c.id===pad.id;const ref=isPad?{x:ox,y:oy,r:0}:oldPad;   // C2
  let angs=new Set(),dists=new Set();
  for(const o of la){cnt.ofr++;
   if(o.char!==c.id){bad('C1 el personaje a colocar es el esperado',{c:c.id,o});continue;}
   const T0=T;const okG=gap({x:o.x,y:o.y,r:c.r},ref)<=G1+1e-6;
   const ovl=Object.values(g.chars).some(x=>x.id!==c.id&&!x.defeated&&Math.abs((x.z||0)-lvl(T0,o.x,o.y,c.r))<=50.8+1e-9&&Math.hypot(x.x-o.x,x.y-o.y)<x.r+c.r-1e-9);
   if(!okG||!inF(o.x,o.y,c.r)||terrBad(T0,o.x,o.y,c.r)||ovl)bad('C1/C2 (1097-1099) opción ilegal ofrecida (alcance medido desde la referencia, campo, terreno, peanas)',{c:c.id,o,okG,ovl,terr:terrBad(T0,o.x,o.y,c.r),r:c.r,T:T0});
   if(Math.abs((o.z||0)-lvl(T0,o.x,o.y,c.r))>1e-6)bad('C3 (1100) el nivel de la posición elegida es el del suelo/tejado de ese punto',{o,z:lvl(T0,o.x,o.y,c.r)});
   angs.add(Math.round(Math.atan2(o.y-ref.y,o.x-ref.x)/(Math.PI/6)));dists.add(Math.round(gap({x:o.x,y:o.y,r:c.r},ref)));}
  {const secL=new Set(),secO=new Set(),radL=new Set();const legalPt=(x,y)=>{if(!inF(x,y,c.r)||terrBad(T,x,y,c.r)||gap({x,y,r:c.r},ref)>G1-1e-6)return false;return !Object.values(g.chars).some(x2=>x2.id!==c.id&&!x2.defeated&&Math.abs((x2.z||0)-lvl(T,x,y,c.r))<=50.8+1e-9&&Math.hypot(x2.x-x,x2.y-y)<x2.r+c.r);};
   for(let k=0;k<360;k+=3)for(const f of[0.1,0.3,0.5,0.7,0.9]){const an=k*Math.PI/180,R=(ref.r||0)+c.r+G1*f,x=ref.x+Math.cos(an)*R,y=ref.y+Math.sin(an)*R;if(legalPt(x,y)){secL.add(Math.floor(k/30));radL.add(f);}}
   for(const o of la)secO.add(Math.floor(((Math.atan2(o.y-ref.y,o.x-ref.x)*180/Math.PI+360)%360)/30));
   const miss=[...secL].filter(k=>!secO.has(k));
   if(miss.length>2)bad('C1 (1098) «en cualquier sitio»: las opciones cubren los sectores con hueco legal',{c:c.id,faltan:miss,legales:secL.size,ofrecidos:secO.size});
   if(la.length>=20&&radL.size>=4&&secL.size>=6&&dists.size<3)bad('C1 (1098) las opciones cubren varias distancias dentro del alcance',{c:c.id,dists:dists.size,radL:[...radL],sec:[...secL],n:la.length,ref,T,vecinos:Object.values(g.chars).map(x=>[x.id,Math.round(x.x),Math.round(x.y),x.r])});}
  if(T.length&&la.length&&T.some(t=>t.top>50.8&&t.impassable)&&la.some(o=>terrBad(T,o.x,o.y,c.r)))bad('C3 no se ofrece terreno impasable',{});
  // ilegal: fuera de alcance → rechazo
  const far={x:ref.x+(c.r+(ref.r||0)+G1+30),y:ref.y};
  let thr=false;try{apply(g,{type:'DECOY_PLACE',char:c.id,x:far.x,y:far.y});}catch(e){thr=true;}
  if(!thr&&inF(far.x,far.y,c.r))bad('C1 (1096) un punto fuera del alcance 1 se rechaza',{c:c.id,far});else cnt.ilegal++;
  // elección: a mano (cualquier punto legal, no sólo los muestreados) o de la lista
  let pickd=null;
  if(rnd()<0.6){for(let t=0;t<200&&!pickd;t++){const an=rnd()*2*Math.PI,R=(ref.r||0)+c.r+rnd()*G1,x=ref.x+Math.cos(an)*R,y=ref.y+Math.sin(an)*R;
    const ovl=Object.values(g.chars).some(x2=>x2.id!==c.id&&!x2.defeated&&Math.abs((x2.z||0)-lvl(T,x,y,c.r))<=50.8+1e-9&&Math.hypot(x2.x-x,x2.y-y)<x2.r+c.r);
    if(inF(x,y,c.r)&&!terrBad(T,x,y,c.r)&&!ovl&&gap({x,y,r:c.r},ref)<=G1-1e-6)pickd={x,y};}
   if(pickd)cnt.man++;}
  if(!pickd){if(!la.length){bad('C1 sin ninguna opción de colocación pese a haber hueco',{c:c.id});break;}const o=pick(la);pickd={x:o.x,y:o.y};}
  try{apply(g,{type:'DECOY_PLACE',char:c.id,x:pickd.x,y:pickd.y});}catch(e){bad('C1 (1098) un punto legal elegido por el jugador es aceptado',{c:c.id,pickd,err:String(e.message||e)});break;}
  placed.push({id:c.id,...pickd,ref});
  if(Math.abs((g.chars[c.id].x-pickd.x)+(g.chars[c.id].y-pickd.y))>1e-6)bad('C1 el personaje queda en el punto elegido',{c:c.id});
 }
 if(g.pending&&g.pending.decoyPlace)bad('C2 la colocación termina tras colocar a todos',{q:g.pending.decoyPlace.queue});
 if(placed.length!==2&&!(g.pending&&g.pending.decoyPlace))bad('C2 se colocan los personajes de la Unidad señuelo y el Primary',{n:placed.length});
 if(g.pending&&!g.pending.decoyDone)bad('C2 Decoy no se vuelve a ofrecer',{});
 if(legalActions(g).some(x=>x.type==='DECOY'))bad('C2 Decoy se usa una vez',{});
}
if(process.env.DBG)console.error(JSON.stringify(V[0]));
const R={oraculo:106,reglas:'1096-1100 MOV-COLOCAR (Decoy)',escenas:cnt.esc,opciones:cnt.ofr,eleccionManual:cnt.man,rechazos:cnt.ilegal,violaciones:V.length,V,
 limites:['Sólo se mide la colocación real que existe en el motor con elección de punto (Decoy); despliegue y puntos de acceso tienen sus oráculos (deploy y 24).','Las opciones que muestra la interfaz son un muestreo (7 anillos x 24 direcciones) pero el motor acepta cualquier punto legal pulsado.','C3 sólo con terreno rectangular de 1\\" y paredes impasables; techos más altos y polígonos no probados aquí.','En bolsillos muy estrechos (entre terreno y peanas) el muestreo de la interfaz puede ofrecer pocas distancias; el motor acepta igualmente cualquier punto legal pulsado (medido: aceptación de puntos manuales).','Sólo hay una capacidad con elección de colocación a G1 (Decoy); otras colocaciones (despliegue 414/443, puntos de acceso, Escape Ship) se vigilan en sus oráculos.','El orden de colocación (primero la Unidad señuelo y luego el Primary) se mantiene fijo como en la regla de la capacidad.']};
console.log(JSON.stringify(R,null,1));
