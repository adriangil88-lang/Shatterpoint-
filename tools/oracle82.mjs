// ORÁCULO 82 (independiente): clúster POSTURA-DATOS (frases 598-608, 614, 632-635).
//  A1 (603-604, 606-607): el nº de dados de ataque que tira el personaje es el número superior (triángulo gris) de la puntuación del tipo de ataque (O cuerpo a cuerpo / N a distancia) y el de dados de defensa el inferior (cuadrado azul) de la puntuación del MISMO tipo del defensor.
//    Se reproduce la tirada previa desde la semilla (dados de ataque y luego de defensa) y se elige una semilla SIN pericias (la tabla de pericia no añade ni modifica nada), de modo que las caras finales deben coincidir exactamente con las del modelo. Se recorren las 136 unidades y todas sus posturas, como atacante y como defensor frente a B1.
//  A2 (634): el ataque a distancia (N) tiene el alcance (G) de la tabla: ofrecido ⇔ distancia de peana ≤ G (3, 4 o 5 según la carta).
//  A3 (635): sólo se ataca cuerpo a cuerpo (O) a personajes con los que se está trabado (≤ G2 y misma altura).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
import {RNG} from '../ui/engine/rng.js';
const V=[],cnt={a1:0,a1Atk:0,a1Def:0,sinMod:0,a2:0,a2Ofrecido:0,a3:0,omitidos:0,porRango:{}};
const AF=['CRIT','HIT','HIT','HIT','XP','XP','MISS','MISS'],DF=['BLOCK','BLOCK','XP','XP','MISS','MISS'];
const pre=(s,nA,nD)=>{const r=new RNG(1);r.s=s;const a=Array.from({length:nA},()=>AF[r.int(8)]);const d=Array.from({length:nD},()=>DF[r.int(6)]);return{a,d};};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const DICEAB=/aura_def_face|change_face|reroll_|def_to_miss|surrender_|attack_modifier|dmg_for_dice|aura_cover|"Cover"|add_defense_dice|add_dice|fixed_dice|ally_attack_dice|aura_atk|extra_dice|force_hit_to_miss/;
const modDice=n=>DICEAB.test(JSON.stringify((D[n].abilityImpl||[]).map(a=>a.impl||{})));   // unidades con capacidades que cambian dados/caras (se excluyen de A1: otras reglas)
let cur=null;globalThis.__ORACLE=(g,res,ctx)=>{cur&&cur.calls.push({res:JSON.parse(JSON.stringify(res)),kind:ctx.kind});};
let lc=4242;const lr=()=>(lc=(lc*1103515245+12345)&0x7fffffff)/0x7fffffff;
const bad=(o)=>{V.push(o);};
const stanceKeys=n=>Object.keys(D[n].stanceData||{}).filter(k=>D[n].stanceData[k].melee||D[n].stanceData[k].ranged);
const L={3:152.4,4:203.2,5:254};
function setup(a,b,stA,stB,dist){
 const g=mkg({seed:11,a:[[a,[{x:300,y:300}]]],b:[[b,[{x:300+dist,y:300}]]],force:5});
 const UA=g.players[0].units[a],UB=g.players[1].units[b];
 if(stA&&UA.stances[stA])UA.stance=UA.stances[stA];if(stB&&UB.stances[stB])UB.stance=UB.stances[stB];
 g.players[0].deck=[{kind:'unit',unit:a},{kind:'shatterpoint'}];return g;}
function toCombat(g){act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');let w=0;while(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT')&&w++<8){const l=legalActions(g);apply(g,l.find(x=>x.type==='TACTIC')||l.find(x=>x.type==='TACTIC_CHOOSE')||l.find(x=>x.type==='SKIP_CHAR')||l[0]);}
 return legalActions(g).find(x=>x.type==='ACTION'&&x.action==='COMBAT');}
