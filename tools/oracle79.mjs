// ORÁCULO 79 (independiente): clúster MOV-EMPUJAR (frases 1014-1019, 1079-1083, 1087-1091 en lo que afecta a la posición final).
// Modelo propio: el objeto se mueve en línea recta alejándose (1081)/acercándose al origen, TODA la longitud de la plantilla de Alcance (1015, 1080), y se detiene en la última posición válida antes de:
//  - salir del campo; - tocar la peana de otro personaje (1082); - tocar una parte de terreno de nivel igual o superior (infranqueable o más alta) que no sea sobre la que empezó (1016, 1082-1083);
//  - si empezó encima de una parte de terreno, quedar parcialmente fuera de ella (solapando campo o terreno de nivel inferior) (1017-1018); tocar partes de su propio elemento a su mismo nivel no detiene (1019).
// Los personajes derrotados no cuentan. Longitudes de plantilla: Alcance 1-5 = 25,4/76,2/152,4/203,2/254 mm (no están en el texto: dudas ya listadas).
import {pushChar} from '/home/claude/work/ui/engine/push.js';
const V=[],cnt={escenas:0,total:0,paradaPeana:0,paradaMuro:0,paradaCampo:0,paradaBorde:0,paradaPorTerrenoAlto:0,pasaBajo:0};
const RANGE={1:25.4,2:76.2,3:152.4,4:203.2,5:254},G2=76.2,F=900;
let s=20261228;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
// geometría propia
const cr=(c,r,R)=>{const dx=Math.max(R.x-c.x,0,c.x-(R.x+R.w)),dy=Math.max(R.y-c.y,0,c.y-(R.y+R.h));return Math.hypot(dx,dy)<r-1e-9;};  // círculo solapa rectángulo (contacto = solape)
const inside=(c,r,R)=>c.x-r>=R.x-1e-9&&c.x+r<=R.x+R.w+1e-9&&c.y-r>=R.y-1e-9&&c.y+r<=R.y+R.h+1e-9; // círculo totalmente dentro
const touchR=(c,r,R)=>{const dx=Math.max(R.x-c.x,0,c.x-(R.x+R.w)),dy=Math.max(R.y-c.y,0,c.y-(R.y+R.h));return Math.hypot(dx,dy)<=r+1e-9;};
function expected(sc){const {ch,origin,n,mode,others,terrain}=sc;let dx=ch.x-origin.x,dy=ch.y-origin.y;const m=Math.hypot(dx,dy);dx/=m;dy/=m;if(mode==='toward'){dx=-dx;dy=-dy;}
 const L=RANGE[n],r=ch.r;const startOn=terrain.filter(t=>cr({x:ch.x,y:ch.y},r,t)||touchR({x:ch.x,y:ch.y},r,t)&&inside(ch,r,t)); // partes sobre las que empieza (se ignoran, 1083)
 const platform=terrain.find(t=>!t.impassable&&t.top>0&&inside(ch,r,t)&&Math.abs(t.top-ch.z)<=G2+1e-9);
 let last={x:ch.x,y:ch.y},why='longitud';
 for(let d=0.25;d<=L+1e-9;d+=0.25){const p={x:ch.x+dx*d,y:ch.y+dy*d};
  if(p.x-r<-1e-9||p.y-r<-1e-9||p.x+r>F+1e-9||p.y+r>F+1e-9){why='campo';break;}
  if(others.some(o=>o.z>=ch.z-G2-1e-9&&Math.hypot(o.x-p.x,o.y-p.y)<o.r+r-1e-9)){why='peana';break;} // 512/1016: personajes de igual o mayor nivel detienen; los más bajos se sobrevuelan
  let bl=false;for(const t of terrain){if(startOn.includes(t))continue;if(t.top<ch.z-G2-1e-9)continue;if((t.impassable||t.top>ch.z+G2+1e-9)&&cr(p,r,t)){bl=true;break;}}
  if(bl){why='terreno';break;}
  last=p;}
 // 1017-1018 (literal): sólo si el movimiento va a TERMINAR solapando parcialmente terreno/campo de nivel inferior, retrocede a la última posición sin solape parcial
 if(platform){const E=last;const fullyOut=!cr(E,r-0.5,platform); // tolerancia 0,5 mm en los empates numéricos
  if(!inside(E,r-0.5,platform)&&!fullyOut){const len=Math.hypot(E.x-ch.x,E.y-ch.y);let ok={x:ch.x,y:ch.y};for(let d=len;d>=0;d-=0.25){const p={x:ch.x+(E.x-ch.x)*d/(len||1),y:ch.y+(E.y-ch.y)*d/(len||1)};if(inside(p,r,platform)){ok=p;break;}}last=ok;why='borde';}
  else if(fullyOut)why='cae';}
 // 1082/1045: no se puede terminar solapando la peana de un personaje más bajo: retrocede a la última posición sin solape
 {const low=others.filter(o=>o.z<ch.z-G2-1e-9);const hit=p=>low.some(o=>Math.hypot(o.x-p.x,o.y-p.y)<o.r+r-1e-9);
  if(hit(last)){const E=last,len=Math.hypot(E.x-ch.x,E.y-ch.y);let ok={x:ch.x,y:ch.y};for(let d=len;d>=0;d-=0.25){const p={x:ch.x+(E.x-ch.x)*d/(len||1),y:ch.y+(E.y-ch.y)*d/(len||1)};if(!hit(p)&&(!platform||!(!inside(p,r-0.5,platform)&&cr(p,r-0.5,platform)))){ok=p;break;}}last=ok;why='bajo';}}
 return{last,why};}
