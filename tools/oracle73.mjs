// ORÁCULO 73 (independiente): clúster ICONOS-EFECTOS (frases 1166-1198). Escenas dirigidas a cada icono de las opciones del árbol de combate de las cartas reales:
//  E1 (1167,1170-1171): efectos DIRIGIDOS (Extenuado, Desarmado, Expuesto, Inmovilizado) → la Unidad del defensor; el atacante NO los recibe.
//  E2 (1176-1179, 1330): recibir un estado que ya se tiene = 1 punto de daño en su lugar (se suma a la reserva de daño); si no, el estado se pone.
//  E3 (1181-1188): efectos PERSONALES de movimiento: Avanzar→advance, Correr→run, Trepar→climb, Saltar→jump, Reposicionar→avance (aunque esté Trabado con Unidad no Herida).
//  E4 (1189): Curación: retirar un estado o un daño de su Unidad o de otra aliada a Alcance 2 (no más lejos).
//  E5 (1172-1173, 1194-1198): el daño de las opciones se acumula en la reserva y se aplica al final (daño = antes + Σ D de las opciones/tabla + duplicados).
import {mkg,act,legalActions,apply,D,mk} from './rt.mjs';
import {rangeMM} from '../ui/engine/geometry.js';
const V=[],cnt={dir:0,dup:0,pers:0,heal:0,sin:0};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const DIR=['STRAIN','DISARM','EXPOSE','PIN'],PER={ADVANCE:['advance'],DASH:['run'],CLIMB:['climb'],JUMP:['jump'],REPOSITION:['advance']};
const ROW=(tbl,n)=>{for(const [rg,tk] of tbl||[]){const m=/^(\d+)(?:-(\d+)|(\+))?$/.exec(rg);if(!m)continue;const lo=+m[1],hi=m[3]?1e9:(m[2]?+m[2]:lo);if(n>=lo&&n<=hi)return tk.split(',').map(s=>s.trim());}return[];};
const path=(tr,target)=>{const E=tr.edges||[];const q=tr.start.map(s=>[s]);const seen=new Set(tr.start);while(q.length){const p=q.shift(),l=p[p.length-1];if(l===target)return p;for(const e of E)if(e[0]===l&&!seen.has(e[1])){seen.add(e[1]);q.push([...p,e[1]]);}}return null;};
let cur=null;globalThis.__ORACLE=(g,res,ctx)=>{if(cur)cur.calls.push({r:JSON.parse(JSON.stringify(res)),kind:ctx.kind});};
const cands={};
for(const n of Object.keys(D)){const u=mk(n,[{x:0,y:0}]);if(!u||!u.stances)continue;for(const [sn,st] of Object.entries(u.stances)){const tr=st.tree;if(!tr||!tr.nodes||!(tr.edges||[]).length)continue;
 for(const [id,nd] of Object.entries(tr.nodes)){const toks=String(nd[2]).split('+').map(s=>s.trim());for(const t of toks){if(!DIR.includes(t)&&!PER[t]&&t!=='HEAL')continue;const p=path(tr,id);if(!p||p.length>3)continue;(cands[t]=cands[t]||[]).push({n,sn,id,p,len:p.length});}}}}
const pickN=(arr,k)=>{const by={};for(const c of arr.sort((a,b)=>a.len-b.len))if(!by[c.n])by[c.n]=c;return Object.values(by).slice(0,k);};
const run=(c,tok,pre)=>{for(let seed=1;seed<=40;seed++){try{
  const g=mkg({seed,a:[[c.n,[{x:300,y:300}],{role:'Primary'}],['Nossor Ri',[{x:300+(pre&&pre.ally||400),y:340}]]],b:[['B1 Battle Droids',[{x:345,y:300}]]],force:5});
  const U=g.players[0].units[c.n];U.stance=U.stances[c.sn];g.players[0].deck=[{kind:'unit',unit:c.n},{kind:'shatterpoint'}];const T=g.players[1].units['B1 Battle Droids'];
  if(pre&&pre.def)for(const s of pre.def)T.status[s]=1;if(pre&&pre.atkDmg){U.damage=2;U.status.PIN=1;g.players[0].units['Nossor Ri'].damage=2;g.players[0].units['Nossor Ri'].status.DISARM=1;}
  const d0=T.damage;cur={calls:[]};act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');let w=0;while(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT')&&w++<10){const l=legalActions(g);apply(g,l.find(x=>x.type==='TACTIC')||l.find(x=>x.type==='TACTIC_CHOOSE')||l.find(x=>x.type==='SKIP_CHAR')||l[0]);}
  const ca=legalActions(g).find(x=>x.type==='ACTION'&&x.action==='COMBAT');if(!ca)continue;apply(g,ca);
  const offers=[];let k=0,okp=true;const want=c.p;let ti=0;
  while(g.pending&&k++<90){const la=legalActions(g);if(!la.length)break;if(g.pending.type==='ACTIVATION'&&!g.pending.sub&&la.some(x=>x.type==='END_ACTIVATION'))break;
   const rq=g.pending.sub&&g.pending.sub.request;if(rq&&rq.type==='PERSONAL'&&rq.token===tok||(rq&&rq.tokens||[]).includes(tok))offers.push({rq:{token:rq.token,tokens:rq.tokens},la:la.map(x=>({t:x.type,kind:x.kind,what:x.what,char:x.char}))});
   const tp=la.filter(x=>x.type==='TREE_PICK');let pick;if(tp.length){const nx=tp.find(x=>x.id===want[ti]);if(nx){pick=nx;ti++;}else pick=tp.find(x=>x.id==='stop')||tp[0];}
   else pick=la.find(x=>/TARGET_PICK|ATTACK_KIND|ATTACK_TARGET|ROLL/.test(x.type))||la.find(x=>x.type==='PERSONAL_MOVE')||la.find(x=>x.type==='PERSONAL_HEAL')||la.find(x=>!/SKIP|PASS|NO|stop/.test(x.type))||la[0];
   apply(g,pick);}
  const res=cur.calls[0];if(!res||!res.r.chosen.includes(c.id))continue;return{g,res:res.r,offers,T,d0,U,tr:U.stance.tree,seed};}catch(e){}}
 return null;};
