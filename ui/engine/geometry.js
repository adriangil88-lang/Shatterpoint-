// Geometría 2D (mm) + nivel de altura. ASUNCIÓN: el libro no da medidas físicas de plantillas; se parametrizan aquí.
// Medidas FÍSICAS oficiales (Atomic Mass Games), en mm. Fuente: modelos de las herramientas del mod (Range 2=3", 3=6", 4=8", 5=10"; Dash=3,31"),
// confirmadas por mediciones publicadas (Range 2/3/4/5 = 76/152/203/254 mm; Dash 85 mm; Advance 150 mm). Alcance 1 = grosor de la plantilla (1").
export const CFG={field:900,RU:25.4,RANGE:{1:25.4,2:76.2,3:152.4,4:203.2,5:254},advance:150,run:84.1,baseDefault:40,levelDiff:2};
export const rangeMM=n=>CFG.RANGE[n]!==undefined?CFG.RANGE[n]:(n<=0?0:n*50.8);   // n>5 (p. ej. «cualquier alcance» 99/999): efectivamente ilimitado
// Un personaje que usa una plantilla de movimiento termina con la peana en contacto con la plantilla: desplazamiento máx. del centro = radio + longitud + radio.
export const moveReach=(ch,kind)=>(kind==='advance'||(kind==='jump'&&ch.jumpAdv)?CFG.advance:CFG.run)+2*ch.r;
export const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r);   // distancia entre peanas (borde a borde)
// regla 271: «los jugadores pueden medir distancias en cualquier momento» → alcance mínimo N (1-5) que cubre la distancia entre peanas; null si supera 5
export const rangeBand=(a,b)=>{const d=gap(a,b);for(let n=1;n<=5;n++)if(d<=rangeMM(n)+1e-9)return n;return null;};
export const inRange=(a,b,n)=>gap(a,b)<=rangeMM(n)+1e-9;
// Nivel de altura (§24): mismo nivel si la diferencia vertical ≤ alcance 2.
export const sameLevel=(a,b)=>Math.abs(a.z-b.z)<=rangeMM(CFG.levelDiff)+1e-9;
// Polígono convexo (rectángulo orientado de los mapas del mod): t.pts=[{x,y}...] en sentido horario/antihorario.
const polyInside=(p,pts)=>{let s=0;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];const c=(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);if(c!==0){if(s===0)s=c>0?1:-1;else if((c>0?1:-1)!==s)return false;}}return true;};
const distPtSeg=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;let u=l?((p.x-a.x)*dx+(p.y-a.y)*dy)/l:0;u=Math.max(0,Math.min(1,u));return Math.hypot(p.x-a.x-u*dx,p.y-a.y-u*dy);};
const distPoly=(p,pts)=>polyInside(p,pts)?0:Math.min(...pts.map((a,i)=>distPtSeg(p,a,pts[(i+1)%pts.length])));
const segSeg=(a,b,c,d)=>{const o=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);const d1=o(c,d,a),d2=o(c,d,b),d3=o(a,b,c),d4=o(a,b,d);return((d1>0)!==(d2>0))&&((d3>0)!==(d4>0));};
const segHitsPoly=(p,q,pts)=>polyInside(p,pts)||polyInside(q,pts)||pts.some((a,i)=>segSeg(p,q,a,pts[(i+1)%pts.length]));
// Terreno: {shape:'rect'|'circle'|'poly', x,y,w,h | r, top (altura de la parte), obstructed:bool, impassable:bool}
function segHitsShape(p,q,t){
  if(t.shape==='poly')return segHitsPoly(p,q,t.pts);
  if(t.shape==='circle'){const dx=q.x-p.x,dy=q.y-p.y,fx=p.x-t.x,fy=p.y-t.y;const a=dx*dx+dy*dy,b=2*(fx*dx+fy*dy),c=fx*fx+fy*fy-t.r*t.r;
    let d=b*b-4*a*c;if(d<0||a===0)return c<=0;d=Math.sqrt(d);const t1=(-b-d)/(2*a),t2=(-b+d)/(2*a);return(t1<=1&&t2>=0);}
  // rect (slab)
  let t0=0,t1=1;const dx=q.x-p.x,dy=q.y-p.y;
  for(const [pp,dd,lo,hi] of [[p.x,dx,t.x,t.x+t.w],[p.y,dy,t.y,t.y+t.h]]){
    if(Math.abs(dd)<1e-12){if(pp<lo||pp>hi)return false;}
    else{let a=(lo-pp)/dd,b=(hi-pp)/dd;if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b);if(t0>t1)return false;}}
  return true;
}
export const inside=(p,t)=>t.shape==='poly'?polyInside(p,t.pts):t.shape==='circle'?Math.hypot(p.x-t.x,p.y-t.y)<=t.r:(p.x>=t.x&&p.x<=t.x+t.w&&p.y>=t.y&&p.y<=t.y+t.h);
const overlaps=(o,t,st)=>{const e=st?-1e-9:1e-9;if(t.shape==='poly')return distPoly(o,t.pts)<=o.r+e;if(t.shape==='circle')return Math.hypot(o.x-t.x,o.y-t.y)<=t.r+o.r+e;{const cx=Math.max(t.x,Math.min(o.x,t.x+t.w)),cy=Math.max(t.y,Math.min(o.y,t.y+t.h));return Math.hypot(o.x-cx,o.y-cy)<=o.r+e;}};  // peana circular vs rectángulo: distancia real al rectángulo (antes se usaba el cuadrado circunscrito: bloqueaba en las esquinas)
// Puntos de la peana para trazar líneas: centro + 8 puntos del perímetro (cualquier parte de la peana, §25)
const pts=o=>[{x:o.x,y:o.y},...Array.from({length:8},(_,i)=>({x:o.x+o.r*Math.cos(i*Math.PI/4),y:o.y+o.r*Math.sin(i*Math.PI/4)}))];
// Línea de visión (libro p.37): si el objeto está sobre una parte de terreno, la línea atraviesa todas las partes de igual o menor Elevación que el objeto.
// Línea de visión (§25): bloquea terreno obstruido de nivel superior al observador, salvo que el observador se solape con él.
export function hasLOS(a,b,terrain=[]){
  const blockers=terrain.filter(t=>t.obstructed&&t.top>a.z+rangeMM(CFG.levelDiff)&&!overlaps(a,t)&&!(b.z>=t.top-rangeMM(CFG.levelDiff)));
  // «cualquier parte de la peana» (§25): además del centro y 8 puntos del perímetro, los 2 puntos extremos perpendiculares a la línea de centros (las rectas tangentes paralelas)
  const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
  const ext=o=>[{x:o.x+nx*o.r,y:o.y+ny*o.r},{x:o.x-nx*o.r,y:o.y-ny*o.r}];
  const PA=[...pts(a),...ext(a)],PB=[...pts(b),...ext(b)];
  for(const p of PA)for(const q of PB)if(!blockers.some(t=>segHitsShape(p,q,t)))return true;
  if(!blockers.length)return false;
  // Segunda pasada (auditoría 40): «desde cualquier parte de la peana» (libro p.37): con el muestreo básico de 11 puntos se perdían líneas libres que pasan rozando una esquina de un edificio; se muestrea el perímetro de ambas peanas con 72 puntos
  const ring=o=>Array.from({length:72},(_,i)=>({x:o.x+o.r*Math.cos(i*Math.PI/36),y:o.y+o.r*Math.sin(i*Math.PI/36)}));
  const RA=ring(a),RB=ring(b);
  for(const p of RA)for(const q of RB)if(!blockers.some(t=>segHitsShape(p,q,t)))return true;
  // Tercera pasada (auditoría 56, oráculo 56): con 72 puntos se perdía alguna línea libre rozando una esquina (el punto libre de una peana caía entre dos muestras de 5°). Solo se llega aquí si hay terreno obstruido y las dos pasadas anteriores fallan: se refina a 360 puntos por peana, caché por escena.
  const key=[a.x,a.y,a.r,b.x,b.y,b.r,blockers.map(t=>JSON.stringify([t.shape,t.x,t.y,t.w,t.h,t.r,t.top,t.pts])).join(';')].map(v=>typeof v==='number'?Math.round(v*100):v).join('|');
  if(LOSCACHE.has(key))return LOSCACHE.get(key);
  const fine=o=>Array.from({length:360},(_,i)=>({x:o.x+o.r*Math.cos(i*Math.PI/180),y:o.y+o.r*Math.sin(i*Math.PI/180)}));
  const FA=fine(a),FB=fine(b);let res=false;
  outer:for(const p of FA)for(const q of FB)if(!blockers.some(t=>segHitsShape(p,q,t))){res=true;break outer;}
  if(LOSCACHE.size>4000)LOSCACHE.clear();LOSCACHE.set(key,res);return res;
}
const LOSCACHE=new Map();
// Trabado (§16 Trabarse): enemigo a alcance 2, mismo nivel y con LOS.
export const engagedWith=(a,b,terrain)=>inRange(a,b,2)&&sameLevel(a,b)&&hasLOS(a,b,terrain);
// Cobertura [1] (§25): defensor a alcance 1 de terreno de nivel ≥ atacante y línea atacante→defensor atraviesa esa parte.
export function coverFromTerrain(att,def,terrain=[]){
  for(const t of terrain){
    if(t.top<att.z-rangeMM(CFG.levelDiff)-1e-9)continue; // «mismo o mayor Elevación que el atacante» (libro p.37): mismo nivel = diferencia ≤ Alcance 2
    const near=t.shape==='poly'?distPoly(def,t.pts)-def.r<=rangeMM(1):t.shape==='circle'?Math.hypot(def.x-t.x,def.y-t.y)-t.r-def.r<=rangeMM(1):
      (()=>{const cx=Math.max(t.x,Math.min(def.x,t.x+t.w)),cy=Math.max(t.y,Math.min(def.y,t.y+t.h));return Math.hypot(def.x-cx,def.y-cy)-def.r<=rangeMM(1);})();
    if(!near)continue;
    if(pts(att).some(p=>pts(def).some(q=>segHitsShape(p,q,t))))return 1;
  }
  return 0;
}
export const overlapsT=overlaps;
// Base completamente dentro de una parte de terreno (reglamento p.25: «no cabe / no mantiene el equilibrio» → no puede terminar parcialmente solapada)
const polyEdge=(p,pts)=>Math.min(...pts.map((a,i)=>distPtSeg(p,a,pts[(i+1)%pts.length])));
export const contained=(o,t)=>t.shape==='poly'?(polyInside(o,t.pts)&&polyEdge(o,t.pts)>=o.r-1e-9):t.shape==='circle'?Math.hypot(o.x-t.x,o.y-t.y)+o.r<=t.r+1e-9:(o.x-o.r>=t.x-1e-9&&o.x+o.r<=t.x+t.w+1e-9&&o.y-o.r>=t.y-1e-9&&o.y+o.r<=t.y+t.h+1e-9);
// Una peana no puede terminar parcialmente solapando una parte de terreno de su misma Elevación (ni colgando del borde de la parte sobre la que está)
export function hangs(d,terrain=[]){for(const t of terrain){if(t.impassable&&!t.roof)continue;if(!(t.top>0))continue;
  if(Math.abs(t.top-(d.z||0))>rangeMM(CFG.levelDiff)+1e-9)continue;
  if(overlaps(d,t,true)&&!contained(d,t))return t;}return null;}
