// ORÁCULO 120 (independiente): ÁRBOL DE COMBATE — elección de camino (1161), fin del árbol sin salida (1164), éxitos sobrantes que se pierden (1165).
// Modelo desde el texto: (1161) si el árbol ofrece más de un camino, el JUGADOR (atacante) elige por cuál avanzar: el motor debe esperar su elección (petición TREE_OPTION al dueño del atacante) y seguir EXACTAMENTE la opción elegida
//  (no la primera ni otra): el siguiente conjunto de opciones sale de la elegida. Se fuerzan tres estrategias: última opción ofrecida, primera y la que lleva más deprisa a un callejón sin salida.
// (1164) si de la última opción elegida no sale ningún camino, el árbol concluye: no hay más peticiones TREE_OPTION y el ataque se resuelve.
// (1165) si quedan éxitos al alcanzar el final del árbol, se pierden todos: el daño del ataque = suma de Dn de las opciones elegidas + daño de la tabla de pericia (acotado por su fila máxima) − Protección; los sobrantes no suman nada.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,niv:0,multi:0,multiUlt:0,multiPrim:0,sink:0,sinkSobra:0,sobraMax:0,pend:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20271201;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const model=(t,cur,used)=>{
 if(cur===null)return Object.keys(t.nodes).filter(id=>t.nodes[id][0]===0&&(t.start||[]).includes(id)&&!used.has(id)).sort();
 const c=t.nodes[cur];const out=new Set();
 for(const [a,b] of t.edges){const o=a===cur?b:b===cur?a:null;if(o===null||used.has(o))continue;const co=t.nodes[o];if(co[0]>c[0]||(co[0]===c[0]&&co[1]!==c[1]))out.add(o);}
 return [...out].sort();};