function scene(){const r=pick([20,25,40]);const terrain=[];const onPlat=rnd()<0.35;let ch;
 if(onPlat){const top=pick([100,200]);const pl={shape:'rect',x:200+rnd()*300,y:200+rnd()*300,w:pick([90,140,220]),h:pick([90,140,220]),top,impassable:false,obstructed:false};terrain.push(pl);
  ch={id:'c',x:pl.x+r+rnd()*(pl.w-2*r),y:pl.y+r+rnd()*(pl.h-2*r),z:top,r,owner:0};}
 else{const nearEdge=rnd()<0.2;ch={id:'c',x:nearEdge?pick([30,60,860,840]):150+rnd()*600,y:nearEdge?150+rnd()*600:150+rnd()*600,z:0,r,owner:0};}
 const origin={x:ch.x+(rnd()-0.5)*160,y:ch.y+(rnd()-0.5)*160};if(Math.hypot(origin.x-ch.x,origin.y-ch.y)<10)origin.x+=40;
 const others=[];for(let i=0;i<pick([0,1,2]);i++){const a=rnd()*6.283,d=30+rnd()*220;{const o={id:'o'+i,x:ch.x+Math.cos(a)*d,y:ch.y+Math.sin(a)*d,z:0,r:pick([20,25,40]),owner:1};const pl=terrain.find(t=>!t.impassable&&inside(o,o.r,t));if(pl)o.z=pl.top;others.push(o);}}
 if(!onPlat&&rnd()<0.6){const a=rnd()*6.283,d=40+rnd()*200;const w=pick([15,40,90]),h=pick([15,60,90]);const top=pick([25,60,120,250]);const imp0=rnd()<0.7||top<=G2;
  terrain.push({shape:'rect',x:ch.x+Math.cos(a)*d-w/2,y:ch.y+Math.sin(a)*d-h/2,w,h,top,impassable:imp0,obstructed:false});}
 if(!onPlat&&rnd()<0.25){const a=rnd()*6.283,d=60+rnd()*200;terrain.push({shape:'rect',x:ch.x+Math.cos(a)*d-40,y:ch.y+Math.sin(a)*d-40,w:80,h:80,top:pick([150,200]),impassable:false,obstructed:false});}
 return{ch,origin,n:1+Math.floor(rnd()*5),mode:rnd()<0.5?'away':'toward',others,terrain};}
for(let i=0;i<5000;i++){const sc=scene();
 // descarta escenas que ya empiezan solapadas (no ocurren en partida)
 if(sc.others.some(o=>Math.hypot(o.x-sc.ch.x,o.y-sc.ch.y)<o.r+sc.ch.r))continue;
 if(sc.terrain.some(t=>(t.impassable||t.top>G2)&&!(inside(sc.ch,sc.ch.r,t))&&cr(sc.ch,sc.ch.r,t)))continue;
 if(sc.terrain.some(t=>cr(sc.ch,sc.ch.r,t)&&!inside(sc.ch,sc.ch.r,t)))continue; // no se empieza solapando parcialmente una parte de terreno
 const exp=expected(sc);
 const chars={};chars[sc.ch.id]={...sc.ch};for(const o of sc.others)chars[o.id]={...o};
 const g={chars,terrain:sc.terrain.map(t=>({...t})),players:[{units:{}},{units:{}}]};
 let got;try{got=pushChar(g,chars[sc.ch.id],sc.origin,sc.n,sc.mode);}catch(e){V.push({p:'excepción',m:String(e).slice(0,80)});continue;}
 const c=chars[sc.ch.id];cnt.escenas++;cnt['parada'+({peana:'Peana',terreno:'Muro',campo:'Campo',borde:'Borde',longitud:'Long'}[exp.why]||'')]=(cnt['parada'+({peana:'Peana',terreno:'Muro',campo:'Campo',borde:'Borde',longitud:'Long'}[exp.why]||'')]||0)+1;
 const dist=Math.hypot(c.x-exp.last.x,c.y-exp.last.y);
 if(dist>1.6)V.push({p:'posición final',n:sc.n,mode:sc.mode,why:exp.why,esperado:[+exp.last.x.toFixed(1),+exp.last.y.toFixed(1)],motor:[+c.x.toFixed(1),+c.y.toFixed(1)],dist:+dist.toFixed(1),z:sc.ch.z,terreno:sc.terrain.length,otros:sc.others.length,sc:process.env.DBG?sc:undefined});}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,6)},null,1));process.exit(V.length?1:0);
