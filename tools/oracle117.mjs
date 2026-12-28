// ORÁCULO 117 (independiente): PUNTUACIONES DE ATAQUE Y DEFENSA (1150, 1151, 1152).
// Modelo desde el texto: la carta de Postura da, para cuerpo a cuerpo (O) y a distancia (N), dos números: Ataque y Defensa (1150). La puntuación de Ataque es la cantidad INICIAL de dados de ataque de la reserva cuando se efectúa ese tipo de ataque (1151);
// la de Defensa, la cantidad inicial de dados de defensa cuando se defiende contra ese tipo de ataque (1152).
// A) datos: toda cara de Postura con melee/ranged tiene Ataque y Defensa enteros ≥ 0 (1150).
// B) real, absoluto: unidades «limpias» (sin capacidades que cambien dados) → nº de dados del evento roll = puntuación de la Postura (ataque del atacante, defensa del defensor), para melee y ranged.
// C) real, diferencial: en cualquier unidad, subir en 3 el Ataque (o la Defensa) de la Postura sube exactamente 3 los dados (misma escena y semilla); la puntuación del otro tipo de ataque no influye.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={A:0,B:0,Bm:0,Br:0,C:0,Ccuerpo:0};
const bad=(r,o)=>{if(V.length<20)V.push({regla:r,...o});};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
for(const [n,u] of Object.entries(D))for(const k of u.stances||[]){const sd=u.stanceData&&u.stanceData[k];if(!sd)continue;
 for(const kind of ['melee','ranged'])if(sd[kind]){cnt.A++;const a=sd[kind].atk,d=sd[kind].def;if(!(Number.isInteger(a)&&a>=0&&Number.isInteger(d)&&d>=0))bad('1150 cada puntuación son dos números enteros (Ataque y Defensa)',{n,k,kind,a,d});}}
const firstSt=n=>{const d=D[n];return d.stances.find(k=>d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged));};
const clean=n=>!/dice|bonus|extra|reroll|add_|cond_|focus|keyword|aura|cover|hope|hunker|split_damage/i.test(JSON.stringify((D[n].abilityImpl||[]).filter(a=>a.status==='auto').map(a=>a.impl)));
function roll(A,B,kind,ovA,ovB){
 const gap=kind==='melee'?4:120;
 const g=mkg({seed:33,a:[[A,[{x:300,y:300}],ovA]],b:[[B,[{x:300+40+gap,y:300}],ovB]],force:5});
 g.players[0].deck=[{kind:'unit',unit:A},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 let tk=0;while(legalActions(g).some(a=>a.type==='TACTIC')&&tk++<4){apply(g,legalActions(g).find(a=>a.type==='TACTIC'));skipFx(g);}
 if(!legalActions(g).some(a=>a.type==='ACTION'&&a.action==='COMBAT'))return null;apply(g,{type:'ACTION',action:'COMBAT'});
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind===kind);if(!at)return null;apply(g,at);
 const r=g.log.filter(x=>x.t==='roll').pop();return r?{atk:r.atk.length,def:r.def.length}:null;}
const stOf=n=>{const k=firstSt(n);return D[n].stanceData[k];};
const all=Object.keys(D).filter(n=>D[n].chars===1&&firstSt(n));
const cleanAll=all.filter(clean);
let s=17;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
for(let i=0;i<120;i++){
 const A=pick(cleanAll),B=pick(cleanAll);if(A===B)continue;
 for(const kind of ['melee','ranged']){
  const sa=stOf(A)[kind],sb=stOf(B)[kind];if(!sa||!sb)continue;
  const r=roll(A,B,kind);if(!r)continue;cnt.B++;kind==='melee'?cnt.Bm++:cnt.Br++;
  if(r.atk!==sa.atk)bad('1151 los dados de ataque iniciales = puntuación de Ataque de la Postura',{A,B,kind,esperado:sa.atk,dados:r.atk});
  if(r.def!==sb.def)bad('1152 los dados de defensa iniciales = puntuación de Defensa de la Postura del defensor contra ese tipo de ataque',{A,B,kind,esperado:sb.def,dados:r.def});}
}
for(let i=0;i<60;i++){
 const A=pick(all),B=pick(all);if(A===B)continue;const kind=i%2?'melee':'ranged';
 const sa=stOf(A),sb=stOf(B);if(!sa[kind]||!sb[kind])continue;
 const base=roll(A,B,kind);if(!base)continue;
 const upA=roll(A,B,kind,{stance:{...sa,[kind]:{...sa[kind],atk:sa[kind].atk+3}}});
 const upD=roll(A,B,kind,undefined,{stance:{...sb,[kind]:{...sb[kind],def:sb[kind].def+3}}});
 const other=kind==='melee'?'ranged':'melee';
 const upO=sa[other]?roll(A,B,kind,{stance:{...sa,[other]:{...sa[other],atk:sa[other].atk+3}}}):base;
 if(!upA||!upD||!upO)continue;cnt.C++;
 if(upA.atk-base.atk!==3)bad('1151 subir la puntuación de Ataque sube los dados de ataque en lo mismo',{A,B,kind,base,upA});
 if(upD.def-base.def!==3)bad('1152 subir la puntuación de Defensa sube los dados de defensa en lo mismo',{A,B,kind,base,upD});
 if(upO.atk!==base.atk||upO.def!==base.def)bad('1151 la puntuación del otro tipo de ataque no influye',{A,B,kind,base,upO});
 if(upA.def!==base.def||upD.atk!==base.atk)bad('1151-1152 Ataque y Defensa son independientes',{A,B,kind});
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['El valor absoluto sólo se comprueba en unidades sin capacidades que cambien dados (filtro por palabras en la implementación); en el resto, por diferencia.','Se usa la primera Postura con datos de combate de cada unidad; otras Posturas (tras girar) usan el mismo campo.','1139-1140 y 1145-1146 (tablas de Pericia) quedan sin ancla: su efecto se mezcla con el árbol de combate y no se aísla con una escena simple.','1149 es el encabezado de la sección.']}));
