// ORÁCULO 175 (independiente): Director Krennic «We Stand Here Amidst My Achievement» (carta impresa): «Cuando OTRO personaje aliado Primario o Secundario Hiere a una Unidad enemiga, después de resolver el efecto, esta Unidad puede usar esta habilidad.»
// Modelo desde el TEXTO: se ofrece a Krennic sii (a) el que Hiere es un personaje aliado de OTRA Unidad (no la de Krennic), (b) su Unidad es Primaria o Secundaria, (c) la Herida ocurre de verdad, (d) Krennic tiene Fuerza (coste 1).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,herida:0,ofrecida:0,propiaHerida:0,apoyoHerida:0,sinHerida:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=17501230;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const KR='Director Krennic';
const EXCD=/"type":"(aura_cover|attack_modifier|modify_reroll|cond_dice|cond_def_face|aura_def_face|aura_dice|reroll_faces|dice_[a-z_]*|split_damage|crit_protect|submerge|ally_combat_status|ally_wounds_die|priority_mark)"|ally_wounds/;
const ATT=Object.keys(D).filter(n=>n!==KR&&D[n].chars===1&&D[n].stanceData&&Object.values(D[n].stanceData).some(x=>x&&x.melee)&&!D[n].abilityImpl.some(a=>a.impl&&a.status==='auto'&&EXCD.test(JSON.stringify(a.impl))));
for(let i=0;i<1800;i++){
 const self=rnd()<0.3,an=self?KR:pick(ATT),rol=D[an].role;
 const sa=Object.values(D[an].stanceData).find(x=>x&&x.melee);if(!sa)continue;
 const fK=pick([0,1,3]);
 const team=self?[[KR,[{x:300,y:300}],{}]]:[[an,[{x:300,y:300}],{}],[KR,[{x:300,y:420}],{}]];
 const g=mkg({seed:175000+i,a:team,b:[['B2 Battle Droids',[{x:304,y:300}],{stamina:pick([1,2,3]),durability:1}]],force:5});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 for(let q=0;q<6;q++){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 g.players[0].force.cur=fK;
 const kU=Object.values(g.players[0].units).find(u=>u.name===KR);
 apply(g,{type:'ACTION',action:'COMBAT'});
 const tgt=Object.values(g.chars).find(c=>c.owner===1);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind==='melee'&&x.target===tgt.id&&!x.fort);if(!at)continue;
 const dU=Object.values(g.players[1].units)[0];let ofr=false;
 apply(g,at);let k=0;
 while(k++<80){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
  if(rq.type==='REACTION'){if(rq.kind==='ally_wounds')ofr=true;apply(g,la.find(x=>x.type==='REACT_SKIP')||la[0]);continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='TREE_PICK'&&x.id!=='stop')||la.find(x=>x.type==='TARGET_PICK'&&x.id==='stop')||la.find(x=>x.type==='DISPLACE_NO')||la[0]);}
 cnt.esc++;const hubo=!!dU.wounded;
 const esp=hubo&&!self&&(rol==='Primary'||rol==='Secondary')&&g.players[0].force.cur>=1&&(kU.role==='Primary'||kU.role==='Secondary');
 if(hubo)cnt.herida++;else cnt.sinHerida++;
 if(hubo&&self)cnt.propiaHerida++;if(hubo&&!self&&rol==='Supporting')cnt.apoyoHerida++;
 if(ofr)cnt.ofrecida++;
 if(ofr!==esp)bad('Krennic: «another allied Primary or Secondary character Wounds» se ofrece sii otro personaje aliado Primario/Secundario Hiere (no el suyo)',{an,rol,self,hubo,fK,ofr,esp});
}
if(cnt.propiaHerida<30||cnt.ofrecida<30||cnt.apoyoHerida<5)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo mide el ofrecimiento (no el DASH+ataque posterior, anclado en otros oráculos); el motor lee «another» como «de otra Unidad» (Krennic tiene 1 personaje).']}));
