// ORÁCULO 104 (independiente): jugador inicial (781-787) y Unidad herida → Lesión al activar (1316).
// I1 (782-786) cada jugador tira 5 dados de ataque; empieza quien tenga más críticos, luego más impactos, luego más pericias; en empate total se repite todo (el motor recibe el mismo flujo de dados: se reproduce con un RNG clonado y el modelo propio);
// I2 (783-785) cobertura de casos: decide por críticos, por impactos, por pericias y por repetición; I3 reparto ~50/50; 
// L1 (1316) al principio de la activación de una Unidad herida: sin Herida, +1 Lesión, daño 0 y se retira un estado (el único, o el elegido si hay varios); sin Herida no cambia nada.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
import {rollFirst} from '../ui/engine/deploy.js';
import {rollAttack} from '../ui/engine/dice.js';
import {RNG} from '../ui/engine/rng.js';
const V=[],cnt={ini:0,crit:0,hit:0,xp:0,rep:0,p0:0,p1:0,l1:0,lEst1:0,lEstN:0,lSin:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20269904;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
function modelFirst(seed){ // modelo propio con su propio RNG (misma semilla): devuelve {first,how}
  const r=new RNG(seed);let rounds=0;
  for(;;){rounds++;const t=[0,1].map(()=>{const d=rollAttack(r,5);return{c:d.filter(f=>f==='CRIT').length,h:d.filter(f=>f==='HIT').length,x:d.filter(f=>f==='XP').length};});
    if(t[0].c!==t[1].c)return{first:t[0].c>t[1].c?0:1,how:'crit',rounds};
    if(t[0].h!==t[1].h)return{first:t[0].h>t[1].h?0:1,how:'hit',rounds};
    if(t[0].x!==t[1].x)return{first:t[0].x>t[1].x?0:1,how:'xp',rounds};
    if(rounds>50)return{first:null,how:'inf',rounds};}}
for(let i=0;i<4000;i++){
 const seed=1000+i*7919;const g={log:[]};const r=new RNG(seed);const f=rollFirst(g,r);const m=modelFirst(seed);cnt.ini++;
 if(m.first!==null&&f!==m.first)bad('I1 (783-785) el jugador inicial es quien tiene más críticos, luego impactos, luego pericias',{seed,motor:f,modelo:m});
 cnt[m.how]=(cnt[m.how]||0)+1;if(m.rounds>1)cnt.rep++;cnt[f===0?'p0':'p1']++;
}
if(Math.abs(cnt.p0-2000)>200)bad('I3 reparto del jugador inicial ~50/50',{p0:cnt.p0,p1:cnt.p1});
// L1: Herida → Lesión (se excluyen unidades con capacidades que tocan estados/inicio de activación)
const POOL=Object.keys(D).filter(x=>D[x].chars===1&&!(D[x].abilityImpl||[]).some(a=>/status|condition|strain|disarm|expose|pin|remove|cleanse|start_of_act|activation_start|tactic/i.test(JSON.stringify(a.impl||{}))));
for(let i=0;i<150;i++){
 const n=pick(POOL);const wounded=i%3!==0;const ns=i%4;const sts=['STRAIN','DISARM','EXPOSE','PIN'].slice(0,ns);
 const g=mkg({seed:7+i,a:[[n,[{x:300,y:300}]]],b:[['B2 Battle Droids',[{x:700,y:700}]]],force:5});const U=g.players[0].units[n];
 U.wounded=wounded;U.damage=wounded?+U.stamina:2;U.injuries=i%2;for(const x of sts)U.status[x]=1;
 g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);const inj0=U.injuries,dmg0=U.damage;
 act(g,'ACTIVATE');
 if(wounded){cnt.l1++;
  if(g.pending&&g.pending.type==='REMOVE_STATUS'){cnt.lEstN++;const la=legalActions(g);if(JSON.stringify(la.map(x=>x.status).sort())!==JSON.stringify(sts.slice().sort()))bad('L1 (1316) se elige el estado que se retira entre los que tiene',{n,sts});apply(g,pick(la));}
  else if(ns===1)cnt.lEst1++;
  if(U.wounded)bad('L1 (1316) la ficha de Herida se da la vuelta (ya no hay Herida)',{n});
  if(U.injuries!==inj0+1)bad('L1 (1316) la Herida pasa a Lesión',{n,inj0,inj:U.injuries});
  if(U.damage!==0)bad('L1 (1316) se retira todo el daño',{n,dmg:U.damage});
  if(Object.keys(U.status).length!==Math.max(0,ns-1)||(ns>=1&&false))bad('L1 (1316) se retira un estado',{n,antes:sts,despues:Object.keys(U.status)});}
 else{cnt.lSin++;if(U.injuries!==inj0||U.damage!==dmg0||Object.keys(U.status).length!==ns)bad('L1 una Unidad no herida no cambia al activar',{n});}
}
console.log(JSON.stringify({cnt,violaciones:V.length}));console.log(JSON.stringify({violaciones:V.length,detalle:V.slice(0,10)}).slice(0,2500));
