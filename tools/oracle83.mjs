// ORÁCULO 83 (independiente): clúster ACTIVACION (frases 963-988), pasos 1-2 de la activación.
//  S1 (968-973): al principio de la activación de una unidad HERIDA: se da la vuelta a la ficha de Herida (pasa a Lesión: injuries+1 y deja de estar herida), se le retiran TODAS las fichas de Daño y se le retira UN estado (si tiene varios, elige el jugador activo cuál). Una unidad no herida no cambia ninguna de estas cosas.
//  S2 (975): se retiran todas las fichas de Resguardo de la unidad que se activa (y sólo de ella).
//  S3 (963, 965): la carta de Orden revelada va a la pila de descartes y se activa la unidad de esa carta.
//  S4 (967 A→B): primero la parte A (Lesión, daño, estado) y después la B (Resguardo): mientras el jugador no elige el estado a retirar, el Resguardo no se ha retirado.
import {mkg,act,legalActions,apply} from './rt.mjs';
const V=[],cnt={esc:0,herida:0,noHerida:0,variosEstados:0,conResguardo:0,descarte:0};
let s=20261231;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const bad=(p,o)=>{if(V.length<14)V.push({p,...o});};
const ST=['EXPOSE','PIN','DISARM','STRAIN'];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
for(let i=0;i<600;i++){
 const unit=pick(['B1 Battle Droids','B2 Battle Droids']);
 const g=mkg({seed:1+(i%50),a:[[unit,[{x:300,y:300}]],['Nossor Ri',[{x:380,y:300}]]],b:[['General Obi-Wan Kenobi',[{x:700,y:700}]]],force:3});
 const U=g.players[0].units[unit],O=g.players[0].units['Nossor Ri'];
 g.players[0].deck=[{kind:'unit',unit},{kind:'shatterpoint'}];
 const herida=rnd()<0.6;U.wounded=herida;U.injuries=Math.floor(rnd()*Math.max(1,U.durability-2));
 U.damage=herida?U.stamina:Math.floor(rnd()*Math.max(1,U.stamina-1));
 const k=Math.floor(rnd()*4);const sts=[...ST].sort(()=>rnd()-0.5).slice(0,k);U.status={};for(const x of sts)U.status[x]=1;
 U.cover=pick([0,0,1,2,3]);O.cover=pick([0,1,2]);O.damage=pick([0,2]);O.status=rnd()<0.5?{PIN:1}:{};
 const inj0=U.injuries,dam0=U.damage,st0=[...sts],cov0=U.cover,oCov=O.cover,oDam=O.damage,oSt=JSON.stringify(O.status),disc0=g.players[0].discard.length;
 try{act(g,'REVEAL');skipFx(g);}catch(e){continue;}
 const revealed=g.players[0].revealed;
 try{act(g,'ACTIVATE');}catch(e){continue;}
 cnt.esc++;if(herida)cnt.herida++;else cnt.noHerida++;if(U.cover>0||cov0>0)cnt.conResguardo++;
 // S3
 if(g.players[0].discard.length!==disc0+1||!g.players[0].discard.includes(revealed))bad('S3 carta de Orden no va al descarte',{n:g.players[0].discard.length,disc0});else cnt.descarte++;
 if(g.current!==unit)bad('S3 unidad activada',{current:g.current,unit});
 // S4 / S1: estado pendiente de elegir
 const pend=g.pending&&g.pending.type==='REMOVE_STATUS';
 if(herida&&st0.length>1){cnt.variosEstados++;
   if(!pend)bad('S1 varios estados: debe elegir',{st0,pending:g.pending&&g.pending.type});
   else{ if(U.cover!==cov0)bad('S4 Resguardo retirado antes de la parte A completa',{cov0,cover:U.cover});
     const la=legalActions(g);const opts=la.filter(x=>/STATUS/.test(x.type));const offered=(g.pending.options||[]).slice().sort().join();if(offered!==[...st0].sort().join())bad('S1 opciones de estado',{st0,offered});
     const ch=opts.length?opts[Math.floor(rnd()*opts.length)]:la[0];apply(g,ch);
     const left=Object.keys(U.status);if(left.length!==st0.length-1)bad('S1 retira exactamente un estado',{st0,left});}}
 // estado final tras las partes A y B
 const stNow=Object.keys(U.status);
 if(herida){cnt.herida;
   if(U.wounded)bad('S1 sigue herida',{});
   if(U.injuries!==inj0+1)bad('S1 Lesión',{inj0,injuries:U.injuries});
   if(U.damage!==0)bad('S1 quita todo el daño',{dam0,damage:U.damage});
   if(st0.length<=1&&stNow.length!==Math.max(0,st0.length-1))bad('S1 estado retirado',{st0,stNow});}
 else{
   if(U.wounded||U.injuries!==inj0)bad('S1 no herida: lesión',{inj0,injuries:U.injuries});
   if(U.damage!==dam0)bad('S1 no herida: daño intacto',{dam0,damage:U.damage});
   if(stNow.sort().join()!==[...st0].sort().join())bad('S1 no herida: estados intactos',{st0,stNow});}
 // S2
 if(U.cover!==0)bad('S2 Resguardo no retirado',{cov0,cover:U.cover});
 if(O.cover!==oCov||O.damage!==oDam||JSON.stringify(O.status)!==oSt)bad('S2 otra unidad alterada',{oCov,cover:O.cover});
}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,8)},null,1));process.exit(V.length?1:0);
