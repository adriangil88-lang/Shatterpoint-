// ORÁCULO 131 (independiente): DADOS DE DEFENSA/ATAQUE AÑADIDOS POR EFECTOS CONTINUOS Y REPETICIÓN EN «MODIFICAR TIRADAS» (1218-1226 parcial, 1223, 1232-1244 parcial).
// Modelo desde el TEXTO:
//  · Obi-Wan Kenobi, Out of Hiding: por cada ficha de Lesión de su Unidad, sus personajes suman 2 dados a las tiradas de ATAQUE y de DEFENSA.
//  · Chief Chirpa / Logray: mientras NO esté Herido, los personajes de OTRAS Unidades aliadas Ewok suman 1 dado a su tirada de ataque (Chirpa) / de defensa (Logray); si está Herido no suma; no se aplica a la propia Unidad ni a no Ewok.
//  · Clone Sergeant Hunter (defiende): PUEDE repetir hasta 2 de sus resultados FALLO; si su Unidad tiene EXPOSE, todos. Antes de que el defensor modifique, el atacante ya ha tenido su paso de modificación (1233 → 1235 antes de 1237 en el orden de peticiones).
// Con la reserva de defensa de Hunter sin efectos de tabla (tabla vacía), el resultado final es la tirada con ≤2 FALLO sustituidos (todos si EXPOSE); si se rechaza queda idéntica.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,obi:0,aura:0,hunter:0,usada:0,rechazada:0,conExpose:0,cambiados:0,ordenOK:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20301229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXC=/tree|option|dice|reroll|aura|add_|extra_succ|submerge|no_ranged|reactive/;
const neutro=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&!(D[n].abilityImpl||[]).some(a=>a.impl&&EXC.test(JSON.stringify(a.impl))));
const ewoks=Object.keys(D).filter(n=>D[n].chars===1&&(D[n].tags||[]).includes('Ewok')&&!/Chief Chirpa|Logray/.test(n)&&D[n].stanceData);
const noEwok=neutro.filter(n=>!(D[n].tags||[]).includes('Ewok'));
function lanza(g,an,bn,kind,{usar,hook}={}){
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 {let q=0;while(q++<6){const t=legalActions(g).find(x=>x.type==='TACTIC');if(!t)break;apply(g,t);skipFx(g);}}
 hook&&hook(g);
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))return null;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1&&c.unit===bn);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind===kind&&x.target===tg.id&&!x.fort);if(!at)return null;
 let res=null;const prev=globalThis.__ORACLE;globalThis.__ORACLE=(g2,r)=>{if(prev)prev(g2,r);if(!res)res=r;};
 const l0=g.log.length;apply(g,at);let k=0;const seq=[];const picks=[];globalThis.__ofr=[];
 while(k++<40){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);seq.push(rq.type==='REACTION'?rq.type+':'+rq.kind+':p'+rq.player:rq.type+':p'+rq.player);
  if(rq.type==='REACTION'&&rq.kind==='modify'&&rq.player===1&&usar!==undefined){apply(g,usar?la.find(x=>x.type==='REACT_USE'):la.find(x=>x.type==='REACT_SKIP'));continue;}
  if(rq.type==='TARGET_CHOICE'&&rq.kind==='choice'&&rq.player===1&&rq.options.some(o=>/^d\d+$/.test(o.id))){const ds=rq.options.filter(o=>/^d\d+$/.test(o.id));globalThis.__ofr=(globalThis.__ofr||[]);globalThis.__ofr.push(ds.map(o=>o.id+':'+o.label));
   const stopNow=!globalThis.__codicioso&&rnd()<0.25;const o=stopNow?rq.options.find(o=>o.id==='stop'):pick(ds);const a=la.find(x=>(x.id||x.pick||x.choice)===o.id);apply(g,a||la.find(x=>JSON.stringify(x).includes(o.id)));picks.push(o.id);continue;}
  if(rq.type==='REACTION'&&rq.kind==='pre'){apply(g,la.find(x=>x.type==='REACT_SKIP'));continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='REACT_SKIP')||la.find(x=>x.type==='TREE_PICK')||la[0]);}
 globalThis.__ORACLE=prev;const roll=g.log.slice(l0).find(e=>e&&e.t==='roll');if(!roll||!res||!res.atk||!res.def)return null;return {roll,res,seq,picks,ofr:globalThis.__ofr};}
