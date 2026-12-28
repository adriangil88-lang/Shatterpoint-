// ORÁCULO 95 (independiente): clúster ORDEN-RENOVAR (frases 931-933, 936, 938, 940-942). Modelo propio desde el texto:
//  N1 (932, 936, 938, 941): al final del turno, si no quedan cartas en el mazo ni en reserva, el jugador renueva: baraja la pila de descartes (todas, salvo las retiradas de la partida: unidades derrotadas) para formar el mazo y renueva TODAS sus fichas de Fuerza.
//  N2 (932): si queda alguna carta en el mazo o hay una en reserva NO se renueva (ni Fuerza ni descarte).
//  N3 (933): si debe revelar y no le queda ninguna carta en mazo ni reserva, renueva y prosigue con la revelación (940).
//  N4 (942): los adversarios no renuevan su reserva de Fuerza.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={n1:0,n1der:0,n2:0,n2res:0,n3:0,n4:0,perm:0,exc:0,tac:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20269595;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXC=/hedged_bets|reserve|submerge|peek|sabacc|owtf|shatter|deck|order|redeploy|setup|end_cover|start_activation|reveal|momentum_catchup/i;
const pool=Object.keys(D).filter(n=>!EXC.test(JSON.stringify(D[n].abilityImpl||[])));cnt.exc=Object.keys(D).length-pool.length;cnt.pool=pool.length;
const mp=(n,x0,y0)=>Array.from({length:D[n].chars||1},(_,i)=>({x:x0+i*40,y:y0}));
const key=c=>c.kind+':'+c.unit;
const ms=a=>a.map(key).sort().join('|');
function scene(){let u=[];while(u.length<3){const n=pick(pool);if(!u.includes(n))u.push(n);}
 const g=mkg({seed:1+Math.floor(rnd()*1e6),a:[[u[0],mp(u[0],60,60)],[u[1],mp(u[1],60,120)],[u[2],mp(u[2],60,180)]],b:[['B1 Battle Droids',[{x:700,y:800}]],['B2 Battle Droids',[{x:760,y:800}]]],force:5});
 return{g,u};}