const sumDOf=(tr,chosen)=>chosen.reduce((s,id)=>s+String(tr.nodes[id][2]).split('+').map(t=>/^D(\d+)$/.exec(t.trim())).filter(Boolean).reduce((x,m)=>x+ +m[1],0),0);
const tblD=(U,res,kind)=>{const t=U.stance[kind==='ranged'?'ranged':'melee'];const xp=res.atk.filter(f=>f==='XP').length;return ROW(t&&t.table,xp).reduce((s,x)=>s+((/^D(\d+)$/.exec(x)||[0,0])[1]|0),0);};
// E1/E2/E5: dirigidos
for(const tok of DIR)for(const c of pickN(cands[tok]||[],6)){
 const r1=run(c,tok,null);if(!r1){cnt.sin++;continue;}cnt.dir++;
 if(r1.T.immune&&Object.keys(r1.T.immune).length)continue;
 const U=g=>g.players[0].units[c.n];
 if(!r1.T.status[tok]&&!r1.res.chosen.some(id=>/(^|\+)(.*)/.test(String(r1.tr.nodes[id][2]))&&String(r1.tr.nodes[id][2]).split('+').includes(tok)))V.push({e:'E1',c,motivo:'opción sin el icono'});
 if(!r1.T.status[tok]&&!r1.T.wounded)V.push({e:'E1',c:c.n+':'+c.id,tok,motivo:'el defensor no recibe el estado dirigido',st:Object.keys(r1.T.status)});
 const atkU=r1.g.players[0].units[c.n];if(atkU.status[tok]&&!(c.n&&false))V.push({e:'E1',c:c.n+':'+c.id,tok,motivo:'el atacante recibe un efecto dirigido',st:Object.keys(atkU.status)});
 // E5 daño con estado nuevo
 const exp=r1.d0+sumDOf(r1.tr,r1.res.chosen)+tblD(atkU,r1.res,'melee')+(()=>{const have=new Set();let dup=0;for(const id of r1.res.chosen)for(const t of String(r1.tr.nodes[id][2]).split('+'))if(DIR.includes(t.trim())){if(have.has(t.trim()))dup++;else have.add(t.trim());}return dup;})();
 if(!r1.T.wounded&&r1.T.damage!==exp&&r1.res&&r1.g.log.length)V.push({e:'E5',c:c.n+':'+c.id,tok,motivo:'daño total ≠ D de la tabla + D de las opciones + duplicados',got:r1.T.damage,exp});
 // E2 duplicado
 const r2=run(c,tok,{def:[tok]});if(!r2)continue;cnt.dup++;
 const au=r2.g.players[0].units[c.n];
 const have=new Set(tok==='EXPOSE'?[]:[tok]);let dup=0; // 1339: Expuesto se pierde tras determinar los resultados (paso 7), antes de las opciones: la opción lo vuelve a poner sin duplicar
 for(const id of r2.res.chosen)for(const t of String(r2.tr.nodes[id][2]).split('+'))if(DIR.includes(t.trim())){if(have.has(t.trim()))dup++;else have.add(t.trim());}
 const exp2=r2.d0+sumDOf(r2.tr,r2.res.chosen)+tblD(au,r2.res,'melee')+dup;
 if(!r2.T.wounded&&r2.T.damage!==exp2)V.push({e:'E2',c:c.n+':'+c.id,tok,motivo:'estado repetido = 1 de daño en su lugar',got:r2.T.damage,exp:exp2,dup});
 if(tok==='EXPOSE'&&!r2.T.status.EXPOSE)V.push({e:'E2',c:c.n+':'+c.id,tok,motivo:'la opción Expuesto tras perder el anterior debe ponerlo'});else if(tok!=='EXPOSE'&&!r2.T.status[tok])V.push({e:'E2',c:c.n+':'+c.id,tok,motivo:'el estado repetido desaparece'});}
