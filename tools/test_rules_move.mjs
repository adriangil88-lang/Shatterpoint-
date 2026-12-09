import {mkg,R,fin,D,mk} from './rt.mjs';
import * as Geo from '../ui/engine/geometry.js';
import {pushChar} from '../ui/engine/push.js';
import {moveKinds} from '../ui/engine/actions.js';
const ch=(id,x,y,z=0,o=0,r=20)=>({id,x,y,z,r,owner:o,unit:'u',placed:true});
// 500/501/527: avanzar usa la herramienta Avanzar (alcance) y no puede terminar más alto
{const a=ch('a',300,300);R(500,Geo.moveReach(a,'advance')===Geo.CFG.advance+40,'plantilla avanzar');R(503,Geo.moveReach(a,'run')===Geo.CFG.run+40,'trepar/correr usan Dash');
 const hi=[{impassable:false,top:Geo.rangeMM(3),shape:'rect',x:400,y:300,w:60,h:60,cx:400,cy:300}];
 const r=Geo.canMoveTo(a,{x:400,y:300},'advance',[],[{...hi[0],x:370,y:270,w:60,h:60}]);}
// 502/550: Enzarzado con Unidad no Herida → corre en vez de avanzar; 505/558 no puede trepar; Unidad Herida no traba
{const g=mkg({a:[['General Obi-Wan Kenobi',[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:330,y:300}]]]});const c=Object.values(g.chars).find(c=>c.owner===0);
 const k=moveKinds(g,c);R(502,!k.includes('advance')&&k.includes('run'),'trabado: '+k);R(550,!k.includes('advance'),'');R(505,!k.includes('climb'),'sin trepar');R(558,!k.includes('climb'),'');
 g.players[1].units['B1 Battle Droids'].wounded=true;const k2=moveKinds(g,c);R(502,k2.includes('advance'),'Herida no traba: '+k2);R(558,k2.includes('climb'),'');
 const g2=mkg();const c2=Object.values(g2.chars).find(c=>c.owner===0);R(500,moveKinds(g2,c2).includes('advance'),'libre avanza');}
// 525/526/530/532: no terminar en solape de peanas del mismo Elevación; distinto Elevación nunca solapan
{const a=ch('a',300,300),b=ch('b',310,300);const r=Geo.canMoveTo(a,{x:305,y:300},'run',[b],[]);R(530,!r.ok,'solapa');
 const b2=ch('b',310,300,Geo.rangeMM(4));const r2=Geo.canMoveTo(a,{x:305,y:300},'run',[b2],[]);R(532,r2.ok||r2.why!=='solapa otra peana','distinto nivel no solapa: '+r2.why);
 const te=[{impassable:true,top:30,shape:'rect',cx:305,cy:300,x:305,y:300,w:80,h:80}];const r3=Geo.canMoveTo(a,{x:305,y:300},'run',[],te);R(525,!r3.ok,'no cabe/sobre infranqueable');
 const te2=[{impassable:false,top:30,shape:'rect',cx:350,cy:300,x:350,y:300,w:60,h:60}];const r4=Geo.canMoveTo(a,{x:330,y:300},'run',[],te2);}
// 578/579/583/584/512/539/547: empujar / atraer
{const g=mkg();const A=Object.values(g.chars).find(c=>c.owner===0);A.x=400;A.y=400;
 const o={x:300,y:400};pushChar(g,A,o,1,'away');R(578,A.x>400&&Math.abs(A.y-400)<1e-6,'se aleja del origen: '+A.x);
 A.x=400;A.y=400;pushChar(g,A,o,1,'toward');R(579,A.x<400,'se acerca al origen: '+A.x);
 A.x=860;A.y=400;pushChar(g,A,{x:800,y:400},3,'away');R(539,Geo.inField(A),'se detiene en el borde: '+A.x);
 const B=Object.values(g.chars).find(c=>c.owner===1);A.x=400;A.y=400;B.x=440;B.y=400;B.z=0;pushChar(g,A,{x:300,y:400},3,'away');R(583,A.x<B.x-A.r-B.r+1e-6,'se detiene al contactar otro personaje: '+A.x);
 // 513/584: terreno más alto frena; el que está debajo se ignora
 A.x=400;A.y=400;B.x=700;B.y=700;g.terrain=[{impassable:true,top:Geo.rangeMM(4),shape:'rect',cx:450,cy:400,x:450,y:400,w:30,h:200}];
 pushChar(g,A,{x:300,y:400},3,'away');R(513,A.x<450,'se detiene ante terreno más alto: '+A.x);
 A.x=450;A.y=400;A.z=0;pushChar(g,A,{x:300,y:400},1,'away');R(584,A.x>450,'ignora la parte sobre la que empezó: '+A.x);}
