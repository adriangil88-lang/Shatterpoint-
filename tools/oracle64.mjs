// ORÁCULO 64 (independiente): Operator, ficha devuelta. Texto: «mira en secreto esas fichas MÁS una adicional; devuelve UNA de ellas al Operation Pool y revela las restantes; luego aleatoriza el Pool».
// Para cada opción i de la oferta: la ficha devuelta es la elegida (etiqueta = su nombre), las reveladas son todas las demás (registro), Suspicion += suma de las reveladas (Crítico 2, Impacto 1, Pericia 0, Fallo 0, Bloqueo 2; tope 10),
// y todas las fichas (Pool + candidatas) vuelven al Pool (las reveladas se devuelven al Pool, como en oracle50 op-conserva).
import {mk,OBJ,newGame,startGame,legalActions,apply} from './rt.mjs';
const SUS={CRIT:2,HIT:1,XP:0,MISS:0,BLOCK:2},NM={CRIT:'Crítico',HIT:'Impacto',XP:'Pericia',MISS:'Fallo',BLOCK:'Bloqueo'};
const V=[],cnt={ofertas:0,opciones:0};const clone=g=>JSON.parse(JSON.stringify(g));
for(let seed=1;seed<=40&&cnt.ofertas<40;seed++){
 try{const A='General Obi-Wan Kenobi';
  const g=startGame(newGame({seed,mode:'keyops',op:'jailbreak',opStage:1,aggressor:0,players:[{units:[mk(A,[{x:200+seed*3,y:600}],{role:'Primary'}),mk('Nossor Ri',[{x:260,y:600}],{role:'Supporting'})],force:3},{units:[mk('B1 Battle Droids',[{x:600,y:300},{x:640,y:300}],{role:'Supporting'}),mk('B2 Battle Droids',[{x:700,y:300}],{role:'Secondary'})],force:3}],objectives:JSON.parse(JSON.stringify(OBJ())),objectiveSets:[['c']],terrain:[],adv:[null,{unit:'B1 Battle Droids',names:['Operator']}]}));
  let w=0;while(w++<400&&!(g.pending&&g.pending.then==='operator')){const la=legalActions(g);if(!la.length||g.winner!=null)break;
   apply(g,la.find(x=>x.type==='OPCHOICE_PICK')||la.find(x=>x.type==='END_ACTIVATION')||la.find(x=>x.type==='DEPLOY'||x.type==='CHOOSE_STANCE'||x.type==='JCAP_PICK'||x.type==='ACTIVATE')||la[0]);}
  if(!(g.pending&&g.pending.then==='operator'))continue;
  cnt.ofertas++;const cand=[...g.op.opCand],pool0=[...g.op.pool],susp0=g.op.susp,n=g.pending.options.length;
  if(n!==cand.length||!g.pending.options.every((o,i)=>o.label.endsWith(NM[cand[i]])))V.push({seed,motivo:'etiquetas de la oferta',cand,labels:g.pending.options.map(o=>o.label)});
  for(let i=0;i<n;i++){const h=clone(g);apply(h,legalActions(h).filter(x=>x.type==='OPCHOICE_PICK')[i]);cnt.opciones++;
   const exp=cand.filter((_,j)=>j!==i),tot=exp.reduce((s,t)=>s+SUS[t],0);
   const rev=(h.log||[]).filter(l=>l.text&&/«Operator»: el Sentinel devuelve/.test(l.text)).pop();
   const list=rev?(rev.text.split('restantes: ')[1]||'').replace(/\.$/,'').split(', ').filter(x=>x&&x!=='ninguna').map(x=>Object.keys(NM).find(k=>NM[k]===x.split(' (')[0])):null;
   if(!list||list.slice().sort().join()!==exp.slice().sort().join())V.push({seed,i,motivo:'reveladas ≠ restantes',list,exp});
   if(h.op.susp!==Math.min(10,susp0+tot))V.push({seed,i,motivo:'Suspicion',antes:susp0,despues:h.op.susp,tot});
   const all=[...pool0,...cand].sort().join(),after=[...h.op.pool].sort().join();
   if(all!==after)V.push({seed,i,motivo:'fichas no conservadas',all,after});}
 }catch(e){cnt.err=(cnt.err||0)+1;cnt.e1=cnt.e1||String(e).slice(0,100);}}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,3)},null,1));process.exit(V.length||!cnt.ofertas?1:0);
