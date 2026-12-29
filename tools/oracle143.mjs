// ORÁCULO 143 (independiente): TABLAS DE PERICIA (1260-1263): el atacante resuelve los efectos de su tabla de pericia en ataque ANTES de que el defensor resuelva los de su tabla en defensa.
// Modelo desde el TEXTO y el libro p.14: la fila de la tabla se elige por el nº de resultados de pericia (XP) de la tirada propia (filas «1», «2-3», «4+»); entradas CRIT/HIT añaden esos resultados a la tirada de ataque; BLOCK añade a la de defensa; «X>Y» cambia un resultado X a Y (HIT>CRIT en la tirada propia de ataque; BLOCK>MISS en la de defensa del rival; en la tabla de defensa CRIT>MISS, HIT>MISS, CRIT>HIT sobre la tirada de ataque del rival); Dn = daño.
// Orden: primero TODA la tabla del atacante, luego TODA la del defensor (las conversiones del defensor pueden actuar sobre CRIT/HIT que acaba de añadir el atacante; las del atacante no pueden actuar sobre BLOCK que el defensor añade después).
// Se calculan las caras finales (multiconjunto) desde la tirada inicial del registro y se comparan con las del motor (res.atk, res.def antes de comparar bloqueos). Sólo tablas con entradas de dados (CRIT, HIT, BLOCK, X>Y, Dn).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,filaA:0,filaD:0,conv:0,ordenOK:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20701229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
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
for(let i=0;i<30000;i++){
 const hcU=pool.filter(n=>Object.values(D[n].stanceData).some(x=>x&&['melee','ranged'].some(w=>x[w]&&x[w].table&&x[w].table.some(r=>r[1].includes('HIT>CRIT')))));const an=(rnd()<0.4&&hcU.length)?pick(hcU):pick(pool),dn=pick(pool),kind=rnd()<0.5?'ranged':'melee';
 const cA=Object.values(D[an].stanceData).filter(x=>x&&x[kind]&&tablaOK(x[kind].table));const sa=cA.find(x=>x[kind].table.some(r=>r[1].includes('HIT>CRIT'))&&rnd()<0.8)||cA[0],sd=Object.values(D[dn].stanceData).find(x=>x&&x[kind]&&x.defense&&tablaOK(x.defense.table));if(!sa||!sd)continue;
 const sA={...sa,[kind]:{...sa[kind],atk:pick([4,6,8])}},sD={...sd,[kind]:{...sd[kind],def:pick([3,5,7])}};
 const gap=kind==='ranged'?Math.min(120,(sA.ranged&&sA.ranged.range||4)*25):4;
 const g=mkg({seed:41000+i,a:[[an,[{x:300,y:300}],{stance:sA}]],b:[[dn,[{x:300+gap+40,y:300}],{stance:sD}]],force:5});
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
 cnt.esc++;
 const m=modelo(roll,sA[kind].table,sD.defense.table);
 if(m.fa.length)cnt.filaA++;if(m.fd.length)cnt.filaD++;if([...m.fa,...m.fd].some(t=>t.includes('>')))cnt.conv++;if(m.fa.includes('HIT>CRIT'))cnt.hc=(cnt.hc||0)+1;
 if(cuenta(m.atk)!==cuenta(res.atk))bad('1260 la tabla de pericia en ataque (y la del defensor después) dejan estas caras en la tirada de ataque',{an,dn,kind,inicial:roll.atk,esperado:m.atk,motor:res.atk,filaA:m.fa,filaD:m.fd});
 if(cuenta(m.def)!==cuenta(res.def))bad('1262 la tabla de pericia en defensa deja estas caras en la tirada de defensa',{an,dn,kind,inicial:roll.def,esperado:m.def,motor:res.def,filaA:m.fa,filaD:m.fd});
 // orden de anuncios de conversión: atacante antes que defensor
 const ia=lg.findIndex(e=>e&&e.t==='announce'&&/su tabla de pericia cambia/.test(e.text||'')&&(e.text||'').startsWith(an)),id=lg.findIndex(e=>e&&e.t==='announce'&&/su tabla de pericia cambia/.test(e.text||'')&&(e.text||'').startsWith(dn));
 if(ia>=0&&id>=0){if(ia>id)bad('1260-1263 la tabla del atacante se resuelve antes que la del defensor',{an,dn,ia,id});else cnt.ordenOK++;}
}
if(cnt.filaA<150||cnt.filaD<150||cnt.conv<60)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo entradas de dados (CRIT, HIT, BLOCK, X>Y, Dn); efectos con iconos (JUMP, HEAL, DISPLACE, estados…) y el daño Dn no se miden aquí.','Se comparan multiconjuntos de caras, no qué dado concreto se convierte; sin modificaciones de tirada (6A/6B) ni reactivas.','La elección de la fila usa XP de la tirada inicial (sin modificaciones previas).']}));
