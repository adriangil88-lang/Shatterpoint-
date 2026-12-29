// ORÁCULO 147 (independiente): EFECTOS DE FINAL DE ACTIVACIÓN (892-896, 898) y DE PRINCIPIO (884-888) EN SU PASO DEL TURNO.
// Modelo desde el TEXTO: el turno sigue estos pasos EN ORDEN: 3 se activa la unidad, 4 efectos de principio de la activación, 5 la unidad resuelve su activación (máx. dos acciones), 6 efectos de final de la activación, 7 la activación finaliza (después pasa el turno al rival, 8 efectos de final de turno).
// (884) Mientras haya tácticas de principio de activación sin resolver no se ofrece ninguna ACCIÓN; resueltas, no vuelven a ofrecerse y empiezan las acciones. (892) El efecto de final de activación de Darth Vader («si ningún personaje de esta Unidad Hirió a una Unidad enemiga durante la activación y su carta de Orden no está en el mazo ni en reserva, barájala en tu mazo de Orden») se resuelve ANTES de que acabe la activación: al pasar el turno al rival la carta ya está (o no) en el mazo según el modelo. Hirió = la Unidad enemiga no estaba Herida/derrotada antes y lo está después (observado en el estado de la unidad enemiga, no en banderas del motor).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={vader:0,conHerida:0,sinHerida:0,barajada:0,noBarajada:0,tacticas:0,pasoOrden:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const VN="Darth Vader, The Emperor's Servant";
let s=21401229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};
// --- (892) Vader
for(let i=0;i<400;i++){
 const atacar=i%2===0;const bn=atacar?(rnd()<0.5?'B2 Battle Droids':'B1 Battle Droids'):'B2 Battle Droids';
 if(!D[bn])continue;
 const g=mkg({seed:71000+i,a:[[VN,[{x:300,y:300}]]],b:[[bn,[{x:atacar?304+40:800,y:atacar?300:800}],atacar?{stamina:1}:{}]],force:5});
 g.players[0].deck=[{kind:'unit',unit:VN},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 for(let q=0;q<6;q++){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}
 const enU=()=>Object.values(g.players[1].units)[0];
 const antes=!!enU().wounded||!!enU().defeated;
 if(atacar&&legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT')){
  apply(g,{type:'ACTION',action:'COMBAT'});const tg=Object.values(g.chars).find(c=>c.owner===1);
  const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind==='melee'&&x.target===tg.id&&!x.fort);
  if(at){apply(g,at);let k=0;while(k++<60){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
   if(rq.type==='REACTION'){apply(g,la.find(x=>x.type==='REACT_SKIP'));continue;}
   apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='TREE_PICK'&&x.id!=='stop')||la.find(x=>x.type==='TREE_PICK')||la.find(x=>x.type==='TARGET_PICK')||la.find(x=>x.type==='DISPLACE_NO')||la[0]);}}
 }
 skipFx(g);
 const heridoNow=!!enU().wounded||!!enU().defeated;const hirio=heridoNow&&!antes;
 const fin=legalActions(g).find(x=>x.type==='END_ACTIVATION');if(!fin)continue;
 const deck0=g.players[0].deck.length,res0=(g.players[0].reserve||[]).length;
 apply(g,fin);let k=0;while(g.pending&&g.pending.type==='END_EFFECT'&&k++<6){apply(g,legalActions(g)[0]);}
 skipFx(g);
 cnt.vader++;hirio?cnt.conHerida++:cnt.sinHerida++;
 const deck1=g.players[0].deck.length;const baraja=deck1===deck0+1;
 // (898 + 892) cuando el turno pasa al rival el efecto ya se ha resuelto
 if(g.active!==1&&!g.over&&g.phase!=='GAME_OVER')bad('898 al finalizar la activación el turno pasa al rival',{active:g.active,pend:g.pending&&g.pending.type});
 const esperado=!hirio&&res0===0;
 if(baraja!==esperado)bad('892 el efecto de final de activación de Vader se resuelve antes de que acabe la activación: baraja su carta sólo si no Hirió a una Unidad enemiga',{hirio,deck0,deck1,esperado,baraja});
 baraja?cnt.barajada++:cnt.noBarajada++;
}
// --- (884) tácticas de principio de activación antes de cualquier acción
const tn=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&(D[n].abilityImpl||[]).some(a=>a.kind==='T'&&a.status==='auto'&&a.impl&&a.impl.trigger==='start_activation'));
if(tn.length<30)throw new Error('pocas unidades con táctica '+tn.length);
for(const n of tn){
 const g=mkg({seed:72000,a:[[n,[{x:450,y:450}]]],b:[['B2 Battle Droids',[{x:870,y:870}]]],force:5});
 g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 let la=legalActions(g);const ids=la.filter(x=>x.type==='TACTIC').map(x=>x.id);
 if(!ids.length)continue;cnt.tacticas++;
 if(la.some(x=>x.type==='ACTION'||x.type==='END_ACTIVATION'))bad('884 con una táctica de principio de activación sin resolver no se ofrece ninguna acción ni terminar la activación',{n,tipos:la.map(x=>x.type)});
 let q=0,sid=null;while(q++<8){la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;const t=la.find(x=>x.type==='TACTIC');if(t){sid=t.id;if(ids.includes(t.id)&&q>1&&t.id===sid&&ids.length===1&&q>2)bad('884 una táctica ya resuelta no vuelve a ofrecerse',{n,id:t.id});}apply(g,t||la.find(x=>x.type==='SKIP_CHAR')||la.find(x=>/PICK|CHOOSE|SKIP/.test(x.type))||la[0]);skipFx(g);}
 if(!legalActions(g).some(x=>x.type==='ACTION'))continue;
 cnt.pasoOrden++;
 if(legalActions(g).some(x=>x.type==='TACTIC'&&ids.length===1))bad('884 resuelta la táctica empiezan las acciones sin volver a ofrecerla',{n});
}
if(cnt.conHerida<20||cnt.sinHerida<20||cnt.tacticas<30)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo se mide Darth Vader para el final de activación (892: shuffle_card_if_no_wound); Krennic y el resto de efectos de final de activación/turno no se ejercitan.','No existen en los datos efectos de principio/final de TURNO de ninguna unidad (870-874, 904-908) ni efectos «que no son de ningún jugador» (873, 887, 895, 901): no testables.','Orden entre los efectos del jugador activo y del rival (871, 885, 893, 899, 905) no medido: ninguna unidad aporta dos efectos simultáneos de jugadores distintos en datos.']}));
