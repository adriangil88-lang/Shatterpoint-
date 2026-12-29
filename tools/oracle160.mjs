// ORÁCULO 160 (independiente): «Forest Dwellers» (Ewok Hunters / Ewok Trappers, innata): «al final de la activación de esta Unidad, puede ganar Resguardo.»
// Modelo desde el TEXTO + reglas de Resguardo (una Unidad enzarzada no puede recibir Resguardo): al terminar la activación se ofrece sii la Unidad puede ganar Resguardo (no enzarzada); es opcional;
// si la usa gana EXACTAMENTE 1 ficha de Resguardo; si no, no cambia; sin coste de Fuerza.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,ofr:0,libre:0,enz:0,usa:0,salta:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=16001229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
for(let i=0;i<2500;i++){
 const en=pick(['Ewok Hunters','Ewok Trappers']),gap=pick([4,4,10,400,400]),fu=pick([0,2]),c0=pick([0,0,1]);
 const g=mkg({seed:160000+i,a:[[en,[{x:300,y:300}],{stamina:60,durability:60}]],b:[['B2 Battle Droids',[{x:300+gap+40,y:300}],{stamina:90,durability:90}]],force:fu});
 const U=Object.values(g.players[0].units)[0];U.cover=c0;
 g.players[0].deck=[{kind:'unit',unit:en},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 for(let q=0;q<6;q++){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}
 const la0=legalActions(g);if(!la0.some(x=>x.type==='END_ACTIVATION'))continue;
 const cov0=U.cover||0,f0=g.players[0].force.cur;
 apply(g,la0.find(x=>x.type==='END_ACTIVATION'));skipFx(g);
 cnt.esc++;
 const pd=g.pending,ofr=!!(pd&&pd.type==='END_EFFECT'&&pd.queue.some(q=>q.stage==='fd'));
 const enz=gap<=10;
 if(enz?cnt.enz++:cnt.libre++,ofr===enz){bad('Forest Dwellers: se ofrece sii la Unidad puede ganar Resguardo (no enzarzada)',{en,gap,ofr});continue;}
 if(!ofr)continue;
 cnt.ofr++;
 const la=legalActions(g);
 if(rnd()<0.3){apply(g,la.find(x=>x.type==='END_SKIP'));cnt.salta++;if((U.cover||0)!==cov0)bad('Forest Dwellers: si no la usa, el Resguardo no cambia',{cov0,ahora:U.cover});}
 else{apply(g,la.find(x=>x.type==='END_USE'));cnt.usa++;if((U.cover||0)!==cov0+1)bad('Forest Dwellers: si la usa gana exactamente 1 Resguardo',{cov0,ahora:U.cover});}
 if(g.players[0].force.cur!==f0)bad('Forest Dwellers: sin coste de Fuerza',{f0,ahora:g.players[0].force.cur});
}
// ---- K-2SO «Goodbye» (331): al final de TU Turno, si la Unidad tiene ficha de Herida o Lesión, puedes gastar hasta 2 de Momentum: por cada uno mueves la ficha de Struggle un espacio hacia tu Momentum y la Unidad queda Derrotada.
const K2='K-2SO, Outspoken Enforcer';cnt.k=0;cnt.kOfr=0;cnt.kNo=0;cnt.kUsa=0;
for(let i=0;i<2500;i++){
 const agg=pick([0,1]),conTok=pick([0,1,1]),mom=pick([0,1,2,3,5]),herida=pick(['w','i','n']),n=pick([1,2]);
 const g=mkg({seed:161000+i,a:[[K2,[{x:300,y:300}],{stamina:60,durability:60}]],b:[['B2 Battle Droids',[{x:700,y:700}],{stamina:90,durability:90}]],force:3,extra:{mode:'keyops',aggressor:agg}});
 const U=Object.values(g.players[0].units)[0];
 for(let m=0;m<mom;m++)g.meter.dom[0].push((0?1:-1)*(8-m)*(g.meter.dom[0].length?1:1));
 g.meter.dom[0]=g.meter.dom[0].map((x,ix)=>(0===0?1:-1)*(8-ix));
 if(herida==='w')U.wounded=true;else if(herida==='i')U.injuries=1;
 g.players[0].deck=[{kind:'unit',unit:K2},{kind:'shatterpoint'}];
 try{act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);}catch(e){continue;}
 for(let q=0;q<6;q++){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'||x.type==='END_ACTIVATION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}
 const la0=legalActions(g);if(!la0.some(x=>x.type==='END_ACTIVATION'))continue;
 if(mom===0)g.meter.dom[0]=[];const m0=g.meter.dom[0].length,o0=g.meter.dom[1].length;
 apply(g,la0.find(x=>x.type==='END_ACTIVATION'));skipFx(g);
 // puede haber otros efectos/Momentum de Herida pendientes: sólo medimos si aparece END_EFFECT
 cnt.k++;if(m0===0&&herida!=='n')cnt.kSinMom=(cnt.kSinMom||0)+1;
 const pd=g.pending,ofr=!!(pd&&pd.type==='END_EFFECT'&&pd.queue.some(q=>q.stage==='goodbye'));
 const esp=herida!=='n'&&m0>0;
 if(ofr!==esp){bad('331 «Goodbye» se ofrece sii hay ficha de Herida/Lesión y el jugador tiene Momentum',{herida,mom,m0,ofr});continue;}
 if(!esp){cnt.kNo++;continue;}
 cnt.kOfr++;
 const la=legalActions(g),ns=la.filter(x=>x.type==='END_USE').map(x=>x.n).sort().join();
 const eN=[...Array(Math.min(2,m0)).keys()].map(x=>x+1).join();
 if(ns!==eN){bad('331 puede gastar de 1 hasta 2 Momentum (sin pasar de los que tiene)',{ns,eN});continue;}
 if(rnd()<0.3){apply(g,la.find(x=>x.type==='END_SKIP'));if(U.defeated||g.meter.dom[0].length!==m0)bad('331 si no lo usa no pasa nada',{});continue;}
 const nn=Math.min(n,m0);apply(g,la.find(x=>x.type==='END_USE'&&x.n===nn));cnt.kUsa++;
 if(g.meter.dom[0].length!==m0-nn)bad('331 gasta exactamente n Momentum',{m0,nn,ahora:g.meter.dom[0].length});
 let kk=0;while(g.pending&&g.pending.type==='END_EFFECT'&&kk++<6){const l2=legalActions(g);apply(g,l2.find(x=>x.type==='END_PICK')||l2.find(x=>x.type==='END_SKIP')||l2[0]);}
 if(!U.defeated)bad('331 la Unidad queda Derrotada',{});
}
if(cnt.kOfr<300||cnt.kNo<300||cnt.kUsa<150)bad('muestra suficiente K-2SO',{cnt});
if(cnt.ofr<500||cnt.enz<500||cnt.usa<300||cnt.salta<100)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo Forest Dwellers al final de la activación (el efecto de «Fin del Despliegue» no se mide aquí).','K-2SO «Goodbye»: se mide la oferta, el gasto de 1-2 Momentum y la Derrota; la parte «mueve la ficha de Struggle» se modela en el motor como retirar/añadir Momentum (oracle de Momentum) y no se mide aquí; el efecto reactivo de K-2SO al ser Herido (PIN, STRAIN, DASH de un Spy) tampoco.']}));
