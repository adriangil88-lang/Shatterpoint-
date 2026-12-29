// Modelo desde el TEXTO y el libro p.14: la fila de la tabla se elige por el nº de resultados de pericia (XP) de la tirada propia (filas «1», «2-3», «4+»); entradas CRIT/HIT añaden esos resultados a la tirada de ataque; BLOCK añade a la de defensa; «X>Y» cambia un resultado X a Y (HIT>CRIT en la tirada propia de ataque; BLOCK>MISS en la de defensa del rival; en la tabla de defensa CRIT>MISS, HIT>MISS, CRIT>HIT sobre la tirada de ataque del rival); Dn = daño.
// Orden: primero TODA la tabla del atacante, luego TODA la del defensor (las conversiones del defensor pueden actuar sobre CRIT/HIT que acaba de añadir el atacante; las del atacante no pueden actuar sobre BLOCK que el defensor añade después).
// Se calculan las caras finales (multiconjunto) desde la tirada inicial del registro y se comparan con las del motor (res.atk, res.def antes de comparar bloqueos). Sólo tablas con entradas de dados (CRIT, HIT, BLOCK, X>Y, Dn).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,filaA:0,filaD:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20901229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const OKTK=/^(CRIT|HIT|BLOCK|D\d+|HIT>CRIT|BLOCK>MISS|CRIT>MISS|HIT>MISS|CRIT>HIT)$/;
const tablaOK=t=>t&&t.length&&t.every(([r,v])=>v.split(',').every(x=>OKTK.test(x)));
const EXC=/"type":"(attack_modifier|modify_reroll|cond_dice|cond_def_face|aura_def_face|aura_dice|reroll_faces|dice_[a-z_]*|split_damage|crit_protect|submerge|ally_combat_status)"/;
const pool=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&!(D[n].abilityImpl||[]).some(a=>a.impl&&a.status==='auto'&&EXC.test(JSON.stringify(a.impl))));

const fila=(t,n)=>{if(!t||n<=0)return[];for(const [r,v] of t){const m=/^(\d+)(?:(\+)|-(\d+))?$/.exec(r);if(!m)continue;const lo=+m[1],hi=m[2]?1e9:m[3]?+m[3]:lo;if(n>=lo&&n<=hi)return v.split(',');}return[];};
const cuenta=a=>{const c={};for(const f of a)c[f]=(c[f]||0)+1;return JSON.stringify(Object.keys(c).sort().map(k=>[k,c[k]]));};
function modelo(roll,tA,tD){let atk=roll.atk.slice(),def=roll.def.slice();
 const xa=atk.filter(f=>f==='XP').length,xd=def.filter(f=>f==='XP').length;
 const conv=(arr,from,to)=>{const i=arr.indexOf(from);if(i>=0)arr[i]=to;};
 for(const t of fila(tA,xa)){if(t==='CRIT'||t==='HIT')atk.push(t);else if(/^D\d+$/.test(t)){}else if(t==='HIT>CRIT')conv(atk,'HIT','CRIT');else if(t==='BLOCK>MISS')conv(def,'BLOCK','MISS');else if(t==='CRIT>MISS')conv(atk,'CRIT','MISS');else if(t==='HIT>MISS')conv(atk,'HIT','MISS');else if(t==='CRIT>HIT')conv(atk,'CRIT','HIT');}
 for(const t of fila(tD,xd)){if(t==='BLOCK')def.push('BLOCK');else if(/^D\d+$/.test(t)){}else if(t==='CRIT>MISS')conv(atk,'CRIT','MISS');else if(t==='HIT>MISS')conv(atk,'HIT','MISS');else if(t==='CRIT>HIT')conv(atk,'CRIT','HIT');else if(t==='HIT>CRIT')conv(atk,'HIT','CRIT');else if(t==='BLOCK>MISS')conv(def,'BLOCK','MISS');}
 return{atk,def,xa,xd,fa:fila(tA,xa),fd:fila(tD,xd)};}
