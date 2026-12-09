// Ventajas de Campaña (DOC18), comprobaciones dirigidas: Run Out the Clock y Reckless
import fs from 'fs';
import {Policy} from '/home/claude/work/ui/engine/ai/policy.js';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
import {applyDamage} from '/home/claude/work/ui/engine/effects.js';
import * as OP from '/home/claude/work/ui/engine/ops.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const pol=Policy.fromJSON(JSON.parse(fs.readFileSync('/home/claude/work/ui/data/policy.json')));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:d.abilityImpl};};
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
// Run Out the Clock: la primera vez que la Unidad del Sentinel Hiere a una Unidad enemiga en su Turno → un Momentum adicional (sólo una vez)
{const ag=0,A=[mk(names[1]),mk(names[2]),mk(names[3])],B=[mk(names[4]),mk(names[5]),mk(names[6])];
 const g=startGame(newGame({mode:'keyops',op:'extract',aggressor:ag,seed:2,players:[{units:A,force:3},{units:B,force:3}],objectives:OP.opObjectives('extract'),objectiveSets:[],terrain:[],adv:[null,{unit:B[0].id,names:['Run Out the Clock']}]}));
 g.active=1;g.momQueue=[];g.momSrc=[];const W=g.players[0].units[A[0].id];applyDamage(g,0,W.id,W.stamina);
 T(W.wounded,'la Unidad queda Herida');T(g.momQueue.length===2&&g.momSrc[1]&&g.momSrc[1].conv&&g.momSrc[1].mode==='add','Run Out the Clock: Momentum adicional (añadir a cualquier lado) en cola: '+JSON.stringify(g.momSrc));
 T(g.momQueue[0]===1&&g.momQueue[1]===1,'ambos Momentum los resuelve el Sentinel');
 const W2=g.players[0].units[A[1].id];applyDamage(g,0,W2.id,W2.stamina);T(g.momQueue.length===3,'la segunda Herida NO da otro Momentum adicional (sólo la primera vez): '+g.momQueue.length);}
// Reckless: opción de pagar con Momentum en lugar de Fuerza, aunque haya Fuerza suficiente
{let seen=null;
 for(let seed=1;seed<=40&&!seen;seed++){const A=[mk(names[(seed*3)%40]),mk(names[(seed*5+1)%40]),mk(names[(seed*7+2)%40])],B=[mk(names[(seed*11+3)%40]),mk(names[(seed*13+4)%40]),mk(names[(seed*17+5)%40])];
  const g=startGame(newGame({mode:'keyops',op:'trigger',aggressor:0,seed,players:[{units:A,force:3},{units:B,force:3}],objectives:OP.opObjectives('trigger'),objectiveSets:[],terrain:[],adv:[{unit:A[0].id,names:['Reckless']},null]}));
  let n=0;while(g.winner==null&&n++<400){const la=legalActions(g);if(!la.length)break;
   const ra=la.find(a=>a.type==='USE_ABILITY'&&a.pay==='momentum');
   if(ra&&g.pending.type==='ACTIVATION'&&g.pending.unit===A[0].id){const P=g.players[0],f0=P.force.cur,q0=(g.momQueue||[]).length;apply(g,ra);seen={f0,f1:P.force.cur,q0,q1:(g.momQueue||[]).length,mode:g.momSrc&&g.momSrc.at(-1)&&g.momSrc.at(-1).mode,log:g.log.slice(-4).map(l=>l.text).join(' | ')};break;}
   const pd=g.pending,P=pd.player,rq=pd.sub&&pd.sub.request;const ch=pol.choose(g,la,P,{request:rq,char:rq&&rq.char},Math.random,true);apply(g,la[ch.idx]);}}
 T(!!seen,'Reckless ofrece pagar con Momentum una capacidad con coste en una partida');
 if(seen){T(seen.f1===seen.f0,'Reckless: la Fuerza no se gasta ('+seen.f0+'→'+seen.f1+')');T(seen.q1===seen.q0+1&&seen.mode==='add','Reckless: el Aggressor añade un Momentum (cola '+seen.q0+'→'+seen.q1+', modo '+seen.mode+')');T(/Reckless/.test(seen.log),'anuncio: '+seen.log.slice(0,120));}}
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
