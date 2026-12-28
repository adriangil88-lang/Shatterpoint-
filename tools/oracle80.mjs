// ORÁCULO 80 (independiente): clúster MEDICION (frases 726-744). Modelo propio desde el texto:
//  D1 (727, 728, 733): la distancia entre dos objetos es sólo HORIZONTAL (se ignora la z); la z sólo decide el nivel de altura (misma altura ⇔ |dz| ≤ G2).
//  D2 (731, 732, 733, 739, 740, 742): se mide de peana a peana (borde a borde, contacto = 0); «dentro de G n» ⇔ distancia ≤ longitud de la plantilla (G1=25,4 · G2=76,2 · G3=152,4 · G4=203,2 · G5=254 mm); el contacto cuenta (ej. 746).
//  D3 (743): un objeto siempre está dentro de G de sí mismo (G1..G5). Un punto (objetivo, r=0) se mide desde su posición.
//  D4 (744): una unidad está dentro de una distancia si ALGÚN personaje suyo lo está.
//  D5 (731-733, 739-740 en partida): el motor sólo ofrece ATAQUE a distancia contra un personaje con distancia de peana ≤ alcance de la carta (con la z indiferente) y el cuerpo a cuerpo (trabar) ⇔ distancia ≤ G2 y misma altura (dz ≤ G2).
import {mkg,act,legalActions,apply} from './rt.mjs';
import * as Geo from '../ui/engine/geometry.js';
import {unitsWithin} from '../ui/engine/advantage.js';
const V=[],cnt={pares:0,contacto:0,propio:0,punto:0,unidad:0,ataque:0,ataqueOfrecido:0,melee:0,meleeOfrecido:0};
const L={1:25.4,2:76.2,3:152.4,4:203.2,5:254},G2=76.2;
let s=20261229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const bad=(p,o)=>{if(V.length<14)V.push({p,...o});};
// modelo propio de distancia entre peanas (mm): del centro menos ambos radios, sin z
const mgap=(a,b)=>{const d=Math.sqrt((a.x-b.x)**2+(a.y-b.y)**2)-a.r-b.r;return d>0?d:0;};
const mband=d=>{for(let n=1;n<=5;n++)if(d<=L[n]+1e-7)return n;return null;};
// D1-D3
for(let i=0;i<30000;i++){
 const a={x:100+rnd()*700,y:100+rnd()*700,z:pick([0,0,25,100,250,1000]),r:pick([0,10,20,25,40])};
 let b;const mode=i%4;
 if(mode===0){b={x:a.x+(rnd()-0.5)*600,y:a.y+(rnd()-0.5)*600,z:pick([0,100,300]),r:pick([0,20,25,40])};}
 else{ // casos frontera: peanas tangentes a G n exactamente (contacto con la plantilla) o a 0,05 mm de ello
  const n=1+Math.floor(rnd()*5),rb=pick([0,20,25,40]),ang=rnd()*Math.PI*2,eps=[0,0,-0.05,0.05][mode];const d=a.r+rb+L[n]+eps;b={x:a.x+Math.cos(ang)*d,y:a.y+Math.sin(ang)*d,z:pick([0,100,300]),r:rb};cnt.contacto++;}
 const g=mgap(a,b);cnt.pares++;
 for(let n=1;n<=5;n++){const exp=g<=L[n]+1e-7;const mot=Geo.inRange(a,b,n);if(mot!==exp&&Math.abs(g-L[n])>1e-6)bad('D2 inRange',{n,gap:+g.toFixed(4),exp,mot,az:a.z,bz:b.z});
  if(Math.abs(g-L[n])<=1e-6)continue;}
 if(Math.abs(Geo.gap(a,b)-g)>1e-6)bad('D2 gap',{gap:g,mot:Geo.gap(a,b)});
 if(!Number.isNaN(g)&&mband(g)!==Geo.rangeBand(a,b)&&!Object.values(L).some(x=>Math.abs(g-x)<=1e-6))bad('D2 rangeBand',{gap:g,exp:mband(g),mot:Geo.rangeBand(a,b)});
 const lvl=Math.abs(a.z-b.z)<=G2+1e-7;if(Geo.sameLevel(a,b)!==lvl&&Math.abs(Math.abs(a.z-b.z)-G2)>1e-6)bad('D1 sameLevel',{dz:Math.abs(a.z-b.z),exp:lvl});
 // la z no cambia la distancia
 const b2={...b,z:b.z+500};if(Geo.gap(a,b2)!==Geo.gap(a,b)||Geo.inRange(a,b2,3)!==Geo.inRange(a,b,3))bad('D1 z cambia la distancia',{});
 // simetría
 if(Geo.gap(a,b)!==Geo.gap(b,a))bad('D2 simetría',{});
}
// D3: uno mismo
for(let i=0;i<500;i++){const a={x:rnd()*900,y:rnd()*900,z:pick([0,100]),r:pick([0,20,40])};cnt.propio++;for(let n=1;n<=5;n++)if(!Geo.inRange(a,a,n))bad('D3 uno mismo',{n});if(Geo.rangeBand(a,a)!==1)bad('D3 banda propia',{band:Geo.rangeBand(a,a)});}
// punto (objetivo r=0): se mide desde su posición
for(let i=0;i<4000;i++){const a={x:rnd()*900,y:rnd()*900,z:0,r:pick([20,25,40])},p={x:a.x+(rnd()-0.5)*500,y:a.y+(rnd()-0.5)*500,r:0};cnt.punto++;const d=Math.max(0,Math.hypot(a.x-p.x,a.y-p.y)-a.r);for(let n=1;n<=5;n++){const exp=d<=L[n]+1e-7;if(Geo.inRange(a,p,n)!==exp&&Math.abs(d-L[n])>1e-6)bad('D3 punto',{n,d:+d.toFixed(3)});}}
// D4: unidad dentro de una distancia si CUALQUIER personaje lo está
for(let i=0;i<4000;i++){
 const mkU=(o,u)=>{const k=pick([1,2,3]);const out=[];for(let j=0;j<k;j++)out.push({id:o+u+j,owner:o,unit:u,x:rnd()*900,y:rnd()*900,z:0,r:20,defeated:false});return out;};
 const A=mkU(0,'A'),B=mkU(1,'B');const g={chars:Object.fromEntries([...A,...B].map(c=>[c.id,c])),players:[{units:{A:{id:'A'}}},{units:{B:{id:'B'}}}]};const n=1+Math.floor(rnd()*5);
 let exp=false,near=false;for(const a of A)for(const b of B){const d=mgap(a,b);if(Math.abs(d-L[n])<1e-6)near=true;if(d<=L[n]+1e-7)exp=true;}if(near)continue;cnt.unidad++;
 let mot;try{mot=unitsWithin(g,0,'A',1,'B',n);}catch(e){bad('D4 excepción',{e:String(e).slice(0,60)});continue;}
 if(mot!==exp)bad('D4 unidad',{n,exp,mot,na:A.length,nb:B.length});
}
// D5: ofrecer ATAQUE en partida real (B1: ataque a distancia G5; Obi-Wan: cuerpo a cuerpo). Cualquier z, mismo terreno vacío
const skip=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
function offered(attUnit,tgtUnit,pa,pt,za,zt,kind){
 const g=mkg({seed:7,a:[[attUnit,[pa]]],b:[[tgtUnit,[pt]]],force:3});
 g.players[0].deck=[{kind:'unit',unit:attUnit},{kind:'shatterpoint'}];
 const ca=Object.values(g.chars).find(c=>c.owner===0),ct=Object.values(g.chars).find(c=>c.owner===1);ca.z=za;ct.z=zt;
 act(g,'REVEAL');skip(g);act(g,'ACTIVATE');const co=legalActions(g).find(x=>x.type==='ACTION'&&x.action==='COMBAT');if(!co)return null;apply(g,co);
 return legalActions(g).some(x=>x.type==='ATTACK'&&x.kind===kind&&x.target===ct.id);}
