import fs from 'fs';
import {Policy} from '/home/claude/work/ui/engine/ai/policy.js';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
import * as OP from '/home/claude/work/ui/engine/ops.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const pol=Policy.fromJSON(JSON.parse(fs.readFileSync('/home/claude/work/ui/data/policy.json')));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:d.abilityImpl};};
let f=0,ok=0,rev=0,res=0,refr=0,stages=0;const T=(c,m)=>{if(!c){f++;if(f<8)console.log('FALLO',m);}else ok++;};
for(const opn of ['trigger','extract','jailbreak'])for(let seed=1;seed<=14;seed++){
 const g=startGame(newGame({mode:'keyops',op:opn,aggressor:seed%2,seed,players:[{units:[mk(names[(seed*3)%40]),mk(names[(seed*5+1)%40]),mk(names[(seed*7+2)%40])],force:3},{units:[mk(names[(seed*11+3)%40]),mk(names[(seed*13+4)%40]),mk(names[(seed*17+5)%40])],force:3}],objectives:OP.opObjectives(opn),objectiveSets:[],terrain:[]}));
 const t0=g.aggressor;let first=true,n=0,lastStage=g.op&&g.op.stage;
 while(g.winner==null&&n++<9000){const la=legalActions(g);if(!la.length)break;
  const pd=g.pending,P=pd.player;
  const hasRev=la.some(a=>a.type==='REVEAL'),hasRes=la.some(a=>a.type==='TAKE_RESERVE');
  if(hasRev||hasRes){const PL=g.players[P];
   if(first){T(P===g.aggressor,'2084 el Aggressor activa primero');first=false;}
   if(hasRev){rev++;T(PL.deck.length>0,'2095 revelar exige carta en el mazo');}
   if(PL.deck.length===0){res++;T(hasRes&&!hasRev,'2096 mazo vacío: debe elegir la carta en reserva');}
   // 2114: no se llega a empezar un Turno con mazo y reserva vacíos (ya se Renovó)
   T(PL.deck.length>0||PL.reserve!=null,'2114 mazo y reserva vacíos al empezar el Turno (debería haberse Renovado)');
   // 2107: ninguna Unidad con Lesiones ≥ Durabilidad sigue en juego entre Turnos
   for(const o of [0,1])for(const U of Object.values(g.players[o].units)){if(U.virtual)continue;T(!(U.injuries>=U.durability&&!U.defeated),'2107 Unidad con Lesiones=Durabilidad sin Derrotar: '+U.name);}
   // 2097 (KO p.4 / 398): la carta de una Unidad Derrotada que está EN el mazo se retira al REVELARLA (no antes; auditoría 11); en descarte/reserva no queda
   for(const c of [...PL.discard,...(PL.reserve?[PL.reserve]:[])])if(c.unit&&PL.units[c.unit]&&PL.units[c.unit].defeated&&!c.hidden)T(false,'2097 carta de Unidad Derrotada sigue en descarte/reserva');
  }
  if(g.op&&g.op.stage!==lastStage){stages++;lastStage=g.op.stage;}
  const rq=pd.sub&&pd.sub.request;const ch=pol.choose(g,la,P,{request:rq,char:rq&&rq.char},Math.random,true);apply(g,la[ch.idx]);}
}
console.log(ok+' ok',f+' fallos','(revelar',rev,'reserva forzada',res,'cambios de Stage',stages+')');process.exit(f?1:0);
