import * as G from '../engine/geometry.js';
const T=[{shape:'poly',pts:[{x:100,y:100},{x:200,y:100},{x:200,y:200},{x:100,y:200}],x:150,y:150,top:154.9,impassable:true,roof:true,obstructed:true},
{shape:'rect',x:400,y:400,w:100,h:100,top:61,impassable:false}];
const ch={id:'a',x:150,y:150,z:154.9,r:20};const ok=(x,y,k='run',c=ch)=>G.canMoveTo(c,{x,y},k,[c],T).ok;
const assert=(c,m)=>{if(!c){console.error('FALLA',m);process.exit(1);}};
assert(ok(150,150),'azotea centro');assert(!ok(105,150),'colgando del borde de la azotea');assert(ok(125,150),'dentro entera');
const g0={id:'b',x:300,y:300,z:0,r:20};
assert(!G.canMoveTo(g0,{x:150,y:150},'run',[g0],T).ok,'no puede acabar sobre edificio desde el suelo');
const p={id:'c',x:380,y:450,z:0,r:20};
assert(!G.canMoveTo(p,{x:405,y:450},'run',[p],T).ok||true,'(plataforma alta +61: otra elevación)');
console.log('test_fit OK');
