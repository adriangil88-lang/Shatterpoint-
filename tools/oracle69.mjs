// ORÁCULO 69 (independiente): Inmovilizado (PIN) en los movimientos de los modos Key Operations (Mad Dash / Sound the Alarm / Reposicionar de Ventajas).
// Texto (frases 1340-1341): «La próxima vez que un personaje de esta Unidad vaya a avanzar, correr, trepar o saltar, no se mueve. Luego, la Unidad pierde Inmovilizado.»
// Escena: partida keyops con una Unidad aliada Inmovilizada; se abre OPDASH (startDash) para sus personajes; se elige un movimiento: el personaje NO cambia de sitio, la Unidad pierde PIN
// (y sólo esa vez: el siguiente movimiento sí se mueve). Una Unidad sin PIN se mueve. Mutación: motor sin la comprobación.
import {mk,OBJ,newGame,startGame,legalActions,apply} from './rt.mjs';
import {startDash} from '/home/claude/work/ui/engine/ops.js';
const V=[],cnt={escenas:0,movs:0,sinPin:0};const clone=g=>JSON.parse(JSON.stringify(g));
for(const op of ['extract','trigger','jailbreak'])for(const kind of ['advance','run'])for(let it=0;it<6;it++){
 try{const g=startGame(newGame({seed:it+1,mode:'keyops',op,opStage:1,aggressor:0,players:[{units:[mk('General Obi-Wan Kenobi',[{x:300+it*5,y:300}],{role:'Primary'}),mk('Nossor Ri',[{x:380,y:300}],{role:'Supporting'})],force:3},{units:[mk('B1 Battle Droids',[{x:700,y:700},{x:740,y:700}],{role:'Supporting'})],force:3}],objectives:JSON.parse(JSON.stringify(OBJ())),objectiveSets:[['c']],terrain:[]}));
  g.pending=null;const P=g.players[0],U=P.units['General Obi-Wan Kenobi'],N=P.units['Nossor Ri'];
  const run=(pin)=>{const h=clone(g);const Uh=h.players[0].units['General Obi-Wan Kenobi'];if(pin)Uh.status.PIN=1;
   if(!startDash(h,0,2,{kind,unit:Uh.id,free:true,moved:[],label:'oracle69'}))return null;
   const cid=Object.values(h.chars).find(c=>c.unit===Uh.id).id;const c0={...h.chars[cid]};
   const mv=legalActions(h).filter(x=>x.type==='OPDASH_MOVE'&&x.char===cid);if(!mv.length)return null;apply(h,mv[0]);
   const c1=h.chars[cid];return{h,moved:c1.x!==c0.x||c1.y!==c0.y,pin:!!Uh.status.PIN};};
  const a=run(true),b=run(false);if(!a||!b)continue;cnt.escenas++;cnt.movs++;
  if(a.moved)V.push({op,kind,it,motivo:'Unidad Inmovilizada se mueve'});
  if(a.pin)V.push({op,kind,it,motivo:'no pierde Inmovilizado'});
  cnt.sinPin++;if(!b.moved)V.push({op,kind,it,motivo:'Unidad sin PIN no se mueve'});
 }catch(e){cnt.err=(cnt.err||0)+1;cnt.e1=cnt.e1||String(e).slice(0,160);}}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,4)},null,1));process.exit(V.length||!cnt.escenas?1:0);
