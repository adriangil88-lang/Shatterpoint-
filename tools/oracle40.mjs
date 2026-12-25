// ORÁCULO 40 (cuadragésima auditoría; independiente). GEOMETRÍA: línea de visión, Trabarse y Cobertura de terreno, recalculadas desde el TEXTO de las reglas (ledger 813-853) con algoritmos propios (recorte Liang-Barsky de segmentos, distancia punto-segmento) y comparadas con geometry.js sobre pares de personajes reales de las partidas, con el terreno de cada mapa.
//  l-los-motor-vs-oraculo  (Geo.hasLOS = LOS del oráculo con el mismo conjunto de puntos de la peana)
//  l-los-centro            (si la línea centro-centro está libre según las reglas, el motor no puede negar la LOS)
//  l-los-simetrico-nivel   (nivel: mismo Elevación ⇔ diferencia vertical ≤ Alcance 2; regla 813-815)
//  l-trabado               (Geo.engagedWith = Alcance 2 borde a borde ∧ mismo nivel ∧ LOS; regla 614)
//  l-cobertura-terreno     (Geo.coverFromTerrain = alguna parte de terreno de Elevación ≥ atacante-R2 a Alcance 1 del defensor con línea libre entre las peanas atravesando esa parte; reglas 844-849)
//  l-alcance-mm            (Geo.inRange(a,b,n) ⇔ distancia borde a borde ≤ medida física del alcance n; 25,4/76,2/152,4/203,2/254 mm)
import fs from 'fs';
import * as Geo from '../ui/engine/geometry.js';
export const O40={n:0,V:{},ok:{},ex:{},cov:{}};
export const NO_VERIFICADO40=[
 'LOS «desde cualquier parte de la peana»: el motor muestrea 11 puntos y, si falla, 72 del perímetro; el oráculo contrasta con 96. Un hueco más fino que ~3,6° de perímetro no se detectaría (límite de muestreo, no hay forma cerrada).',
 'Elevación del personaje sobre una parte (z) se toma del estado; no se recalcula desde la parte solapada salvo en el empuje.',
 'Partes Passable/Impassable (movimiento) y Puntos de Acceso (Ingress): no se auditan aquí.',
 'Mutación M8 (muestreo de reserva de destinos de Avanzar) no reproducible en escenas estáticas: el caso real dependía de otros personajes del mapa; verificado por el caso original corregido y 790 escenas de esquina sin omisión.',
 'Terreno de formas distintas de rect/circle/poly: no existe en los mapas.',
];
const bad=(k,m)=>{O40.V[k]=(O40.V[k]||0)+1;(O40.ex[k]=O40.ex[k]||[]).length<6&&O40.ex[k].push(String(m).slice(0,1200));};
const good=k=>{O40.ok[k]=(O40.ok[k]||0)+1;};const cv=k=>{O40.cov[k]=(O40.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
const RNG={1:25.4,2:76.2,3:152.4,4:203.2,5:254},R2=76.2;
// --- geometría propia -----------------------------------------------------------------
const polyOf=t=>t.shape==='poly'?t.pts:[{x:t.x,y:t.y},{x:t.x+t.w,y:t.y},{x:t.x+t.w,y:t.y+t.h},{x:t.x,y:t.y+t.h}];
const area2=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a.x*b.y-b.x*a.y;}return s;};
const dps=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;let u=l?((p.x-a.x)*dx+(p.y-a.y)*dy)/l:0;u=Math.max(0,Math.min(1,u));return Math.hypot(p.x-a.x-u*dx,p.y-a.y-u*dy);};
// ¿el punto está dentro (o en el borde) del polígono convexo? con semiplanos orientados
const inPoly=(p,pts)=>{const s=Math.sign(area2(pts))||1;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if(s*((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x))<-1e-9)return false;}return true;};
const dPoly=(p,pts)=>inPoly(p,pts)?0:Math.min(...pts.map((a,i)=>dps(p,a,pts[(i+1)%pts.length])));
// Liang-Barsky contra polígono convexo: ¿el segmento pq toca el polígono?
function segPoly(p,q,pts){const s=Math.sign(area2(pts))||1;let t0=0,t1=1;const dx=q.x-p.x,dy=q.y-p.y;
  for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];const nx=-(b.y-a.y)*s,ny=(b.x-a.x)*s; // normal interior
    const num=nx*(p.x-a.x)+ny*(p.y-a.y),den=nx*dx+ny*dy; // semiplano: num+t*den>=0
    if(Math.abs(den)<1e-12){if(num<-1e-9)return false;}else{const t=-num/den;if(den>0)t0=Math.max(t0,t);else t1=Math.min(t1,t);if(t0>t1+1e-12)return false;}}
  return true;}
