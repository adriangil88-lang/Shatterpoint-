// ORÁCULO 162 (independiente): EFECTOS CON ICONOS DE LAS TABLAS DE PERICIA (no son dados): oracle143/146 sólo miden CRIT/HIT/BLOCK/X>Y/Dn.
// Modelo desde el TEXTO (p.14, 1260-1263 y p.35): la fila de la tabla propia se elige por el nº de XP de la tirada propia. Cada entrada con icono de la tabla del ATACANTE: PIN/STRAIN/DISARM/EXPOSE se aplican al
// defensor (condición, p.35); DISPLACE da la opción de empujar (Desplazamiento); JUMP/HEAL/DASH/REPOSITION/CLIMB son efectos PERSONALES: el jugador atacante puede resolverlos tras el ataque. Entradas de la tabla del
// DEFENSOR: las de condición se aplican al ATACANTE y las personales las decide el defensor DESPUÉS de los efectos del atacante.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,atkIcon:0,defIcon:0,estados:0,personales:0,displace:0,orden:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=16201229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const DICE=/^(CRIT|HIT|BLOCK|D\d+|[A-Z]+>[A-Z]+)$/;
const EST={PIN:'Inmovilizado',STRAIN:'Extenuado',DISARM:'Desarmado',EXPOSE:'Expuesto'},PERS=new Set(['JUMP','HEAL','DASH','REPOSITION','CLIMB']);
const EXC=/"type":"(attack_modifier|modify_reroll|cond_dice|cond_def_face|aura_def_face|aura_dice|reroll_faces|dice_[a-z_]*|split_damage|crit_protect|submerge|ally_combat_status|aura_immunity|immune_heal|cond_replace|keep_control)"/;
const pool=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&!(D[n].abilityImpl||[]).some(a=>a.impl&&a.status==='auto'&&EXC.test(JSON.stringify(a.impl))));
const fila=(t,n)=>{if(!t||n<=0)return[];for(const [r,v] of t){const m=/^(\d+)(?:(\+)|-(\d+))?$/.exec(r);if(!m)continue;const lo=+m[1],hi=m[2]?1e9:m[3]?+m[3]:lo;if(n>=lo&&n<=hi)return v.split(',');}return[];};
const faces=n=>{const o={};for(const k of Object.keys(D[n].stanceData))if(D[n].stanceData[k]&&(D[n].stanceData[k].melee||D[n].stanceData[k].ranged))o[k]=D[n].stanceData[k];return o;};
const iconos=(t)=>t.filter(x=>!DICE.test(x));
const cmp=a=>JSON.stringify(a.slice().sort());
for(let i=0;i<30000;i++){
 const an=pick(pool),dn=pick(pool),kind=rnd()<0.6?'melee':'ranged';
 const ka=Object.keys(D[an].stanceData).filter(k=>D[an].stanceData[k]&&D[an].stanceData[k][kind]&&(D[an].stanceData[k][kind].table||[]).some(([r,v])=>iconos(v.split(',')).length));
 const kd=Object.keys(D[dn].stanceData).filter(k=>D[dn].stanceData[k]&&D[dn].stanceData[k].defense&&D[dn].stanceData[k][kind]&&(D[dn].stanceData[k].defense.table||[]).some(([r,v])=>iconos(v.split(',')).length));
 const sa=rnd()<0.5&&ka.length?pick(ka):pick(Object.keys(D[an].stanceData).filter(k=>D[an].stanceData[k]&&D[an].stanceData[k][kind]));
 const sd=rnd()<0.5&&kd.length?pick(kd):pick(Object.keys(D[dn].stanceData).filter(k=>D[dn].stanceData[k]&&D[dn].stanceData[k].defense&&D[dn].stanceData[k][kind]));
 if(!sa||!sd)continue;const sA=D[an].stanceData[sa],sD=D[dn].stanceData[sd];
 const gap=kind==='ranged'?Math.min(120,(sA.ranged&&sA.ranged.range||4)*25):4;
 const g=mkg({seed:162000+i,a:[[an,[{x:300,y:300}],{stance:sA,stanceKey:sa,stances:faces(an),stamina:90,durability:90}]],b:[[dn,[{x:300+gap+40,y:300}],{stance:sD,stanceKey:sd,stances:faces(dn),stamina:90,durability:90}]],force:0});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 for(let q=0;q<6;q++){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 g.players[0].force.cur=0;g.players[1].force.cur=0;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind===kind&&x.target===tg.id&&!x.fort);if(!at)continue;
 const l0=g.log.length;apply(g,at);let k=0;const pers=[];let displ=0,fin=null;
 while(k++<80){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
  if(rq.type==='PERSONAL'){pers.push([rq.player,rq.token]);apply(g,la.find(x=>x.type==='PERSONAL_SKIP')||la[0]);continue;}
  if(rq.type==='DISPLACE_CHOICE'){displ++;apply(g,la.find(x=>x.type==='DISPLACE_NO')||la[0]);continue;}
  if(rq.type==='REACTION'){apply(g,la.find(x=>x.type==='REACT_SKIP')||la[0]);continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='TARGET_PICK'&&x.id==='stop')||la.find(x=>x.type==='DISPLACE_NO')||la[0]);}
 const lg=g.log.slice(l0),roll=lg.find(e=>e&&e.t==='roll');if(!roll)continue;
 // XP contados sobre la tirada FINAL de cada lado (las conversiones sólo cambian CRIT/HIT/BLOCK, nunca XP; sin modificadores de dados en el pool)
 const xa=roll.atk.filter(f=>f==='XP').length,xd=roll.def.filter(f=>f==='XP').length;
 const ia=iconos(fila(sA[kind].table,xa)),idf=iconos(fila(sD.defense.table,xd));
 cnt.esc++;if(ia.length)cnt.atkIcon++;if(idf.length)cnt.defIcon++;
 const txt=lg.filter(e=>e&&e.t==='announce').map(e=>e.text);
 const A=Object.values(g.players[0].units)[0],B=Object.values(g.players[1].units)[0];
 // estados
 for(const [lado,list,Un,nombre] of [['atk',ia,B,B.name],['def',idf,A,A.name]])for(const ic of list)if(EST[ic]){cnt.estados++;
   if(!txt.some(t=>t.includes(nombre)&&(t.includes(EST[ic])||t.includes('inmune'))))bad('1260-1263 la entrada de condición de la tabla se aplica a la Unidad '+(lado==='atk'?'defensora':'atacante'),{an,dn,sa,sd,kind,lado,ic});}
 // personales
 const ePA=ia.filter(x=>PERS.has(x)).map(x=>'0:'+x),ePD=idf.filter(x=>PERS.has(x)).map(x=>'1:'+x),got=pers.map(([p,t])=>p+':'+t);
 if(ePA.length||ePD.length)cnt.personales++;
 // los efectos que el motor pueda ofrecer además (habilidades) no están en el pool; comparamos conjuntos
 if(cmp(got)!==cmp([...ePA,...ePD]))bad('1260-1263 los efectos personales de las tablas se ofrecen al jugador de la tabla (atacante: tras el ataque; defensor: después)',{an,dn,sa,sd,kind,xa,xd,esperado:[...ePA,...ePD],motor:got});
 else if(ePA.length&&ePD.length){const ord=got.findIndex(x=>x.startsWith('1:'))>got.findIndex(x=>x.startsWith('0:'))&&got.lastIndexOf('0:'+ePA[ePA.length-1].slice(2))<got.findIndex(x=>x.startsWith('1:'));if(ord)cnt.orden++;else bad('857 el atacante resuelve todos sus efectos y luego el defensor',{got});}
 const eD=ia.filter(x=>x==='DISPLACE').length;if(eD)cnt.displace++;
 if(displ!==(eD?Math.min(1,eD)*1:0)&&displ!==eD)bad('1260 DISPLACE de la tabla ofrece el Desplazamiento (una petición por entrada)',{an,dn,esperado:eD,motor:displ});
}
if(cnt.atkIcon<1500||cnt.defIcon<1500||cnt.estados<1000||cnt.personales<1000||cnt.displace<100)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,pool:pool.length,violaciones:V.length,V,limites:['Se mide que el efecto SE OFRECE/APLICA (condición dada, petición personal del token y jugador correctos, petición de Desplazamiento); no el movimiento resultante (oracle145/DISPLACE: otros oráculos).','Pool sin habilidades reactivas/de activación ni modificadores de dados.']}));
