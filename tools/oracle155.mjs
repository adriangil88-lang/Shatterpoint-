// ORÁCULO 155 (independiente): reactivas de aliado (Count Dooku 475: DASH + ataque 5 dados CaC; Paz Vizsla 14: JUMP + ataque 5 dados a distancia), parte POSTERIOR a la oferta (oracle150).
// Modelo desde el TEXTO: tras usarla «un personaje de esta Unidad puede [DASH]/[JUMP] y luego puede hacer un ataque de 5 dados contra el personaje atacante». El movimiento es del tipo del icono;
// el ataque posterior es opcional, sólo si el personaje puede atacar (Dooku: queda enzarzado con el atacante; Paz: no enzarzado con nadie, en alcance y con línea de visión), usa 5 dados exactos y
// ocurre una sola vez (una vez por activación del defensor).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
import * as Geo from '../ui/engine/geometry.js';
const V=[],cnt={esc:0,movidoDash:0,movidoJump:0,ataque:0,sinAtaqueEnz:0,sinAtaqueNoPuede:0,declina:0,noMueve:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=15501229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXCD=/"type":"(aura_cover|attack_modifier|modify_reroll|cond_dice|cond_def_face|aura_def_face|aura_dice|reroll_faces|dice_[a-z_]*|split_damage|crit_protect|submerge|ally_combat_status)"/;
const ATT=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&Object.values(D[n].stanceData).some(x=>x&&x.melee)&&!D[n].abilityImpl.some(a=>a.impl&&a.status==='auto'&&EXCD.test(JSON.stringify(a.impl))));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
for(let i=0;i<30000;i++){
 const kn=(rnd()<0.65?'Count Dooku, Separatist Leader':'Paz Vizsla'),dooku=kn.startsWith('Count'),an=pick(ATT),kind=dooku?'melee':'ranged';
 const sa=Object.values(D[an].stanceData).find(x=>x&&x[kind]);if(!sa)continue;
 const faces=Object.entries(D[kn].stanceData).filter(([k,v])=>v&&(v.melee||v.ranged));
 const [skey,sk]=dooku?pick(faces):(faces.find(([k,v])=>v.stance==='Heavy Firepower')||pick(faces));
 const gapAD=kind==='ranged'?Math.min(110,(sa.ranged.range||3)*25):4,gapK=pick([20,30,40,50,60,66,70,72]);
 const dx=300+gapAD+40;
 const g=mkg({seed:155000+i,a:[[an,[{x:300,y:300}],{stamina:40,durability:40}]],b:[['B2 Battle Droids',[{x:dx,y:300}],{stamina:60,durability:60}],[kn,[{x:dx,y:300+40+gapK}],{stance:sk,stanceKey:skey}]],force:5});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 for(let q=0;q<6;q++){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 g.players[1].force.cur=3;
 apply(g,{type:'ACTION',action:'COMBAT'});
 const tgt=Object.values(g.chars).find(c=>c.owner===1&&g.players[1].units[c.unit].name==='B2 Battle Droids');
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind===kind&&x.target===tgt.id&&!x.fort);if(!at)continue;
 const l0=g.log.length;apply(g,at);let k=0,used=false,mode=pick(['mueve','mueve','mueve','salta']),moveKinds=new Set(),moved=false,token=null,followUsed=false,declined=false,followOffered=false,mover=null;
 const acx=Object.values(g.chars).find(c=>c.owner===0);
 while(k++<120){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
  if(rq.type==='REACTION'&&rq.kind==='ally_targeted'){apply(g,la.find(x=>x.type==='REACT_USE'));used=true;continue;}
  if(rq.type==='PERSONAL'&&used&&rq.player===1&&!token){token=rq.token;const mv=la.filter(x=>x.type==='PERSONAL_MOVE');mv.forEach(m=>moveKinds.add(m.kind));
   if(mode==='mueve'&&mv.length){mv.sort((a,b)=>dist(a.dest,acx)-dist(b.dest,acx));const m=mv[0];apply(g,m);moved=true;mover=g.chars[m.char||rq.char];continue;}
   apply(g,la.find(x=>x.type==='PERSONAL_SKIP')||la[0]);mover=g.chars[rq.char];continue;}
  if(rq.type==='REACTION'&&rq.kind==='ally_wounded_atk'){followOffered=true;if(rnd()<0.25){apply(g,la.find(x=>x.type==='REACT_SKIP')||la[0]);declined=true;continue;}apply(g,la.find(x=>x.type==='REACT_USE')||la[0]);followUsed=true;continue;}
  if(rq.type==='REACTION'){apply(g,la.find(x=>x.type==='REACT_SKIP')||la[0]);continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='TARGET_PICK'&&x.id==='stop')||la.find(x=>x.type==='DISPLACE_NO')||la[0]);}
 if(!used)continue;cnt.esc++;if(dooku){cnt.dk=(cnt.dk||0)+1;if(!moved&&g.chars[mover.id]&&Geo.engagedWith(g.chars[mover.id],g.chars[acx.id],g.terrain||[]))cnt.dkNoMovEnz=(cnt.dkNoMovEnz||0)+1;else if(!moved)cnt.dkNoMovLejos=(cnt.dkNoMovLejos||0)+1;}
 const rolls=g.log.slice(l0).filter(e=>e&&e.t==='roll');
 const tk=dooku?'DASH':'JUMP',ek=dooku?'run':'jump';
 if(token!==tk)bad('475/14 el movimiento pedido es '+tk,{kn,token});
 for(const m of moveKinds)if(m!==ek)bad('475/14 el movimiento ofrecido es del tipo '+ek,{kn,m});
 if(moved){if(dooku)cnt.movidoDash++;else cnt.movidoJump++;}else cnt.noMueve++;
 const ac2=g.chars[acx.id];
 const mc=mover&&g.chars[mover.id];
 let puede=false;
 if(mc&&!ac2.defeated){
  const eng=Geo.engagedWith(mc,ac2,g.terrain||[]);
  if(dooku)puede=eng;
  else{const algunoEnz=Object.values(g.chars).some(o=>o.owner!==mc.owner&&!o.defeated&&!g.players[o.owner].units[o.unit].wounded&&Geo.engagedWith(mc,o,g.terrain||[]));
   puede=!algunoEnz&&Geo.inRange(mc,ac2,sk.ranged?sk.ranged.range:0)&&Geo.hasLOS(mc,ac2,g.terrain||[]);}}
 if(followOffered&&!puede)bad('475/14 sólo se ofrece el ataque posterior si el personaje puede atacar al atacante',{kn,moved});
 if(puede&&!followOffered)bad('475/14 si puede atacar tras mover se le ofrece el ataque posterior',{kn,moved,mode});
 const n=rolls.length;
 if(followUsed){if(n!==2)bad('475/14 el ataque posterior añade exactamente una tirada',{kn,n});else{cnt.ataque++;if(rolls[1].atk.length!==5)bad('475/14 el ataque posterior tira 5 dados',{kn,dados:rolls[1].atk.length});}}
 else{if(n!==1)bad('475/14 sin ataque posterior sólo hay la tirada original',{kn,n});if(puede&&declined)cnt.declina++;else if(puede)bad('475/14 puede atacar y no ataca sin haber declinado',{kn});else if(moved&&Geo.engagedWith(mc,ac2,g.terrain||[]))cnt.sinAtaqueEnz++;else cnt.sinAtaqueNoPuede++;}
}
if(cnt.ataque<150||cnt.movidoDash<100||cnt.movidoJump<100||cnt.noMueve<50||cnt.declina<30)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['No se mide el resultado del ataque posterior, sólo que ocurra con 5 dados cuando puede.','Geometría de enzarce/alcance/LOS tomada de la propia geometría del motor (se mide en otros oráculos).']}));
