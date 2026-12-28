// ORÁCULO 103 (independiente): medidor de Confrontación / Predominio (frases 825, 827, 832, 846-852, 273, 854).
// Modelo propio desde el texto sobre las funciones de meter.js (secuencias aleatorias de operaciones) y escenas reales de partida:
// P1 (846, 851) el Predominio va a la siguiente casilla vacía más alejada del centro de su lado y nunca a la central; P2 (825, 827) gana la confrontación quien va a colocar Predominio sobre la ficha de Confrontación o mueve ésta a una casilla con su Predominio;
// P3 (852) con el lado completo no se coloca nada y nadie gana; P4 (832, 849, 850) al final del turno (salvo el primero) la ficha se mueve hacia el jugador tantas casillas como objetivos controla; si queda en la mitad rival el activo recibe Predominio; en la casilla central ambos;
// P5 (848) herir da Predominio al adversario (escena real) y si cae sobre la ficha de Confrontación gana; P6 (273, 854) con la segunda confrontación ganada la partida termina.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
import {newMeter,addDominance,moveConf,endOfTurnMeter} from '../ui/engine/meter.js';
import {applyDamage} from '../ui/engine/effects.js';
const V=[],cnt={ops:0,win:0,full:0,fin:0,fin0:0,esc:0,gana:0,fase:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20269903;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const ri=n=>Math.floor(rnd()*n);
// ---- modelo independiente ----
const mod=()=>({conf:0,t:[new Set([8]),new Set([-8])]}); // t[p]: casillas con Predominio de p
const sg=p=>p===0?1:-1;
function mAdd(m,p){ // devuelve 'win' | 'full' | 'ok'
 for(let d=8;d>=1;d--){const sq=sg(p)*d;if(m.t[p].has(sq))continue;if(sq===m.conf)return'win';m.t[p].add(sq);return'ok';}return'full';}
function mMove(m,p,n){for(let i=0;i<n;i++){const nx=m.conf+sg(p);if(Math.abs(nx)>8)break;if(m.t[p].has(nx))return'win';m.conf=nx;}return'ok';}
function mEnd(m,p,k,first){if(first)return'ok';let r=mMove(m,p,k);if(r==='win')return r;
 if(m.conf===0){for(const q of [p,1-p]){r=mAdd(m,q);if(r==='win')return r;}}
 else if(Math.sign(m.conf)===sg(1-p)){r=mAdd(m,p);if(r==='win')return r;}return'ok';}
const same=(m,e)=>m.conf===e.conf&&[0,1].every(p=>JSON.stringify([...m.t[p]].sort((a,b)=>a-b))===JSON.stringify([...e.dom[p]].sort((a,b)=>a-b)));
for(let it=0;it<600;it++){
 const e=newMeter(),m=mod();let k=0;
 while(k++<40){const op=ri(3),p=ri(2),cs=JSON.stringify(e);cnt.ops++;let r,rm;
  if(op===0){r=addDominance(e,p,[]);rm=mAdd(m,p);if(rm==='full')cnt.full++;}
  else if(op===1){const n=ri(4);r=moveConf(e,p,n,[]);rm=mMove(m,p,n);}
  else{const kk=ri(4),first=rnd()<0.1;r=endOfTurnMeter(e,p,kk,first,[]);rm=mEnd(m,p,kk,first);if(first)cnt.fin0++;else cnt.fin++;}
  const win=!!(r&&r.win!==undefined);
  if(win!==(rm==='win')){bad('P2 (825, 827) gana quien coloca Predominio sobre la ficha o mueve la ficha a su Predominio',{op,p,motor:r,modelo:rm,estado:cs});break;}
  if(win){cnt.win++;break;}
  if(!same(m,e)){bad('P1/P3/P4 estado del medidor distinto del modelo',{op,p,estado:cs,motor:JSON.stringify(e).slice(0,160),modelo:{conf:m.conf,t:[[...m.t[0]],[...m.t[1]]]}});break;}
  if([...m.t[0],...m.t[1]].includes(0))bad('P1 (851) Predominio en la casilla central',{});
 }
}
// ---- escenas reales: herir da Predominio al adversario; ganar con la ficha; segunda confrontación (273, 854) ----
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
for(let i=0;i<60;i++){
 const g=mkg({seed:21+i,a:[['B1 Battle Droids',[{x:300,y:300}]]],b:[['B2 Battle Droids',[{x:700,y:700}]]],force:5});
 g.players[0].deck=[{kind:'unit',unit:'B1 Battle Droids'},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 const tgt=g.players[1].units['B2 Battle Droids'];const claimed=i%2; // 0: primera confrontación; 1: segunda (partida termina)
 g.meter.claimed[0]=claimed;
 // la siguiente casilla de Predominio del jugador 0 es la 7 (ya tiene el 8): ponemos la ficha de Confrontación allí en la mitad de las escenas
 const onConf=i%4>=2;g.meter.conf=onConf?7:0;
 applyDamage(g,1,tgt.id,+tgt.stamina);cnt.esc++;
 const m=mod();m.conf=g.meter.conf;const exp=mAdd(m,0);
 if(onConf){if(g.pendingWin!==0)bad('P5 (827, 848) herir a la Unidad rival y colocar Predominio sobre la ficha de Confrontación: gana el jugador',{pw:g.pendingWin});else cnt.gana++;
  apply(g,{type:'END_ACTIVATION'});skipFx(g);
  const ex=claimed+1;if(g.meter.claimed[0]!==(ex>=2?2:1)&&!(ex>=2))bad('P6 la confrontación ganada se reclama',{claimed:g.meter.claimed[0]});
  if(ex>=2){cnt.fase++;if(g.winner!==0||g.phase!=='over')bad('P6 (273, 854) con la segunda confrontación ganada termina la partida',{w:g.winner,ph:g.phase});}
  else if(g.winner!=null)bad('P6 con una sola confrontación la partida sigue',{w:g.winner});}
 else{if(g.pendingWin!==undefined)bad('P5 sin ficha en la casilla no hay victoria',{pw:g.pendingWin});
  if(!same(m,{conf:g.meter.conf,dom:g.meter.dom}))bad('P5 (848) herir añade 1 Predominio al adversario',{dom:g.meter.dom,conf:g.meter.conf});}
}
console.log(JSON.stringify({cnt,violaciones:V.length}));console.log(JSON.stringify({violaciones:V.length,detalle:V.slice(0,10)}).slice(0,2500));
