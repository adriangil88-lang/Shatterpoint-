// ORÁCULO 144 (independiente): EL ATAQUE (1102-1104).
// Modelo desde el TEXTO: (1102) al atacar, el personaje elige como blanco a UN personaje ENEMIGO (vivo): ningún ATTACK ofrecido apunta a un aliado, a sí mismo o a un personaje derrotado, y el ataque elegido tira contra ese personaje; (1103) el personaje que ataca es el atacante y el blanco es el defensor: los dados de ataque salen de la puntuación de ataque del atacante y los de defensa de la puntuación de defensa del defensor (se prueba con puntuaciones asimétricas: ataque 7/defensa 0 contra ataque 0/defensa 5; si los papeles se invirtieran los números cambiarían), y la tirada consta con atacante y defensor correctos;
// (1104) se crean las reservas de ataque y defensa, se tiran, se modifican los resultados y por último se comparan: la traza del ataque recorre declarar → blanco → reservas → tirada → modificación → (pericia) → bloqueos → daño, en ese orden, y las reservas se forman antes de tirar (tamaño = puntuación) y la comparación (éxitos = CRIT + max(0, HIT − BLOCK)) usa las caras finales.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,ofertas:0,ranged:0,melee:0,ordenOK:0,cmpOK:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20801229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXC=/"type":"(aura_cover|attack_modifier|modify_reroll|cond_dice|cond_def_face|aura_def_face|aura_dice|reroll_faces|dice_[a-z_]*|split_damage|crit_protect|submerge|ally_combat_status)"/;
const pool=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&!(D[n].abilityImpl||[]).some(a=>a.impl&&a.status==='auto'&&EXC.test(JSON.stringify(a.impl))));
if(pool.length<20)throw new Error('pool pequeño '+pool.length);
const ORDEN=['declare','targeted','pools','roll','modify','expertise','blocks','tree','damage','after'];
for(let i=0;i<2500;i++){
 const an=pick(pool),dn=pick(pool),ally=pick(pool),kind=rnd()<0.5?'ranged':'melee';
 const sa=Object.values(D[an].stanceData).find(x=>x&&x[kind]),sd=Object.values(D[dn].stanceData).find(x=>x&&x[kind]&&x.defense);if(!sa||!sd)continue;
 const A=pick([3,5,7]),Dd=pick([2,4,5]);
 const sA={...sa,[kind]:{...sa[kind],atk:A,def:0}},sD={...sd,[kind]:{...sd[kind],atk:0,def:Dd}};
 const gap=kind==='ranged'?Math.min(110,(sA.ranged&&sA.ranged.range||4)*25):4;
 const g=mkg({seed:51000+i,a:[[an,[{x:300,y:300}],{stance:sA}],[ally,[{x:60,y:840}]]],b:[[dn,[{x:300+gap+40,y:300}],{stance:sD}]],force:5});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 let hubo=false;{let q=0;while(q++<6){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;hubo=true;const t=la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0];apply(g,t);skipFx(g);}}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 if(hubo){cnt.conTactica=(cnt.conTactica||0)+1;}
 apply(g,{type:'ACTION',action:'COMBAT'});
 const ofr=legalActions(g).filter(x=>x.type==='ATTACK');
 for(const o of ofr){cnt.ofertas++;const c=g.chars[o.target];if(!c||c.owner!==1||c.defeated)bad('1102 el blanco de todo ataque es un personaje enemigo vivo',{an,o,owner:c&&c.owner});}
 const tg=Object.values(g.chars).find(c=>c.owner===1);const at=ofr.find(x=>x.kind===kind&&x.target===tg.id&&!x.fort);if(!at)continue;
 let res=null,ctx=null;const prev=globalThis.__ORACLE;globalThis.__ORACLE=(g2,r,c)=>{if(prev)prev(g2,r,c);if(!res){res=r;ctx={trace:[...g2.atkTrace],att:c&&c.attacker,def:c&&c.defender};}};
 const l0=g.log.length;apply(g,at);let k=0;
 while(k++<40){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
  if(rq.type==='REACTION'){apply(g,la.find(x=>x.type==='REACT_SKIP'));continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='TARGET_PICK'&&x.id==='stop')||la.find(x=>x.type==='DISPLACE_NO')||la[0]);}
 globalThis.__ORACLE=prev;
 const roll=g.log.slice(l0).find(e=>e&&e.t==='roll');if(!roll||!res||!ctx)continue;
 cnt.esc++;cnt[kind]++;
 if(roll.atk.length!==A)bad('1103 dados de ataque = ataque del ATACANTE',{an,kind,A,n:roll.atk.length});
 if(roll.def.length!==Dd)bad('1103 dados de defensa = defensa del DEFENSOR',{dn,kind,Dd,n:roll.def.length});
 if(roll.att!==an||roll.tgt!==dn)bad('1103 atacante y defensor constan en la tirada',{an,dn,att:roll.att,tgt:roll.tgt});
 if(!ctx.att||ctx.att.owner!==0||!ctx.def||ctx.def.owner!==1)bad('1102-1103 el atacante es del jugador activo y el defensor es enemigo',{att:ctx.att&&ctx.att.owner,def:ctx.def&&ctx.def.owner});
 const idx=ctx.trace.map(x=>ORDEN.indexOf(x));
 if(idx.some((v,j)=>v<0||(j&&v<=idx[j-1]))||!['declare','pools','roll','modify','blocks'].every(x=>ctx.trace.includes(x)))bad('1104 reservas → tirada → modificación → comparación (orden de pasos)',{trace:ctx.trace});else cnt.ordenOK++;
 const c=res.atk.filter(f=>f==='CRIT').length,h=res.atk.filter(f=>f==='HIT').length,b=res.def.filter(f=>f==='BLOCK').length;
 const exp=c+Math.max(0,h-b);if(res.successes!==undefined&&res.successes!==exp)bad('1104 la comparación usa las caras finales: éxitos = CRIT + max(0, HIT − BLOCK)',{atk:res.atk,def:res.def,exp,motor:res.successes});else cnt.cmpOK++;
}