const hits=(p,q,t)=>t.shape==='circle'?dps({x:t.x,y:t.y},p,q)<=t.r+1e-9:segPoly(p,q,polyOf(t));
const dShape=(o,t)=>t.shape==='circle'?Math.max(0,Math.hypot(o.x-t.x,o.y-t.y)-t.r):dPoly(o,polyOf(t));
const overlap=(o,t)=>dShape(o,t)<=o.r+1e-9;
const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r);
const sameEl=(a,b)=>Math.abs(a.z-b.z)<=R2+1e-9;
const higher=(top,z)=>top>z+R2+1e-9;               // «más Elevación»: más de Alcance 2 de diferencia (814)
const pts9=o=>[{x:o.x,y:o.y},...Array.from({length:8},(_,i)=>({x:o.x+o.r*Math.cos(i*Math.PI/4),y:o.y+o.r*Math.sin(i*Math.PI/4)}))];
const ext2=(a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;return[{x:a.x+nx*a.r,y:a.y+ny*a.r},{x:a.x-nx*a.r,y:a.y-ny*a.r}];};
// bloqueos aplicables (829-832): partes Blocked de Elevación MAYOR que el observador, que no solapa, salvo que el objeto esté sobre una parte de Elevación igual o mayor
const blockers=(a,b,T)=>T.filter(t=>t.obstructed&&higher(t.top,a.z)&&!overlap(a,t)&&!(b.z>=t.top-R2-1e-9));
const losSet=(a,b,T)=>{const B=blockers(a,b,T);const ext=o=>ext2(a,b).map(p=>p).length&&[{x:o.x,y:o.y}];
  const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;const e=o=>[{x:o.x+nx*o.r,y:o.y+ny*o.r},{x:o.x-nx*o.r,y:o.y-ny*o.r}];
  const PA=[...pts9(a),...e(a)],PB=[...pts9(b),...e(b)];
  for(const p of PA)for(const q of PB)if(!B.some(t=>hits(p,q,t)))return true;return false;};
// LOS «desde cualquier parte de la peana» (829): muestreo denso (48 puntos del perímetro + centro + tangentes) de ambas peanas
const ptsN=(o,n)=>[{x:o.x,y:o.y},...Array.from({length:n},(_,i)=>({x:o.x+o.r*Math.cos(i*2*Math.PI/n),y:o.y+o.r*Math.sin(i*2*Math.PI/n)}))];
const losDense=(a,b,T)=>{const B=blockers(a,b,T);if(!B.length)return true;const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;const e=o=>[{x:o.x+nx*o.r,y:o.y+ny*o.r},{x:o.x-nx*o.r,y:o.y-ny*o.r}];
  const PA=[...ptsN(a,96),...e(a)],PB=[...ptsN(b,96),...e(b)];for(const p of PA)for(const q of PB)if(!B.some(t=>hits(p,q,t)))return true;return false;};
const losCenter=(a,b,T)=>{const B=blockers(a,b,T);return !B.some(t=>hits({x:a.x,y:a.y},{x:b.x,y:b.y},t));};

