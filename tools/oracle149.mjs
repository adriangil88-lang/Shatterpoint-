// ORÁCULO 149 (independiente): EFECTOS QUE SE INICIAN CUANDO UN PERSONAJE SE CONVIERTE EN EL BLANCO DE UN ATAQUE (1209-1210).
// Modelo desde el TEXTO: antes de formar las reservas de dados (paso 4.A.I) se resuelven los efectos que se inician cuando un personaje es el blanco de un ataque (empezando por el atacante; en los datos sólo el defensor tiene reactivas de este tipo). Las reactivas «cuando un personaje de esta Unidad es el blanco de un ataque [CaC/a distancia/cualquiera]» (Vader CaC, Obi-Wan a distancia, Ki-Adi cualquiera, Grand Inquisitor CaC, Luke CaC) se ofrecen al defensor SÓLO si el tipo de ataque coincide y con Fuerza ≥ coste (1), ANTES de la tirada de dados, y nunca al atacante. Si se usa, se paga 1 de Fuerza; «tras resolverse el ataque, si la tirada contenía FALLO el atacante sufre 3 de daño» (Vader, Obi-Wan, Ki-Adi): daño al atacante = 3 si hubo uso y FALLO, 0 si no.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,ofrecida:0,noOfrecidaTipo:0,noOfrecidaFuerza:0,usada:0,dano3:0,dano0:0,antesTirada:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=21901229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const DEF=[];for(const n in D)if(D[n].chars===1&&D[n].stanceData)for(const a of D[n].abilityImpl||[])if(a.kind==='R'&&a.status==='auto'&&a.impl&&a.impl.event==='targeted'&&a.impl.as==='defender')DEF.push([n,a]);
const EXCD=/"type":"(aura_cover|attack_modifier|modify_reroll|cond_dice|cond_def_face|aura_def_face|aura_dice|reroll_faces|dice_[a-z_]*|split_damage|crit_protect|submerge|ally_combat_status)"/;
const ATT=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&Object.values(D[n].stanceData).some(x=>x&&x.melee)&&Object.values(D[n].stanceData).some(x=>x&&x.ranged)&&!D[n].abilityImpl.some(a=>a.impl&&a.status==='auto'&&EXCD.test(JSON.stringify(a.impl))));
if(DEF.length<5||ATT.length<5)throw new Error('pool pequeño '+DEF.length+' '+ATT.length);
for(let i=0;i<1500;i++){
 const [dn,ab]=pick(DEF),an=pick(ATT),kind=rnd()<0.5?'melee':'ranged';
 const sa=Object.values(D[an].stanceData).find(x=>x&&x[kind]);if(!sa)continue;
 const gap=kind==='ranged'?Math.min(110,(sa.ranged.range||3)*25):4;
 const g=mkg({seed:91000+i,a:[[an,[{x:300,y:300}],{stamina:40,durability:40}]],b:[[dn,[{x:300+gap+40,y:300}]]],force:5});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 for(let q=0;q<6;q++){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 const fD=pick([0,1,2,5]);g.players[1].force.cur=fD;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind===kind&&x.target===tg.id&&!x.fort);if(!at)continue;
 const U0=Object.values(g.players[0].units)[0],U1=Object.values(g.players[1].units)[0];const dmg0=U0.damage||0;
 let res=null;const prev=globalThis.__ORACLE;globalThis.__ORACLE=(g2,r)=>{if(prev)prev(g2,r);if(!res)res=r;};
 const l0=g.log.length;apply(g,at);let k=0,reqT=null,usada=false,rollesAntes=false,fBefore=null;
 while(k++<80){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
  if(rq.type==='REACTION'){if(rq.kind==='targeted'&&!reqT){reqT={player:rq.player,options:[...rq.options],rolled:g.log.slice(l0).some(e=>e&&e.t==='roll')};fBefore=g.players[rq.player].force.cur;}
   const u=rq.kind==='targeted'&&la.find(x=>x.type==='REACT_USE'&&x.id===ab.id);if(u){usada=true;apply(g,u);}else apply(g,la.find(x=>x.type==='REACT_SKIP'));continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='TARGET_PICK'&&x.id==='stop')||la.find(x=>x.type==='DISPLACE_NO')||la[0]);}
 globalThis.__ORACLE=prev;
 if(!res)continue;cnt.esc++;
 const tipoOK=ab.impl.attack==='any'||ab.impl.attack===kind;const coste=ab.force||0;
 const ofrecida=!!(reqT&&reqT.options.includes(ab.id));
 if(!tipoOK&&ofrecida)bad('1209 la reactiva sólo se ofrece ante el tipo de ataque que indica',{dn,kind,attack:ab.impl.attack});
 if(!tipoOK){cnt.noOfrecidaTipo++;continue;}
 if(fD<coste){if(ofrecida)bad('1209 la reactiva exige su coste de Fuerza',{dn,fD,coste});else cnt.noOfrecidaFuerza++;continue;}
 if(!ofrecida){bad('1209 con Fuerza suficiente y tipo correcto el defensor puede usar su reactiva al ser blanco',{dn,kind,fD,reqT});continue;}
 cnt.ofrecida++;
 if(reqT.player!==1)bad('1209 la reactiva la decide el jugador defensor',{dn,player:reqT.player});
 if(reqT.rolled)bad('1209 los efectos al ser blanco se resuelven ANTES de formar y tirar los dados',{dn,kind});else cnt.antesTirada++;
 if(usada){cnt.usada++;if(g.players[1].force.cur>fBefore-coste&&!/Chopper/.test(dn))bad('1209 al usarla se paga su coste',{dn,fBefore,ahora:g.players[1].force.cur,coste});}
 if(ab.impl.ops.some(o=>o.op==='damage_attacker_if_block')){const d=(U0.damage||0)-dmg0+(U0.wounded?0:0);const esp=(usada&&res.fails>0)?3:0;
  if(U0.defeated||U0.wounded){continue;}
  if(d!==esp)bad('1209 tras el ataque, si la tirada tuvo FALLO el atacante sufre 3 de daño sólo si se usó la reactiva',{dn,an,kind,usada,fails:res.fails,d,esp});else esp?cnt.dano3++:cnt.dano0++;}
}
if(cnt.ofrecida<200||cnt.usada<150||cnt.dano3<20||cnt.dano0<20||cnt.noOfrecidaTipo<50||cnt.noOfrecidaFuerza<50)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,defensores:DEF.length,atacantes:ATT.length,violaciones:V.length,V,limites:['Sólo las reactivas «targeted» de defensor (Vader, Obi-Wan, Ki-Adi, Grand Inquisitor, Luke); sus efectos se miden sólo para el daño al atacante (3 por FALLO); cobertura de Obi-Wan, cambio de postura del Inquisidor y curación de Luke no.','El «empezando por el atacante» (1210) no se mide: ningún atacante tiene efectos al ser blanco en los datos.','Reactivas de aliado (ally_targeted: Dooku, Paz Vizsla) no medidas aquí.']}));
