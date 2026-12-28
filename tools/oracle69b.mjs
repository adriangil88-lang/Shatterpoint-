// ORÁCULO 69b: Extenuado y capacidades REACTIVAS del rival (frase 1332: «cuando un personaje de esta unidad … utilice una capacidad activa o reactiva, tras resolver el efecto, la unidad sufre 3 puntos de daño»).
// Escena: el jugador activo avanza un personaje que termina Enzarzado con Nahdar Vebb (reactiva 252/251, Curar 2); Nahdar está Extenuado y herido (daño 6). Tras usar la reactiva:
// STRAIN desaparece y el daño final = 6 - curado(≤2) + 3. Sin Extenuado: no sufre los 3. Si la reactiva no se ofrece/usa en ninguna escena, el oráculo falla (cobertura).
import {mkg,act,legalActions,apply} from './rt.mjs';
const V=[],cnt={escenas:0,usos:0,sinStrain:0};
for(const strain of [true,false])for(let seed=1;seed<=24;seed++)for(const dx of [50,75,100]){
 try{const g=mkg({seed,a:[['General Obi-Wan Kenobi',[{x:300,y:300}]],['Nossor Ri',[{x:300+dx/2,y:340}]]],b:[['Nahdar Vebb, Jedi Knight',[{x:430+(seed%2)*20,y:300}]]],force:9});
  const N=g.players[1].units['Nahdar Vebb, Jedi Knight'];N.damage=6;if(strain)N.status.STRAIN=1;
  g.players[0].deck=[{kind:'unit',unit:'General Obi-Wan Kenobi'},{kind:'shatterpoint'}];
  act(g,'REVEAL');act(g,'ACTIVATE');
  let w=0;while(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='MOVE')&&w++<8){const l=legalActions(g);apply(g,l.find(x=>x.type==='TACTIC')||l.find(x=>x.type==='SKIP_CHAR')||l[0]);}
  const mv=legalActions(g).find(x=>x.type==='ACTION'&&x.action==='MOVE');if(!mv)continue;apply(g,mv);
  const m=legalActions(g).filter(x=>x.type==='MOVE_CHAR'&&x.kind==='advance').sort((p,q)=>Math.hypot(p.dest.x-405,p.dest.y-300)-Math.hypot(q.dest.x-405,q.dest.y-300))[0];if(!m)continue;apply(g,m);
  let k=0,used=false,d0=null;while(g.pending&&k++<30&&!(g.pending.sub==null&&g.pending.type==='ACTIVATION')){const la=legalActions(g);if(!la.length)break;
   const u=la.find(x=>x.type==='REACT_USE'&&[251,252].includes(x.id));if(u){d0=N.damage;apply(g,u);used=true;
    // resolver lo que pida la reactiva hasta volver
    let j=0;while(g.pending&&j++<12&&!(g.pending.sub==null&&g.pending.type==='ACTIVATION')){const l2=legalActions(g);if(!l2.length)break;apply(g,l2.find(x=>x.type!=='REACT_SKIP')||l2[0]);}break;}
   apply(g,la.find(x=>x.type==='REACT_SKIP')||la[0]);}
  if(!used)continue;cnt.escenas++;cnt.usos++;if(!strain)cnt.sinStrain++;
  if(process.env.DBG&&cnt.escenas===1)console.log(g.log.slice(-8).map(e=>e.text).join(" // "),JSON.stringify(g.players[1].units["Nahdar Vebb, Jedi Knight"].status),g.players[1].units["Nahdar Vebb, Jedi Knight"].damage);
  const d1=N.damage,cur=d0-d1; // cambio neto
  if(strain){if(N.status.STRAIN)V.push({seed,dx,motivo:'conserva Extenuado tras reactiva'});
    // curó h (0..2) y sufrió 3 → neto = -h+3 ∈ {1,2,3}
    if(!(d1-d0>=1&&d1-d0<=3))V.push({seed,dx,motivo:'daño por Extenuado',d0,d1});}
  else if(d1>d0)V.push({seed,dx,motivo:'sufre daño sin Extenuado',d0,d1});
  break;
 }catch(e){cnt.err=(cnt.err||0)+1;cnt.e1=cnt.e1||String(e).slice(0,140);}}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,4)},null,1));process.exit(V.length||cnt.escenas<2?1:0);