// ORÁCULO 146 (independiente): CARTAS DE POSTURA DE UNA O DOS CARAS (531, 533, 601).
// Modelo desde el TEXTO: cada cara de una carta de Postura contiene su propio árbol, sus puntuaciones de combate cuerpo a cuerpo (O) y a distancia (N) y sus tablas de pericia en ataque y defensa (533); las tablas se consultan al atacar con el arma indicada o al defender (601). Con datos REALES e inalterados de CADA cara (también la segunda cara de las unidades de dos caras, 531) como Postura activa se comprueba: dados de ataque = puntuación de ataque de la cara del atacante para esa arma; dados de defensa = defensa de la cara del defensor (cuerpo a cuerpo: def; a distancia: ranged_def); caras finales = tirada inicial + tabla de pericia de la cara activa del atacante y luego la del defensor.
const dobles=pool.filter(n=>Object.keys(D[n].stanceData).filter(k=>D[n].stanceData[k]&&(D[n].stanceData[k].melee||D[n].stanceData[k].ranged)).length>1);
if(dobles.length<10)throw new Error('pocas unidades de dos caras '+dobles.length);
cnt.caraB=0;cnt.caraA=0;
for(let i=0;i<9000;i++){
 const an=(rnd()<0.6?pick(dobles):pick(pool)),dn=(rnd()<0.6?pick(dobles):pick(pool)),kind=rnd()<0.5?'ranged':'melee';
 const keysA=Object.keys(D[an].stanceData).filter(k=>D[an].stanceData[k]&&D[an].stanceData[k][kind]&&tablaOK(D[an].stanceData[k][kind].table));
 const keysD=Object.keys(D[dn].stanceData).filter(k=>D[dn].stanceData[k]&&D[dn].stanceData[k].defense&&D[dn].stanceData[k][kind]&&tablaOK(D[dn].stanceData[k].defense.table));
 if(!keysA.length||!keysD.length)continue;
 const ka=pick(keysA),kd=pick(keysD),sA=D[an].stanceData[ka],sD=D[dn].stanceData[kd];
 const faces=n=>{const o={};for(const k of Object.keys(D[n].stanceData))if(D[n].stanceData[k]&&(D[n].stanceData[k].melee||D[n].stanceData[k].ranged))o[k]=D[n].stanceData[k];return o;};
 const gap=kind==='ranged'?Math.min(120,(sA.ranged&&sA.ranged.range||4)*25):4;
 const g=mkg({seed:61000+i,a:[[an,[{x:300,y:300}],{stance:sA,stanceKey:ka,stances:faces(an)}]],b:[[dn,[{x:300+gap+40,y:300}],{stance:sD,stanceKey:kd,stances:faces(dn)}]],force:5});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 {let q=0;while(q++<6){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;const t=la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0];apply(g,t);skipFx(g);}}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind===kind&&x.target===tg.id&&!x.fort);if(!at)continue;
 let res=null;const prev=globalThis.__ORACLE;globalThis.__ORACLE=(g2,r)=>{if(prev)prev(g2,r);if(!res)res=r;};
 const l0=g.log.length;apply(g,at);let k=0;
 while(k++<40){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
  if(rq.type==='REACTION'){apply(g,la.find(x=>x.type==='REACT_SKIP'));continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='TARGET_PICK'&&x.id==='stop')||la.find(x=>x.type==='DISPLACE_NO')||la[0]);}
 globalThis.__ORACLE=prev;
 const lg=g.log.slice(l0),roll=lg.find(e=>e&&e.t==='roll');if(!roll||!res||!res.atk||!res.def)continue;
 cnt.esc++;if(ka!==Object.keys(D[an].stanceData)[0])cnt.caraB++;else cnt.caraA++;
 const dA=sA[kind].atk,dD=kind==='melee'?sD.melee.def:sD.ranged_def;
 if(roll.atk.length!==dA)bad('533 dados de ataque = puntuación de la cara activa del atacante',{an,ka,kind,esperado:dA,motor:roll.atk.length});
 if(dD!==undefined&&roll.def.length!==dD)bad('533 dados de defensa = puntuación de la cara activa del defensor',{dn,kd,kind,esperado:dD,motor:roll.def.length});
 const m=modelo(roll,sA[kind].table,sD.defense.table);
 if(m.fa.length)cnt.filaA++;if(m.fd.length)cnt.filaD++;
 if(cuenta(m.atk)!==cuenta(res.atk))bad('601 las tablas de pericia de la cara activa dejan estas caras en la tirada de ataque',{an,ka,dn,kd,kind,inicial:roll.atk,esperado:m.atk,motor:res.atk});
 if(cuenta(m.def)!==cuenta(res.def))bad('601 las tablas de pericia de la cara activa dejan estas caras en la tirada de defensa',{an,ka,dn,kd,kind,inicial:roll.def,esperado:m.def,motor:res.def});
}
if(cnt.caraB<300||cnt.filaA<300||cnt.filaD<300)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,pool:pool.length,dobles:dobles.length,violaciones:V.length,V,limites:['Sólo entradas de dados en tablas (CRIT, HIT, BLOCK, X>Y, Dn); efectos con iconos y el árbol de combate de cada cara no se miden aquí.','El CAMBIO de cara en juego (acciones/capacidades de cambio de Postura) no se ejercita: la cara activa se fija al montar la escena.','Se descartan unidades con modificadores de dados (EXC) y las de varios personajes.']}));
