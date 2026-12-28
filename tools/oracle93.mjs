// ORÁCULO 93 (independiente): clúster ACCIONES (frases 946, 947, 949, 950, 952, 953, 955, 958, 959, 960-962). Modelo propio desde el texto:
//  A1 (946, 958, 952): al activarse, la unidad puede llevar a cabo un máximo de DOS acciones de la lista (Movimiento, Concentración, Combate, Capacidad, Recuperación, Ponerse a cubierto); cada acción sólo UNA vez por activación.
//  A2 (947, 950, 953, 955): Movimiento/Combate/Recuperación/Ponerse a cubierto se ofrecen a CADA personaje vivo de la unidad (una vez cada uno); mover = avanzar/correr/trepar; Ponerse a cubierto: empuje G1 como máximo y la unidad recibe 1 ficha de Resguardo.
//  A3 (949): Concentración: el siguiente ataque de cada personaje de la unidad en esta activación añade 1 dado (más los extras de palabras clave Impacto/Francotirador, FAQ); sólo ese ataque.
//  A4 (959): con todas las acciones usadas sólo queda terminar (o capacidades); END_ACTIVATION concluye la activación y el turno pasa al rival.
//  A5 (960, 961): una acción otorgada por un efecto no cuenta como una de las dos acciones (Concentración gratuita de capacidades).
//  A6 (962): una unidad que se activa desde la reserva también puede llevar a cabo un máximo de dos acciones.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={a1:0,a1ofrece:0,a1dos:0,a2:0,a2mov:0,a2com:0,a2rec:0,a2cub:0,a2b:0,a3:0,a3dado:0,a4:0,a5:0,a6:0,exc:0,tac:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20269393;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXC=/"type":"(focus_action|focus_if_near|focus_dash|focus_dash_heal|stance_change_focus|focus_cover|focus_if_ally_near|damage_for_focus|double_combat|jump_instead|dash_to_advance|climb_engaged|reserve_bottom|reserve_discount_tag|reserve_discount_self|reserve_react|reserve_surcharge|no_reserve|no_reserve_injured|submerge|peek_top|cover_discount|cover_keep|cover_or_focus)"|free_focus|extra_action/; // capacidades que otorgan acciones o cambian estas acciones (otras reglas / límite)
const KW=/Sharpshooter|Impact|Francotirador|Impacto/;
const pool=Object.keys(D).filter(n=>!EXC.test(JSON.stringify(D[n].abilityImpl||[]))&&!KW.test(JSON.stringify(D[n])));cnt.exc=Object.keys(D).length-pool.length;cnt.pool=pool.length;
const nchars=n=>D[n].chars||1;
const mp=(n,x0,y0)=>Array.from({length:nchars(n)},(_,i)=>({x:x0+i*40,y:y0}));
function start(n,dist,over){
 const g=mkg({seed:1+Math.floor(rnd()*1e6),a:[[n,mp(n,300,300)]],b:[['B1 Battle Droids',[{x:300+(dist||400),y:300}]]],force:5});
 g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];
 act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);if(legalActions(g).some(x=>x.type==='TACTIC')){cnt.tac++;return null;}return g;}
const menu=g=>legalActions(g);
const ACT=g=>menu(g).filter(x=>x.type==='ACTION').map(x=>x.action).sort();
const idle=g=>g.pending&&g.pending.type==='ACTIVATION'&&!g.pending.sub&&!g.pending.tac;
function finish(g,pref){let k=0;while(k++<80&&g.pending&&!idle(g)){const la=legalActions(g);if(g.pending.type!=='ACTIVATION')break;
 const p=(pref&&pref(la))||la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='SKIP_CHAR')||la.find(x=>/ROLL|TARGET/.test(x.type))||la.find(x=>!/FLIP|HEAL_CHAR/.test(x.type))||la[0];apply(g,p);skipFx(g);}}