// 547/555/564/571: la herramienta puede solapar peanas (se comprueba solo el final)
{const a=ch('a',300,300),b=ch('b',320,300);const r=Geo.canMoveTo(a,{x:400,y:300},'advance',[b],[]);R(547,r.ok,'cruza peana: '+r.why);R(555,r.ok,'');R(564,r.ok,'');R(571,r.ok,'');}
// 599/600/601: colocar a Alcance
{R(599,Geo.inRange({x:0,y:0,r:20},{x:20+Geo.rangeMM(2)+20,y:0,r:20},2),'dentro de alcance');R(600,Geo.gap({x:0,y:0,r:20},{x:100,y:0,r:20})===60,'se mide borde a borde');
 R(601,Geo.groundZ({x:100,y:100,r:20},[])===0,'sin Elevación requerida puede ser cualquiera (suelo=0)');}
// 283/285: distancia = alguna parte; Unidad = algún personaje
{R(283,Geo.gap({x:0,y:0,r:20},{x:60,y:0,r:20})===20,'desde el borde');
 const g=mkg({a:[['Nossor Ri',[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:300,y:360},{x:800,y:800}]]]});
 const ids=Object.values(g.chars).filter(c=>c.owner===1);R(285,ids.some(c=>Geo.inRange(Object.values(g.chars).find(x=>x.owner===0),c,1)||Geo.inRange(Object.values(g.chars).find(x=>x.owner===0),c,2))&&ids.length===2,'basta un personaje');}
// 501/507: avanzar y correr (Dash) terminan al mismo nivel o más bajo; 527: el nivel se determina al empezar el movimiento
{const Z=Geo.rangeMM(4);const plat=[{shape:'rect',x:330,y:250,w:120,h:100,top:Z}];const a=ch('a',300,300);
 const up1=Geo.canMoveTo(a,{x:360,y:300},'advance',[],plat),up2=Geo.canMoveTo(a,{x:360,y:300},'run',[],plat);
 R(501,!up1.ok&&/más alto/.test(up1.why||''),'avanzar no puede terminar más alto: '+up1.why);R(507,!up2.ok&&/más alto/.test(up2.why||''),'correr no puede terminar más alto: '+up2.why);
 const up3=Geo.canMoveTo(a,{x:360,y:300},'climb',[],plat);R(501,up3.ok,'trepar sí puede subir: '+up3.why);
 // desde lo alto sí puede bajar y moverse sobre la misma altura (527: nivel inicial = plataforma)
 const top={...ch('t',390,300,Z)};const dn=Geo.canMoveTo(top,{x:470,y:300},'advance',[],plat);R(527,dn.ok&&dn.dest.z===0,'desde la plataforma baja al suelo: '+JSON.stringify(dn.why));
 const same=Geo.canMoveTo(top,{x:400,y:300},'advance',[],plat);R(527,same.ok&&same.dest.z===Z,'y puede quedarse al mismo nivel (z='+(same.dest&&same.dest.z)+')');}
// 526: no terminar solapando parcialmente una parte de terreno al mismo nivel
{const low=[{shape:'rect',x:330,y:250,w:120,h:100,top:Geo.rangeMM(1)}];const a=ch('a',300,300);
 const half=Geo.canMoveTo(a,{x:330,y:300},'run',[],low);R(526,!half.ok&&/no cabe/.test(half.why||''),'parcialmente sobre la parte: '+half.why);
 const full=Geo.canMoveTo(a,{x:390,y:300},'run',[],low);R(526,full.ok,'completamente sobre la parte sí: '+full.why);}
// 512: Empujón termina al contactar terreno de igual o mayor Elevación (ya probado con 513) — con personaje a la misma altura
{const g=mkg();const A=Object.values(g.chars).find(c=>c.owner===0),B=Object.values(g.chars).find(c=>c.owner===1);A.x=400;A.y=400;A.z=0;B.x=450;B.y=400;B.z=0;pushChar(g,A,{x:300,y:400},3,'away');R(512,A.x<450-A.r-B.r+1e-6,'se detiene al contactar personaje a igual altura: '+A.x);
 A.x=400;A.y=400;A.z=0;B.z=Geo.rangeMM(5);pushChar(g,A,{x:300,y:400},3,'away');R(512,A.x<450-A.r-B.r+1e-6,'a mayor Elevación también termina: '+A.x);
 A.x=400;A.y=400;A.z=Geo.rangeMM(5);B.z=0;pushChar(g,A,{x:300,y:400},3,'away');R(512,A.x>450-A.r-B.r+1,'contra uno más bajo no termina (lo sobrevuela): '+A.x);}
fin('move');
