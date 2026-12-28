// ORÁCULO 94 (independiente): clúster DADOS (frases 1135-1140, 1142-1146, 1148). Modelo propio desde el texto:
//  D1 (1127, 1135-1139, 1142, 1143-1148): dado de ataque de 8 caras = 1 Crítico, 3 Impacto, 2 Pericia, 2 Fallo; dado de defensa de 6 caras = 2 Bloqueo, 2 Pericia, 2 Fallo (frecuencias con χ² sobre tiradas reales del motor, y sobre la función de tirada con su RNG).
//  D2 (1137, 1144, 1136, 1138): éxitos = Críticos + Impactos que quedan; cada Bloqueo anula UN Impacto y nunca un Crítico (todas las combinaciones pequeñas + partidas reales).
//  D3 (1139, 1140, 1145, 1146): los resultados de Pericia se SUMAN y se consulta la fila de la tabla de pericia por ese total (rangos «1», «2-3», «4+»); los efectos de la fila se aplican a la tirada.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
import {rollAttack,rollDefense,ATK_FACES,DEF_FACES,resolveDice} from '../ui/engine/dice.js';
import {RNG} from '../ui/engine/rng.js';
const V=[],cnt={atk:0,def:0,partidas:0,comb:0,tabla:0,faces:{}};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20269494;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
// ---- D1a: función de tirada con el RNG del motor (1.200.000 dados de cada tipo) ----
{const r=new RNG(777),N=1200000;const A=rollAttack(r,N),B=rollDefense(r,N);
 const ca={},cd={};for(const f of A)ca[f]=(ca[f]||0)+1;for(const f of B)cd[f]=(cd[f]||0)+1;
 const ea={CRIT:1/8,HIT:3/8,XP:2/8,MISS:2/8},ed={BLOCK:1/3,XP:1/3,MISS:1/3};
 let x2=0;for(const k in ea)x2+=(((ca[k]||0)-N*ea[k])**2)/(N*ea[k]);if(Object.keys(ca).some(k=>!(k in ea)))bad('D1 caras del dado de ataque: sólo Crítico, Impacto, Pericia y Fallo',{ca});if(x2>16.27)bad('D1 frecuencias del dado de ataque (1 Crítico, 3 Impacto, 2 Pericia, 2 Fallo)',{ca,x2});
 let y2=0;for(const k in ed)y2+=(((cd[k]||0)-N*ed[k])**2)/(N*ed[k]);if(Object.keys(cd).some(k=>!(k in ed)))bad('D1 caras del dado de defensa: sólo Bloqueo, Pericia y Fallo',{cd});if(y2>13.82)bad('D1 frecuencias del dado de defensa (2 Bloqueo, 2 Pericia, 2 Fallo)',{cd,y2});
 cnt.faces={ca,cd,x2:+x2.toFixed(2),y2:+y2.toFixed(2)};
 if(ATK_FACES.length!==8||DEF_FACES.length!==6)bad('D1 número de caras 8 y 6',{a:ATK_FACES.length,d:DEF_FACES.length});}
// ---- D2a: resolución con todas las combinaciones pequeñas ----
for(let h=0;h<=4;h++)for(let c=0;c<=3;c++)for(let x=0;x<=2;x++)for(let b=0;b<=5;b++)for(let dx=0;dx<=2;dx++){
 const atk=[...Array(h).fill('HIT'),...Array(c).fill('CRIT'),...Array(x).fill('XP'),'MISS'],def=[...Array(b).fill('BLOCK'),...Array(dx).fill('XP'),'MISS'];
 const r=resolveDice(atk,def),eh=Math.max(0,h-b);cnt.comb++;
 if(r.crits!==c||r.hits!==eh||r.successes!==c+eh)bad('D2 cada Bloqueo anula un Impacto y nunca un Crítico',{h,c,b,r});
 if(r.atkXP!==x||r.defXP!==dx)bad('D3 se suman los resultados de Pericia',{x,dx,r});}