const ALL=['COMBAT','COVER','FOCUS','MOVE','RECOVER'];
// ---------- A1: máximo dos acciones, cada una una vez ----------
for(let i=0;i<200;i++){
 const n=pick(pool),g=start(n,i%2?60:400);if(!g)continue;if(!idle(g)&&!(g.pending&&g.pending.type==='ACTIVATION')){bad('A1 la unidad se activa',{n,pend:g.pending&&g.pending.type});continue;}
 cnt.a1++;let used=[];
 const o0=ACT(g);if(o0.join()!==ALL.join())bad('A1 al activarse se ofrecen las cinco acciones del menú (Capacidad aparte)',{n,o0});
 else cnt.a1ofrece++;
 const first=pick(o0);apply(g,{type:'ACTION',action:first});used.push(first);finish(g);
 if(!idle(g)){bad('A1 tras la primera acción la activación sigue en el menú',{n,first,pend:g.pending&&g.pending.type});continue;}
 const o1=ACT(g),e1=ALL.filter(x=>x!==first);
 if(o1.join()!==e1.join())bad('A1 tras una acción no se repite y se ofrecen las demás',{n,first,o1});
 if(!o1.length)continue;const second=pick(o1);apply(g,{type:'ACTION',action:second});used.push(second);finish(g);
 if(!idle(g))continue;
 const o2=ACT(g);cnt.a1dos++;
 if(o2.length)bad('A1 con dos acciones realizadas no queda ninguna (máximo dos)',{n,used,o2});
 if(!menu(g).some(x=>x.type==='END_ACTIVATION'))bad('A1 siempre se puede terminar la activación',{n});
}
// ---------- A2: cada personaje vivo, una vez ----------
for(let i=0;i<160;i++){
 const n=pick(pool),close=Math.floor(i/4)%2===0,g=start(n,close?36:400);if(!g)continue;const U=g.players[0].units[n];const k=nchars(n);
 const ac=['MOVE','COMBAT','RECOVER','COVER'][i%4];
 if(ac==='RECOVER'){U.damage=0;}
 if(ac==='COVER')U.cover=0;
 const chars0=Object.values(g.chars).filter(c=>c.owner===0&&c.unit===n&&!c.defeated);
 const pos0=Object.fromEntries(chars0.map(c=>[c.id,{x:c.x,y:c.y}]));
 const cov0=U.cover||0;
 apply(g,{type:'ACTION',action:ac});cnt.a2++;
 const sub=g.pending.sub;if(!sub){bad('A2 la acción abre una cola de personajes',{n,ac});continue;}
 if(ac==='COMBAT')cnt.a2com++;if(sub.queue.length!==chars0.length)bad('A2 se ofrece a cada personaje vivo de la unidad (una vez)',{n,ac,cola:sub.queue.length,vivos:chars0.length});
 let seen=0,done=new Set(),guard=0;
 while(g.pending&&g.pending.sub&&g.pending.sub.action===ac&&guard++<30){
  const la=legalActions(g),cur=g.pending.sub.queue[0];if(!cur)break;done.add(cur);
  let a;
  if(ac==='MOVE'){a=la.find(x=>x.type==='MOVE_CHAR');if(a){cnt.a2mov++;if(!['advance','run','climb'].includes(a.kind))bad('A2 mover = avanzar, correr o trepar',{n,kind:a.kind});for(const m of la.filter(x=>x.type==='MOVE_CHAR'))if(!['advance','run','climb'].includes(m.kind))bad('A2 tipo de movimiento ofrecido',{n,kind:m.kind});}}
  else if(ac==='COMBAT'){a=la.find(x=>x.type==='ATTACK');if(a){cnt.a2com++;const ata=la.filter(x=>x.type==='ATTACK');}}
  else if(ac==='RECOVER'){cnt.a2rec++;a=la.find(x=>x.type==='HEAL_CHAR');}
  else{cnt.a2cub++;const cv=la.filter(x=>x.type==='COVER_CHAR');const ch=g.chars[cur];for(const c of cv)if(Math.hypot(c.dest.x-ch.x,c.dest.y-ch.y)>25.4+0.01)bad('A2 Ponerse a cubierto: empuje de alcance 1 como máximo',{n,d:Math.hypot(c.dest.x-ch.x,c.dest.y-ch.y)});if(!cv.some(c=>Math.hypot(c.dest.x-ch.x,c.dest.y-ch.y)<1e-6))bad('A2 Ponerse a cubierto: el personaje puede quedarse (puede ser empujado)',{n});a=(close||Math.floor(i/8)%2===1)?la.find(x=>x.type==='SKIP_CHAR'):pick(cv);}
  if(!a)a=la.find(x=>x.type==='SKIP_CHAR')||la[0];
  const q0=g.pending.sub.queue.length;apply(g,a);skipFx(g);
  if(g.pending&&g.pending.sub&&g.pending.sub.action===ac&&g.pending.sub.queue.length>=q0&&g.pending.sub.queue[0]===cur&&ac!=='COMBAT'&&ac!=='MOVE'&&ac!=='RECOVER')bad('A2 cada personaje actúa una sola vez',{n,ac});
  if(ac==='COMBAT'&&g.pending&&!idle(g)&&!(g.pending.sub&&g.pending.sub.action==='COMBAT'))finish(g);
 }
 finish(g);
 if(done.size>chars0.length)bad('A2 ningún personaje ajeno a la unidad actúa',{n,ac});
 if(ac==="COVER"){const cv1=U.cover||0;if(close)cnt.a2cubT=(cnt.a2cubT||0)+1;if(cv1!==(close?0:cov0+1))bad('A2 Ponerse a cubierto: la unidad recibe 1 ficha de Resguardo (también si ningún personaje se mueve; 1392: una unidad Trabada no recibe Resguardo)',{n,antes:cov0,despues:cv1,sinMover:close||Math.floor(i/8)%2===1});}
 if(ac==='MOVE'){/* distancia comprobada en oráculos de movimiento */}
}
// ---------- A2b: Trabado, la acción de Movimiento no ofrece trepar ni saltar (1006, 947) ----------
for(let i=0;i<60;i++){
 const n=pick(pool),k=nchars(n);
 const g=mkg({seed:1+i,a:[[n,mp(n,300,300)]],b:[['B1 Battle Droids',[{x:300-46,y:300}]]],force:5,terrain:[{shape:'rect',x:330,y:280,w:60,h:40,top:150}]});
 g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 if(legalActions(g).some(x=>x.type==='TACTIC'))continue;apply(g,{type:'ACTION',action:'MOVE'});cnt.a2b++;
 const ms=legalActions(g).filter(a=>a.type==='MOVE_CHAR');const ks=[...new Set(ms.map(a=>a.kind))];
 if(ks.some(x=>!['advance','run','climb'].includes(x)))bad('A2b la acción de Movimiento ofrece sólo avanzar, correr o trepar',{n,ks});
 const eng=Object.values(g.chars).some(c=>c.owner===0&&c.unit===n&&Math.hypot(c.x-254,c.y-300)<60);
 if(eng&&ks.includes('climb')&&!/climb_engaged/.test(JSON.stringify(D[n].abilityImpl)))bad('A2b Trabado no puede trepar',{n,ks});
 const up=ms.filter(a=>a.dest.x>=332&&a.dest.x<=388&&a.dest.y>=282&&a.dest.y<=318&&a.kind!=='climb');
 if(up.length&&ks.length&&ms.some(a=>a.kind==='run')&&up.some(a=>a.kind==='jump'))bad('A2b no se sube de nivel saltando en un Movimiento',{n});
}
// ---------- A3: Concentración ----------
const rollAtk=[];globalThis.__ORACLE=(g,r)=>{rollAtk.push(r.atk.length);};
function atkDice(focus,seed,n,kind){
 const g=mkg({seed,a:[[n,mp(n,300,300)]],b:[['B1 Battle Droids',[{x:300,y:300+0}]].slice(0,0).concat([['B2 Battle Droids',[{x:345,y:300}]]]).map(x=>x)],force:5});return g;}
