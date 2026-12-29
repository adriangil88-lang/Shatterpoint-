// ORÁCULO 126 (independiente): PERICIA EN ATAQUE Y EN DEFENSA (1139, 1140, 1145, 1146).
// Modelo desde el texto: los resultados de pericia (C en ataque, F en defensa) se SUMAN entre todos los dados de la tirada y se consulta con esa suma la tabla de pericia de la unidad (ataque: tabla de la postura/arma; defensa: tabla de pericia en defensa);
// TODOS los efectos de la fila obtenida se aplican a la tirada: «CRIT»/«HIT» añaden resultados a la tirada de ataque, «BLOCK» a la de defensa, «Dn» sube la reserva de daño; (no se prueban aquí las filas con «X>Y» ni iconos de efecto).
// Para cada ataque a distancia real (dados reales de ataque con +8 dados y defensa con +4 para ampliar el rango de sumas) el oráculo lee la tirada del registro (`roll`: caras de ataque y defensa), cuenta él mismo las pericias, busca la fila
// en su propia tabla (rangos «a-b», «n», «n+») y compara con el resultado final del motor: caras finales de ataque = caras tiradas + CRIT/HIT de la fila de ataque; caras finales de defensa = caras tiradas + BLOCK de la fila de defensa.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,filasAtk:0,filasDef:0,conXPatk:0,conXPdef:0,filaConEfecto:0,omitidas:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20271206;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const fila=(tb,n)=>{for(const [k,v] of tb||[]){let lo,hi;const m=/^(\d+)\+$/.exec(k),r=/^(\d+)-(\d+)$/.exec(k);if(m){lo=+m[1];hi=1e9;}else if(r){lo=+r[1];hi=+r[2];}else{lo=hi=+k;}if(n>=lo&&n<=hi)return String(v).split(',').map(x=>x.trim()).filter(Boolean);}return[];};
const limpia=ts=>ts.every(t=>!/>/.test(t));
const EXC=/tree|option|extra_succ|success|dice|reroll|bonus|add_|cond_|focus|aura|cover|hunker|keyword|armor|protect/;
const pool=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&!(D[n].abilityImpl||[]).some(a=>a.impl&&EXC.test(JSON.stringify(a.impl))));
const cuenta=(arr,f)=>arr.filter(x=>x===f).length;
for(let i=0;i<1400;i++){
 const an=pick(pool),dn=pick(pool);
 const sa=Object.values(D[an].stanceData).find(x=>x&&x.ranged&&x.ranged.table),sdf=Object.values(D[dn].stanceData).find(x=>x&&x.defense&&x.defense.table);if(!sa||!sdf)continue;
 const stA={...sa,ranged:{...sa.ranged,atk:sa.ranged.atk+8}},stD={...sdf,ranged:sdf.ranged?{...sdf.ranged}:sdf.ranged,defense:sdf.defense,...(sdf.ranged?{}:{}),};
 for(const k of ['ranged','melee'])if(stD[k])stD[k]={...stD[k],def:stD[k].def+4};
 const g=mkg({seed:5000+i,a:[[an,[{x:300,y:300}],{stance:stA}]],b:[[dn,[{x:500,y:300}],{stance:stD}]],force:5});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind==='ranged'&&x.target===tg.id);if(!at)continue;
 let res=null;const prev=globalThis.__ORACLE;globalThis.__ORACLE=(g2,r)=>{if(prev)prev(g2,r);if(!res)res=r;};
 const l0=g.log.length;apply(g,at);let k=0;while(k++<40){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='REACT_SKIP')||la.find(x=>x.type==='TREE_PICK')||la[0]);}
 globalThis.__ORACLE=prev;
 const roll=g.log.slice(l0).find(e=>e&&e.t==='roll');if(!roll||!res||!res.atk||!res.def)continue;
 const tA=fila(stA.ranged.table,cuenta(roll.atk,'XP')),tD=fila(stD.defense.table,cuenta(roll.def,'XP'));
 if(!limpia(tA)||!limpia(tD)){cnt.omitidas++;continue;}
 cnt.esc++;if(cuenta(roll.atk,'XP'))cnt.conXPatk++;if(cuenta(roll.def,'XP'))cnt.conXPdef++;if(tA.length||tD.length)cnt.filaConEfecto++;
 const expA=[...roll.atk,...tA.filter(t=>t==='CRIT'||t==='HIT')].sort().join(),expD=[...roll.def,...tD.filter(t=>t==='BLOCK')].sort().join();
 cnt.filasAtk++;if(res.atk.slice().sort().join()!==expA)bad('1139/1140 la fila de la tabla de pericia en ataque (suma de XP) se aplica a la tirada de ataque',{an,xp:cuenta(roll.atk,'XP'),tA,tirada:roll.atk,final:res.atk});
 cnt.filasDef++;if(res.def.slice().sort().join()!==expD)bad('1145/1146 la fila de la tabla de pericia en defensa (suma de XP) se aplica a la tirada de defensa',{dn,xp:cuenta(roll.def,'XP'),tD,tirada:roll.def,final:res.def});
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Se excluyen las filas con «X>Y» (modifican un dado ajeno), iconos de efecto y daño Dn en defensa; el daño Dn de ataque lo mide oracle118/oracle101 y las tablas exactas oracle118.','Solo ataque a distancia con 1 personaje por unidad y sin capacidades que cambien dados; los ataques CaC comparten la ruta pero no se miden aquí.','Los dados se leen del registro `roll`; no se verifica la distribución de las caras (otra auditoría).']}));
