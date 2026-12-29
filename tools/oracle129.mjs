// ORÁCULO 129 (independiente): RESERVAS DE DADOS INICIALES, TIRADA Y MODIFICACIÓN (1212, 1213, 1220, 1228, 1229, 1232-1244).
// Modelo desde el texto: el atacante forma su reserva con tantos dados de ataque como su puntuación de ataque (arma/tipo del ataque) y el defensor tantos de defensa como su puntuación de defensa (para ese tipo de ataque); se tiran todos
// una vez (la tirada es la reserva); las caras son las del dado (ataque: HIT, CRIT, XP, MISS; defensa: BLOCK, XP, MISS); la modificación (añadir/retirar/cambiar/repetir) sólo puede ocurrir DESPUÉS de la tirada inicial, primero sobre la tirada de ataque y después sobre la de defensa, y en cada una el atacante antes que el defensor.
// Para cada ataque (a distancia y cuerpo a cuerpo, unidades sin efectos que alteren dados) compara con la puntuación de la postura y mide el orden de las peticiones MODIFY_ROLLS (paso 6A... antes que 6B...).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,ranged:0,melee:0,modReq:0,pasos:{}};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20281229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXC=/tree|option|dice|reroll|bonus|aura|add_|extra_succ/;
const pool0=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&!(D[n].abilityImpl||[]).some(a=>a.impl&&EXC.test(JSON.stringify(a.impl))));const pool=pool0.length?pool0:Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData);
const FA=new Set(['HIT','CRIT','XP','MISS']),FD=new Set(['BLOCK','XP','MISS']);
const ord=r=>{const m=/^(\d+)([A-Z]?)/.exec(String(r.step||''));return m?+m[1]*10+(m[2]?m[2].charCodeAt(0)-64:0):-1;};
for(let i=0;i<900;i++){
 const an=pick(pool),dn=pick(pool),kind=rnd()<0.5?'ranged':'melee';
 const sa=Object.values(D[an].stanceData).find(x=>x&&x[kind]),sd=Object.values(D[dn].stanceData).find(x=>x&&x[kind]);if(!sa||!sd)continue;
 const gap=kind==='ranged'?Math.min(120,(sa.ranged&&sa.ranged.range||4)*25):4;
 const g=mkg({seed:7000+i,a:[[an,[{x:300,y:300}],{stance:sa}]],b:[[dn,[{x:300+gap+40,y:300}],{stance:sd}]],force:5});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind===kind&&x.target===tg.id&&!x.fort);if(!at)continue;
 const l0=g.log.length;apply(g,at);let k=0;const reqs=[];
 while(k++<40){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;if(rq.type==='MODIFY_ROLLS')reqs.push(rq);const la=legalActions(g);apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='REACT_SKIP')||la.find(x=>x.type==='TREE_PICK')||la[0]);}
 const rolls=g.log.slice(l0).filter(e=>e&&e.t==='roll');
 if(rolls.length!==1){bad('1228 se tira una sola vez la reserva inicial',{an,dn,n:rolls.length});continue;}
 const roll=rolls[0];cnt.esc++;cnt[kind]++;
 const eA=sa[kind].atk,eD=sd[kind].def;
 if(roll.atk.length!==eA)bad('1213 dados de ataque = puntuación de ataque del arma',{an,kind,esperado:eA,tirados:roll.atk.length});
 if(roll.def.length!==eD)bad('1220 dados de defensa = puntuación de defensa',{dn,kind,esperado:eD,tirados:roll.def.length});
 if(!roll.atk.every(f=>FA.has(f)))bad('1229 caras válidas del dado de ataque',{cara:roll.atk});
 if(!roll.def.every(f=>FD.has(f)))bad('1229 caras válidas del dado de defensa',{cara:roll.def});
 if(roll.kind!==kind)bad('1201 el tipo de ataque declarado consta en la tirada',{kind,reg:roll.kind});
 if(roll.tgt!==dn)bad('1208 el blanco es el defensor',{tgt:roll.tgt,dn});
 if(roll.att!==D[an].name&&roll.att!==an)bad('1206 atacante en la tirada',{att:roll.att,an});
 for(const r of reqs){cnt.modReq++;cnt.pasos[r.step]=(cnt.pasos[r.step]||0)+1;
  if(r.atk&&r.atk.length!==roll.atk.length&&k<3)bad('1232 la modificación parte de la tirada inicial',{r:r.atk,roll:roll.atk});}
 for(let j=1;j<reqs.length;j++)if(ord(reqs[j])<ord(reqs[j-1]))bad('1233-1244 la modificación de ataque va antes que la de defensa',{pasos:reqs.map(r=>r.step)});
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo unidades sin efectos que alteren dados/reservas (1216-1226 efectos de añadir/retirar dados no se prueban aquí); no se ejercitan modificaciones reales de caras (1235-1244) porque el pool sin efectos no las ofrece: sólo orden de peticiones y paso.','Atacante vs defensor en el orden de cada modificación (1235/1237...) no medible sin efectos.']}));