// A1
function a1(a,b,stA,stB,kind){
 const dist=kind==='melee'?45:Math.min(200,0);const d=kind==='melee'?45:140;
 const g=setup(a,b,stA,stB,d);const UA=g.players[0].units[a],UB=g.players[1].units[b];
 const as=UA.stance[kind];if(!as||as.atk==null)return;
 const dd=UB.stance[kind]||(kind==='ranged'&&UB.stance.ranged_def!=null?{def:+UB.stance.ranged_def}:null);if(!dd)return;
 if(modDice(a)||modDice(b)){cnt.excluidasPorCapacidad=(cnt.excluidasPorCapacidad||0)+1;return;}
 const nA=+as.atk,nD=+dd.def;if(kind==='ranged'&&(+as.range<3))return;
 let s0=null;for(let t=0;t<30000&&s0===null;t++){const s=Math.floor(lr()*4e9)+1;const p=pre(s,nA,nD);if(!p.a.includes('XP')&&!p.d.includes('XP'))s0=s;}
 if(s0===null){cnt.omitidos++;return;}
 const m=pre(s0,nA,nD);cur={calls:[]};
 let ca;try{ca=toCombat(g);}catch(e){cnt.omitidos++;return;}if(!ca){cnt.omitidos++;return;}
 g.rngState=s0;apply(g,ca);
 let k=0;while(g.pending&&k++<80){const la=legalActions(g);if(!la.length)break;if(g.pending.type==='ACTIVATION'&&!g.pending.sub&&la.some(x=>x.type==='END_ACTIVATION'))break;
  const at=la.filter(x=>x.type==='ATTACK'&&x.kind===kind);const tp=la.filter(x=>x.type==='TREE_PICK'&&x.id!=='stop');
  const pick=(at.length?at[0]:null)||(tp.length?tp[k%tp.length]:null)||la.find(x=>/TARGET_PICK|ATTACK_KIND|ATTACK_TARGET|ROLL/.test(x.type))||la.find(x=>!/SKIP|PASS|NO|stop/.test(x.type))||la[0];if(cur.calls.length===0)g.rngState=s0;apply(g,pick);}
 if(cur.calls.length!==1){cnt.omitidos++;return;}
 const r=cur.calls[0].res;cnt.a1++;
 if(JSON.stringify(r.atk)!==JSON.stringify(m.a)){bad({p:'A1 dados de ataque',a,b,stA,kind,esperado:nA,motor:r.atk.length,caras:[m.a.join(),r.atk.join()]});}else cnt.a1Atk++;
 if(JSON.stringify(r.def)!==JSON.stringify(m.d)){bad({p:'A1 dados de defensa',a,b,stB,kind,esperado:nD,motor:r.def.length,caras:[m.d.join(),r.def.join()]});}else cnt.a1Def++;
}
const units=Object.keys(D).filter(n=>D[n].stanceData&&n!=='B1 Battle Droids'&&stanceKeys(n).length);
for(const n of units)for(const sk of stanceKeys(n)){
 const st=sk;for(const kind of ['melee','ranged']){
  try{a1(n,'B1 Battle Droids',st,null,kind);}catch(e){cnt.err=(cnt.err||0)+1;cnt.err1=cnt.err1||(n+': '+String(e).slice(0,100));}
  try{a1('B1 Battle Droids',n,null,st,kind);}catch(e){cnt.err=(cnt.err||0)+1;cnt.err1=cnt.err1||(n+' def: '+String(e).slice(0,100));}
 }}
delete globalThis.__ORACLE;
// A2/A3: ofrecer ATAQUE según el alcance de la carta (G3-G5) y el cuerpo a cuerpo sólo trabado
const offered=(a,b,stA,dist,z,kind)=>{const g=setup(a,b,stA,null,dist);const ca0=Object.values(g.chars).find(c=>c.owner===0),ct=Object.values(g.chars).find(c=>c.owner===1);ct.z=z||0;
 const co=toCombat(g);if(!co)return null;apply(g,co);return legalActions(g).some(x=>x.type==='ATTACK'&&x.kind===kind&&x.target===ct.id);};
for(const n of units){for(const sk of stanceKeys(n)){const sd=D[n].stanceData[sk];
 if(sd.ranged&&sd.ranged.range>=3){const R=+sd.ranged.range;cnt.porRango[R]=(cnt.porRango[R]||0)+1;
  for(const dx of [-0.5,0,0.5]){const gap=L[R]+dx;const dist=gap+40;try{const o=offered(n,'B1 Battle Droids',sk,dist,0,'ranged');if(o===null)continue;cnt.a2++;if(o)cnt.a2Ofrecido++;const exp=gap<=L[R]+1e-9;
    if(o!==exp)bad({p:'A2 alcance de la carta',n,sk,R,gap,esperado:exp,motor:o});}catch(e){cnt.err=(cnt.err||0)+1;}}}
 if(sd.melee){for(const [gap,z,exp] of [[30,0,true],[76,0,true],[77,0,false],[30,100,false],[30,50,true]]){try{const o=offered(n,'B1 Battle Droids',sk,gap+40,z,'melee');if(o===null)continue;cnt.a3++;if(o!==exp)bad({p:'A3 cuerpo a cuerpo sólo trabado',n,sk,gap,z,esperado:exp,motor:o});}catch(e){cnt.err=(cnt.err||0)+1;}}}
 break;}}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,4),porUnidad:Object.entries(V.reduce((o,v)=>{const k=v.p+"|"+(v.a==='B1 Battle Droids'?v.b:v.a)+"|"+(v.esperado+"→"+v.motor);o[k]=(o[k]||0)+1;return o},{}))},null,1));process.exit(V.length?1:0);
