// ORÁCULO 148 (independiente): PASO D/E DEL ATAQUE (1264-1265, 1266, 1397): tras resolver el ataque, el ATACANTE resuelve todas sus capacidades y reglas especiales (en el orden que prefiera) y DESPUÉS el DEFENSOR las suyas.
// Modelo desde el TEXTO: se pide a cada jugador que decida sus reactivas del ataque en ese orden. Atacantes con reactiva propia tras su ataque (General Grievous: tras ataque CaC, coste 2; Jyn Erso: tras su ataque, coste 0, «dos veces») contra defensores con reactiva «después de un ataque dirigido a su unidad» (Deflect/Riposte…). Se comprueba: (a) la petición de reactiva del atacante (si la hay) llega ANTES que la del defensor; (b) la del atacante se ofrece sólo con Fuerza suficiente (coste exacto); (c) la del defensor se ofrece sólo con Fuerza ≥ coste; (d) el jugador de cada petición es el correcto; (e) si el atacante decide usarla, se paga su coste exacto.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,conAtk:0,conDef:0,ambas:0,orden:0,sinFuerza:0,pago:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=21801229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const ATK=['General Grievous','Jyn Erso, Stardust'].filter(n=>D[n]);
const costA=n=>{const a=D[n].abilityImpl.find(x=>x.kind==='R'&&x.status==='auto'&&x.impl&&x.impl.event==='after_own_attack');return a;};
const EXCD=/"type":"(aura_cover|attack_modifier|modify_reroll|cond_dice|cond_def_face|aura_def_face|aura_dice|reroll_faces|dice_[a-z_]*|split_damage|crit_protect|submerge|ally_combat_status)"/;
const defs=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&D[n].abilityImpl.some(a=>a.kind==='R'&&a.status==='auto'&&a.impl&&a.impl.event==='after_attack_resolved'&&a.impl.as==='defender')&&!D[n].abilityImpl.some(a=>a.impl&&a.status==='auto'&&EXCD.test(JSON.stringify(a.impl))));
if(ATK.length<2||defs.length<3)throw new Error('pool pequeño '+ATK.length+' '+defs.length);
for(let i=0;i<500;i++){
 const an=pick(ATK),dn=pick(defs),ab=costA(an);const kind=an==='General Grievous'?'melee':(rnd()<0.5?'melee':'ranged');
 const sa=Object.values(D[an].stanceData).find(x=>x&&x[kind]);if(!sa)continue;
 const fA=pick([0,1,2,3,5]),fD=pick([0,1,2,3,5]);
 const gap=kind==='ranged'?Math.min(110,(sa.ranged&&sa.ranged.range||3)*25):4;
 const g=mkg({seed:81000+i,a:[[an,[{x:300,y:300}]]],b:[[dn,[{x:300+gap+40,y:300}]]],force:5});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 for(let q=0;q<6;q++){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 g.players[0].force.cur=fA;g.players[1].force.cur=fD;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind===kind&&x.target===tg.id&&!x.fort);if(!at)continue;
 const reqs=[];let k=0;apply(g,at);
 while(k++<80){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
  if(rq.type==='REACTION'){reqs.push({player:rq.player,kind:rq.kind,options:[...rq.options],f0:g.players[rq.player].force.cur});const u=la.find(x=>x.type==='REACT_USE');const f0=g.players[rq.player].force.cur;apply(g,u||la.find(x=>x.type==='REACT_SKIP'));reqs[reqs.length-1].gasto=f0-g.players[rq.player].force.cur;continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='TARGET_PICK'&&x.id==='stop')||la.find(x=>x.type==='DISPLACE_NO')||la[0]);}
 cnt.esc++;
 const rA=reqs.filter(r=>r.kind==='after_own'&&r.player===0);
 const dEv=D[dn].abilityImpl.filter(a=>a.kind==='R'&&a.status==='auto'&&a.impl&&a.impl.event==='after_attack_resolved'&&a.impl.as==='defender');
 const rD=reqs.filter(r=>r.player===1&&r.options.some(id=>dEv.some(a=>a.id===id)));
 // (b) la reactiva del atacante sólo con Fuerza suficiente; si el atacante sigue vivo debe ofrecerse con Fuerza ≥ coste
 const costo=ab.force||0;
 if(rA.length){cnt.conAtk++;if(fA<costo)bad('1264 la reactiva del atacante exige su coste de Fuerza',{an,fA,costo});}
 else if(fA>=costo&&an==='Jyn Erso, Stardust'&&(kind==='melee'||kind==='ranged')&&!g.players[0].units[Object.keys(g.players[0].units)[0]].defeated&&!(g.log||[]).some(e=>e&&e.t==='announce'&&/derrotad/i.test(e.text||'')&&e.text.startsWith(an)))bad('1264 el atacante con Fuerza suficiente puede usar su reactiva tras el ataque',{an,fA,reqs:reqs.map(r=>r.kind)});
 else if(fA<costo)cnt.sinFuerza++;
 if(rD.length){cnt.conDef++;const minc=Math.min(...dEv.filter(a=>rD[0].options.includes(a.id)).map(a=>a.force||0));if(rD[0].f0<minc)bad('1266 la reactiva del defensor exige su coste de Fuerza',{dn,fD,minc,f0:rD[0].f0});}
 if(rA.length&&rD.length){cnt.ambas++;const ia=reqs.indexOf(rA[0]),id=reqs.indexOf(rD[0]);if(ia>id)bad('1264-1266 el atacante resuelve sus capacidades ANTES que el defensor',{an,dn,orden:reqs.map(r=>r.player+':'+r.kind)});else cnt.orden++;}
 // (e) pago exacto
 if(rA.length&&rA[0].gasto!==undefined){if(rA[0].gasto!==costo)bad('1264 al usar su reactiva el atacante paga exactamente su coste',{an,costo,gasto:rA[0].gasto});else cnt.pago++;}
}
if(cnt.conAtk<60||cnt.conDef<60||cnt.ambas<20)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,defensores:defs.length,violaciones:V.length,V,limites:['Sólo dos reactivas del atacante tras su ataque (Grievous, Jyn) y las reactivas de defensor del evento after_attack_resolved; otras capacidades del paso D/E (ally_attack, targeted, etc.) no medidas.','El orden entre varias capacidades del MISMO jugador lo elige él (1265/1267): no se mide; efectos sin jugador (1268-1269) sin datos.','Orden de 1209-1210 (efectos al ser blanco empezando por el atacante), 1218 y 1225 no medidos aquí.']}));