for(let i=0;i<120;i++){
 const n=pick(pool),seed=1+Math.floor(rnd()*1e6),closeAtk=true;
 const run=(foc)=>{const g=mkg({seed,a:[[n,mp(n,300,300)]],b:[['B2 Battle Droids',[{x:300+(nchars(n)>1?40*(nchars(n)-1):0)+(D[n].baseMm||40)+6,y:300}]]],force:5});
  g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);if(legalActions(g).some(x=>x.type==='TACTIC'))return null;
  const ch0=Object.values(g.chars).filter(c=>c.owner===0&&c.unit===n&&!c.defeated);
  if(foc){if(!ACT(g).includes('FOCUS'))return null;apply(g,{type:'ACTION',action:'FOCUS'});finish(g);if(!idle(g))return null;if(!ch0.every(c=>c.focus===true))bad('A3 Concentración: cada personaje de la unidad tiene el +1 dado',{n,focus:ch0.map(c=>c.focus)});}
  rollAtk.length=0;
  if(!menu(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))return null;
  apply(g,{type:'ACTION',action:'COMBAT'});
  let k=0,res=[];while(k++<40&&g.pending&&g.pending.sub&&g.pending.sub.action==='COMBAT'){const la=legalActions(g);const a=la.find(x=>x.type==='ATTACK');
   if(a){const c=g.chars[g.pending.sub.queue[0]];const had=c.focus;const n0=rollAtk.length;apply(g,a);skipFx(g);let kk=0;while(rollAtk.length===n0&&kk++<30&&g.pending&&g.pending.type==='ACTIVATION'){const l2=legalActions(g);if(!l2.length)break;const q=l2.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||l2.find(x=>/ROLL|TARGET/.test(x.type))||l2[0];apply(g,q);skipFx(g);}
    res.push({had,dice:rollAtk[n0],focusAfter:c.focus});}
   else{const sk=la.find(x=>x.type==='SKIP_CHAR');if(!sk)break;apply(g,sk);skipFx(g);}}
  return{res,g};};
 const A=run(false),B=run(true);if(!A||!B||!A.res.length||!B.res.length)continue;cnt.a3++;
 if(A.res[0].dice===undefined||B.res[0].dice===undefined)continue;
 // el dado extra se mide como diferencia con la misma semilla; posteriores efectos aleatorios (relanzamientos, caras añadidas) impiden aislar exactamente +1 dado del resultado final: límite documentado
 const dd=B.res[0].dice-A.res[0].dice;cnt.a3dado++;
 if(dd<1||dd>2)bad('A3 Concentración añade 1 dado al siguiente ataque',{n,sin:A.res[0].dice,con:B.res[0].dice});
 if(B.res[0].focusAfter!==false)bad('A3 la Concentración se agota tras ese ataque',{n});
 if(A.res[0].had)bad('A3 sin Concentración no hay dado extra',{n});
 for(const r of B.res.slice(1))if(r.focusAfter!==false)bad('A3 cada personaje agota su propia Concentración',{n,r:B.res});
}
// ---------- A4: terminar ----------
for(let i=0;i<60;i++){
 const n=pick(pool),g=start(n,400);if(!g)continue;const a=pick(ALL.filter(x=>x!=='COMBAT'));apply(g,{type:'ACTION',action:a});finish(g);if(!idle(g))continue;
 const b=pick(ACT(g).filter(x=>x!=='COMBAT'));if(b){apply(g,{type:'ACTION',action:b});finish(g);}if(!idle(g))continue;cnt.a4++;
 const t=legalActions(g);if(t.some(x=>x.type==='ACTION'))bad('A4 agotadas las acciones no se ofrece ninguna más',{n});
 if(!t.some(x=>x.type==='END_ACTIVATION'))bad('A4 se puede terminar la activación',{n});
 const turn0=g.turn;apply(g,t.find(x=>x.type==='END_ACTIVATION'));skipFx(g);
 if(g.pending&&g.pending.type==='ACTIVATION'&&g.pending.player===0)bad('A4 END_ACTIVATION concluye la activación',{n,pend:g.pending.type});
 if(g.pending&&g.pending.player===0&&g.pending.type==='REVEAL')bad('A4 tras terminar, el turno pasa al rival',{n});
}
// ---------- A5: una acción otorgada por un efecto no cuenta ----------
for(const n of Object.keys(D).filter(n=>(D[n].abilityImpl||[]).some(a=>a.status==='auto'&&a.impl&&JSON.stringify(a.impl).includes('"free_focus"')))){
 for(let rep=0;rep<3;rep++){const g=mkg({seed:7+rep,a:[[n,mp(n,300,300)]],b:[['B1 Battle Droids',[{x:700,y:300}]]],force:5});g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
  let tc=legalActions(g).find(x=>x.type==='TACTIC');if(tc){apply(g,tc);skipFx(g);finish(g);}const o=ACT(g);if(!o.length)continue;cnt.a5++;
  // aunque la unidad ya tenga la Concentración por efecto, sigue teniendo 2 acciones propias de la lista
  let used=0;for(let j=0;j<2;j++){const l=ACT(g).filter(x=>x!=='COMBAT');if(!l.length)break;apply(g,{type:'ACTION',action:l[0]});finish(g);used++;}
  if(used<2&&idle(g))bad('A5 una acción otorgada por un efecto no cuenta como una de las dos acciones',{n,used,pend:g.pending&&g.pending.type});
 }}
