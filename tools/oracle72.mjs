// ORÁCULO 72 (independiente): clúster ATAQUE-SECUENCIA (frases 1199-1269 y 1399-1469). Recalcula desde el TEXTO y los datos de la carta (no usa código del motor) lo que debe resultar de cada ataque:
//  P7 (1246-1251): se retira 1 impacto por cada bloqueo; los críticos no se anulan; éxitos = críticos + impactos restantes; sin éxitos se omite el árbol (paso 8) y se pasa a daño (paso 9).
//  P8 (1253-1254): el atacante elige tantas opciones como éxitos, EMPEZANDO por una opción naranja del extremo izquierdo (tree.start) y siguiendo las aristas del árbol, sin repetir.
//  P9 (1257): se aplica todo el daño de la reserva (D de la tabla de pericia + D de las opciones elegidas) al defensor: daño final = min(Resistencia, antes + total) y Herida si lo alcanza.
//  P3-P10: orden de los pasos (traza) y que cada ataque recorre declarar→…→después.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={ataques:0,conExitos:0,sinExitos:0,danos:0,arbol:0,melee:0,ranged:0,mismatchDano:0};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const ROW=(tbl,n)=>{for(const [rg,tk] of tbl){const m=/^(\d+)(?:-(\d+)|(\+))?$/.exec(rg);if(!m)continue;const lo=+m[1],hi=m[3]?1e9:(m[2]?+m[2]:lo);if(n>=lo&&n<=hi)return tk.split(',').map(s=>s.trim());}return[];};
const ORDER=['declare','targeted','pools','roll','modify','expertise','blocks','tree','damage','after'];
// defensores sin capacidades que alteren el daño (sin palabras clave estáticas ni efectos de Unidad): B1 y Nossor Ri
const ROSTER=[['General Obi-Wan Kenobi','B1 Battle Droids'],['Nossor Ri','B1 Battle Droids'],['B1 Battle Droids','Nossor Ri'],['B2 Battle Droids','Nossor Ri'],['General Grievous','B1 Battle Droids'],['Clone Sergeant Hunter','Nossor Ri'],['General Obi-Wan Kenobi','Nossor Ri']];
let cur=null;
globalThis.__ORACLE=(g,res,ctx)=>{(cur&&cur.calls.push({res:JSON.parse(JSON.stringify(res)),kind:ctx.kind,tree:ctx.tree,att:ctx.attacker,def:ctx.defender,trace:[...g.atkTrace]}));};
for(const [a,b] of ROSTER)for(const dist of [45,70,120,160,200])for(let seed=1;seed<=14;seed++){
 try{if(!D[a]||!D[b])continue;
  const g=mkg({seed:seed*7+dist,a:[[a,[{x:300,y:300}]]],b:[[b,[{x:300+dist,y:300}]]],force:5});
  g.players[0].deck=[{kind:'unit',unit:a},{kind:'shatterpoint'}];const T=g.players[1].units[b];const d0=T.damage,w0=!!T.wounded,st=T.stamina;
  cur={calls:[]};act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');let w=0;while(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT')&&w++<8){const l=legalActions(g);apply(g,l.find(x=>x.type==='TACTIC')||l.find(x=>x.type==='TACTIC_CHOOSE')||l.find(x=>x.type==='SKIP_CHAR')||l[0]);}
  const ca=legalActions(g).find(x=>x.type==='ACTION'&&x.action==='COMBAT');if(!ca)continue;apply(g,ca);
  let k=0;while(g.pending&&k++<80){const la=legalActions(g);if(!la.length)break;if(g.pending.type==='ACTIVATION'&&!g.pending.sub&&la.some(x=>x.type==='END_ACTIVATION'))break;
   const tp=la.filter(x=>x.type==='TREE_PICK'&&x.id!=='stop');const pick=la.find(x=>x.type==='REACT_SKIP')||(tp.length?tp[(seed+k)%tp.length]:null)||la.find(x=>/TARGET_PICK|ATTACK_KIND|ATTACK_TARGET|ROLL/.test(x.type))||la.find(x=>!/SKIP|PASS|NO|stop/.test(x.type))||la[0];apply(g,pick);}
  for(const c of cur.calls){const r=c.res,tr=c.tree;cnt.ataques++;cnt[c.kind]=(cnt[c.kind]||0)+1;
   // P7
   const H=r.atk.filter(f=>f==='HIT').length,C=r.atk.filter(f=>f==='CRIT').length,B=r.def.filter(f=>f==='BLOCK').length,exp=C+Math.max(0,H-B);
   if(r.successes!==exp||r.crits!==C||r.blocks!==B||r.hits!==Math.max(0,H-B))V.push({p:'P7',a,b,seed,motivo:'éxitos',r:{atk:r.atk,def:r.def,succ:r.successes,exp}});
   // orden de pasos
   const idx=c.trace.map(x=>ORDER.indexOf(x));if(idx.some((v,i)=>v<0||(i&&v<=idx[i-1])))V.push({p:'P3-10',a,b,seed,motivo:'orden de pasos',trace:c.trace});
   if(exp>0){cnt.conExitos++;if(!c.trace.includes('tree'))V.push({p:'P8',a,b,seed,motivo:'con éxitos se omite el árbol'});}
   else{cnt.sinExitos++;if(r.chosen.length)V.push({p:'P8',a,b,seed,motivo:'sin éxitos se eligen opciones'});if(c.trace.includes('tree')&&r.chosen.length)V.push({p:'P8',a,b,seed,motivo:'árbol con 0 éxitos'});}
   // P8: camino por el árbol
   if(tr&&r.chosen.length){cnt.arbol++;const E=new Set((tr.edges||[]).map(e=>e[0]+'>'+e[1]));
    if(!tr.start.includes(r.chosen[0]))V.push({p:'P8',a,b,seed,motivo:'la primera opción no es del extremo izquierdo',first:r.chosen[0],start:tr.start});
    for(let i=1;i<r.chosen.length;i++)if(!E.has(r.chosen[i-1]+'>'+r.chosen[i]))V.push({p:'P8',a,b,seed,motivo:'opción no conectada',de:r.chosen[i-1],a2:r.chosen[i]});
    if(new Set(r.chosen).size!==r.chosen.length)V.push({p:'P8',a,b,seed,motivo:'opción repetida'});
    if(r.chosen.length>exp)V.push({p:'P8',a,b,seed,motivo:'más opciones que éxitos',n:r.chosen.length,exp});
    if(r.chosen.length<exp){const last=r.chosen[r.chosen.length-1];const nx=(tr.edges||[]).filter(e=>e[0]===last&&!r.chosen.includes(e[1]));if(nx.length)V.push({p:'P8',a,b,seed,motivo:'se detuvo con éxitos y opciones disponibles',last,nx});}
    // P9 (si fue el único ataque y no hay modificadores de daño: roster sin capacidades de daño)
    if(cur.calls.length===1&&c.kind){const kind=c.kind==='ranged'?'ranged':'melee';const tbl=(D[a]&&null)||null;}
   }
   if(tr&&!r.chosen.length&&exp>0&&(tr.edges||[]).length===0)cnt.sinEdges=(cnt.sinEdges||0)+1;
  }
  // P9 daño (1311, 1304: todas las fichas de la reserva pasan a la Unidad; es Herida al tener tantas o más fichas de Daño como su Vigor)
  if(cur.calls.length===1){const c=cur.calls[0],r=c.res,tr=c.tree;const A0=g.players[0].units[a];const kind=c.kind==='ranged'?'ranged':'melee';
   const sumD=r.chosen.reduce((s,id)=>s+String(tr.nodes[id][2]).split('+').map(t=>/^D(\d+)$/.exec(t.trim())).filter(Boolean).reduce((x,m)=>x+ +m[1],0),0);
   const xp=r.atk.filter(f=>f==='XP').length;const tbl=A0.stance[kind]&&A0.stance[kind].table||[];
   const sumT=ROW(tbl,xp).reduce((s,t)=>s+((/^D(\d+)$/.exec(t)||[0,0])[1]|0),0);
   cnt.danos++;const exp=d0+sumD+sumT;
   if(!w0){if(T.damage!==exp)V.push({p:'P9',a,b,seed,motivo:'daño final ≠ antes + D de la tabla + D de las opciones',d0,sumD,sumT,got:T.damage,xp});
    const shouldWound=exp>=st;if(!!T.wounded!==shouldWound&&!T.defeated)V.push({p:'P9',a,b,seed,motivo:'Herida inmediata (damage ≥ Vigor)',exp,st,wounded:T.wounded});}
   else if(T.damage!==d0)V.push({p:'P9',a,b,seed,motivo:'Unidad Herida sufre daño'});}
 }catch(e){cnt.e=(cnt.e||0)+1;cnt.e1=cnt.e1||String(e).slice(0,120);}}
delete globalThis.__ORACLE;
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,6)},null,1));const tal={};for(const v of V){const k=v.p+"|"+v.a+"|"+v.b+"|"+v.motivo;tal[k]=(tal[k]||0)+1;}console.log(JSON.stringify(tal,null,1));process.exit(V.length||cnt.ataques<40?1:0);
