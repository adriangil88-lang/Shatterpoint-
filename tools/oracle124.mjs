// ORÁCULO 124 (independiente): REACTIVAS — una sola por evento iniciador (421), coste en Fuerza (420, 419) con ataque real a un aliado.
// Modelo desde el texto: (419) una capacidad reactiva sólo se usa en respuesta a un evento iniciador concreto; (420) tiene SIEMPRE coste en Fuerza (aquí 1 cada una: Count Dooku «Twice the Pride, Double the Fall» y Paz Vizsla «I'll Cover the Rear»);
// (421) cada jugador sólo puede usar UNA reactiva en respuesta al mismo evento iniciador: tras usar una, la otra ya no se ofrece para ese ataque; si NO se usa ninguna (se rechazan), la otra sigue disponible.
// Escena: ataque cuerpo a cuerpo con 1 dado al aliado B2 Battle Droids, con Dooku (solo si el ataque no logra HIT, melee_only/if_no_hit) y Paz (postura Heavy Firepower) a alcance 2 del objetivo, ambos del jugador defensor, en orden aleatorio.
// Decisiones aleatorias (usar/rechazar). Comprueba: usos ≤ 1 por ataque; ofertas ≥ elegibles cuando nadie usó (la 2ª se ofrece tras rechazar la 1ª); Fuerza gastada = 1 × usos; la oferta no incluye reactivas fuera de su condición (Dooku con HIT).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,ofertas:0,usos:0,dosOfertas:0,rechazoLuego:0,sinHit:0,conHit:0,fuerza:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20271204;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const AT='B1 Battle Droids',DK='Count Dooku, Separatist Leader',PZ='Paz Vizsla';
const sd=Object.values(D[AT].stanceData).find(x=>x&&x.melee);const pk=Object.entries(D[PZ].stanceData).find(([k,v])=>/Heavy Firepower/.test(v.stance||k));
const pkAlt=Object.entries(D[PZ].stanceData).find(([k,v])=>!/Heavy Firepower/.test(v.stance||k));
const ID={dk:null,pz:null};for(const [u,k] of [[DK,'dk'],[PZ,'pz']]){const a=D[u].abilityImpl.find(x=>x.kind==='R'&&x.impl&&x.impl.event==='ally_targeted');ID[k]=String(a.id);}
const FORCE=(D[DK].abilityImpl.find(x=>String(x.id)===ID.dk).force);const FORCEP=(D[PZ].abilityImpl.find(x=>String(x.id)===ID.pz).force);
if(+FORCE!==1||+FORCEP!==1)V.push({regla:'420 las reactivas del modelo cuestan 1 de Fuerza',FORCE,FORCEP});
for(let i=0;i<400;i++){
 const ordenPaz=rnd()<0.5,pzOk=rnd()<0.75;
 const bt=[['B2 Battle Droids',[{x:340,y:300}]]],dk=[DK,[{x:340,y:360}]],pz=[PZ,[{x:340,y:240}],{stance:(pzOk?pk:pkAlt)[1]}];
 if(ordenPaz)bt.push(pz,dk);else bt.push(dk,pz);
 const g=mkg({seed:1000+i,a:[[AT,[{x:300,y:300}],{stance:{...sd,melee:{...sd.melee,atk:1}}}]],b:bt,force:5});
 g.players[0].deck=[{kind:'unit',unit:AT},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1&&c.unit==='B2 Battle Droids');
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind==='melee'&&x.target===tg.id);if(!at)continue;
 const f0=g.players[1].force.cur;let RES=null;const prevO=globalThis.__ORACLE;globalThis.__ORACLE=(g2,r)=>{if(prevO)prevO(g2,r);if(!RES)RES=r;};apply(g,at);cnt.esc++;
 const ofrecidas=[],usadas=[];let k=0,hit=null;
 while(k++<40){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;
  const la=legalActions(g);
  if(rq.type==='REACTION'&&rq.kind==='ally_targeted'){const ids=rq.options.map(String);ofrecidas.push(...ids);cnt.ofertas++;
    const u=la.find(x=>x.type==='REACT_USE'),sk=la.find(x=>x.type==='REACT_SKIP');
    if(u&&rnd()<0.5){apply(g,u);usadas.push(ids[0]);cnt.usos++;continue;}
    apply(g,sk||la[0]);continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='REACT_SKIP')||la[0]);}
 globalThis.__ORACLE=prevO;hit=RES&&RES.atk?RES.atk.includes('HIT'):null;if(hit===true)cnt.conHit++;else if(hit===false)cnt.sinHit++;
 // 421: como mucho una reactiva usada por el evento
 if(usadas.length>1)bad('421 un jugador sólo puede usar una reactiva por evento iniciador',{usadas,ofrecidas});
 // tras USAR una, no se oferta la otra en el mismo evento
 if(usadas.length===1){const ix=ofrecidas.indexOf(usadas[0]);const otra=[ID.dk,ID.pz].filter(x=>x!==usadas[0]);if(ofrecidas.slice(ix+1).some(o=>otra.includes(o)))bad('421 tras usar una reactiva no se ofrece otra del mismo evento',{usadas,ofrecidas});}
 // si nadie usó y ambas eran elegibles, ambas se ofrecieron (Paz siempre; Dooku sin HIT)
 if(usadas.length===0){if(pzOk&&!ofrecidas.includes(ID.pz))bad('419 Paz es elegible para el evento y debe ofrecerse',{ofrecidas,hit});
   if(hit===false&&!ofrecidas.includes(ID.dk))bad('419 Dooku es elegible (ataque sin HIT) y debe ofrecerse',{ofrecidas,hit});
   if(hit===true&&ofrecidas.includes(ID.dk))bad('419 Dooku no es elegible si el ataque logra HIT (if_no_hit)',{ofrecidas,hit});
   if(ofrecidas.length>=2)cnt.rechazoLuego++;}
 if(!pzOk&&ofrecidas.includes(ID.pz))bad('419 Paz sólo puede reaccionar en postura Heavy Firepower',{ofrecidas});
 if(ofrecidas.length>=2)cnt.dosOfertas++;
 // 420: gasto de Fuerza = 1 por reactiva usada
 const gasto=f0-g.players[1].force.cur;cnt.fuerza++;if(gasto!==usadas.length)bad('420 cada reactiva usada cuesta 1 de Fuerza',{gasto,usos:usadas.length,usadas});
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Solo se mide el evento «ally_targeted» con dos reactivas reales (Dooku, Paz); otros grupos de eventos (herido, pre, post, movimiento) los vigila oracle15 en partidas completas.','420 («siempre tienen un coste en Fuerza») choca con los datos: 71 de 126 reactivas del juego tienen fuerza 0/false (p. ej. Coordinated Fire, Riposte); duda abierta de interpretación (417/420), no resuelta aquí.','419/421 («evento iniciador concreto») se aproxima por el ataque dirigido al aliado; dos eventos distintos dentro de un mismo ataque quedan fuera.','424, 429-431 y 442 son definiciones de tipos de capacidad (tácticas, identidades, iconos) sin comportamiento propio; no se anclan.']}));
