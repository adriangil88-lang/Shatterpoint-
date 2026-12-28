// ORÁCULO 105 (independiente): MULTI-PERSONAJE (frases 989-993) con las 37 unidades de varios personajes reales.
// X1 (990) al realizar una acción todos los personajes vivos de la Unidad pueden realizarla y el jugador decide el orden: antes de cada personaje se ofrece elegir, entre los que aún no han actuado, cuál resuelve primero (una vez por personaje);
// X2 (991) cada personaje resuelve por completo su acción antes del siguiente: la acción se aplica al personaje elegido y no se ofrece reordenar a mitad de su resolución; X3 (992, 993) la acción queda realizada cuando todos los personajes la han llevado a cabo, aunque el jugador omita a alguno: no se puede repetir en la activación.
// ERROR REAL ENCONTRADO EN ESTA AUDITORÍA (corregido): el motor resolvía siempre los personajes en el orden fijo de la cola; no existía la elección del jugador (990). Ahora la acción CHAR_FIRST permite elegir.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,orden:0,otra:0,omit:0,all:0,rep:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20269905;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const multi=Object.keys(D).filter(n=>D[n].chars>1&&!(D[n].abilityImpl||[]).some(a=>/^$/.test(JSON.stringify(a.impl||{}))));
cnt.pool=multi.length;
for(let i=0;i<300;i++){
 const n=pick(multi),nc=D[n].chars,action=['MOVE','COVER','MOVE'][i%3];
 const pos=Array.from({length:nc},(_,k)=>({x:300+k*70,y:300+(k%2)*60}));
 const g=mkg({seed:5+i,a:[[n,pos]],b:[['B2 Battle Droids',[{x:700,y:800}]]],force:5});
 g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 if(legalActions(g).some(x=>x.type==='TACTIC'))continue;
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action===action))continue;
 const mine=Object.values(g.chars).filter(c=>c.owner===0&&c.unit===n&&!c.defeated).map(c=>c.id);
 apply(g,{type:'ACTION',action});cnt.esc++;
 const q0=[...g.pending.sub.queue];
 if(JSON.stringify([...q0].sort())!==JSON.stringify([...mine].sort()))bad('X1 (990) todos los personajes de la Unidad pueden realizar la acción',{n,q0,mine});
 const done=new Set();let k=0,ok=true;
 while(g.pending&&g.pending.sub&&g.pending.sub.queue&&g.pending.sub.queue.length&&k++<20){
  const sub=g.pending.sub;const la=legalActions(g);const rest=sub.queue.filter(x=>!done.has(x));
  const cf=la.filter(x=>x.type==='CHAR_FIRST').map(x=>x.char).sort();
  const expCf=rest.length>1?rest.slice(1).sort():[];
  // X1: opciones de orden = los demás personajes que faltan, y sólo antes de que el personaje elegido empiece
  if(sub.ordered!==true&&JSON.stringify(cf)!==JSON.stringify(expCf)){bad('X1 (990) el jugador puede elegir qué personaje resuelve primero',{n,cf,expCf,rest});ok=false;break;}
  if(sub.ordered===true&&cf.length){bad('X2 (991) no se reordena a mitad de la resolución de un personaje',{n,cf});ok=false;break;}
  if(cf.length&&rnd()<0.8){const c=pick(cf);apply(g,{type:'CHAR_FIRST',char:c});cnt.orden++;if(g.pending.sub.queue[0]!==c){bad('X1 el personaje elegido resuelve primero',{n,c,q:g.pending.sub.queue});ok=false;break;}continue;}
  const cur=sub.queue[0];const before={x:g.chars[cur].x,y:g.chars[cur].y};
  const others=Object.fromEntries(mine.filter(x=>x!==cur).map(x=>[x,[g.chars[x].x,g.chars[x].y]]));
  const mv=la.filter(x=>x.type==='MOVE_CHAR'||x.type==='COVER_CHAR');
  if(mv.length&&rnd()<0.7){apply(g,pick(mv));}else{apply(g,{type:'SKIP_CHAR'});cnt.omit++;}
  done.add(cur);
  for(const [id,xy] of Object.entries(others))if(g.chars[id].x!==xy[0]||g.chars[id].y!==xy[1]){bad('X2 (991) la acción de un personaje sólo afecta a ese personaje',{n,cur,otro:id});ok=false;}
 }
 if(!ok)continue;
 // X3: acción realizada por la Unidad (aunque se omitiera a algún personaje)
 const pd=g.pending;if(!pd||pd.type!=='ACTIVATION')continue;
 if(done.size!==mine.length)bad('X1 (990) todos los personajes llegan a poder actuar',{n,done:done.size,mine:mine.length});else cnt.all++;
 if(!pd.actionsUsed.includes(action))bad('X3 (992, 993) la acción se considera realizada cuando todos los personajes han pasado',{n,action,used:pd.actionsUsed});
 if(action!=='COMBAT'&&legalActions(g).some(x=>x.type==='ACTION'&&x.action===action)){bad('X3 la misma acción no se repite en la activación',{n,action});}else cnt.rep++;
}
console.log(JSON.stringify({cnt,violaciones:V.length}));console.log(JSON.stringify({violaciones:V.length,detalle:V.slice(0,10)}).slice(0,2500));