// E3: movimientos personales
for(const tok of Object.keys(PER))for(const c of pickN(cands[tok]||[],5)){
 const r=run(c,tok,null);if(!r){cnt.sin++;continue;}cnt.pers++;
 const offered=r.offers.flatMap(o=>o.la.filter(x=>x.t==='PERSONAL_MOVE').map(x=>x.kind));
 if(!r.offers.length)V.push({e:'E3',c:c.n+':'+c.id,tok,motivo:'no se pide el efecto personal'});
 else{for(const k of offered)if(!PER[tok].includes(k)&&!(tok==='ADVANCE'||tok==='DASH')&&true)V.push({e:'E3',c:c.n+':'+c.id,tok,motivo:'tipo de movimiento ofrecido incorrecto',k});
  if(tok==='REPOSITION'&&!offered.length)V.push({e:'E3',c:c.n+':'+c.id,tok,motivo:'Reposicionar no ofrece avance estando Trabado'});
  if(tok==='JUMP'&&offered.some(k=>k!=='jump'))V.push({e:'E3',c:c.n+':'+c.id,tok,motivo:'Saltar ofrece otro tipo',offered:[...new Set(offered)]});
  if(tok==='DASH'&&offered.some(k=>!['run','climb'].includes(k)))V.push({e:'E3',c:c.n+':'+c.id,tok,motivo:'Correr ofrece otro tipo',offered:[...new Set(offered)]});}}
// E4: curación
for(const c of pickN(cands.HEAL||[],6)){
 const near=run(c,'HEAL',{atkDmg:true,ally:60});const far=run(c,'HEAL',{atkDmg:true,ally:150});if(!near||!far){cnt.sin++;continue;}cnt.heal++;
 const heals=r=>r.offers.flatMap(o=>o.la.filter(x=>x.t==='PERSONAL_HEAL'));
 const own=(r,h)=>r.g.chars[h.char]&&r.g.chars[h.char].unit===c.n;
 const hn=heals(near),hf=heals(far);
 if(!hn.some(h=>own(near,h)&&h.what==='damage')&&near.offers.length)V.push({e:'E4',c:c.n+':'+c.id,motivo:'no se ofrece retirar daño de la propia Unidad'});
 if(!hn.some(h=>!own(near,h))&&near.offers.length)V.push({e:'E4',c:c.n+':'+c.id,motivo:'no se ofrece curar a la aliada a Alcance 2'});
 if(hf.some(h=>!own(far,h)))V.push({e:'E4',c:c.n+':'+c.id,motivo:'se ofrece curar a una aliada fuera de Alcance 2'});}
// E6 (1336, 1339): Desarmado del atacante y Expuesto del defensor se pierden al determinar los resultados
for(const c of pickN(cands.PIN||[],4)){const g0=null;
 for(let seed=1;seed<=20;seed++){try{
  const g=mkg({seed,a:[[c.n,[{x:300,y:300}],{role:'Primary'}]],b:[['B1 Battle Droids',[{x:345,y:300}]]],force:5});
  const U=g.players[0].units[c.n];U.status.DISARM=1;const T=g.players[1].units['B1 Battle Droids'];T.status.EXPOSE=1;g.players[0].deck=[{kind:'unit',unit:c.n},{kind:'shatterpoint'}];
  act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');let w=0;while(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT')&&w++<10){const l=legalActions(g);apply(g,l.find(x=>x.type==='TACTIC')||l.find(x=>x.type==='TACTIC_CHOOSE')||l.find(x=>x.type==='SKIP_CHAR')||l[0]);}
  const ca=legalActions(g).find(x=>x.type==='ACTION'&&x.action==='COMBAT');if(!ca)continue;cur={calls:[]};apply(g,ca);let k=0;
  while(g.pending&&k++<90){const la=legalActions(g);if(!la.length)break;if(g.pending.type==='ACTIVATION'&&!g.pending.sub&&la.some(x=>x.type==='END_ACTIVATION'))break;apply(g,la.find(x=>x.type==='TREE_PICK'&&x.id!=='stop')||la.find(x=>!/SKIP|PASS|NO|stop/.test(x.type))||la[0]);}
  if(!cur.calls.length)continue;cnt.e6=(cnt.e6||0)+1;
  const ch=cur.calls[0].r.chosen;const tr=U.stance.tree;const gives=t=>ch.some(id=>String(tr.nodes[id][2]).split('+').includes(t));
  if(U.status.DISARM)V.push({e:'E6',c:c.n,motivo:'el atacante sigue Desarmado tras el ataque'});
  if(T.status.EXPOSE&&!gives('EXPOSE'))V.push({e:'E6',c:c.n,motivo:'el defensor sigue Expuesto tras el ataque'});break;}catch(e){}}}
delete globalThis.__ORACLE;
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,8)},null,1));process.exit(V.length||cnt.dir<10?1:0);
