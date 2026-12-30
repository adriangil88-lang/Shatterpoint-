// ORÁCULO 150 (independiente): REACTIVAS DE ALIADO «DESPUÉS DE QUE SE RESUELVA UN ATAQUE» (673-678) — Count Dooku y Paz Vizsla.
// Modelo desde el TEXTO: «Después de que se haya resuelto» = el efecto ocurre cuando la cosa ya se completó (677-678): la petición de reactiva llega DESPUÉS de la tirada. Dooku: «tras un ataque CaC contra un personaje aliado a Alcance 2, si la tirada de ataque no contenía GOLPES (HIT)» y coste 1 de Fuerza. Paz Vizsla: «cuando un personaje enemigo ataca a un personaje aliado, tras resolverse, si el blanco está a Alcance 2 y la Postura activa de Paz es Heavy Firepower» y coste 1. Alcance 2 = 76,2 mm entre bordes de peana (se evitan valores próximos al límite).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,ofrecida:0,noRango:0,noTipo:0,noFuerza:0,noGolpes:0,noPostura:0,despuesTirada:0,pago:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=22001229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXCD=/"type":"(aura_cover|attack_modifier|modify_reroll|cond_dice|cond_def_face|aura_def_face|aura_dice|reroll_faces|dice_[a-z_]*|split_damage|crit_protect|submerge|ally_combat_status)"/;
const ATT=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&Object.values(D[n].stanceData).some(x=>x&&x.melee)&&Object.values(D[n].stanceData).some(x=>x&&x.ranged)&&!D[n].abilityImpl.some(a=>a.impl&&a.status==='auto'&&EXCD.test(JSON.stringify(a.impl))));
const AL=['Count Dooku, Separatist Leader','Paz Vizsla'];
const abOf=n=>D[n].abilityImpl.find(a=>a.impl&&a.impl.event==='ally_targeted');
if(ATT.length<5)throw new Error('pool pequeño');
for(let i=0;i<1600;i++){
 const kn=pick(AL),ab=abOf(kn),an=pick(ATT),kind=rnd()<0.5?'melee':'ranged';
 const sa=Object.values(D[an].stanceData).find(x=>x&&x[kind]);if(!sa)continue;
 const gapAD=kind==='ranged'?Math.min(110,(sa.ranged.range||3)*25):4;
 const faces=Object.entries(D[kn].stanceData).filter(([k,v])=>v&&(v.melee||v.ranged));
 const [skey,sk]=pick(faces);
 const gapK=pick([20,40,60,100,130,180]);
 const dx=300+gapAD+40;
 const g=mkg({seed:92000+i,a:[[an,[{x:300,y:300}],{stamina:40,durability:40}]],b:[['B2 Battle Droids',[{x:dx,y:300}],{stamina:60,durability:60}],[kn,[{x:dx,y:300+40+gapK}],{stance:sk,stanceKey:skey}]],force:5});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 for(let q=0;q<6;q++){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 const fD=pick([0,1,3]);g.players[1].force.cur=fD;
 apply(g,{type:'ACTION',action:'COMBAT'});
 const ds=Object.values(g.chars).filter(c=>c.owner===1);const tg=ds.find(c=>c.name==='B2 Battle Droids'||c.unit!==kn&&c.unit!==Object.keys(g.players[1].units).find(u=>g.players[1].units[u].name===kn));
 const tgt=Object.values(g.chars).find(c=>c.owner===1&&g.players[1].units[c.unit].name==='B2 Battle Droids');
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind===kind&&x.target===tgt.id&&!x.fort);if(!at)continue;
 let res=null;const prev=globalThis.__ORACLE;globalThis.__ORACLE=(g2,r)=>{if(prev)prev(g2,r);if(!res)res=r;};
 const l0=g.log.length;apply(g,at);let k=0,req=null,rolled=false,f0=null,f1=null;
 while(k++<80){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
  if(rq.type==='REACTION'){if(rq.kind==='ally_targeted'&&!req){req={player:rq.player,rolled:g.log.slice(l0).some(e=>e&&e.t==='roll'),rolls0:g.log.slice(l0).filter(e=>e&&e.t==='roll').length};f0=g.players[rq.player].force.cur;apply(g,la.find(x=>x.type==='REACT_USE'));f1=g.players[rq.player].force.cur;}else apply(g,la.find(x=>x.type==='REACT_SKIP'));continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='TARGET_PICK'&&x.id==='stop')||la.find(x=>x.type==='DISPLACE_NO')||la[0]);}
 globalThis.__ORACLE=prev;if(!res)continue;cnt.esc++;
 const coste=ab.force||0,enRango=gapK<=76.2-4,fueraRango=gapK>=76.2+4;if(!enRango&&!fueraRango)continue;
 const tipoOK=kn.startsWith('Count Dooku')?kind==='melee':true;
 const golpesOK=kn.startsWith('Count Dooku')?!res.atk.includes('HIT'):true;
 const posturaOK=true; // Paz Vizsla (carta impresa): la Postura sólo condiciona el EFECTO, no el uso (auditoría 175)
 const esperada=enRango&&tipoOK&&fD>=coste&&golpesOK&&posturaOK;
 if(!!req!==esperada){bad('673-678 la reactiva de aliado se ofrece sii: rango 2, tipo de ataque, Fuerza, ausencia de golpes (Dooku) y postura (Paz)',{kn,kind,gapK,fD,golpes:res.atk.includes('HIT'),stance:sk.stance,ofrecida:!!req,esperada});continue;}
 if(!esperada){if(!enRango)cnt.noRango++;else if(!tipoOK)cnt.noTipo++;else if(fD<coste)cnt.noFuerza++;else if(!golpesOK)cnt.noGolpes++;else cnt.noPostura++;continue;}
 cnt.ofrecida++;
 if(kn==='Paz Vizsla'&&sk.stance!=='Heavy Firepower'){cnt.pazSinPostura=(cnt.pazSinPostura||0)+1;const rolls1=g.log.slice(l0).filter(e=>e&&e.t==='roll').length;if(rolls1!==req.rolls0)bad('Paz sin Heavy Firepower: se usa sin efecto (no hay ataque ni tirada)',{kn,rolls0:req.rolls0,rolls1});}
 if(req.player!==1)bad('673 la reactiva la decide su jugador',{kn,player:req.player});
 if(!req.rolled)bad('677-678 la reactiva ocurre DESPUÉS de resolverse el ataque (tras la tirada)',{kn,kind});else cnt.despuesTirada++;
 if(f0-f1===coste)cnt.pago++;else bad('673 al usarla se paga su coste de Fuerza',{kn,f0,f1,coste});
}
if(cnt.ofrecida<100||cnt.noRango<100||cnt.noTipo<30||cnt.noFuerza<50||cnt.noGolpes<30||(cnt.pazSinPostura||0)<10)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,atacantes:ATT.length,violaciones:V.length,V,limites:['Sólo el momento y las condiciones de OFERTA de la reactiva; el movimiento (DASH/JUMP) y el ataque posterior no se miden aquí.','Alcance 2 = 76,2 mm entre bordes de peana (componentes), con holgura de 4 mm.','«Aliado» = unidad distinta de la que reacciona (blanco B2 Battle Droids); Dooku/Paz como blanco de sí mismos no medido.']}));