for(let i=0;i<260;i++){
 // ranged: B1 (G5) contra Obi-Wan (peanas de 20)
 const ra=Object.values(mkg({a:[['B1 Battle Droids',[{x:300,y:300}]]],b:[['General Obi-Wan Kenobi',[{x:600,y:300}]]]}).chars)[0].r,rb=Object.values(mkg({a:[['B1 Battle Droids',[{x:300,y:300}]]],b:[['General Obi-Wan Kenobi',[{x:600,y:300}]]]}).chars)[1].r;
 const gapT=pick([20,100,200,253,253.9,254,254.1,255,300]),ang=rnd()*Math.PI*2,d=gapT+ra+rb;
 const pa={x:450,y:450},pt={x:450+Math.cos(ang)*d,y:450+Math.sin(ang)*d};if(pt.x<30||pt.x>870||pt.y<30||pt.y>870)continue;
 const za=pick([0,0,200]),zt=pick([0,0,40,300]);const exp=gapT<=254+1e-9&&Math.abs(gapT-254)>1e-6||Math.abs(gapT-254)<=1e-6;
 let mot;try{mot=offered('B1 Battle Droids','General Obi-Wan Kenobi',pa,pt,za,zt,'ranged');}catch(e){bad('D5 excepción',{e:String(e).slice(0,80)});continue;}
 if(mot===null)continue;cnt.ataque++;if(mot)cnt.ataqueOfrecido++;
 const engaged=gapT<=G2+1e-6&&Math.abs(za-zt)<=G2+1e-6;if(engaged)cnt.ataqueTrabadoOmitido=(cnt.ataqueTrabadoOmitido||0)+1;   // trabado: otra regla (no ataque a distancia estando trabado), fuera de este clúster
 const model=gapT<=254+1e-6;
 if(!engaged&&mot!==model)bad('D5 ataque a distancia',{gap:gapT,za,zt,exp:model,mot});
 // melee: Obi-Wan (A) contra B1; trabado ⇔ gap ≤ G2 y misma altura
 const gapM=pick([0,30,70,76,76.1,77,100]),dM=gapM+ra+rb,pt2={x:450+Math.cos(ang)*dM,y:450+Math.sin(ang)*dM};
 const zb=pick([0,0,50,76,77,150]);let mm;try{mm=offered('General Obi-Wan Kenobi','B1 Battle Droids',pa,pt2,0,zb,'melee');}catch(e){bad('D5 excepción melee',{e:String(e).slice(0,80)});continue;}
 if(mm===null)continue;cnt.melee++;if(mm)cnt.meleeOfrecido++;
 const modelM=gapM<=G2+1e-6&&zb<=G2+1e-6;if(mm!==modelM&&Math.abs(gapM-G2)>1e-6&&Math.abs(zb-G2)>1e-6)bad('D5 cuerpo a cuerpo',{gap:gapM,zb,exp:modelM,mot:mm});
}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,8)},null,1));process.exit(V.length?1:0);
