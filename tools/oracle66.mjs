// ORÁCULO 66 (independiente): «Enzarzado» CON TERRENO (frase 1119: dentro de Alcance 2, mismo nivel y dentro de la línea de visión) en las habilidades de elección de enemigo Enzarzado (Shin Hati, Deathtrooper Specialist) y en el contacto real del motor.
// Cierra el límite «sin terreno» de los oráculos 58-65. Esperado calculado sin código del motor: hueco ≤ 76,2 mm, y existe un segmento libre (360+12 puntos por peana) con holgura 0,05 mm a todo obstáculo rectangular obstruido.
// Violación A: el oráculo halla segmento libre con holgura y el motor no ofrece al enemigo. Violación B: el motor ofrece a un enemigo cuyas dos peanas tienen TODOS los segmentos cortando un obstáculo (mejor holgura = 0).
import fs from 'fs';
import {mkg,act,legalActions,apply} from './rt.mjs';
import {rangeMM} from '../ui/engine/geometry.js';
const dSegRect=(p,q,t)=>{ // distancia mínima de un segmento a un rectángulo: 0 si se cortan; si no, mínimo entre extremos↔rect y esquinas/lados↔segmento
 const ptSeg=(x,y,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,L2=dx*dx+dy*dy;let u=L2?((x-a.x)*dx+(y-a.y)*dy)/L2:0;u=Math.max(0,Math.min(1,u));return Math.hypot(x-a.x-u*dx,y-a.y-u*dy);};
 const C=[{x:t.x,y:t.y},{x:t.x+t.w,y:t.y},{x:t.x+t.w,y:t.y+t.h},{x:t.x,y:t.y+t.h}];
 const inside=(x,y)=>x>=t.x&&x<=t.x+t.w&&y>=t.y&&y<=t.y+t.h;
 if(inside(p.x,p.y)||inside(q.x,q.y))return 0;
 const cr=(a,b,c,d)=>{const o=(u,v,w)=>(v.x-u.x)*(w.y-u.y)-(v.y-u.y)*(w.x-u.x);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0;};
 for(let i=0;i<4;i++)if(cr(p,q,C[i],C[(i+1)%4]))return 0;
 let m=1e9;for(const c of C)m=Math.min(m,ptSeg(c.x,c.y,p,q));
 const ds=(pt)=>{const cx=Math.max(t.x,Math.min(pt.x,t.x+t.w)),cy=Math.max(t.y,Math.min(pt.y,t.y+t.h));return Math.hypot(pt.x-cx,pt.y-cy);};
 return Math.min(m,ds(p),ds(q));};
