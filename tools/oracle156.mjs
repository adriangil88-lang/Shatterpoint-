// ORÁCULO 156 (independiente): reactiva de General Anakin Skywalker «I'm Going to End This» (117, coste 2): tras hacer una acción de combate puede cambiar su Postura activa y luego un personaje
// puede hacer un ataque CaC. Modelo desde el TEXTO: se ofrece sólo con Fuerza ≥ 2 (una vez por activación); coste 2; el cambio de Postura es opcional; el ataque posterior usa la puntuación de la cara
// ACTIVA tras el cambio y es opcional; tras ese ataque no se vuelve a ofrecer (una vez por activación).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,ofr:0,noFuerza:0,usa:0,cambia:0,mantiene:0,ataca:0,noAtaca:0,declina:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=15601229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const AN='General Anakin Skywalker',d=D[AN],keys=Object.keys(d.stanceData).filter(k=>d.stanceData[k]&&d.stanceData[k].melee);
for(let i=0;i<3000;i++){
 const k0=pick(keys),fu=pick([0,1,2,2,3,5]),mode=pick(['usa','usa','declina']),cambiar=rnd()<0.7,ataca=rnd()<0.75;
 const g=mkg({seed:156000+i,a:[[AN,[{x:300,y:300}],{stance:d.stanceData[k0],stanceKey:k0,stances:d.stanceData}]],b:[['B2 Battle Droids',[{x:344,y:300}],{stamina:90,durability:90}]],force:5});
 g.players[0].deck=[{kind:'unit',unit:AN},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 for(let q=0;q<6;q++){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 g.players[0].force.cur=fu;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind==='melee'&&x.target===tg.id);if(!at)continue;
 const l0=g.log.length;apply(g,at);
 let k=0,ofr=0,usado=false,stanceAsked=false,cambio=false,combatAsked=false,ofrTrasUso=false,f1=null;
 while(k++<80){const sub=g.pending&&g.pending.sub;if(!sub)break;const la=legalActions(g);const rq=sub.request;
  if(sub.action==='AFTER_COMBAT'){ofr++;if(usado){ofrTrasUso=true;apply(g,la.find(x=>x.type==='AFTER_SKIP'));continue;}
   if(mode==='usa'){const f=g.players[0].force.cur;apply(g,la.find(x=>x.type==='AFTER_USE'));usado=true;f1=f-g.players[0].force.cur;}else apply(g,la.find(x=>x.type==='AFTER_SKIP'));continue;}
  if(sub.action==='STANCE'){stanceAsked=true;const c=la.find(x=>x.type==='CHANGE_STANCE');if(cambiar&&c){apply(g,c);cambio=true;}else apply(g,la.find(x=>x.type==='SKIP_CHAR'));continue;}
  if(sub.action==='COMBAT'&&!rq&&usado&&!combatAsked){combatAsked=true;const a2=la.find(x=>x.type==='ATTACK'&&x.kind==='melee');if(ataca&&a2)apply(g,a2);else apply(g,la.find(x=>x.type==='SKIP_CHAR')||la[0]);continue;}
  if(rq&&rq.type==='REACTION'){apply(g,la.find(x=>x.type==='REACT_SKIP')||la[0]);continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='TARGET_PICK'&&x.id==='stop')||la.find(x=>x.type==='DISPLACE_NO')||la[0]);}
 const rolls=g.log.slice(l0).filter(e=>e&&e.t==='roll');cnt.esc++;
 const esp=fu>=2;
 if(esp!==(ofr>0)){bad('117 se ofrece sii Fuerza ≥ 2 (coste 2)',{fu,ofr});continue;}
 if(!esp){cnt.noFuerza++;if(rolls.length!==1)bad('117 sin la reactiva sólo hay un ataque',{n:rolls.length});continue;}
 cnt.ofr++;
 if(ofrTrasUso)bad('117 una vez por activación: no se vuelve a ofrecer tras usarla',{});
 if(rolls[0].atk.length!==d.stanceData[k0].melee.atk)bad('117 el primer ataque usa la cara inicial',{k0,n:rolls[0].atk.length});
 if(mode==='declina'){cnt.declina++;if(rolls.length!==1||stanceAsked)bad('117 si no se usa no hay cambio ni ataque',{n:rolls.length});continue;}
 cnt.usa++;
 if(f1!==2)bad('117 coste 2 de Fuerza',{pagado:f1});
 const kf=cambio?keys.find(k=>k!==k0):k0;if(cambio)cnt.cambia++;else cnt.mantiene++;
 const U=g.players[0].units[Object.keys(g.players[0].units)[0]];
 if(U.stanceKey!==kf)bad('117 la Postura activa queda en la elegida',{esperado:kf,motor:U.stanceKey});
 if(ataca&&combatAsked&&rolls.length===2){cnt.ataca++;if(rolls[1].atk.length!==d.stanceData[kf].melee.atk)bad('117 el ataque posterior usa los dados de la cara ACTIVA tras el cambio',{k0,kf,esperado:d.stanceData[kf].melee.atk,motor:rolls[1].atk.length});}
 else if(!ataca){cnt.noAtaca++;if(rolls.length!==1)bad('117 el ataque posterior es opcional',{n:rolls.length});}
 else bad('117 con ataque elegido hay segunda tirada',{n:rolls.length,combatAsked});
}
if(cnt.cambia<300||cnt.ataca<300||cnt.noFuerza<200||cnt.declina<200||cnt.noAtaca<100)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo la reactiva 117 de General Anakin; el resultado del ataque posterior no se mide aquí.']}));
