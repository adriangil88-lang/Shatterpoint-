// ORÁCULO 125 (independiente): COSTE ADICIONAL EN FUERZA POR HERIDA Y LESIÓN (1315, 1317, 1318).
// Modelo desde el texto: una Unidad con fichas de Herida debe gastar 1 de Fuerza por CADA ficha de Herida como coste adicional al usar una capacidad activa o reactiva (1315); igual con las fichas de Lesión (1317);
// ambas se suman (1318): coste total = coste de la capacidad + nº de fichas de Herida + nº de fichas de Lesión. Si la reserva de Fuerza no llega, la capacidad no se puede usar (no se ofrece).
// Escena: ataque cuerpo a cuerpo (1 dado) a un aliado; Paz Vizsla (reactiva «I'll Cover the Rear», coste base 1, postura Heavy Firepower) a alcance 2; Herida 0/1 e Lesiones 0-3 puestas tras activar (la activación las reinicia);
// reserva de Fuerza aleatoria 0-7. Esperado: la reactiva se ofrece si y sólo si reserva ≥ 1 + herida + lesiones; si se usa, la reserva baja exactamente ese coste.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,ofrece:0,noOfrece:0,usos:0,conHerida:0,conLesion:0,ambas:0,exacto:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20271205;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const AT='B1 Battle Droids',PZ='Paz Vizsla';
const sd=Object.values(D[AT].stanceData).find(x=>x&&x.melee);const pk=Object.entries(D[PZ].stanceData).find(([k,v])=>/Heavy Firepower/.test(v.stance||k));
const ab=D[PZ].abilityImpl.find(x=>x.kind==='R'&&x.impl&&x.impl.event==='ally_targeted');const BASE=+ab.force,PID=String(ab.id);
for(let i=0;i<600;i++){
 const g=mkg({seed:2000+i,a:[[AT,[{x:300,y:300}],{stance:{...sd,melee:{...sd.melee,atk:1}}}]],b:[['B2 Battle Droids',[{x:340,y:300}]],[PZ,[{x:340,y:240}],{stance:pk[1]}]],force:7});
 g.players[0].deck=[{kind:'unit',unit:AT},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1&&c.unit==='B2 Battle Droids');
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind==='melee'&&x.target===tg.id);if(!at)continue;
 const U=g.players[1].units[PZ];const w=ri(0,1),inj=ri(0,3),force=ri(0,7);U.wounded=!!w;U.injuries=inj;g.players[1].force.cur=force;
 const coste=BASE+w+inj;cnt.esc++;if(w)cnt.conHerida++;if(inj)cnt.conLesion++;if(w&&inj)cnt.ambas++;
 apply(g,at);let ofrecida=false,k=0,usada=false;
 while(k++<40){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
  if(rq.type==='REACTION'&&rq.kind==='ally_targeted'&&rq.options.map(String).includes(PID)){ofrecida=true;const u=la.find(x=>x.type==='REACT_USE');if(u&&rnd()<0.7){apply(g,u);usada=true;continue;}apply(g,la.find(x=>x.type==='REACT_SKIP')||la[0]);continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='REACT_SKIP')||la[0]);}
 // la reactiva es elegible siempre (Heavy Firepower, a alcance); la única condición variable es la Fuerza
 const debe=force>=coste;
 if(debe!==ofrecida)bad('1315/1317/1318 la reactiva se ofrece sólo si la Fuerza cubre coste + Heridas + Lesiones',{w,inj,force,coste,ofrecida});else if(ofrecida)cnt.ofrece++;else cnt.noOfrece++;
 if(usada){cnt.usos++;const gasto=force-g.players[1].force.cur;if(gasto!==coste)bad('1315/1317/1318 el gasto de Fuerza = coste + Heridas + Lesiones',{w,inj,force,coste,gasto});else cnt.exacto++;}
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Solo se mide una reactiva real (Paz Vizsla); las ACTIVAS comparten la función de coste (xcA) pero no se miden aquí: las vigila oracle15 en partidas completas.','El motor modela la Herida como un único marcador (wounded) y las Lesiones como contador; la regla «cualquier cantidad de fichas de Herida» con más de una se vuelve equivalente a 1 ficha por diseño.','Exenciones (Mandalorianos con no_wound_cost, Legend) las cubre oracle (otras auditorías), no esta.']}));