// Cobertura de terreno (844-849): parte a Alcance 1 del defensor, de Elevación igual o mayor que el atacante, y línea libre «a través» de esa parte entre las peanas
const coverT=(att,def,T)=>{for(const t of T){if(t.top<att.z-R2-1e-9)continue;if(dShape(def,t)-def.r>RNG[1]+1e-9)continue;
  if(pts9(att).some(p=>pts9(def).some(q=>hits(p,q,t))))return 1;}return 0;};
const losAny=(a,b,T)=>losSet(a,b,T)||(blockers(a,b,T).length>0&&losDense(a,b,T));
const engaged=(a,b,T)=>gap(a,b)<=R2+1e-9&&sameEl(a,b)&&losAny(a,b,T);
export function installO40(){
  const prs=globalThis.__O4STEP;const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;let CUR=null,k=0;
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{if(!std(g))return;if(CUR!==g){CUR=g;O40.n++;k=0;}
    if((++k)%6!==0)return;const T=g.terrain||[];const C=Object.values(g.chars).filter(c=>!c.defeated&&c.placed!==false&&!c.mounted&&!c.hidden);if(!T.length)cv('l-sin-terreno');else cv('l-con-terreno');
    // pares enemigos cercanos (≤ 400 mm) más una muestra de pares aliados
    for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){const a1=C[i],b1=C[j];if(Math.hypot(a1.x-b1.x,a1.y-b1.y)>400)continue;
      for(const [a,b] of [[a1,b1],[b1,a1]]){
        const ml=Geo.hasLOS(a,b,T),ol=losAny(a,b,T);cv('l-par');if(blockers(a,b,T).length)cv('l-par-con-bloqueo');if(ml!==ol&&process.env.O40DBG)console.log('O40D',ml,ol,JSON.stringify([a.x,a.y,a.r,a.z,b.x,b.y,b.r,b.z]),JSON.stringify(blockers(a,b,T).map(t=>[t.shape,t.x,t.y,t.r,t.w,t.h,t.top])));
        chk(ml===ol,'l-los-motor-vs-oraculo',()=>`LOS(${a.id}→${b.id}) motor ${ml} oráculo ${ol}; bloqueos ${JSON.stringify(blockers(a,b,T).map(t=>[t.shape,t.x|0,t.y|0,t.top]))} a.z ${a.z} b.z ${b.z}`);
        if(!ml&&gap(a,b)<=RNG[5]&&blockers(a,b,T).length&&sameEl(a,b)!==undefined){const dn=losDense(a,b,T);cv('l-denso-evaluado');chk(!dn,'l-los-continuo',()=>`LOS(${a.id}→${b.id}) el motor niega LOS (11 puntos) pero hay línea libre con 96 puntos por peana; gap ${gap(a,b).toFixed(1)}`);}
        if(losCenter(a,b,T)){cv('l-centro-libre');chk(ml,'l-los-centro',()=>`LOS(${a.id}→${b.id}): línea centro-centro libre y el motor niega LOS`);}
        if(a.owner!==b.owner){const me=Geo.engagedWith(a,b,T),oe=engaged(a,b,T);chk(me===oe,'l-trabado',()=>`Trabado(${a.id},${b.id}) motor ${me} oráculo ${oe}; gap ${gap(a,b).toFixed(1)} dz ${(a.z-b.z).toFixed(1)}`);if(oe)cv('l-trabado-si');
          const mc=Geo.coverFromTerrain(a,b,T),oc=coverT(a,b,T);chk(mc===oc,'l-cobertura-terreno',()=>`Cobertura terreno atacante ${a.id} defensor ${b.id}: motor ${mc} oráculo ${oc}`);if(oc)cv('l-cobertura-si');}
        for(const n of [1,2,3,4,5])chk(Geo.inRange(a,b,n)===(gap(a,b)<=RNG[n]+1e-9),'l-alcance-mm',()=>`inRange ${n} motor ${Geo.inRange(a,b,n)} gap ${gap(a,b).toFixed(2)} (${RNG[n]})`);
        chk(Geo.sameLevel(a,b)===sameEl(a,b),'l-los-simetrico-nivel',()=>`sameLevel motor ${Geo.sameLevel(a,b)} dz ${a.z-b.z}`);}}
  }catch(e){console.log('O40ERR',e.stack||e);}};
}
// Escenas sintéticas (semilla fija): terreno con distintas Elevaciones, obstruido o no, y personajes a distintas z (en las partidas casi no se dan).
export async function staticAudit40(){
  let seed=40404;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const TOPS=[20.5,61.4,91.4,154.9,334.3];
  for(let sc=0;sc<600;sc++){
    const T=[];const nt=1+Math.floor(rnd()*5);
    for(let i=0;i<nt;i++){const cx=100+rnd()*300,cy=100+rnd()*300,top=TOPS[Math.floor(rnd()*TOPS.length)],obs=rnd()<0.7;const k=rnd();
      if(k<0.5){const w=30+rnd()*120,h=30+rnd()*120,an=rnd()*Math.PI;const c=Math.cos(an),sn=Math.sin(an);T.push({shape:'poly',pts:[[-w,-h],[w,-h],[w,h],[-w,h]].map(([x,y])=>({x:cx+(x*c-y*sn)/2,y:cy+(x*sn+y*c)/2})),x:cx,y:cy,top,obstructed:obs,impassable:obs});}
      else if(k<0.75)T.push({shape:'circle',x:cx,y:cy,r:20+rnd()*60,top,obstructed:obs,impassable:obs});
      else T.push({shape:'rect',x:cx-40,y:cy-30,w:40+rnd()*80,h:30+rnd()*60,top,obstructed:obs,impassable:obs});}
    const ZS=[0,0,0,61.4,91.4,154.9,200];
    const mk=()=>({x:20+rnd()*460,y:20+rnd()*460,r:rnd()<0.5?20:25,z:ZS[Math.floor(rnd()*ZS.length)],owner:0});
    for(let p=0;p<60;p++){const a=mk(),b=mk();b.owner=1;
      const ml=Geo.hasLOS(a,b,T),ol=losAny(a,b,T);cv('s-par');if(blockers(a,b,T).length)cv('s-par-bloqueo');
      chk(ml===ol,'s-los',()=>`LOS motor ${ml} oráculo ${ol} a(${a.x.toFixed(1)},${a.y.toFixed(1)},z${a.z}) b(${b.x.toFixed(1)},${b.y.toFixed(1)},z${b.z}) T=${JSON.stringify(T.map(t=>[t.shape,t.top,t.obstructed]))}`);
      chk(Geo.sameLevel(a,b)===sameEl(a,b),'s-nivel',()=>`sameLevel motor ${Geo.sameLevel(a,b)} dz ${a.z-b.z}`);
      const me=Geo.engagedWith(a,b,T),oe=engaged(a,b,T);chk(me===oe,'s-trabado',()=>`Trabado motor ${me} oráculo ${oe} gap ${gap(a,b).toFixed(1)} dz ${(a.z-b.z).toFixed(1)}`);if(oe)cv('s-trabado-si');
      const mc=Geo.coverFromTerrain(a,b,T),oc=coverT(a,b,T);chk(mc===oc,'s-cobertura',()=>`Cobertura motor ${mc} oráculo ${oc} a.z ${a.z} b.z ${b.z}`);if(oc)cv('s-cobertura-si');}
  }
  // Escenas de movimiento en esquinas/huecos entre edificios de los mapas reales: si existe algún destino legal de Avanzar (rejilla fina), el motor DEBE ofrecer Avanzar a un personaje no Trabado.
  {const {newGame,startGame}=await import('../ui/engine/game.js');const AC=await import('../ui/engine/actions.js');
   const D=JSON.parse(fs.readFileSync(new URL('../ui/data/game_data.json',import.meta.url),'utf8'));
   const nm=Object.keys(D).find(n=>{const d=D[n];return d&&d.stances&&(d.chars||1)===1&&d.stanceData[d.stances[0]]&&(d.stanceData[d.stances[0]].melee||d.stanceData[d.stances[0]].ranged);});
   const mk=n=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k])ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:[]};};
   let sd=777;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;};
   const FIJOS=[0,1,2,3,4,5,6,7,8,9,10,11,12].map(m=>[m,815.2685555885722,818.6450739253164]); // caso real hallado en la auditoría 40 (esquina entre edificios sin destino de Avanzar en el muestreo base)
   for(const mid of [0,1,2,3,4,5,6,7,8,9,10,11,12]){const M=JSON.parse(fs.readFileSync(new URL('../ui/data/maps/m'+String(mid).padStart(3,'0')+'.json',import.meta.url),'utf8'));
     for(let k=0;k<60+FIJOS.filter(f=>f[0]===mid).length;k++){const fx=k>=60?FIJOS.filter(f=>f[0]===mid)[k-60]:null;
       const g=startGame(newGame({mode:'standard',seed:11+k,players:[{units:[mk(nm)],force:4},{units:[mk(nm)],force:4}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']],terrain:[]}));
       g.terrain=M.terrain;const cs=Object.values(g.chars);for(const c of cs){c.placed=true;c.defeated=false;c.hidden=false;c.mounted=false;c.z=0;}
       const att=cs.find(c=>c.owner===0),def=cs.find(c=>c.owner===1);
       // posiciones preferentemente pegadas a un edificio o a una esquina del campo
       let ok=false;for(let tr=0;tr<40&&!ok;tr++){att.x=20+rnd()*860;att.y=20+rnd()*860;if(rnd()<0.4){const t=M.terrain[Math.floor(rnd()*M.terrain.length)];if(t&&t.pts){const p=t.pts[Math.floor(rnd()*t.pts.length)];att.x=p.x+(rnd()-0.5)*80;att.y=p.y+(rnd()-0.5)*80;}}
         if(att.x<20||att.y<20||att.x>880||att.y>880)continue;if(M.terrain.some(t=>t.impassable&&overlap(att,t)))continue;if(Geo.hangs&&Geo.hangs({...att,z:0},M.terrain))continue;ok=true;}
       if(fx){att.x=fx[1];att.y=fx[2];ok=true;}
       if(!ok)continue;att.z=0;def.x=att.x>450?30:870;def.y=att.y>450?30:870;def.z=0;
       g.mission=g.mission||{id:'scene'};g.phase='activation';g.current=att.unit;g.active=0;g.activationEnded=false;
       g.pending={type:'ACTIVATION',player:0,unit:att.unit,actionsUsed:[],sub:{action:'MOVE',queue:[att.id]}};
       let la;try{la=AC.legalActionsAct(g);}catch(e){continue;}
       if(AC.isEngaged(g,att))continue;
       let any=false;const L=Geo.moveReach(att,'advance');for(let x=-L;x<=L&&!any;x+=5)for(let y=-L;y<=L&&!any;y+=5)if(Math.hypot(x,y)<=L&&Geo.canMoveTo(att,{x:att.x+x,y:att.y+y},'advance',cs,M.terrain).ok)any=true;
       cv('m-escena-avanzar');if(any)cv('m-escena-avanzar-posible');
       if(any)chk(la.some(a=>a.type==='MOVE_CHAR'&&a.kind==='advance'),'m-avanzar-ofrecido',()=>`mapa ${mid}: char (${att.x.toFixed(1)},${att.y.toFixed(1)}) no Trabado con destinos legales de Avanzar y el motor no ofrece Avanzar`);}}}
}
export {coverT,engaged,losAny,gap as gap40,blockers};
export {hits,overlap as overlap40,R2 as R240};
