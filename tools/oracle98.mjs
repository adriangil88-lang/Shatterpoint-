// ORÁCULO 98 (independiente): clúster MOV-TIPOS (frases 1000-1002, 1004-1006, 1008-1009, 1011-1012) sobre las OFERTAS reales de la acción de Movimiento. Modelo propio desde el texto:
//  M1 (1000, 1008, 1004, 1011): avanzar usa la plantilla de avance (150 mm) y correr/trepar/saltar la de carrera (84,1 mm); el centro se desplaza como máximo plantilla + 2 radios.
//  M2 (1001, 1009): avanzar y correr deben terminar a un nivel igual o inferior al inicial; trepar y saltar pueden terminar a cualquier nivel (1005, 1012).
//  M3 (1005, 1012): trepar y saltar pueden solaparse con terreno infranqueable en cualquier nivel; avanzar y correr no atraviesan un infranqueable más alto.
//  M4 (1002, 1006): Trabado con una unidad no herida: avanzar se convierte en correr y no se puede trepar.
//  M5 (947): la acción de Movimiento ofrece sólo avanzar, correr y trepar.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,adv:0,run:0,climb:0,sube:0,baja:0,muro:0,muroCruza:0,eng:0,engHerida:0,otros:0,exc:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20269898;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXC=/jump|climb|engaged_advance|dash_to_advance|dash_adv_if_focus|Scale|redeploy|move_all|focus_dash|reposition/;
const pool=Object.keys(D).filter(n=>D[n].chars===1&&!EXC.test(JSON.stringify(D[n].abilityImpl||[])));cnt.exc=Object.keys(D).length-pool.length;cnt.pool=pool.length;
const ADV=150,RUN=84.1,G2=76.2;
const inRect=(p,t)=>p.x>=t.x&&p.x<=t.x+t.w&&p.y>=t.y&&p.y<=t.y+t.h;
const crossWall=(a,b,t)=>{ // segmento a-b atraviesa el rectángulo t (muestreo fino)
 for(let i=0;i<=200;i++){const p={x:a.x+(b.x-a.x)*i/200,y:a.y+(b.y-a.y)*i/200};if(inRect(p,t))return true;}return false;};
for(let i=0;i<900;i++){
 const n=pick(pool),base=+D[n].base||40,r=base/2;
 const mode=i%5;                                   // 0 llano, 1 plataforma (subir), 2 empieza en plataforma (bajar), 3 muro infranqueable, 4 Trabado
 const plat={shape:'rect',x:330,y:270,w:70,h:70,top:150};
 const wall={shape:'rect',x:345,y:200,w:12,h:200,top:2000,impassable:true};
 const terrain=mode===1?[plat]:mode===2?[plat]:mode===3?[wall]:[];
 const sx=mode===2?360:300,sy=mode===2?300:300;
 const eng=mode===4,wound=eng&&i%10===4;
 const g=mkg({seed:1+i,a:[[n,[{x:sx,y:sy}]]],b:[['B2 Battle Droids',[{x:eng?sx+base/2+20+6:700,y:eng?sy:800}]]],force:5,terrain});
 g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 if(legalActions(g).some(x=>x.type==='TACTIC'))continue;
 if(wound){const U1=g.players[1].units['B2 Battle Droids'];U1.wounded=true;}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='MOVE'))continue;
 apply(g,{type:'ACTION',action:'MOVE'});cnt.esc++;
 const c=Object.values(g.chars).find(c=>c.owner===0);if(mode===2)c.z=plat.top;const z0=c.z||0;
 const ms=legalActions(g).filter(x=>x.type==='MOVE_CHAR');const ks=[...new Set(ms.map(x=>x.kind))];
 if(ks.some(k=>!['advance','run','climb'].includes(k)))bad('M5 la acción de Movimiento ofrece sólo avanzar, correr y trepar',{n,ks});
 if(eng){cnt.eng++;if(wound){cnt.engHerida++;}
  if(!wound){if(ks.includes('advance'))bad('M4 Trabado con unidad no herida: avanzar se convierte en correr',{n,ks});if(ks.includes('climb'))bad('M4 Trabado con unidad no herida no puede trepar',{n,ks});if(!ks.includes('run'))bad('M4 Trabado puede correr',{n,ks});}
  else{ if(!ks.includes('advance'))bad('M4 si la unidad enemiga está herida no hay Trabado: se puede avanzar',{n,ks}); }
  continue;}
 for(const m of ms){const d=Math.hypot(m.dest.x-c.x,m.dest.y-c.y);const k=m.kind;cnt[k==='advance'?'adv':k]++;
  const reach=(k==='advance'?ADV:RUN)+2*r;if(d>reach+1e-6)bad('M1 plantilla: advance 150 / carrera 84,1 más dos radios',{n,k,d,reach});
  const zd=terrain.filter(t=>inRect(m.dest,t)).reduce((a,t)=>Math.max(a,t.top),0);
  if((k==='advance'||k==='run')&&zd>z0+G2+1e-6)bad('M2 avanzar y correr no terminan a un nivel superior',{n,k,z0,zd});
  if(k==='climb'&&zd>z0+G2)cnt.sube++;
  if(zd<z0)cnt.baja++;
  if(mode===3){cnt.muro++;const cr=crossWall({x:c.x,y:c.y},m.dest,wall);if(cr&&(k==='advance'||k==='run'))bad('M3 avanzar y correr no atraviesan un infranqueable más alto',{n,k,dest:m.dest});if(cr&&k==='climb')cnt.muroCruza++;
   if(inRect(m.dest,wall))bad('M3 no se termina sobre terreno infranqueable',{n,k,dest:m.dest});}
 }
 // 1005/1012: en el modo plataforma, trepar ofrece destinos sobre ella y avanzar/correr no
 if(mode===1){const up=ms.filter(m=>inRect(m.dest,plat));if(up.some(m=>m.kind!=='climb'))bad('M2 sólo trepar puede terminar en la plataforma',{n,k:up.map(m=>m.kind)});if(!up.some(m=>m.kind==='climb')&&ks.includes('climb'))bad('M2 trepar puede terminar en cualquier nivel',{n});}
 if(mode===3&&ks.includes('climb')&&!ms.some(m=>m.kind==='climb'&&crossWall({x:c.x,y:c.y},m.dest,wall)))bad('M3 trepar puede atravesar un infranqueable',{n});
}
console.log(JSON.stringify({cnt,violaciones:V.length}));console.log(JSON.stringify({violaciones:V.length,detalle:V.slice(0,10)}).slice(0,2500));
