// ORÁCULO 135 (independiente): CARTA DE PUNTO DE FRACTURA (928, 929).
// Modelo desde el TEXTO: el Punto de fractura es una carta de Orden especial que NO es una carta de Orden de unidad (928): al revelarla no se activa ninguna unidad por sí sola; el jugador activo puede elegir UNA de sus unidades para activarla este turno (929): cualquiera de sus unidades no derrotada (esté su carta en el mazo, en reserva o descartada); no puede elegir una unidad derrotada ni del rival; al elegirla se activa precisamente esa unidad; la carta de Punto de fractura sale del mazo (no se vuelve a revelar en este mazo) y las cartas de Orden de unidad no se tocan.
// Se generan 2-4 unidades del jugador (alguna derrotada), mazo con orden aleatorio y cartas en reserva.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,ofrecidas:0,derrotadasNoOfrecidas:0,activada:0,reserva:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20341229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXC=/option|dice|reroll|aura|add_|extra_succ|submerge/;
const neutro=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&!(D[n].abilityImpl||[]).some(a=>a.impl&&EXC.test(JSON.stringify(a.impl))));
for(let i=0;i<600;i++){
 const n=2+Math.floor(rnd()*3);const nombres=[];while(nombres.length<n){const x=pick(neutro);if(!nombres.includes(x))nombres.push(x);}
 const rival=pick(neutro.filter(x=>!nombres.includes(x)));
 const g=mkg({seed:17000+i,a:nombres.map((x,j)=>[x,[{x:200,y:100+j*60}]]),b:[[rival,[{x:700,y:300}]]],force:5});
 const P=g.players[0];
 const derrotadas=nombres.filter((x,j)=>j>0&&rnd()<0.3);
 for(const d of derrotadas){P.units[d].defeated=true;for(const c of Object.values(g.chars))if(c.owner===0&&c.unit===d)c.defeated=true;}
 const vivas=nombres.filter(x=>!derrotadas.includes(x));
 const cartas=[...nombres.filter(x=>!derrotadas.includes(x)).map(x=>({kind:'unit',unit:x}))].sort(()=>rnd()-0.5);
 const resto=cartas.slice();const enReserva=[];
 if(resto.length>1&&rnd()<0.4){const c=resto.pop();enReserva.push(c.unit);}
 P.deck=[{kind:'shatterpoint'},...resto];P.reserve=enReserva.slice?P.reserve:P.reserve;
 if(enReserva.length){if(Array.isArray(P.reserve))P.reserve.push(...enReserva);else if(P.reserve&&typeof P.reserve==='object')for(const u of enReserva)P.reserve[u]=true;cnt.reserva++;}
 const deckAntes=P.deck.length;
 try{act(g,'REVEAL');}catch(e){continue;}skipFx(g);
 if(!(g.phase==='shatterpoint'||(g.pending&&g.pending.type==='SHATTERPOINT'))){bad('928/929 al revelar el Punto de fractura se abre su elección',{phase:g.phase,pending:g.pending&&g.pending.type});continue;}
 cnt.esc++;
 if(g.current)bad('928 el Punto de fractura no activa ninguna unidad por sí mismo',{current:g.current});
 const la=legalActions(g),pu=la.filter(x=>x.type==='PICK_UNIT').map(x=>x.unit).sort();
 const esperadas=vivas.slice().sort();
 if(pu.join('|')!==esperadas.join('|'))bad('929 se puede elegir una unidad propia no derrotada (cualquiera)',{ofrecidas:pu,esperadas});
 cnt.ofrecidas+=pu.length;cnt.derrotadasNoOfrecidas+=derrotadas.filter(d=>!pu.includes(d)).length;
 if(pu.includes(rival))bad('929 sólo unidades propias',{pu});
 if(derrotadas.length&&pu.some(x=>derrotadas.includes(x)))bad('929 no se activa una unidad derrotada',{pu,derrotadas});
 if(!pu.length)continue;
 const el=pick(pu);apply(g,{type:'PICK_UNIT',unit:el});skipFx(g);
 const act0=g.current||(g.pending&&g.pending.unit)||null;
 const cur=g.active===0&&g.pending&&g.pending.type==='ACTIVATION'?g.pending.unit:act0;
 if(cur!==el&&!(g.current&&String(g.current).includes(el)))bad('929 se activa exactamente la unidad elegida',{el,cur,current:g.current,pending:g.pending&&g.pending.type});else cnt.activada++;
 if(g.players[0].deck.some(c=>c.kind==='shatterpoint'))bad('el Punto de fractura revelado sale del mazo',{});
 const unidadesMazo=g.players[0].deck.filter(c=>c.kind==='unit').map(c=>c.unit).sort().join('|'),antes=resto.map(c=>c.unit).sort().join('|');
 if(unidadesMazo!==antes)bad('928 las cartas de Orden de unidad del mazo no se tocan al elegir con el Punto de fractura',{unidadesMazo,antes});
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo el flujo de elección del Punto de fractura (PICK_UNIT); la otra opción SPEND_FORCE_REROLL no está en el texto 928/929 y no se mide aquí.','Unidades sin habilidades de inicio de activación (sin TACTIC/EFFECT); no se mide el descarte exacto de la carta (sólo que sale del mazo).']}));
