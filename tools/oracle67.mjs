// ORÁCULO 67 (independiente): línea de visión CON NIVELES DE ALTURA (frases 1349-1357, 1381-1383, 1372).
// 1381: la línea puede pasar a través de personajes, terreno despejado, terreno obstruido con el que el personaje esté SOLAPADO y terreno obstruido de nivel igual o inferior al del personaje.
// 1382: no puede pasar por terreno obstruido de nivel SUPERIOR (diferencia vertical > Alcance 2 = 76,2 mm) al del personaje. 1383: si el objeto está encima de una parte de terreno, la línea pasa por todas las partes de nivel igual o inferior al del objeto.
// Observador y objetivo con alturas z aleatorias; muros rectangulares obstruidos con altura `top` aleatoria. Se evitan los casos de diferencia EXACTA de 76,2 mm (el libro calla: duda registrada) y de tangencia con la peana (±0,3 mm).
// Esperado sin código del motor: se descartan los obstáculos que, por el texto, la línea puede atravesar y se busca un segmento libre (360+12 puntos por peana, holgura 0,05 mm). Violación A: segmento libre y el motor dice «sin LOS»; B: el motor ve y todo segmento corta un obstáculo que el texto no deja atravesar.
import {hasLOS,rangeMM} from '../ui/engine/geometry.js';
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
const N=+process.env.N||3000;let s=+process.env.SEED||67;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
const G2=rangeMM(2),ZS=[0,0,30,60,90,120,200,260];
const best=(a,b,T)=>{let m=0;const PA=pts(a,360),PB=pts(b,360);for(const p of PA)for(const q of PB){let c=1e9;for(const t of T)c=Math.min(c,dSegRect(p,q,t));if(c>m){m=c;if(m>=.05)return m;}}return m;};
const dRect=(o,t)=>{const cx=Math.max(t.x,Math.min(o.x,t.x+t.w)),cy=Math.max(t.y,Math.min(o.y,t.y+t.h));return Math.hypot(o.x-cx,o.y-cy);};
const V=[],cnt={escenas:0,bloqueaPorNivel:0,pasaPorNivel:0,solapado:0,libre:0,tapada:0,frontera:0};
for(let k=0;k<N;k++){
 const a={x:100+rnd()*600,y:100+rnd()*600,z:ZS[Math.floor(rnd()*ZS.length)],r:20},ang=rnd()*6.283,d=100+rnd()*260;
 const b={x:a.x+d*Math.cos(ang),y:a.y+d*Math.sin(ang),z:ZS[Math.floor(rnd()*ZS.length)],r:20};
 const T=[],n=1+Math.floor(rnd()*3);
 for(let i=0;i<n;i++){const u=.2+rnd()*.6,mx=a.x+(b.x-a.x)*u,my=a.y+(b.y-a.y)*u,off=(rnd()-.5)*30,nx=-Math.sin(ang),ny=Math.cos(ang),ver=rnd()<.5,w=ver?6+rnd()*8:60+rnd()*60,h=ver?60+rnd()*60:6+rnd()*8;
  T.push({shape:'rect',x:mx+nx*off-w/2,y:my+ny*off-h/2,w,h,top:[20,80,140,200,260,320][Math.floor(rnd()*6)]+rnd()*10,obstructed:true,impassable:true});}
 // el objetivo no puede quedar solapado con muros (se quiere probar «encima de terreno» sólo por su z); el observador sí puede (caso «solapado»)
 if(T.some(t=>dRect(b,t)<b.r+.3))continue;
 let skip=false;for(const t of T){const dd=dRect(a,t);if(Math.abs(dd-a.r)<.3)skip=true;if(Math.abs((t.top-a.z)-G2)<.5||Math.abs((t.top-b.z)-G2)<.5)skip=true;}
 if(skip)continue;
 cnt.escenas++;
 // texto: obstáculos que la línea NO puede atravesar
 const bloquea=T.filter(t=>{const solap=dRect(a,t)<a.r;const sup=(t.top-a.z)>G2;const objetoEncima=(t.top-b.z)<=G2&&b.z>0&&false;const bPasa=(t.top-b.z)<=G2&&b.z>=t.top-G2;return sup&&!solap&&!bPasa;});
 for(const t of T){if(dRect(a,t)<a.r){cnt.solapado++;}if((t.top-a.z)>G2&&(t.top-b.z)<=G2)cnt.pasaPorNivel++;if((t.top-a.z)>G2)cnt.bloqueaPorNivel++;}
 const motor=hasLOS(a,b,T),bst=best(a,b,bloquea);
 if(bst>=.05){cnt.libre++;if(!motor)V.push({k,motivo:'A: segmento libre y el motor dice sin LOS',a,b,T:T.map(t=>({x:t.x,y:t.y,w:t.w,h:t.h,top:t.top}))});}
 else if(bst===0){cnt.tapada++;if(motor)V.push({k,motivo:'B: el motor ve a través de un obstáculo de nivel superior',a,b,T:T.map(t=>({x:t.x,y:t.y,w:t.w,h:t.h,top:t.top}))});}
 else cnt.frontera++;
}
console.log(JSON.stringify({cnt,violaciones:V.length,primera:V[0]||null},null,1));process.exit(V.length?1:0);
