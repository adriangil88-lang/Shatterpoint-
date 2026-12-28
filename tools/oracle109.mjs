// ORÁCULO 109 (independiente): MOV-EMPUJAR (frases 1087-1091 y ejemplos 1092-1095) + Colocar (1020-1023 ya cubiertas por el oráculo 106).
// DIR (1087-1091): empujar/atraer no es una línea recta fija: el objeto puede moverse «en cualquier dirección que no atraviese ninguno de los brazos de la plantilla» = el semiplano hacia delante (alejándose del origen en un empujón, hacia él en una atracción); el jugador que resuelve el efecto elige la dirección; se mueve TODA la longitud de la plantilla de alcance (1015, 1080) y se detiene al tocar otro personaje o el borde del campo.
// ERROR REAL ENCONTRADO (corregido): el motor empujaba siempre en la línea recta por los centros y el jugador no elegía; ahora se ofrece DISPLACE_ANGLE (paso de 15° dentro de ±90°), en el empujón y la atracción de Desplazamiento del árbol de ataque.
import {pushChar,pushDirOpts} from '/home/claude/work/ui/engine/push.js';
import {mkg,act,legalActions,apply} from './rt.mjs';
const V=[],cnt={p1:0,opc:0,sinMov:0,fullLen:0,paradaPeana:0,borde:0,real:0,realDir:0,realPull:0,rechazo:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20269909;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const RANGE={1:25.4,2:76.2,3:152.4};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
// modelo propio de parada en campo abierto con personajes del mismo nivel
function model(ch,others,dx,dy,L){let last={x:ch.x,y:ch.y};for(let d=0.5;d<=L+1e-9;d+=0.5){const p={x:ch.x+dx*d,y:ch.y+dy*d};
  if(p.x-ch.r<0||p.y-ch.r<0||p.x+ch.r>900||p.y+ch.r>900)return{...last,tipo:'borde'};
  if(others.some(o=>Math.hypot(o.x-p.x,o.y-p.y)<o.r+ch.r))return{...last,tipo:'peana'};last=p;}
 return{...last,tipo:'full'};}
for(let i=0;i<400;i++){
 const n=pick([1,1,2,3]),mode=i%2?'toward':'away',L=RANGE[n];
 const near=i%5===0;
 const g=mkg({seed:9+i,a:[['B1 Battle Droids',[{x:200+rnd()*500,y:200+rnd()*500}]]],b:[['B2 Battle Droids',[{x:200+rnd()*500,y:200+rnd()*500}]],['B1 Battle Droids',[{x:-9,y:-9}]]],force:5});
 const [ch]=Object.values(g.chars).filter(c=>c.owner===0),o=Object.values(g.chars).find(c=>c.owner===1&&c.x>0);
 if(near){ch.x=30+rnd()*40;ch.y=200+rnd()*500;}
 const ang0=Math.atan2(ch.y-o.y,ch.x-o.x);if(Math.hypot(ch.x-o.x,ch.y-o.y)<ch.r+o.r+1)continue;
 const others=Object.values(g.chars).filter(c=>c!==ch&&c.x>0);
 // a veces un estorbo (otro personaje) cerca de la trayectoria
 if(i%3===0&&i%7!==0){const a=ang0+(mode==='toward'?Math.PI:0)+(rnd()-.5)*1.4;const w=Object.values(g.chars).find(c=>c.owner===1&&c.x<0);w.x=ch.x+Math.cos(a)*(ch.r+w.r+10+rnd()*L*0.6);w.y=ch.y+Math.sin(a)*(ch.r+w.r+10+rnd()*L*0.6);others.push(w);}
 const base=mode==='away'?ang0:ang0+Math.PI;
 if(i%7===0){const w=Object.values(g.chars).find(c=>c.owner===1&&c.x<0);const a=base+(rnd()-.5)*0.6;w.x=ch.x+Math.cos(a)*(ch.r+w.r+0.2);w.y=ch.y+Math.sin(a)*(ch.r+w.r+0.2);others.push(w);} // un personaje casi pegado en la dirección del empujón
 const opts=pushDirOpts(g,ch,o,n,mode);cnt.p1++;cnt.opc+=opts.length;
 if(!opts.some(x=>x.deg===0))bad('DIR (1081) la línea recta por los centros es una de las opciones',{n,mode});
 const seen=new Set();
 for(const op of opts){
  if(Math.abs(op.deg)>90+1e-9||op.deg%15!==0)bad('DIR (1087-1091) la dirección queda dentro del semiplano de ±90°',{deg:op.deg});
  const dx=Math.cos(base+op.deg*Math.PI/180),dy=Math.sin(base+op.deg*Math.PI/180),m=model(ch,others,dx,dy,L);
  if(Math.hypot(op.dest.x-m.x,op.dest.y-m.y)>0.6)bad('DIR (1015, 1080, 1082) el destino es toda la longitud de la plantilla o el punto de contacto anterior',{n,mode,deg:op.deg,op:op.dest,m});
  const k=Math.round(op.dest.x*10)+','+Math.round(op.dest.y*10);if(seen.has(k))bad('DIR sin opciones repetidas',{deg:op.deg});seen.add(k);
  if(m.tipo==='full')cnt.fullLen++;else if(m.tipo==='peana')cnt.paradaPeana++;else cnt.borde++;
  const hacia=(op.dest.x-ch.x)*Math.cos(base)+(op.dest.y-ch.y)*Math.sin(base);if(hacia<-0.15)bad('DIR no se retrocede: producto escalar con la dirección ≥ 0',{deg:op.deg,hacia});}
 // ejecutar una de las direcciones y comprobar la posición final
 const op=pick(opts),before={x:ch.x,y:ch.y};pushChar(g,ch,o,n,mode,op.deg);
 if(Math.hypot(ch.x-op.dest.x,ch.y-op.dest.y)>0.6)bad('DIR pushChar con ángulo lleva a la posición ofrecida',{deg:op.deg,pos:[ch.x,ch.y],dest:op.dest});
 let thr=false;try{pushChar(g,ch,o,n,mode,105);}catch(e){thr=true;}if(!thr)bad('DIR un ángulo fuera del semiplano (105°) se rechaza',{});else cnt.rechazo++;
}
// REAL: el Desplazamiento del árbol de ataque (Obi-Wan cuerpo a cuerpo) ofrece la dirección
const OB='General Obi-Wan Kenobi',BD='B1 Battle Droids';
for(let seed=1;seed<=220;seed++){
 const g=mkg({seed,a:[[OB,[{x:300,y:300}]]],b:[[BD,[{x:345,y:300}]]]});
 g.players[0].deck=[{kind:'unit',unit:OB},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');act(g,'ACTION',{action:'COMBAT'});act(g,'ATTACK',{kind:'melee'});
 const ac=Object.values(g.chars).find(c=>c.owner===0),dc=Object.values(g.chars).find(c=>c.owner===1);
 let k=0,got=false;
 while(g.pending&&g.pending.sub&&g.pending.sub.action==='COMBAT'&&k++<40){
  const la=legalActions(g);
  if(la.some(x=>x.type==='DISPLACE_YES')){
   const yes=la.find(x=>x.type==='DISPLACE_YES');const pre={x:dc.x,y:dc.y};apply(g,yes);cnt.real++;got=true;
   const la2=legalActions(g);const dirs=la2.filter(x=>x.type==='DISPLACE_ANGLE');
   if(!dirs.length){ // sin alternativas (todas las direcciones acaban en el mismo punto)
    break;}
   cnt.realDir++;
   if(la2.some(x=>x.type!=='DISPLACE_ANGLE'))bad('DIR sólo hay opciones de dirección mientras se elige',{t:la2.map(x=>x.type)});
   if(!dirs.some(x=>x.deg===0))bad('DIR línea recta disponible',{});
   let thr=false;try{apply(g,{type:'DISPLACE_ANGLE',deg:105});}catch(e){thr=true;}if(!thr)bad('DIR ángulo ilegal rechazado en el flujo real',{});else cnt.rechazo++;
   const d=pick(dirs);apply(g,d);
   const base=Math.atan2(pre.y-ac.y,pre.x-ac.x),r=d.deg*Math.PI/180;
   const ex={x:pre.x+Math.cos(base+r)*25.4,y:pre.y+Math.sin(base+r)*25.4};
   if(Math.hypot(dc.x-d.dest.x,dc.y-d.dest.y)>0.6||(d.dest&&Math.hypot(d.dest.x-ex.x,d.dest.y-ex.y)>0.6&&d.deg!==0&&false))bad('DIR el defensor termina en la posición de la dirección elegida',{deg:d.deg,pos:[dc.x,dc.y],dest:d.dest});
   if(Math.hypot(dc.x-ex.x,dc.y-ex.y)>0.6&&!(ex.x<dc.r||ex.y<dc.r||ex.x>900-dc.r||ex.y>900-dc.r))bad('DIR G1 completo en la dirección elegida (modelo propio)',{deg:d.deg,pos:[dc.x,dc.y],ex});
   // atracción: el atacante puede ser atraído hacia el defensor en la dirección que elija
   const la3=legalActions(g);const pull=la3.find(x=>x.type==='DISPLACE_YES');
   if(pull){const pre2={x:ac.x,y:ac.y};apply(g,pull);const la4=legalActions(g).filter(x=>x.type==='DISPLACE_ANGLE');
    if(la4.length){cnt.realPull++;const d2=pick(la4);apply(g,d2);const b2=Math.atan2(dc.y-pre2.y,dc.x-pre2.x),e2={x:pre2.x+Math.cos(b2+d2.deg*Math.PI/180)*25.4,y:pre2.y+Math.sin(b2+d2.deg*Math.PI/180)*25.4};
     const hacia=(ac.x-pre2.x)*Math.cos(b2)+(ac.y-pre2.y)*Math.sin(b2);if(hacia<-1e-6)bad('DIR atracción hacia delante (semiplano hacia el origen)',{deg:d2.deg,hacia});
     if(Math.hypot(ac.x-d2.dest.x,ac.y-d2.dest.y)>0.6)bad('DIR el atacante termina en la dirección elegida al ser atraído',{});}}
   break;}
  apply(g,la.find(x=>x.type==='TREE_PICK'&&x.id==='s')||la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la[0]);}
}
if(cnt.realDir<150)bad('DIR el Desplazamiento real del árbol de ataque ofrece elegir la dirección',{realDir:cnt.realDir,real:cnt.real});
if(cnt.realPull<150)bad('DIR la atracción real ofrece elegir la dirección',{realPull:cnt.realPull});
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['La geometría de la plantilla girada 90° (1088-1091) se modela como el semiplano de ±90° respecto a la línea recta por los centros en pasos de 15°; para atraer, el texto coloca el punto de articulación en el lado opuesto del objeto hacia el que se mueve (1089) y el motor usa el mismo semiplano hacia el origen (duda para una persona).','Los empujones de capacidades (empujar/atraer fijados en la capacidad: push_own, Escudo, etc.) y el Resguardo (Take Cover) siguen sin elección de ángulo libre (COVER ofrece 8 direcciones); sólo el Desplazamiento del árbol de ataque ofrece la dirección.','Sólo terreno vacío con otros personajes en el modelo directo; el terreno ya lo vigila el oráculo 79.']}));
