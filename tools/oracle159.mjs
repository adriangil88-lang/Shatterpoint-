// ORÁCULO 159 (independiente): General Veers, Tactical Genius, «We Are The Storm» (U, al principio de su activación): elige un objetivo; cada personaje ENEMIGO a Alcance 2 del objetivo puede [DASH];
// luego cada Unidad enemiga a Alcance 2 del objetivo sufre 3 de daño y cada Unidad ALIADA a Alcance 2 sufre 1; por último, si hay una ficha de Control en el objetivo, se retira.
// Modelo desde el TEXTO: el objetivo puede ser cualquiera (activo o no); el DASH enemigo es opcional y ocurre ANTES del daño (quien sale de Alcance 2 no sufre); el daño se mide con la posición final;
// la ficha de Control se retira siempre (salvo capacidad que lo impide: no presente en estas escenas).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
import * as Geo from '../ui/engine/geometry.js';
const V=[],cnt={esc:0,enemigoDentro:0,aliadoDentro:0,dashSale:0,dashSkip:0,control:0,sinEnemigoDentro:0,objInactivo:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=15901229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const VE='General Veers, Tactical Genius',OB={c:{x:450,y:450},l:{x:250,y:450},r:{x:650,y:450}};
const sx=pick=>[0,15,30,45,60,80,100,150][Math.floor(rnd()*8)];
for(let i=0;i<3000;i++){
 const oid=pick(['c','l','r']),ob=OB[oid],ang=()=>rnd()*6.283;
 const place=()=>{const d=pick([10,30,50,70,90,130,200,300]),a=ang();return{x:ob.x+d*Math.cos(a),y:ob.y+d*Math.sin(a)};};
 const vp=rnd()<0.4?place():{x:100,y:100};
 const e1=place(),e2=place(),a1=place();
 const g=mkg({seed:159000+i,a:[[VE,[vp],{stamina:90,durability:90}],['B1 Battle Droids',[a1],{stamina:90,durability:90}]],b:[['B2 Battle Droids',[e1],{stamina:90,durability:90}],['B1 Battle Droids',[e2],{stamina:90,durability:90}]],force:3});
 const O=g.objectives.find(o=>o.id===oid);const conC=rnd()<0.5;if(conC)O.control=pick([0,1]);
 g.players[0].deck=[{kind:'unit',unit:VE},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 let q=0;while(q++<8){const pd=g.pending;if(pd&&pd.type==='END_EFFECT'&&pd.queue[0].stage==='veers_obj')break;const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}
 if(!(g.pending&&g.pending.type==='END_EFFECT'&&g.pending.queue[0].stage==='veers_obj')){bad('Veers: al empezar la activación elige un objetivo',{});continue;}
 const dmg0={},ctl0=O.control;for(const p of [0,1])for(const u of Object.values(g.players[p].units))dmg0[p+':'+u.id]=u.damage||0;
 const op=legalActions(g).find(x=>x.type==='END_PICK'&&x.obj===oid);if(!op){bad('Veers: puede elegir cualquier objetivo (también inactivo)',{oid});continue;}
 apply(g,op);cnt.esc++;if(!O.active)cnt.objInactivo++;
 const dentro=(c)=>Geo.inRange(c,{x:ob.x,y:ob.y,r:0},2);
 // DASH enemigo: opcional; cada personaje enemigo a Alcance 2 puede
 let k=0;const dashers=[];
 while(g.pending&&g.pending.type==='END_EFFECT'&&g.pending.queue[0].stage==='veers_dash'&&k++<10){const la=legalActions(g);
  const ch=g.chars[g.pending.queue[0].dash[0]];if(ch)dashers.push(ch.id);
  if(ch&&(ch.owner!==1||!dentro(ch)))bad('Veers: sólo los personajes ENEMIGOS a Alcance 2 del objetivo pueden hacer DASH',{});
  const mv=la.filter(x=>x.type==='END_DASH'&&!dentro({...ch,x:x.dest.x,y:x.dest.y}));
  if(rnd()<0.5&&mv.length){apply(g,pick(mv));cnt.dashSale++;}else{apply(g,la.find(x=>x.type==='END_SKIP'));cnt.dashSkip++;}}
 if(g.pending&&g.pending.type==='END_EFFECT')bad('Veers: efecto sin terminar',{});
 const enemInside0=Object.values(g.chars).filter(c=>c.owner===1&&dashers.includes(c.id)).length;
 for(const p of [0,1])for(const u of Object.values(g.players[p].units)){
  const cs=Object.values(g.chars).filter(c=>c.owner===p&&c.unit===u.id&&!c.defeated),in2=cs.some(dentro);
  const esp=in2?(p===1?3:1):0,d=(u.damage||0)-dmg0[p+':'+u.id];
  if(d!==esp)bad('Veers: daño tras el DASH: 3 a cada Unidad enemiga a Alcance 2, 1 a cada aliada',{p,u:u.name,esp,d});
  else if(in2){if(p===1)cnt.enemigoDentro++;else cnt.aliadoDentro++;}}
 if(!Object.values(g.players[1].units).some(u=>Object.values(g.chars).some(c=>c.owner===1&&c.unit===u.id&&dentro(c))))cnt.sinEnemigoDentro++;
 if(ctl0!==null&&ctl0!==undefined){cnt.control++;if(O.control!==null&&O.control!==undefined)bad('Veers: la ficha de Control se retira',{ctl0,ahora:O.control});}
 else if(O.control!==null&&O.control!==undefined&&!conC)bad('Veers: no se pone Control donde no había',{});
}
if(cnt.enemigoDentro<300||cnt.aliadoDentro<300||cnt.dashSale<100||cnt.dashSkip<100||cnt.control<500||cnt.objInactivo<500||cnt.sinEnemigoDentro<200)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Alcance 2 = el de la geometría del motor (medido en otros oráculos); la excepción «no puedes perder el control» (keep_control) no se ejerce aquí.','El DASH enemigo se mide como opción (cualquier destino de Carrera legal que salga/entre del Alcance 2), no la plantilla exacta (oracle145).']}));