const pts=(o,n)=>{const r=[{x:o.x,y:o.y}];for(let i=0;i<n;i++)r.push({x:o.x+o.r*Math.cos(2*Math.PI*i/n),y:o.y+o.r*Math.sin(2*Math.PI*i/n)});for(let i=0;i<12;i++){const a=i*2.4,rr=o.r*Math.sqrt((i+.5)/12);r.push({x:o.x+rr*Math.cos(a),y:o.y+rr*Math.sin(a)});}return r;};
const G2=76.2,TOP=rangeMM(2)*3;
const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r);
let s=+process.env.SEED||41;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
const best=(a,b,T)=>{let m=0;const PA=pts(a,360),PB=pts(b,360);for(const p of PA)for(const q of PB){let c=1e9;for(const t of T)c=Math.min(c,dSegRect(p,q,t));if(c>m){m=c;if(m>=.05)return m;}}return m;};
const ABS=[];const D=JSON.parse(fs.readFileSync(new URL('../ui/data/game_data.json',import.meta.url)));
for(const n of Object.keys(D))for(const ab of D[n].abilityImpl||[])for(const o of (ab.impl&&ab.impl.ops)||[])if(o.op==='choose_engaged_foe'&&o.any_unit)ABS.push({n,id:ab.id});
const V=[],cnt={escenas:0,conBloqueo:0,ofrecido:0,frontera:0};
for(const A of ABS){let reached=0;
 for(let it=0;it<1500&&reached<60;it++){
  const me={x:300+rnd()*200,y:300+rnd()*200},a=rnd()*6.283,d=80+rnd()*34;
  const f0={x:me.x+d*Math.cos(a),y:me.y+d*Math.sin(a)},f1={x:me.x+(80+rnd()*34)*Math.cos(a+2.1),y:me.y+(80+rnd()*34)*Math.sin(a+2.1)},f2={x:me.x+(80+rnd()*34)*Math.cos(a+4.2),y:me.y+(80+rnd()*34)*Math.sin(a+4.2)};
  const nc=D[A.n].chars||1;if(nc>1){cnt.multi=(cnt.multi||0)+1;continue;}
  const T=[];const nb=1+Math.floor(rnd()*3);
  for(let i=0;i<nb;i++){const tgt=[f0,f1,f2][Math.floor(rnd()*3)],u=.5+rnd()*.12,mx=me.x+(tgt.x-me.x)*u,my=me.y+(tgt.y-me.y)*u,off=(rnd()<.2?(rnd()<.5?1:-1)*(18+rnd()*8):(rnd()-.5)*8);
   const nx=-Math.sin(a),ny=Math.cos(a),ver=rnd()<.5,w=ver?6+rnd()*6:70+rnd()*40,h=ver?70+rnd()*40:6+rnd()*6;T.push({shape:'rect',x:mx+nx*off-w/2,y:my+ny*off-h/2,w,h,top:TOP,obstructed:true,impassable:true});}
  const R=20;if(T.some(t=>[me,f0,f1,f2].some(p=>p.x>=t.x-R&&p.x<=t.x+t.w+R&&p.y>=t.y-R&&p.y<=t.y+t.h+R))){cnt.solapa=(cnt.solapa||0)+1;continue;}
  try{const g=mkg({seed:it+1,a:[[A.n,[me],{role:'Supporting'}]],b:[['B1 Battle Droids',[f0,f1,f2]]],terrain:T,force:9});
   act(g,'REVEAL');act(g,'ACTIVATE');let w=0,got=null,la;
   while(w++<60){la=legalActions(g);const sub=g.pending&&g.pending.sub;
    if(sub&&sub.action==='TACTIC_CHOOSE'&&sub.options&&sub.options.every(o=>o.kind==='char'&&g.chars[o.id].owner===1)){got=new Set(sub.options.map(o=>o.id));break;}
    const u=la.find(x=>x.id===A.id&&(x.type==='TACTIC'||x.type==='USE_ABILITY'));
    const t=u||la.find(x=>x.type==='SKIP_CHAR')||la.find(x=>x.type==='TACTIC_CHOOSE')||la.find(x=>x.type==='TACTIC')||la[0];if(!t)break;apply(g,t);}
   const m=Object.values(g.chars).find(c=>c.owner===0),fo=Object.values(g.chars).filter(c=>c.owner===1&&gap(m,c)<=G2+1e-9&&gap(m,c)>0||c.owner===1&&gap(m,c)===0);
   const near=fo.filter(c=>gap(m,c)<=G2+1e-9);
   if(near.length<2){cnt.cerca=(cnt.cerca||0)+1;continue;}
   cnt.escenas++;reached++;
   const exp=new Set();let front=false;
   for(const c of near){const b=best(m,c,T);if(b>=.05)exp.add(c.id);else if(b>0)front=true;}
   if(exp.size<2&&!got){cnt.sinOpciones=(cnt.sinOpciones||0)+1;if(exp.size===0)cnt.ningunoLibre=(cnt.ningunoLibre||0)+1;continue;} // con 0 o 1 candidato el motor no ofrece elección
   const gotS=got||new Set();
   for(const id of exp)if(!gotS.has(id))V.push({A:A.n,motivo:'A: falta enemigo con línea libre',id,T});
   for(const id of gotS){const c=g.chars[id];if(!exp.has(id)){const b=best(m,c,T);if(b===0)V.push({A:A.n,motivo:'B: ofrece un enemigo tras un obstáculo',id,T});else cnt.frontera++;}}
   cnt.ofrecido+=gotS.size;if(exp.size<near.length)cnt.conBloqueo++;
  }catch(e){cnt.err=(cnt.err||0)+1;cnt.e1=cnt.e1||String(e).slice(0,90);}}}
console.log(JSON.stringify({habilidades:ABS.length,cnt,violaciones:V.length,ejemplo:V.slice(0,2)},null,1));process.exit(V.length||!cnt.escenas?1:0);
