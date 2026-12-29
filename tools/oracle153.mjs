// ORÁCULO 153 (independiente): PALABRA CLAVE «TENAZ» (1556) — antes límite declarado de oracle116 (1549 Escalar la mide oracle145).
// Modelo desde el TEXTO: (1556) Tenaz: cuando este personaje se está defendiendo, NO es movido por el PRIMER efecto de desplazamiento procedente de las opciones elegidas del árbol del atacante (los siguientes sí; los de tabla de pericia no cuentan). Se mide por diferencia con la misma escena (misma semilla, mismas decisiones) sin Tenaz: nº de peticiones de desplazamiento = n sin Tenaz y max(0,n−1) con Tenaz; el defensor con Tenaz anuncia «Tenaz» exactamente una vez si n≥1; la posición final del defensor con Tenaz = la de un defensor sin Tenaz tras n−1 desplazamientos (si n=1 no se mueve).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,conDesp:0,n1:0,n2:0,tenazOK:0,posOK:0,escalarCon:0,escalarSin:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=22301229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const tieneDesp=n=>Object.values(D[n].stanceData).some(x=>x&&x.melee&&x.tree&&Object.values(x.tree.nodes).some(v=>/DISPLACE/.test(v[2])));
const EXCD=/"type":"(aura_cover|attack_modifier|modify_reroll|cond_dice|cond_def_face|aura_def_face|aura_dice|reroll_faces|dice_[a-z_]*|split_damage|crit_protect|submerge|ally_combat_status|forced_displace[a-z_]*)"/;
const ATT=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&tieneDesp(n)&&!D[n].abilityImpl.some(a=>a.impl&&a.status==='auto'&&EXCD.test(JSON.stringify(a.impl))));
if(ATT.length<8)throw new Error('pool pequeño '+ATT.length);
function run(an,steadfast,seed,wantDisp){
 const g=mkg({seed,a:[[an,[{x:300,y:300}],{stamina:50,durability:50}]],b:[['B2 Battle Droids',[{x:344,y:300}],{stamina:80,durability:80,...(steadfast?{keywords:['Steadfast']}:{})}]],force:0});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 for(let q=0;q<6;q++){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))return null;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind==='melee'&&x.target===tg.id&&!x.fort);if(!at)return null;
 const l0=g.log.length;apply(g,at);let k=0,nDisp=0;
 while(k++<80){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
  if(rq.type==='DISPLACE_CHOICE'){if(rq.step==='push')nDisp++;apply(g,la.find(x=>x.type==='DISPLACE_YES')||la[0]);continue;}
  if(rq.type==='DISPLACE_DIR'){apply(g,la[0]);continue;}
  if(rq.type==='TREE_OPTION'){const t=la.filter(x=>x.type==='TREE_PICK'&&x.id!=='stop');const dp=t.find(x=>(rq.options.find(o=>o.id===x.id)||{effects:[]}).effects.some(e=>/DISPLACE/.test(e)));apply(g,dp||t[0]||la.find(x=>x.id==='stop')||la[0]);continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='REACT_SKIP')||la.find(x=>x.type==='TARGET_PICK'&&x.id==='stop')||la.find(x=>x.type==='DISPLACE_NO')||la[0]);}
 const tz=g.log.slice(l0).filter(e=>e&&e.t==='announce'&&/\(Tenaz\)/.test(e.text||'')).length;
 const d=Object.values(g.chars).find(c=>c.owner===1);return{nDisp,tz,x:Math.round(d.x),y:Math.round(d.y)};}
for(let i=0;i<500;i++){
 const an=pick(ATT),seed=94000+i;const a=run(an,false,seed),b=run(an,true,seed);if(!a||!b)continue;cnt.esc++;
 if(a.tz)bad('1556 sin Tenaz no hay anuncio de Tenaz',{an,a});
 if(a.nDisp===0){if(b.nDisp!==0||b.tz!==0)bad('1556 sin desplazamientos no interviene Tenaz',{an,a,b});continue;}
 cnt.conDesp++;a.nDisp===1?cnt.n1++:cnt.n2++;
 if(b.nDisp!==a.nDisp-1)bad('1556 Tenaz: el defensor ignora SÓLO el primer desplazamiento del árbol (n−1 peticiones)',{an,a,b});
 if(b.tz!==1)bad('1556 Tenaz se anuncia una vez',{an,tz:b.tz});else cnt.tenazOK++;
 if(a.nDisp===1&&(b.x!==344||b.y!==300))bad('1556 con un único desplazamiento el defensor con Tenaz no se mueve',{an,b});else if(a.nDisp===1)cnt.posOK++;
}
if(cnt.conDesp<100||cnt.n1<30||cnt.n2<20)bad('muestra suficiente',{cnt,ATT:ATT.length,});
console.log(JSON.stringify({cnt,atacantes:ATT.length,violaciones:V.length,V,limites:['Tenaz: sólo los desplazamientos del árbol del atacante (los de tabla de pericia quedan fuera por la regla y no se miden); sólo defensor B2 Battle Droids con la palabra clave puesta a mano.','1549 Escalar: se mide en oracle145 (movimientos concedidos por capacidades: con Escalar se ofrece trepar en vez de avanzar/correr, sin Escalar no; sólo Grievous/Scuttle ejerce la palabra clave en los datos). En la acción de Movimiento todo personaje puede avanzar, correr o trepar (947), por eso aquí no se mide.']}));
