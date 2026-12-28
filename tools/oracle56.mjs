// ORÁCULO 56 (independiente): línea de visión «desde cualquier parte de la peana» (reglamento p.37; frases 1380-1383).
// No reutiliza hasLOS: busca con una malla MUCHO más densa (360 puntos de perímetro + 12 interiores por peana) un segmento libre entre las dos peanas (obstáculos rectangulares
// obstruidos más altos que el observador, observador y objetivo a nivel 0) con holgura mínima de 0,05 mm a todo obstáculo. Violación: el oráculo halla un segmento libre
// con holgura y el motor dice «sin LOS». Escenas sesgadas a casos frontera: esquinas de edificios colocadas sobre la tangente común de las dos peanas.
import {hasLOS,rangeMM} from '../ui/engine/geometry.js';
const N=+process.env.N||1500;let s=+process.env.SEED||7;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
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
const TOP=rangeMM(2)*3;let ok=0,viol=[],libres=0,bloqueadas=0,frontera=0;
for(let k=0;k<N;k++){
 const a={x:100+rnd()*600,y:100+rnd()*600,z:0,r:20},ang=rnd()*6.283,d=120+rnd()*300;
 const b={x:a.x+d*Math.cos(ang),y:a.y+d*Math.sin(ang),z:0,r:20};
 const T=[],n=1+Math.floor(rnd()*3);
 for(let i=0;i<n;i++){const u=.25+rnd()*.5,mx=a.x+(b.x-a.x)*u,my=a.y+(b.y-a.y)*u;const off=(rnd()<.6?(rnd()<.5?1:-1)*(20+rnd()*6):(rnd()-.5)*60); // 60 %: esquina rozando el borde de la tangente común
  const w=30+rnd()*120,h=30+rnd()*120,nx=-Math.sin(ang),ny=Math.cos(ang);
  const cx=mx+nx*off,cy=my+ny*off;const rot=rnd()<.5; T.push({shape:'rect',x:cx-(rot?w:0),y:cy-(rot?h:0),w,h,top:TOP,obstructed:true,impassable:true});}
 if(T.some(t=>(a.x>=t.x-20&&a.x<=t.x+t.w+20&&a.y>=t.y-20&&a.y<=t.y+t.h+20)||(b.x>=t.x-20&&b.x<=t.x+t.w+20&&b.y>=t.y-20&&b.y<=t.y+t.h+20)))continue;
 ok++;const eng=hasLOS(a,b,T);
 const PA=pts(a,360),PB=pts(b,360);let libre=false;
 outer:for(const p of PA)for(const q of PB){let f=true;for(const t of T)if(dSegRect(p,q,t)<0.05){f=false;break;}if(f){libre=true;break outer;}}
 if(libre)libres++;else bloqueadas++;
 if(libre&&!eng){viol.push({k,a,b,T});if(process.env.DBG){const PA2=pts(a,360),PB2=pts(b,360);o2:for(const p of PA2)for(const q of PB2){if(T.every(t=>dSegRect(p,q,t)>=0.05)){const e2=hasLOS({x:p.x,y:p.y,z:0,r:0.0001},{x:q.x,y:q.y,z:0,r:0.0001},T);console.log('SEG',JSON.stringify([p,q]),'motor punto-punto:',e2);break o2;}}}}
 if(eng&&!libre)frontera++; // motor ve por una línea sin holgura 0,05 (roza): no es violación
 if(k%300===0)console.error('…',k);
}
console.log(JSON.stringify({escenas:ok,oraculoLibre:libres,oraculoBloqueada:bloqueadas,motorVeSinHolgura:frontera,violaciones:viol.length,primera:viol[0]||null},null,1));
process.exit(viol.length?1:0);
