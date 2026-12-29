// ORÁCULO 154 (independiente): reactiva «The Temple Records Are Quite Complete» (Gran Inquisidor, 471): al ser objetivo de un ataque cuerpo a cuerpo puede cambiar su Postura activa
// ANTES de la tirada (p.38/43 y 1209-1210): la tirada de defensa usa la puntuación y la tabla de la NUEVA cara, +2 dados si el atacante es Usuario de la Fuerza; coste 1 de Fuerza; sólo si se usa.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,cambia:0,noUsa:0,fu:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=15401229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const GI='Grand Inquisitor, Fallen Jedi',dg=D[GI],keys=Object.keys(dg.stanceData);
const EXC=/"type":"(attack_modifier|modify_reroll|cond_dice|cond_def_face|aura_def_face|aura_dice|reroll_faces|dice_[a-z_]*|split_damage|crit_protect|submerge|ally_combat_status)"/;
const pool=Object.keys(D).filter(n=>n!==GI&&D[n].chars===1&&D[n].stanceData&&!(D[n].abilityImpl||[]).some(a=>a.impl&&a.status==='auto'&&EXC.test(JSON.stringify(a.impl))));
const faces=n=>{const o={};for(const k of Object.keys(D[n].stanceData))if(D[n].stanceData[k]&&(D[n].stanceData[k].melee||D[n].stanceData[k].ranged))o[k]=D[n].stanceData[k];return o;};
for(let i=0;i<1600;i++){
 const an=pick(pool),sa=Object.keys(D[an].stanceData).filter(k=>D[an].stanceData[k]&&D[an].stanceData[k].melee);if(!sa.length)continue;
 const ka=pick(sa),k0=pick(keys),usa=rnd()<0.7,k1=keys.find(k=>k!==k0);
 const g=mkg({seed:154000+i,a:[[an,[{x:300,y:300}],{stance:D[an].stanceData[ka],stanceKey:ka,stances:faces(an)}]],b:[[GI,[{x:344,y:300}],{stance:dg.stanceData[k0],stanceKey:k0,stances:faces(GI)}]],force:5});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 {let q=0;while(q++<6){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 g.players[1].force.cur=3;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind==='melee'&&x.target===tg.id&&!x.fort);if(!at)continue;
 let res=null;const prev=globalThis.__ORACLE;globalThis.__ORACLE=(g2,r)=>{if(prev)prev(g2,r);if(!res)res=r;};
 const l0=g.log.length;apply(g,at);let k=0,ofrecida=false,usada=false,cambio=false,antesRoll=true;
 while(k++<40){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
  if(rq.type==='REACTION'&&rq.kind==='targeted'){ofrecida=true;apply(g,usa?la.find(x=>x.type!=='REACT_SKIP')||la[0]:la.find(x=>x.type==='REACT_SKIP'));if(usa)usada=true;continue;}
  if(rq.type==='STANCE_CHOICE'){cambio=true;const c=la.find(x=>x.key===k1);if(!c)bad('471 ofrece la otra cara',{opts:rq.options});apply(g,c||la[0]);continue;}
  if(rq.type==='REACTION'){apply(g,la.find(x=>x.type==='REACT_SKIP')||la[0]);continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='TARGET_PICK'&&x.id==='stop')||la.find(x=>x.type==='DISPLACE_NO')||la[0]);}
 globalThis.__ORACLE=prev;
 const lg=g.log.slice(l0),roll=lg.find(e=>e&&e.t==='roll');if(!roll||!res)continue;
 const U=g.players[1].units[tg.unit]||Object.values(g.players[1].units)[0];
 if(!ofrecida){bad('1209 la reactiva «al ser objetivo» se ofrece con Fuerza ≥ coste',{an,k0});continue;}
 cnt.esc++;
 const fu=(D[an].tags||[]).includes('Force User'),kf=usa?k1:k0,sf=dg.stanceData[kf];
 const eDef=sf.melee.def+(usa&&fu?2:0);
 if(usa){cnt.cambia++;if(!cambio)bad('471 cambia de Postura al usarla',{an});if(fu)cnt.fu++;
  if(g.players[1].force.cur!==2)bad('471 coste 1 de Fuerza',{fuerza:g.players[1].force.cur});}
 else{cnt.noUsa++;if(cambio)bad('471 no cambia si no se usa',{an});if(g.players[1].force.cur!==3)bad('471 sin coste si no se usa',{fuerza:g.players[1].force.cur});}
 if(roll.def.length!==eDef)bad('471 dados de defensa = puntuación de la cara NUEVA'+(usa&&fu?' +2 (Usuario de la Fuerza)':''),{an,fu,usa,k0,kf,esperado:eDef,motor:roll.def.length});
 const ch=g.chars[tg.id],cur=(U&&U.stanceKey)||(ch&&ch.stanceKey);
 if(cur!==undefined&&cur!==kf)bad('471 la Postura activa queda en la cara elegida',{esperado:kf,motor:cur});
}
if(cnt.cambia<300||cnt.noUsa<100||cnt.fu<30)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,pool:pool.length,violaciones:V.length,V,limites:['Sólo el cambio de Postura por 471 (Gran Inquisidor); el de General Anakin (después de acción de combate) y el de Mace Windu no se mide aquí.']}));