// 1) Obi-Wan: +2 dados ataque y defensa por Lesión (ataca y defiende)
for(let i=0;i<260;i++){
 const obi='Obi-Wan Kenobi, Out of Hiding',otro=pick(noEwok),lesiones=Math.floor(rnd()*3),kind='melee',ataca=rnd()<0.5;
 const sA=Object.values(D[ataca?obi:otro].stanceData).find(x=>x&&x[kind]),sB=Object.values(D[ataca?otro:obi].stanceData).find(x=>x&&x[kind]);if(!sA||!sB)continue;
 const an=ataca?obi:otro,bn=ataca?otro:obi;
 const g=mkg({seed:11000+i,a:[[an,[{x:300,y:300}],{stance:sA}]],b:[[bn,[{x:344,y:300}],{stance:sB}]],force:5});
 const r=lanza(g,an,bn,kind,{hook:g2=>{g2.players[ataca?0:1].units[obi].injuries=lesiones;}});if(!r)continue;
 cnt.esc++;cnt.obi++;
 const eA=sA[kind].atk+(ataca?2*lesiones:0),eD=sB[kind].def+(ataca?0:2*lesiones);
 if(r.roll.atk.length!==eA)bad('Obi-Wan +2 dados de ataque por Lesión',{ataca,lesiones,esperado:eA,tirados:r.roll.atk.length});
 if(r.roll.def.length!==eD)bad('Obi-Wan +2 dados de defensa por Lesión',{ataca,lesiones,esperado:eD,tirados:r.roll.def.length});
}
// 2) Chirpa (+1 ataque) / Logray (+1 defensa) para otras Unidades Ewok aliadas
for(let i=0;i<300;i++){
 const jefe=pick(['Chief Chirpa','Logray, Bright Tree Shaman']),lado=jefe==='Chief Chirpa'?'atk':'def';if(!D[jefe])continue;
 const herido=rnd()<0.35,esEwok=rnd()<0.7,otro=esEwok?pick(ewoks):pick(noEwok),rival=pick(noEwok),kind='melee';
 const ataca=lado==='atk';
 const nA=ataca?otro:rival,nB=ataca?rival:otro;
 const sA=Object.values(D[nA].stanceData).find(x=>x&&x[kind]),sB=Object.values(D[nB].stanceData).find(x=>x&&x[kind]);if(!sA||!sB)continue;
 const g=mkg({seed:12000+i,a:[[nA,[{x:300,y:300}],{stance:sA}],...(ataca?[[jefe,[{x:300,y:380}]]]:[])],b:[[nB,[{x:344,y:300}],{stance:sB}],...(ataca?[]:[[jefe,[{x:344,y:380}]]])],force:5});
 const r=lanza(g,nA,nB,kind,{hook:g2=>{if(herido)g2.players[ataca?0:1].units[jefe].wounded=true;}});if(!r)continue;
 cnt.esc++;cnt.aura++;
 const suma=(!herido&&esEwok)?1:0;
 const eA=sA[kind].atk+(ataca?suma:0),eD=sB[kind].def+(ataca?0:suma);
 if(r.roll.atk.length!==eA||r.roll.def.length!==eD)bad('Chirpa/Logray +1 dado a Ewok de otra Unidad aliada si no está Herido',{jefe,herido,esEwok,esperado:[eA,eD],tirados:[r.roll.atk.length,r.roll.def.length]});
}
// 3) Hunter defiende: repetir hasta 2 FALLO (todos con EXPOSE); orden atacante→defensor
for(let i=0;i<700;i++){
 const hn='Clone Sergeant Hunter',an=pick(noEwok),kind='melee',usar=rnd()<0.65,expose=rnd()<0.4;
 const sA0=Object.values(D[an].stanceData).find(x=>x&&x[kind]);const sA=sA0&&{...sA0,[kind]:{...sA0[kind],atk:0}};const base=Object.values(D[hn].stanceData).find(x=>x&&x[kind]&&x.defense);if(!sA||!base)continue;
 const sH={...base,defense:{...base.defense,table:[]}};
 const g=mkg({seed:13000+i,a:[[an,[{x:300,y:300}],{stance:sA}]],b:[[hn,[{x:344,y:300}],{stance:sH}]],force:5});
 globalThis.__codicioso=rnd()<0.5;const r=lanza(g,an,hn,kind,{usar,hook:g2=>{if(expose)g2.players[1].units[hn].status.EXPOSE=1;}});if(!r)continue;
 cnt.esc++;cnt.hunter++;if(expose)cnt.conExpose++;
 const fa=(arr,f)=>arr.filter(x=>x===f).length;
 const rolled=r.roll.def,fin=r.res.def;
 if(rolled.length!==fin.length)bad('1244 repetir no cambia el número de dados',{rolled,fin});
 const fallosR=fa(rolled,'MISS'),noF=x=>x.length-fa(x,'MISS');
 const cambiados=noF(fin)-noF(rolled);
 if(usar)cnt.usada++;else cnt.rechazada++;
 if(!usar&&fin.slice().sort().join()!==rolled.slice().sort().join())bad('1237/1244 (atacante sin dados: nada cancela BLOCK) si el defensor no repite la tirada queda igual',{rolled,fin});
 if(usar){const tope=expose?fallosR:Math.min(2,fallosR);const dp=r.picks.filter(x=>/^d\d+$/.test(x)).map(x=>+x.slice(1));
   if(dp.length>tope)bad('Hunter repite hasta 2 FALLO (todos con EXPOSE): no más dados',{expose,rolled,picks:r.picks,tope});
   if(new Set(dp).size!==dp.length)bad('un dado no se repite dos veces',{picks:r.picks});
   if(dp.some(j=>rolled[j]!=='MISS'))bad('sólo se pueden repetir resultados FALLO',{rolled,picks:r.picks});
   const of0=(r.ofr[0]||[]);if(of0.length&&of0.length!==fallosR&&!(fallosR>0&&of0.length===fallosR))bad('se ofrecen exactamente los dados FALLO para repetir',{rolled,ofr:of0});
   if(!of0.length&&fallosR>0&&tope>0)bad('con FALLOs y derecho a repetir se ofrece repetir',{rolled});
   for(let j=0;j<rolled.length;j++)if(!dp.includes(j)&&fin[j]!==rolled[j])bad('los dados no elegidos no cambian',{rolled,fin,picks:r.picks});
   if(globalThis.__codicioso&&dp.length!==tope)bad('repetir sin parar agota exactamente el cupo (2, o todos los FALLO con EXPOSE)',{expose,rolled,picks:r.picks,tope});
   cnt.cambiados+=dp.length;}
 // orden: el atacante modifica (MODIFY_ROLLS p0) antes de la petición del defensor (REACTION modify p1)
 const iA=r.seq.indexOf('MODIFY_ROLLS:p0'),iD=r.seq.indexOf('REACTION:modify:p1');
 if(iD>=0){if(iA<0||iA>iD)bad('1235 antes que 1237: el atacante modifica antes que el defensor',{seq:r.seq});else cnt.ordenOK++;}
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo Obi-Wan (dados por Lesión), Chirpa/Logray (dados de aura) y Hunter (repetición de FALLO del defensor); no se prueban retirar dados (1218, 1225), repeticiones del atacante (1236, 1241) ni «añade/retira resultados» (1235-1244) con efectos reales.','La repetición se mide por recuento (no por qué dado concreto se repite) porque las caras nuevas son aleatorias.']}));