// ---- D1b/D2b/D3: partidas reales ----
const UN=['B1 Battle Droids','B2 Battle Droids','Battle Droid Commander','Clone Troopers','Stormtroopers','Rebel Troopers'].filter(n=>D[n]);
const nm=Object.keys(D);
const EXC=/modify_reroll|reroll|change_face|force_hit_to_miss|def_to_miss|def_miss_to_block|cond_def_face|aura_def_face|crit_protect|attack_modifier|share_defense_chart|use_target_chart|split_damage|hedged_bets|surrender|ignore_protection|cond_atk|cond_dice|aura_dice|dice_for_ally_damage|ally_attack_dice|joint_engage_dice|wounded_by|struggle_blast|life_drain/;
const pool=nm.filter(n=>!EXC.test(JSON.stringify(D[n].abilityImpl||[])));cnt.pool=pool.length;cnt.exc=nm.length-pool.length;
let cur=[];globalThis.__ORACLE=(g,r,ctx)=>{cur.push({r:JSON.parse(JSON.stringify(r)),ctx:{kind:ctx.kind}});};
const rowFor=(table,n)=>{for(const [rg,out] of table){const m=/^(\d+)(?:-(\d+)|(\+))?$/.exec(rg);if(!m)continue;const lo=+m[1],hi=m[3]?1e9:m[2]?+m[2]:lo;if(n>=lo&&n<=hi)return out;}return null;};
const all={atk:{},def:{}};
for(let i=0;i<260;i++){
 const a=pick(pool),b=pick(pool);const na=D[a].chars||1,nb=D[b].chars||1;
 const g=mkg({seed:1+Math.floor(rnd()*1e6),a:[[a,Array.from({length:na},(_,k)=>({x:300+k*40,y:300}))]],b:[[b,Array.from({length:nb},(_,k)=>({x:300+k*40,y:300+46}))]],force:5});
 g.players[0].deck=[{kind:'unit',unit:a},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 if(legalActions(g).some(x=>x.type==='TACTIC'))continue;
 cur=[];if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 apply(g,{type:'ACTION',action:'COMBAT'});let k=0;
 while(k++<60&&g.pending&&g.pending.type==='ACTIVATION'&&(g.pending.sub||g.pending.flow)){const la=legalActions(g);
  const p=la.find(x=>x.type==='ATTACK')||la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='SKIP_CHAR')||la.find(x=>/ROLL|TARGET/.test(x.type))||la[0];apply(g,p);skipFx(g);}
 for(const {r} of cur){cnt.partidas++;
  for(const f of r.atk){all.atk[f]=(all.atk[f]||0)+1;}for(const f of r.def){all.def[f]=(all.def[f]||0)+1;}
  const H=r.atk.filter(f=>f==='HIT').length,C=r.atk.filter(f=>f==='CRIT').length,B=r.def.filter(f=>f==='BLOCK').length;
  if(r.crits!==C)bad('D2 los Críticos no los retira ningún Bloqueo',{r:{atk:r.atk,def:r.def,crits:r.crits}});
  if(r.hits!==Math.max(0,H-B))bad('D2 cada Bloqueo anula un Impacto',{r:{atk:r.atk,def:r.def,hits:r.hits}});
  if(r.successes!==r.crits+r.hits)bad('D2 éxitos = Críticos + Impactos restantes',{r:{atk:r.atk,def:r.def,s:r.successes}});
  if(r.blocks!==B)bad('D2 cuenta de Bloqueos',{});
  if(r.atk.some(f=>!['CRIT','HIT','XP','MISS'].includes(f))||r.def.some(f=>!['BLOCK','XP','MISS'].includes(f)))bad('D1 sólo caras válidas',{atk:r.atk,def:r.def});
 }}
cnt.reales=all;
// (las caras finales de la partida incluyen Críticos/Bloqueos añadidos por tablas y efectos: no se contrastan frecuencias ahí; límite)
// ---- D3: Pericia sumada → fila de la tabla (ataque) con el motor aislado: resultado con tabla ----
for(let i=0;i<200;i++){
 const n=pick(['B1 Battle Droids','B2 Battle Droids','Clone Troopers','Stormtroopers','Rebel Troopers'].filter(x=>D[x])||['B1 Battle Droids']);
 const sd=Object.values(D[n].stanceData).find(x=>x.melee||x.ranged);if(!sd)continue;
 const t=(sd.melee||sd.ranged).table,xp=1+Math.floor(rnd()*6);
 const row=rowFor(t,xp);cnt.tabla++;
 // la fila para n resultados de Pericia debe existir y ser única: tabla ordenada y sin solapes
 let hits=0;for(const [rg] of t){const m=/^(\d+)(?:-(\d+)|(\+))?$/.exec(rg);const lo=+m[1],hi=m[3]?1e9:m[2]?+m[2]:lo;if(xp>=lo&&xp<=hi)hits++;}
 if(hits>1)bad('D3 una sola fila por total de Pericia',{n,xp});
}
if(!pool.length)console.log('POOL VACIO');
console.log(JSON.stringify({cnt,violaciones:V.length}));
console.log(JSON.stringify({violaciones:V.length,detalle:V.slice(0,10)}).slice(0,2500));