// ---------- A6: activación desde reserva ----------
for(let i=0;i<60;i++){
 const n=pick(pool),m=pick(pool.filter(x=>x!==n));
 const g=mkg({seed:1+Math.floor(rnd()*1e6),a:[[n,mp(n,300,300)],[m,mp(m,300,420)]],b:[['B1 Battle Droids',[{x:700,y:800}]]],force:5});
 g.players[0].reserve={kind:'unit',unit:n};g.players[0].deck=[{kind:'unit',unit:m},{kind:'shatterpoint'}];
 const la=legalActions(g);const tk=la.find(x=>x.type==='TAKE_RESERVE');if(!tk){bad('A6 con carta en reserva se puede activar su unidad',{n});continue;}
 apply(g,tk);skipFx(g);
 if(!g.pending||g.pending.type!=='ACTIVATION'||g.pending.unit!==n){const q=legalActions(g).find(x=>x.type==='ACTIVATE');if(q){apply(g,q);skipFx(g);}}
 if(!g.pending||g.pending.type!=='ACTIVATION'||g.pending.unit!==n){bad('A6 la unidad de la reserva se activa',{n,pend:g.pending&&g.pending.type});continue;}
 cnt.a6++;
 const o=ACT(g);if(!o.length&&legalActions(g).some(x=>x.type==='TACTIC')){cnt.tac++;continue;}if(o.join()!==ALL.join())bad('A6 la unidad activada desde la reserva puede llevar a cabo hasta dos acciones del menú',{n,o});
 const a=pick(o);apply(g,{type:'ACTION',action:a});finish(g);if(idle(g)){const b=ACT(g);if(b.join()!==ALL.filter(x=>x!==a).join())bad('A6 tras una acción se ofrecen las demás',{n,a,b});if(b.length){apply(g,{type:'ACTION',action:b[0]});finish(g);if(idle(g)&&ACT(g).length)bad('A6 máximo dos acciones',{n});}}
}
if(!pool.length)console.log("POOL VACIO");console.log(JSON.stringify({cnt,violaciones:V.length}));
console.log(JSON.stringify({violaciones:V.length,detalle:V.slice(0,12)},null,0).slice(0,3000));
