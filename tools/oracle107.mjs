// ORÁCULO 107 (independiente): TERRENO-CUALIDADES (frases 1361, 1362, 1364, 1365, 1367-1371) sobre ataques y movimientos reales.
// L (1361,1362,1364,1365,1372): una parte despejada nunca bloquea la línea de visión (cualquiera que sea su altura); una parte obstruida de nivel superior al observador sí; un elemento con varias partes en distintos niveles se evalúa parte a parte.
// C (1367,1368): sin diferencia entre partes separadas G2 o más: trepar sube a cualquier altura y avanzar/correr no terminan en una parte más alta.
// P (1369-1371 con 1053/1069): una parte infranqueable de nivel mayor no se atraviesa avanzando ni corriendo y nunca se termina sobre ella (las de nivel igual o inferior se pueden solapar); una transitable sí se puede cruzar.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={L:0,Lbloq:0,Llibre:0,C:0,Csube:0,P:0,Pcruza:0,Pimp:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
const G2=76.2;
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const A='B1 Battle Droids',B='B2 Battle Droids';
const rect=(x,y,w,h,top,o={})=>({shape:'rect',x,y,w,h,top,...o});
// modelo del texto: una parte bloquea si es obstruida, cruza la línea, su altura supera en G2 o más al observador (que no se solapa con ella) y el objetivo no está a su nivel
function modelBlocked(parts,az,bz,aOverlap){return parts.some(t=>t.obstructed&&t.cruza&&!aOverlap(t)&&t.top>az+G2&&bz<t.top-G2);}
const SC=[ // [nombre, partes (rect+obstructed), az, bz, plataformaAtacante, plataformaDefensor]
 ['obstruida alta',[rect(390,100,20,400,600,{obstructed:true})],0,0],
 ['despejada alta',[rect(390,100,20,400,600,{obstructed:false})],0,0],
 ['obstruida baja (<G2)',[rect(390,100,20,400,50,{obstructed:true})],0,0],
 ['obstruida justo sobre G2',[rect(390,100,20,400,100,{obstructed:true})],0,0],
 ['dos partes: obstruida baja + despejada alta',[rect(390,100,20,400,50,{obstructed:true}),rect(390,100,20,400,600,{obstructed:false})],0,0],
 ['dos partes: obstruida alta + despejada baja',[rect(390,100,20,400,600,{obstructed:true}),rect(380,100,20,400,40,{obstructed:false})],0,0],
 ['dos niveles obstruidos (balcón bajo y edificio)',[rect(390,100,20,400,70,{obstructed:true}),rect(390,100,20,400,300,{obstructed:true})],0,0],
 ['atacante elevado, parte a su nivel',[rect(390,100,20,400,200,{obstructed:true})],150,0],
 ['atacante elevado, parte mucho más alta',[rect(390,100,20,400,300,{obstructed:true})],150,0],
 ['defensor elevado a nivel de la parte',[rect(390,100,20,400,300,{obstructed:true})],0,300],
];
for(let i=0;i<SC.length*6;i++){
 const [nom,parts,az,bz]=SC[i%SC.length],dy=(i%3-1)*40;
 const T=parts.map(p=>({...p}));if(az)T.push(rect(250,250+dy,100,100,az));if(bz)T.push(rect(450,250+dy,100,100,bz));
 const g=mkg({a:[[A,[{x:300,y:300+dy}]]],b:[[B,[{x:500,y:300+dy}]]],force:5,terrain:T});
 const ac=Object.values(g.chars).find(c=>c.owner===0),dc=Object.values(g.chars).find(c=>c.owner===1);if(az)ac.z=az;if(bz)dc.z=bz;
 g.players[0].deck=[{kind:'unit',unit:A},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 apply(g,{type:'ACTION',action:'COMBAT'});cnt.L++;
 const offered=legalActions(g).some(x=>x.type==='ATTACK'&&x.kind==='ranged'&&x.target===dc.id);
 const ps=parts.map(p=>({...p,cruza:p.x<500&&p.x+p.w>300&&p.y<=300+dy&&p.y+p.h>=300+dy}));
 const exp=!modelBlocked(ps,az,bz,()=>false);
 if(exp!==offered)bad('L (1361-1365, 1372) el ataque a distancia se ofrece sólo si ninguna parte obstruida de nivel superior corta la línea',{nom,az,bz,exp,offered});
 if(exp)cnt.Llibre++;else cnt.Lbloq++;
}
// C: trepar a cualquier altura
for(const H of [30,60,80,100,150,400,1000,3000])for(let k=0;k<4;k++){
 const plat=rect(330,270,70,70,H);
 const g=mkg({a:[[A,[{x:300,y:300}]]],b:[[B,[{x:700,y:800}]]],force:5,terrain:[plat]});
 g.players[0].deck=[{kind:'unit',unit:A},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='MOVE'))continue;apply(g,{type:'ACTION',action:'MOVE'});cnt.C++;
 const ms=legalActions(g).filter(x=>x.type==='MOVE_CHAR');const on=ms.filter(m=>m.dest.x>=plat.x&&m.dest.x<=plat.x+plat.w&&m.dest.y>=plat.y&&m.dest.y<=plat.y+plat.h);
 if(H>=G2){ if(on.some(m=>m.kind!=='climb'))bad('C (1368) a una parte G2 o más más alta sólo se llega trepando',{H,k:on.map(m=>m.kind)});
  if(!on.some(m=>m.kind==='climb'))bad('C (1368) trepar sube a cualquier distancia vertical',{H});else cnt.Csube++;}
 else if(!on.some(m=>m.kind==='advance'||m.kind==='run'))bad('C (1367) una parte a menos de G2 es del mismo nivel: se puede avanzar a ella',{H});
}
// P: infranqueable vs transitable (partes bajas)
for(const [imp,top] of [[true,40],[true,70],[true,500],[false,40],[false,70]])for(let k=0;k<3;k++){
 const w=k===2?rect(330,270,70,70,top,{impassable:imp,obstructed:imp}):rect(345,200,12,200,top,{impassable:imp,obstructed:imp});
 const g=mkg({a:[[A,[{x:300,y:300}]]],b:[[B,[{x:700,y:800}]]],force:5,terrain:[w]});
 g.players[0].deck=[{kind:'unit',unit:A},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='MOVE'))continue;apply(g,{type:'ACTION',action:'MOVE'});cnt.P++;
 const c=Object.values(g.chars).find(c=>c.owner===0);
 const ms=legalActions(g).filter(x=>x.type==='MOVE_CHAR');
 const cross=m=>{const a={x:c.x,y:c.y},b=m.dest;for(let t=0;t<=200;t++){const p={x:a.x+(b.x-a.x)*t/200,y:a.y+(b.y-a.y)*t/200};if(p.x>=w.x&&p.x<=w.x+w.w&&p.y>=w.y&&p.y<=w.y+w.h)return true;}return false;};
 const inW=m=>m.dest.x>=w.x&&m.dest.x<=w.x+w.w&&m.dest.y>=w.y&&m.dest.y<=w.y+w.h;
 const alta=top>G2; // 1053/1069: sólo se solapa un infranqueable de nivel igual o inferior al del personaje
 if(imp){cnt.Pimp++;
  for(const m of ms){if(inW(m))bad('P (1371) no se termina un movimiento sobre una parte infranqueable',{top,k:m.kind});

   if(cross(m)&&(m.kind==='advance'||m.kind==='run')&&alta)bad('P (1371, 1053, 1069) avanzar y correr no atraviesan una parte infranqueable de nivel mayor',{top,k:m.kind});}
  if(!alta&&k<2&&!ms.some(m=>cross(m)&&(m.kind==='advance'||m.kind==='run')))bad('P (1053, 1069) avanzar y correr sí pueden solapar un infranqueable de nivel igual o inferior',{top});else if(!alta)cnt.Pbajo=(cnt.Pbajo||0)+1;}
 else if(k<2){ if(ms.some(m=>cross(m)&&(m.kind==='advance'||m.kind==='run')))cnt.Pcruza++;else bad('P (1370) una parte transitable se puede cruzar al avanzar',{top});}
}
console.log(JSON.stringify({cnt,violaciones:V.length,V}));
