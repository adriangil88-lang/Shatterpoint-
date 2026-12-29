// ORÁCULO 138 (independiente): FICHAS DE RESGUARDO COMO COBERTURA (1390).
// Modelo desde el texto: «Las unidades también pueden recibir cobertura de fichas de Resguardo»: contra un ataque a distancia (sin terreno entre ambos) la reserva de defensa es Defensa + nº de fichas de Resguardo del defensor (cada ficha = 1 dado de cobertura); contra cuerpo a cuerpo las fichas no dan dados.
// Se fija defensor con k=0..3 fichas tras activar al atacante y se compara el nº de dados de defensa tirados.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
let s=20281238;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXC=/tree|option|dice|reroll|bonus|aura|add_|extra_succ|cover/;
const pool0=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&!(D[n].abilityImpl||[]).some(a=>a.impl&&EXC.test(JSON.stringify(a.impl))));const pool=pool0.length?pool0:Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData);
if(pool.length<4)throw new Error('pool vacío');
const V=[],cnt={esc:0,ranged:0,melee:0,k:{}};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
for(let i=0;i<1500;i++){
 const an=pick(pool),dn=pick(pool),kind=rnd()<0.85?'ranged':'melee',kk=Math.floor(rnd()*4);
 const sa=Object.values(D[an].stanceData).find(x=>x&&x[kind]),sd=Object.values(D[dn].stanceData).find(x=>x&&x[kind]);if(!sa||!sd)continue;
 const gap=kind==='ranged'?Math.min(120,(sa.ranged&&sa.ranged.range||4)*25):4;
 const g=mkg({seed:9000+i,a:[[an,[{x:300,y:300}],{stance:sa}]],b:[[dn,[{x:300+gap+40,y:300}],{stance:sd}]],force:5});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
 g.players[1].units[tg.unit].cover=kk;
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind===kind&&x.target===tg.id&&!x.fort);if(!at)continue;
 const l0=g.log.length;apply(g,at);let k=0;
 while(k++<40){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='REACT_SKIP')||la.find(x=>x.type==='TREE_PICK')||la.find(x=>x.type==='TARGET_PICK')||la.find(x=>x.type==='DISPLACE_NO')||la[0]);}
 const rolls=g.log.slice(l0).filter(e=>e&&e.t==='roll');if(rolls.length!==1)continue;
 const roll=rolls[0];cnt.esc++;cnt[kind]++;cnt.k[kk]=(cnt.k[kk]||0)+1;
 const eD=sd[kind].def+(kind==='ranged'?kk:0);
 if(roll.def.length!==eD)bad('1390 las fichas de Resguardo dan cobertura sólo contra ataques a distancia (1 dado por ficha)',{dn,kind,fichas:kk,base:sd[kind].def,esperado:eD,tirados:roll.def.length});
}
if(cnt.ranged<100)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo sin terreno entre ambos; la cobertura de terreno y las capacidades que usan/retiran Resguardo (oracle12 y otras) no se miden aquí; sólo unidades sin efectos que alteren dados.']}));