const endTurn=g=>{let k=0;while(k++<40&&g.pending&&g.pending.type==='ACTIVATION'){const la=legalActions(g);apply(g,la.find(x=>x.type==='END_ACTIVATION')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}};
function play(g,u,top){const P=g.players[0];act(g,'REVEAL');skipFx(g);if(legalActions(g).some(x=>x.type==='ACTIVATE'))act(g,'ACTIVATE');skipFx(g);if(legalActions(g).some(x=>x.type==='TACTIC'))return false;endTurn(g);return true;}
// N1/N4: fin de turno con mazo vacío y sin reserva
for(let i=0;i<180;i++){
 const {g,u}=scene(),P=g.players[0],Q=g.players[1];
 const der=i%3===2;                                   // la unidad que se activa queda derrotada: sus cartas se retiran de la partida
 const dis=pick([[],[u[1]],[u[1],u[2]],[u[1],u[1],u[2]].slice(0,2)]).map(x=>({kind:'unit',unit:x}));
 P.deck=[{kind:'unit',unit:u[0]}];P.discard=dis.slice();P.reserve=null;P.force.cur=pick([0,1,2]);Q.force.cur=pick([0,1]);const q0=Q.force.cur;
 if(der)g.players[0].units[u[0]].injuries=g.players[0].units[u[0]].durability;
 const exp=der?dis.filter(c=>c.unit!==u[0]):[...dis,{kind:'unit',unit:u[0]}];
 if(!play(g,u))continue;cnt.n1++;if(der)cnt.n1der++;
 if(g.pending&&g.pending.type==='HEDGED')continue;
 const now=[...P.deck];
 if(ms(now)!==ms(exp))bad('N1 el mazo renovado = pila de descartes barajada (sin cartas retiradas)',{der,esperadas:ms(exp),mazo:ms(now)});
 if(P.discard.length)bad('N1 la pila de descartes queda vacía',{n:P.discard.length});
 if(P.force.cur!==P.force.max)bad('N1 se renuevan todas las fichas de Fuerza',{cur:P.force.cur,max:P.force.max});
 if(Q.force.cur!==q0)bad('N4 el adversario no renueva su Fuerza',{antes:q0,despues:Q.force.cur});else cnt.n4++;
}
// N2: no se renueva si queda carta en mazo o hay reserva
for(let i=0;i<120;i++){
 const {g,u}=scene(),P=g.players[0];const res=i%2===1;
 P.deck=res?[{kind:'unit',unit:u[0]}]:[{kind:'unit',unit:u[0]},{kind:'unit',unit:u[2]}];
 P.discard=[{kind:'unit',unit:u[1]}];P.reserve=res?{kind:'unit',unit:u[2]}:null;P.force.cur=1;
 if(!play(g,u))continue;cnt.n2++;if(res)cnt.n2res++;
 if(P.force.cur!==1)bad('N2 sin renovación la Fuerza no cambia',{res,cur:P.force.cur});
 if(!P.discard.some(c=>c.unit===u[0])||P.discard.length!==2)bad('N2 sin renovación la pila de descartes se conserva',{res,descarte:ms(P.discard)});
 if(res&&(!P.reserve||P.reserve.unit!==u[2]))bad('N2 la reserva se conserva',{});
 if(!res&&P.deck.length!==1)bad('N2 el mazo no se toca',{n:P.deck.length});
}
// N3: debe revelar con mazo y reserva vacíos → renueva y prosigue
for(let i=0;i<100;i++){
 const {g,u}=scene(),P=g.players[0];P.deck=[];P.reserve=null;P.discard=[{kind:'unit',unit:u[0]},{kind:'unit',unit:u[1]},{kind:'unit',unit:u[2]}].slice(0,3);P.force.cur=pick([0,1]);
 const la=legalActions(g);if(!la.some(x=>x.type==='REVEAL')){bad('N3 con mazo y reserva vacíos se puede revelar (renovando)',{ofrece:la.map(x=>x.type)});continue;}
 apply(g,la.find(x=>x.type==='REVEAL'));skipFx(g);cnt.n3++;
 if(P.force.cur!==P.force.max)bad('N3 se renueva la Fuerza al revelar sin cartas',{cur:P.force.cur,max:P.force.max});
 const rest=ms(P.deck),all=ms(P.discard)+'';
 if(P.deck.length+(g.pending&&g.pending.unit?1:0)!==3)bad('N3 la renovación incluye todo el descarte y se revela la primera carta',{mazo:P.deck.length,pend:g.pending&&g.pending.type});
 if(P.discard.length)bad('N3 descarte vacío tras renovar',{n:P.discard.length});
 if(!g.pending||!['REVEALED_UNIT','SHATTERPOINT','ACTIVATION'].includes(g.pending.type))bad('N3 prosigue con la revelación',{pend:g.pending&&g.pending.type});
}
// barajado: la primera carta revelada no es siempre la primera del descarte (cada una sale ~1/3 de las veces)
{const first=[0,0,0];let tot=0;for(let i=0;i<90;i++){const {g,u}=scene(),P=g.players[0];P.deck=[];P.reserve=null;P.discard=[0,1,2].map(k=>({kind:'unit',unit:u[k]}));act(g,'REVEAL');skipFx(g);const k=u.indexOf(g.pending.unit);if(k>=0){first[k]++;tot++;}cnt.perm++;}
 cnt.primera=first;if(tot<60||first.some(x=>x<tot*0.15||x>tot*0.55))bad('N1 la pila de descartes se baraja (primera carta repartida entre las tres)',{first,tot});}
console.log(JSON.stringify({cnt,violaciones:V.length}));console.log(JSON.stringify({violaciones:V.length,detalle:V.slice(0,10)}).slice(0,2500));
