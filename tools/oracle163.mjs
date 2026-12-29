// ORÁCULO 163 (independiente): TENAZ (1556) frente a desplazamientos que vienen de la TABLA DE PERICIA del atacante: «no es movido por el primer efecto de desplazamiento procedente de las OPCIONES del árbol;
// los de tabla de pericia no cuentan» (cierra el mutante superviviente de oracle153). Modelo desde el TEXTO: con y sin Tenaz (misma semilla) el nº de peticiones de Desplazamiento que vienen de la tabla es IGUAL,
// el defensor acaba en la misma posición y no se anuncia Tenaz.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,conTabla:0,posIgual:0,mov:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=16301229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const faces=n=>{const o={};for(const k of Object.keys(D[n].stanceData))if(D[n].stanceData[k]&&(D[n].stanceData[k].melee||D[n].stanceData[k].ranged))o[k]=D[n].stanceData[k];return o;};
const conTabla=n=>Object.keys(D[n].stanceData).filter(k=>D[n].stanceData[k]&&D[n].stanceData[k].melee&&(D[n].stanceData[k].melee.table||[]).some(([r,v])=>v.split(',').includes('DISPLACE')));
const EXCD=/"type":"(forced_displace[a-z_]*)"/;
const ATT=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&conTabla(n).length&&!D[n].abilityImpl.some(a=>a.impl&&a.status==='auto'&&EXCD.test(JSON.stringify(a.impl))));
if(ATT.length<3)throw new Error('pool pequeño '+ATT.length);
function run(an,ka,steadfast,seed){
 const g=mkg({seed,a:[[an,[{x:300,y:300}],{stamina:90,durability:90,stance:D[an].stanceData[ka],stanceKey:ka,stances:faces(an)}]],b:[['B2 Battle Droids',[{x:344,y:300}],{stamina:90,durability:90,...(steadfast?{keywords:['Steadfast']}:{})}]],force:0});
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 for(let q=0;q<6;q++){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))return null;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind==='melee'&&x.target===tg.id&&!x.fort);if(!at)return null;
 const l0=g.log.length;apply(g,at);let k=0,nDisp=0;
 while(k++<80){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
  if(rq.type==='DISPLACE_CHOICE'){if(rq.step==='push')nDisp++;apply(g,la.find(x=>x.type==='DISPLACE_YES')||la[0]);continue;}
  if(rq.type==='DISPLACE_DIR'){apply(g,la[0]);continue;}
  if(rq.type==='TREE_OPTION'){apply(g,la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la[0]);continue;}   // sin opciones del árbol: sólo cuenta la tabla
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='REACT_SKIP')||la.find(x=>x.type==='TARGET_PICK'&&x.id==='stop')||la.find(x=>x.type==='DISPLACE_NO')||la[0]);}
 const tz=g.log.slice(l0).filter(e=>e&&e.t==='announce'&&/\(Tenaz\)/.test(e.text||'')).length;
 const d=Object.values(g.chars).find(c=>c.owner===1);return{nDisp,tz,x:Math.round(d.x),y:Math.round(d.y)};}
for(let i=0;i<4000;i++){
 const an=pick(ATT),ka=pick(conTabla(an)),seed=95000+i;const a=run(an,ka,false,seed),b=run(an,ka,true,seed);if(!a||!b)continue;cnt.esc++;
 if(a.nDisp===0){if(b.nDisp!==0)bad('1556 sin desplazamiento de tabla no interviene Tenaz',{an,a,b});continue;}
 cnt.conTabla++;
 if(b.nDisp!==a.nDisp)bad('1556 Tenaz NO ignora los desplazamientos de la tabla de pericia (mismo nº de peticiones)',{an,ka,a,b});
 if(b.tz!==0)bad('1556 Tenaz no se anuncia con desplazamientos de tabla',{an,b});
 if(a.x!==b.x||a.y!==b.y)bad('1556 el defensor con Tenaz es desplazado igual por la tabla',{an,a,b});else cnt.posIgual++;
 if(a.x!==344||a.y!==300)cnt.mov++;
}
if(cnt.conTabla<150||cnt.mov<100)bad('muestra suficiente',{cnt,ATT:ATT.length});
console.log(JSON.stringify({cnt,atacantes:ATT.length,violaciones:V.length,V,limites:['Sólo defensor B2 Battle Droids con la palabra clave puesta a mano; se mide el número de peticiones y la posición, no el destino exacto del empuje.']}));
