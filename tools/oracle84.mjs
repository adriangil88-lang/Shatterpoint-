// ORÁCULO 84 (independiente): clúster CAPACIDADES (frases 415-448).
//  C1 (417, 420, 423, 424, 426, 429, 441): coste en Fuerza por tipo de capacidad en los DATOS de las 136 unidades: las innatas (L), tácticas (k) e identidad (M) nunca cuestan Fuerza; las activas (J) sí traen siempre un coste numérico. (Las reactivas/activas con coste 0 o sin coste en los datos se listan como duda.)
//  C2 (416, 417): en partida real, usar una capacidad activa paga exactamente su coste en Fuerza y consume una acción sólo si su texto empieza por «Acción:».
//  C3 (426, 427, 441): usar una capacidad táctica no cuesta Fuerza.
//  C4 (447, 448): «en cualquier momento» = sólo cuando no se está resolviendo otra capacidad o efecto: en recorridos aleatorios de la activación, USE_ABILITY sólo se ofrece en el menú de la activación (sin ataque, movimiento ni otra capacidad en curso).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={datos:0,activas:0,reactivas:0,innatas:0,c2:0,c2Accion:0,c3:0,c4pasos:0,c4Ofrecido:0,costeCeroReactivas:0,costeCeroActivas:0,sinCosteReactivas:0};
const bad=(p,o)=>{if(V.length<14)V.push({p,...o});};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
// C1: kinds en los datos: A activa, R reactiva, U innata, T táctica, I identidad
for(const [u,d] of Object.entries(D)){for(const a of d.abilityImpl||[]){cnt.datos++;
 const f=a.force;
 if(a.kind==='A'){cnt.activas++;if(typeof f!=='number'||f<0)bad('C1 activa sin coste numérico',{u,n:a.name,f});if(f===0)cnt.costeCeroActivas++;}
 else if(a.kind==='R'){cnt.reactivas++;if(f===0)cnt.costeCeroReactivas++;if(f===false)cnt.sinCosteReactivas++;if(typeof f==='number'&&f<0)bad('C1 reactiva coste negativo',{u,n:a.name});}
 else if(['U','T','I'].includes(a.kind)){cnt.innatas++;if(f&&f>0)bad('C1 innata/táctica/identidad con coste en Fuerza',{u,n:a.name,kind:a.kind,f});}
 else bad('C1 tipo desconocido',{u,n:a.name,kind:a.kind});}}
// C2/C3/C4: partida real
const units=Object.keys(D).filter(n=>D[n].stanceData&&(D[n].abilityImpl||[]).length);
function start(u,dist=120){const g=mkg({seed:3,a:[[u,[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:300+dist,y:300}]]],force:5});g.players[0].deck=[{kind:'unit',unit:u},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');return g;}
const costMod=n=>/discount|cost_red|reduce_cost|cheaper|ability_cost/.test(JSON.stringify((D[n].abilityImpl||[]).map(a=>a.impl||{})));   // unidades con capacidades que cambian costes (límite)
const idle=g=>g.pending&&g.pending.type==='ACTIVATION'&&!g.pending.sub&&!g.pending.tac&&!(g.pending.tactics&&g.pending.tactics.length);
for(const u of units){
 for(const a of D[u].abilityImpl.filter(a=>a.kind==='A'&&a.status==='auto'&&a.force>=1&&a.impl&&a.impl.type==='active_ops')){
  try{const g=start(u);const la=legalActions(g).find(x=>x.type==='USE_ABILITY'&&x.id===a.id);if(!la)continue;
   const f0=g.players[0].force.cur,n0=(g.pending.actionsUsed||[]).length;apply(g,la);
   const paid=f0-g.players[0].force.cur;cnt.c2++;
   const txt=/^\s*Action\s*:/i.test(a.text);if(txt)cnt.c2Accion++;
   const n1=(g.pending&&g.pending.actionsUsed?g.pending.actionsUsed.length:n0);
   if(costMod(u)){cnt.excluidasPorCosteVariable=(cnt.excluidasPorCosteVariable||0)+1;continue;}
   if(paid!==a.force)bad('C2 coste en Fuerza',{u,n:a.name,esperado:a.force,pagado:paid});
   if(txt&&n1!==n0+1&&!(g.pending&&g.pending.tac))bad('C2 «Acción:» consume acción',{u,n:a.name,n0,n1});
   if(!txt&&n1!==n0)bad('C2 sin «Acción:» no consume acción',{u,n:a.name,n0,n1});
  }catch(e){cnt.err=(cnt.err||0)+1;cnt.err1=cnt.err1||(u+': '+String(e).slice(0,100));}}
 // C3: táctica no cuesta Fuerza
 try{const g=start(u,300);const t=legalActions(g).find(x=>x.type==='TACTIC');if(t){const f0=g.players[0].force.cur;apply(g,t);cnt.c3++;if(g.players[0].force.cur!==f0)bad('C3 la táctica cuesta Fuerza',{u,f0,f1:g.players[0].force.cur});}}catch(e){cnt.err=(cnt.err||0)+1;}
}
// C4: recorridos aleatorios
let s=20270101;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};
for(const u of units.filter((_,i)=>i%2===0)){
 try{const g=start(u,rnd()<0.5?60:150);
  for(let k=0;k<26&&g.pending&&g.phase!=='over';k++){const la=legalActions(g);if(!la.length)break;cnt.c4pasos++;
   const ua=la.some(x=>x.type==='USE_ABILITY');if(ua){cnt.c4Ofrecido++;if(!idle(g))bad('C4 capacidad activa ofrecida en mitad de otro efecto',{u,pending:g.pending&&g.pending.type,sub:g.pending&&g.pending.sub&&g.pending.sub.action,tac:!!(g.pending&&g.pending.tac)});}
   const use=la.filter(x=>x.type==='USE_ABILITY');const pickA=(use.length&&rnd()<0.3)?use[0]:la[Math.floor(rnd()*la.length)];apply(g,pickA);skipFx(g);}
 }catch(e){cnt.err=(cnt.err||0)+1;cnt.err1=cnt.err1||(u+' C4: '+String(e).slice(0,100));}}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,8)},null,1));process.exit(V.length?1:0);