const Dn=str=>String(str).split(/[+,\s]+/).filter(x=>/^D\d+$/.test(x)).reduce((b,x)=>b+ +x.slice(1),0);
const Dsum=(t,ids)=>ids.reduce((a,id)=>a+Dn(t.nodes[id][2]),0);
const rowMax=tb=>Math.max(0,...(tb||[]).map(r=>String(r[1]).split(',').reduce((a,x)=>a+Dn(x),0)));
const EXC=/tree|option|extra_succ|success/;
const pool=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&!(D[n].abilityImpl||[]).some(a=>a.impl&&EXC.test(JSON.stringify(a.impl))));
// distancia mínima (en pasos) hasta una opción sin salida desde cada nodo (para la estrategia «callejón»)
const sinkDist=(t,from,used)=>{const q=[[from,0]],seen=new Set([from]);while(q.length){const [x,d]=q.shift();if(model(t,x,used).length===0)return d;for(const y of model(t,x,used))if(!seen.has(y)){seen.add(y);q.push([y,d+1]);}}return 99;};
const strat=['last','first','sink'];
for(let i=0;i<1500;i++){
 const n=pick(pool),st=strat[i%3];
 const boost=i%2===0?9:0,sd0=Object.values(D[n].stanceData).find(x=>x&&x.ranged),g=mkg({seed:300+i,a:[[n,[{x:300,y:300}],boost&&sd0?{stance:{...sd0,ranged:{...sd0.ranged,atk:sd0.ranged.atk+boost}}}:undefined]],b:[['B2 Battle Droids',[{x:500,y:300}]]],force:5});const U=g.players[0].units[n];
 const key=U.stanceKey||Object.keys(U.stances)[0];const sd=boost&&U.stance?U.stance:D[n].stanceData[key];const t=sd&&sd.tree;if(!t||!t.edges||!t.edges.length)continue;
 g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind==='ranged'&&x.target===tg.id);if(!at)continue;
 let res=null;const prev=globalThis.__ORACLE;globalThis.__ORACLE=(g2,r)=>{if(prev)prev(g2,r);res=r;};
 apply(g,at);
 let cur=null;const used=new Set(),chosen=[];let rem0=null,k=0,sinkHit=false,afterSink=false;
 while(k++<40){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;
  if(rq&&rq.type==='TREE_OPTION'){cnt.niv++;
   if(sinkHit){bad('1164 tras la última opción sin salida no hay más peticiones del árbol',{n,key,cur});afterSink=true;break;}
   if(rem0===null)rem0=rq.remaining;
   if(rq.remaining!==rem0-chosen.length)bad('1156/1165 cada opción elegida consume un éxito (los sobrantes son los que quedan)',{n,key,rem:rq.remaining,esperado:rem0-chosen.length});
   const offered=rq.options.map(o=>o.id).sort(),exp=model(t,cur,used);
   if(JSON.stringify(offered)!==JSON.stringify(exp)){bad('1161 opciones ofrecidas',{n,key,cur,offered,exp});break;}
   if(rq.player!==0)bad('1161 elige el jugador atacante',{n,player:rq.player});
   cnt.pend++;
   let p;if(offered.length>1){cnt.multi++;
     if(st==='last'){p=offered[offered.length-1];cnt.multiUlt++;}
     else if(st==='first'){p=offered[0];cnt.multiPrim++;}
     else{const u2=new Set(used);u2.add(cur);p=offered.slice().sort((a,b)=>sinkDist(t,a,new Set([...used,a]))-sinkDist(t,b,new Set([...used,b])))[0];}}
   else p=offered[0];
   apply(g,{type:'TREE_PICK',id:p});used.add(p);chosen.push(p);cur=p;
   if(model(t,cur,used).length===0&&chosen.length<rem0)sinkHit=true;
   continue;}
  if(rq&&rq.type!=='TREE_OPTION'&&!res){const la=legalActions(g);if(!la.length)break;apply(g,la[0]);continue;}
  break;}
 if(afterSink){globalThis.__ORACLE=prev;continue;}
 if(res&&chosen.length){cnt.esc++;
  if(JSON.stringify(res.chosen)!==JSON.stringify(chosen))bad('1161 el motor sigue la opción elegida',{n,res:res.chosen,chosen});
  const prot=g.log.some(e=>e&&/Protección\) retira 1 daño/.test(e.text||''))?1:0;
  if(sinkHit){cnt.sink++;const sobra=rem0-chosen.length;cnt.sinkSobra++;if(sobra>=2)cnt.sobraMax++;
    // tras el final del árbol el ataque debe estar resuelto (sin petición del árbol pendiente)
    const rq2=g.pending&&g.pending.sub&&g.pending.sub.request;if(rq2&&rq2.type==='TREE_OPTION')bad('1164 el árbol concluye al no haber camino',{n,key});}
  // 1165: daño = Dn elegidos + (tabla de pericia, acotada por su fila máxima) − Protección; los éxitos sobrantes no suman nada
  const exceso=res.dmg-(Dsum(t,chosen)-prot);
  const cota=rowMax(sd.ranged&&sd.ranged.table)+ (res.defDmgBound||0);
  if(sinkHit&&exceso>cota)bad('1165 los éxitos sobrantes se pierden: el daño no crece con ellos',{n,key,dmg:res.dmg,dn:Dsum(t,chosen),prot,sobra:rem0-chosen.length,cota});
 }
 globalThis.__ORACLE=prev;
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['1159 (orden de los efectos del árbol sobre el defensor, cada opción en el orden que el jugador prefiera) lo cubren oracle24 (dirigidos antes que personales) y oracle101 (daño); el orden libre dentro de una opción no se ofrece al jugador: duda abierta, no anclada aquí.','1165 se mide por cota (fila máxima de la tabla de pericia, sin margen): no recalcula la tabla exacta (oracle118/oracle16); un sobrante que sumara 1-2 de daño con tabla pobre puede quedar bajo la cota.','Solo ataques a distancia contra Battle Droids con 1 personaje por unidad y sin capacidades que alteren árboles, dados o daño.']}));