export const inField=o=>o.x-o.r>=0&&o.y-o.r>=0&&o.x+o.r<=CFG.field&&o.y+o.r<=CFG.field;
// Altura del terreno bajo un objeto (campo = 0). Terreno con el que se solapa; devuelve la máxima parte transitable bajo su centro.
// Azotea: edificio (infranqueable por defecto) con un Ingress Point en su cima; sólo se pisa si el personaje ya está sobre ella
export const onRoof=(o,t)=>!!t.roof&&(o.z||0)>=t.top-rangeMM(CFG.levelDiff)&&inside(o,t);
export function groundZ(o,terrain=[],from=null){let z=0;for(const t of terrain)if(inside(o,t)&&(!t.impassable||(from&&onRoof(from,t))))z=Math.max(z,t.top);return z;}
export function markRoofs(terrain,access){for(const t of terrain||[]){if(!t.impassable||t.shape!=='poly')continue;if((access||[]).some(a=>a.z>5&&Math.abs(a.z-t.top)<=rangeMM(CFG.levelDiff)&&distPoly(a,t.pts)<=50))t.roof=true;}}
// Movimiento (§16): destino válido para plantilla de longitud L (mm). Aproximación: trayecto recto de borde a borde ≤ L (la plantilla articulada permite rodear; ver nota).
export function canMoveTo(ch,dest,kind,chars,terrain=[]){
  if(Math.hypot(dest.x-ch.x,dest.y-ch.y)>moveReach(ch,kind)+1e-9)return{ok:false,why:'fuera de plantilla'};   // avanzar / correr/trepar/saltar
  const d={...ch,x:dest.x,y:dest.y};d.z=groundZ(d,terrain,ch);
  if(!inField(d))return{ok:false,why:'fuera del campo'};
  if((kind==='advance'||kind==='run')&&d.z>ch.z+rangeMM(CFG.levelDiff)+1e-9)return{ok:false,why:'no puede terminar más alto'};
  if(kind==='advance'||kind==='run'){ // infranqueable de nivel mayor no se puede solapar
    for(const t of terrain)if(t.impassable&&t.top>ch.z+rangeMM(CFG.levelDiff)+1e-9&&segHitsShape({x:ch.x,y:ch.y},dest,t))return{ok:false,why:'terreno infranqueable más alto'};}
  for(const t of terrain)if(t.impassable&&overlaps(d,t)&&!(t.roof&&onRoof(ch,t)&&d.z>=t.top-1e-9&&contained(d,t)))return{ok:false,why:'no puede terminar sobre terreno infranqueable'}; // §16: no cabe/no mantiene equilibrio
  if(hangs(d,terrain))return{ok:false,why:'no cabe: queda parcialmente sobre una parte de terreno'};
  for(const o of chars)if(o.id!==ch.id&&!o.defeated&&Math.abs(o.z-d.z)<=rangeMM(CFG.levelDiff)&&Math.hypot(o.x-d.x,o.y-d.y)<o.r+d.r-1e-9)return{ok:false,why:'solapa otra peana'};
  return{ok:true,dest:d};
}
