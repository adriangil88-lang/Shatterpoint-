// ORÁCULO 63 (independiente): Ventaja «Sleeper Agent». Texto: «Al final de la Preparación… un personaje de esta Unidad puede Reposicionarse (icono S)».
// Esperado: al terminar la Preparación (3 operaciones; Jail Break con la Veterana del Sentinel) hay una decisión opcional de UN personaje de la Unidad Veterana; destinos ≤ plantilla de avance 150 mm + 2 radios (centro a centro), dentro del campo, sin solaparse con otras bases;
// sólo se mueve ese personaje, una vez; se puede omitir. La Carta de Orden queda en reserva y fuera del Mazo (sólo si estaba en él).
import {mk,OBJ,newGame,startGame,legalActions,apply} from './rt.mjs';
const V=[],cnt={trigger:0,extract:0,jailbreak:0,skip:0,mueve:0};let esc=0,seed=+process.env.SEED||1;
const A='General Obi-Wan Kenobi',FIELD=900;
for(const op of ['trigger','extract','jailbreak'])for(let it=0;it<30;it++){
 const vet=op==='jailbreak'?'B1 Battle Droids':A,vp=op==='jailbreak'?1:0,nch=1+it%2;
 try{const U0=[mk(A,Array.from({length:nch},()=>({x:1,y:1})),{role:'Primary',positions:undefined}),mk('Nossor Ri',[{x:1,y:1}],{role:'Supporting',positions:undefined})];
  const U1=[mk('B1 Battle Droids',Array.from({length:op==='jailbreak'?nch+1:1},()=>({x:1,y:1})),{role:'Supporting',positions:undefined})];
  const adv=[null,null];adv[vp]={unit:vet,names:['Sleeper Agent']};
  const g=startGame(newGame({seed:seed+it*7,mode:'keyops',op,opStage:1,aggressor:0,players:[{units:U0,force:3},{units:U1,force:3}],objectives:JSON.parse(JSON.stringify(OBJ())),objectiveSets:[['c']],terrain:[],adv}));
  const inDeck=g.players[vp].deck.some(c=>c.kind==='unit'&&c.unit===vet);
  let w=0;while(w++<80&&!(g.pending&&g.pending.type==='OPDASH')&&!(g.pending==null||g.pending.type==='ORDER_CHOICE'||g.pending.type==='ACTIVATION'))apply(g,legalActions(g)[0]);
  esc++;
  const pd=g.pending;
  if(!(pd&&pd.type==='OPDASH')){V.push({op,it,motivo:'sin decisión de Reposicionarse al final de la Preparación',tipo:pd&&pd.type});continue;}
  if(pd.unit!==vet||pd.player!==vp||pd.kind!=='advance'||pd.left!==1)V.push({op,it,motivo:'parámetros',pd:{u:pd.unit,p:pd.player,k:pd.kind,l:pd.left}});
  const P=g.players[vp];
  if(inDeck&&!(P.reserve&&P.reserve.unit===vet&&!P.deck.some(c=>c.kind==='unit'&&c.unit===vet)))V.push({op,it,motivo:'Carta de Orden no en reserva'});
  const la=legalActions(g);if(!la.some(x=>x.type==='OPDASH_SKIP'))V.push({op,it,motivo:'no se puede omitir'});
  const mv=la.filter(x=>x.type==='OPDASH_MOVE'),chs=Object.values(g.chars);
  const orig=Object.fromEntries(chs.map(c=>[c.id,[c.x,c.y]]));
  for(const m of mv){const c=g.chars[m.char],d=m.dest;
   if(c.unit!==vet||c.owner!==vp){V.push({op,it,motivo:'mueve personaje ajeno',char:m.char});break;}
   const tr=Math.hypot(d.x-orig[c.id][0],d.y-orig[c.id][1]);
   if(tr>150+2*c.r+1e-6){V.push({op,it,motivo:'más de 150 mm de plantilla (+ 2 radios)',tr});break;}
   if(d.x-c.r<-1e-6||d.y-c.r<-1e-6||d.x+c.r>FIELD+1e-6||d.y+c.r>FIELD+1e-6){V.push({op,it,motivo:'fuera del campo',d:[d.x,d.y]});break;}
   const ov=chs.find(o=>o.id!==c.id&&o.x!=null&&Math.hypot(o.x-d.x,o.y-d.y)<o.r+c.r-1e-6);
   if(ov){V.push({op,it,motivo:'solapa con '+ov.id});break;}}
  if(!mv.length){V.push({op,it,motivo:'sin destinos'});continue;}
  if(it%3===0){apply(g,la.find(x=>x.type==='OPDASH_SKIP'));cnt.skip++;}
  else{const m=mv[(it*5)%mv.length];apply(g,m);cnt.mueve++;
   const moved=Object.values(g.chars).filter(c=>Math.hypot(c.x-orig[c.id][0],c.y-orig[c.id][1])>1e-6).map(c=>c.id);
   if(moved.length!==1||moved[0]!==m.char)V.push({op,it,motivo:'se movió otro número de personajes',moved});
   if(g.pending&&g.pending.type==='OPDASH')V.push({op,it,motivo:'segundo movimiento ofrecido'});}
  cnt[op]++;
 }catch(e){cnt.err=(cnt.err||0)+1;cnt.e1=cnt.e1||String(e).slice(0,100);}}
console.log(JSON.stringify({escenas:esc,cnt,violaciones:V.length,ejemplo:V.slice(0,3)},null,1));process.exit(V.length?1:0);
