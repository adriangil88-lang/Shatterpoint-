import {hasLOS,coverFromTerrain,sameLevel,rangeMM} from '/home/claude/work/ui/engine/geometry.js';
let f=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}};
const ch=(x,y,z=0)=>({x,y,z,r:20});
const wall=(top)=>({shape:'rect',x:200,y:0,w:40,h:400,top,obstructed:true});
// 813/814: mismo nivel si diferencia vertical <= Alcance 2 (76.2)
T(sameLevel(ch(0,0,0),ch(0,0,76),),'813 76 mm mismo nivel');T(!sameLevel(ch(0,0,0),ch(0,0,80)),'814 80 mm distinto nivel');
// 831: no atraviesa Bloqueada de mayor elevación
T(!hasLOS(ch(100,200,0),ch(400,200,0),[wall(200)]),'831 muro alto bloquea');
// 830: muro de igual/menor elevación no bloquea
T(hasLOS(ch(100,200,0),ch(400,200,0),[wall(60)]),'830 muro bajo no bloquea');
// 830: atacante que solapa la parte Bloqueada ve a través de ella
T(hasLOS({...ch(210,200,0)},ch(400,200,0),[wall(200)]),'830 atacante solapando ve');
// 832: objeto sobre una parte -> atraviesa partes de igual o menor elevación que el objeto
T(hasLOS(ch(100,200,0),ch(400,200,150),[wall(150)]),'832 objeto elevado 150 ve tras muro 150');
T(!hasLOS(ch(100,200,0),ch(400,200,0),[wall(150)]),'832b objeto en suelo no ve tras muro 150');
// 820: partes Claras no bloquean
T(hasLOS(ch(100,200,0),ch(400,200,0),[{...wall(300),obstructed:false}]),'820 parte Clara no bloquea');
// 846 cobertura: parte a Alcance 1 del defensor, de igual o mayor elevación que el atacante, con línea que la atraviesa
const crate={shape:'rect',x:300,y:180,w:20,h:40,top:30,obstructed:false};
T(coverFromTerrain(ch(100,200,0),ch(340,200,0),[crate])===1,'846 cobertura con parte baja y atacante a nivel del suelo');
T(coverFromTerrain(ch(100,200,60),ch(340,200,0),[crate])===1,'846 parte 30 vs atacante a 60: mismo nivel (diferencia<76.2) da cobertura');
T(coverFromTerrain(ch(100,200,150),ch(340,200,0),[crate])===0,'846 parte mucho más baja que el atacante: sin cobertura');
T(coverFromTerrain(ch(100,200,0),ch(700,200,0),[crate])===0,'846 parte a más de Alcance 1 del defensor: sin cobertura');
console.log(f?'FALLOS '+f:'LOS/elevación: todo OK');process.exit(f?1:0);
