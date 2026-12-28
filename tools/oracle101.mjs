// ORÁCULO 101 (independiente): clúster ARBOL (frases 1154-1158, 1160-1165) sobre el árbol de combate de cada postura real y ataques reales.
// Modelo propio desde el texto: E1 (1155, 1157, 1158, 1162, 1163) tras la opción actual se puede elegir cualquier opción unida por un camino (arista) que esté encima/debajo (misma columna) o a la derecha (columna mayor), nunca la ya elegida ni una a la izquierda; los caminos que saltan columnas valen;
// E2 (1156) cada opción elegida consume un éxito y se empieza por las opciones de la columna izquierda; E3 (1164, 1165) sin salida el árbol termina y los éxitos restantes se pierden; E4 (1160) el daño (Q) de las opciones se añade a la reserva: daño del ataque ≥ suma de Dn elegidos;
// E5 estático: todos los caminos de todos los árboles de datos van de izquierda a derecha o dentro de una columna y las opciones iniciales están en la columna izquierda.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,atq:0,niv:0,stop:0,sinSalida:0,saltoCol:0,arboles:0,sinAristas:0,dmgOk:0,otros:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20269901;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
// E5 estático
for(const n of Object.keys(D))for(const [k,sd] of Object.entries(D[n].stanceData||{})){const t=sd&&sd.tree;if(!t||!t.nodes)continue;cnt.arboles++;
  if(!(t.edges&&t.edges.length)){cnt.sinAristas++;continue;}
  for(const x of t.start||[]){if(!t.nodes[x]||t.nodes[x][0]!==0)bad('E5 (1156) opciones iniciales en la columna izquierda',{n,k,x});}
  for(const [a,b] of t.edges){const ca=t.nodes[a],cb=t.nodes[b];if(!ca||!cb){bad('E5 camino con opción inexistente',{n,k,a,b});continue;}
    if(cb[0]<ca[0])bad('E5 (1158) ningún camino va hacia la izquierda',{n,k,a,b,ca,cb});if(cb[0]-ca[0]>=2)cnt.saltoCol++;}}
const model=(t,cur,used)=>{ // opciones elegibles tras `cur` (null = inicio)
 if(cur===null)return Object.keys(t.nodes).filter(id=>t.nodes[id][0]===0&&(t.start||[]).includes(id)&&!used.has(id)).sort();
 const c=t.nodes[cur];const out=new Set();
 for(const [a,b] of t.edges){const o=a===cur?b:b===cur?a:null;if(o===null||used.has(o))continue;const co=t.nodes[o];if(co[0]>c[0]||(co[0]===c[0]&&co[1]!==c[1]))out.add(o);}
 return [...out].sort();};
const EXC=/tree|option|extra_succ|success/;
const pool=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&!(D[n].abilityImpl||[]).some(a=>a.impl&&EXC.test(JSON.stringify(a.impl))));
const Dsum=(t,ids)=>ids.reduce((a,id)=>a+String(t.nodes[id][2]).split('+').map(x=>x.trim()).filter(x=>/^D\d+$/.test(x)).reduce((b,x)=>b+ +x.slice(1),0),0);
for(let i=0;i<900;i++){
 const n=pick(pool);const g=mkg({seed:7+i,a:[[n,[{x:300,y:300}]]],b:[['B2 Battle Droids',[{x:500,y:300}]]],force:5});const U=g.players[0].units[n];
 const key=U.stanceKey||Object.keys(U.stances)[0];const sd=D[n].stanceData[key];const t=sd&&sd.tree;if(!t||!t.edges||!t.edges.length)continue;
 g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind==='ranged'&&x.target===tg.id);if(!at)continue;
 let res=null;const prev=globalThis.__ORACLE;globalThis.__ORACLE=(g2,r)=>{if(prev)prev(g2,r);res=r;};
 apply(g,at);cnt.atq++;
 let cur=null;const used=new Set(),chosen=[];let rem0=null,k=0,ended=false;
 while(k++<40){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;
  if(rq&&rq.type==='TREE_OPTION'){cnt.niv++;const offered=rq.options.map(o=>o.id).sort();const exp=model(t,cur,used);
   if(rem0===null)rem0=rq.remaining;
   if(JSON.stringify(offered)!==JSON.stringify(exp))bad('E1 opciones ofrecidas del árbol',{n,key,cur,offered,exp});
   if(rq.remaining!==rem0-chosen.length)bad('E2 (1156) cada opción consume un éxito',{n,remaining:rq.remaining,esperado:rem0-chosen.length});
   if(!rq.canStop)bad('E2 el jugador puede dejar de avanzar',{n});
   const stop=rnd()<0.12;if(stop){cnt.stop++;apply(g,{type:'TREE_PICK',id:'stop'});ended=true;break;}
   const p=pick(offered);apply(g,{type:'TREE_PICK',id:p});used.add(p);chosen.push(p);cur=p;continue;}
  if(rq&&rq.type!=='TREE_OPTION'&&!res){const la=legalActions(g);if(!la.length)break;apply(g,la[0]);continue;}
  break;}
 if(!ended&&chosen.length&&model(t,cur,used).length===0){cnt.sinSalida++;if(rem0!==null&&chosen.length<rem0&&g.pending&&g.pending.sub&&g.pending.sub.request&&g.pending.sub.request.type==='TREE_OPTION')bad('E3 (1164) sin salida el árbol termina',{n,cur});}
 if(res&&chosen.length){cnt.esc++;if(JSON.stringify(res.chosen)!==JSON.stringify(chosen))bad('E2 opciones elegidas registradas',{n,res:res.chosen,chosen});
   const prot=g.log.some(e=>e&&/Protección\) retira 1 daño/.test(e.text||''))?1:0; // Protección del defensor (otra regla) quita 1 de la reserva
   if(res.dmg<Dsum(t,chosen)-prot){bad('E4 (1160) el daño de las opciones entra en la reserva',{n,dmg:res.dmg,suma:Dsum(t,chosen)});}else cnt.dmgOk++;}
 globalThis.__ORACLE=prev;
}
console.log(JSON.stringify({cnt,violaciones:V.length}));console.log(JSON.stringify({violaciones:V.length,detalle:V.slice(0,10)}).slice(0,2500));