// 1102: un personaje enemigo derrotado no es blanco válido (escena aparte: segundo equipo enemigo derrotado, sin atacar)
for(let i=0;i<300;i++){
 const an=pick(pool),dn=pick(pool),dead=pick(pool.filter(n=>n!==dn)),kind=rnd()<0.5?'ranged':'melee';
 const sa=Object.values(D[an].stanceData).find(x=>x&&x[kind]);if(!sa)continue;
 const gap=kind==='ranged'?60:4;
 const g=mkg({seed:61000+i,a:[[an,[{x:300,y:300}],{stance:sa}]],b:[[dn,[{x:300+gap+40,y:300}]],[dead,[{x:300+gap+40,y:330}]]],force:5});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 {let q=0;while(q++<6){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 const m=Object.values(g.chars).filter(c=>c.owner===1&&c.unit===dead);if(!m.length)continue;
 for(const c of m)c.defeated=true;g.players[1].units[dead].defeated=true;
 apply(g,{type:'ACTION',action:'COMBAT'});
 const ofr=legalActions(g).filter(x=>x.type==='ATTACK');cnt.muertoEsc=(cnt.muertoEsc||0)+1;
 if(ofr.some(o=>m.some(c=>c.id===o.target)))bad('1102 un personaje derrotado no puede ser blanco',{an,dead});
 if(ofr.length)cnt.muertoConOtros=(cnt.muertoConOtros||0)+1;
}
if(cnt.ranged<300||cnt.melee<300)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,pool:pool.length,violaciones:V.length,V,limites:['Sólo ataques sin capacidades que alteren dados; la comparación se mide sobre res.atk/res.def finales y res.successes cuando el motor lo expone; los efectos que añaden dados al atacante/defensor se miden en oráculos 129-132.','El objetivo ficha/fuerte (fort) se excluye (otro blanco).']}));
