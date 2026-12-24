import {newGame,startGame,apply,legalActions} from '../game.js';
import {Policy} from './policy.js';
const reqOf=g=>g.pending&&g.pending.sub?g.pending.sub.request:null;
// Un agente decide cuando g.pending.player es suyo. kind: 'policy'|'random'
export function playGame({mk,policies,seed,maxSteps=900,maxTurns=60,rng=Math.random,learn=true,onStep=null}){
  const g=startGame(mk(seed));const rec=[[],[]],rew=[[],[]];let steps=0;
  const claimed0=[0,0];
  while((g.winner==null)&&g.turn<maxTurns&&steps++<maxSteps){
    const la=legalActions(g);if(!la.length)break;
    const p=g.pending.player;const pol=policies[p];let a;
    if(!pol){a=la[Math.floor(rng()*la.length)];}
    else{const ctx={request:reqOf(g),char:reqOf(g)&&reqOf(g).char};const ch=pol.choose(g,la,p,ctx,rng,learn);a=la[ch.idx];
      if(ch.record){rec[p].push(ch.record);rew[p].push(0);}
      policies[1-p]&&policies[1-p].opp.observe(a);}
    if(!learn&&globalThis.__FORCEACT){const fa=globalThis.__FORCEACT(g,la,a);if(fa)a=fa;} // sólo auditoría: fuerza acciones que la IA nunca elige (inerte sin el gancho)
    onStep&&onStep(g,la,a,'before');
    const dmg0=[dmgOf(g,0),dmgOf(g,1)];const cl0=[g.meter.claimed[0],g.meter.claimed[1]];
    apply(g,a);
    onStep&&onStep(g,la,a,'after');
    for(const q of [0,1])if(rew[q].length){ // recompensa conformada: daño al rival, daño propio, confrontaciones
      const d1=[dmgOf(g,0),dmgOf(g,1)];const dd=(d1[1-q]-dmg0[1-q])-(d1[q]-dmg0[q]);
      const cc=(g.meter.claimed[q]-cl0[q])-(g.meter.claimed[1-q]-cl0[1-q]);
      if(q===p||true)rew[q][rew[q].length-1]+=0.02*dd+0.5*cc;}
  }
  // terminal: ganador ±1; si no hay, signo de (posición del medidor + diferencia de daño)
  const score=g.winner!==null&&g.winner!==undefined?(g.winner===0?1:-1):Math.sign((g.meter.conf>0?1:-1)*Math.min(1,Math.abs(g.meter.conf)/8)+0.05*(dmgOf(g,1)-dmgOf(g,0)))*0.5;
  for(const q of [0,1]){ if(!rew[q].length)continue; const R=q===0?score:-score;
    rew[q][rew[q].length-1]+=R;const G=[];let acc=0;for(let t=rew[q].length-1;t>=0;t--){acc=rew[q][t]+0.995*acc;G[t]=acc;}
    if(policies[q]&&learn)policies[q].update(rec[q],G);}
  onStep&&onStep(g,[],null,'end');
  return {winner:g.winner,turns:g.turn,score,g};
}
const dmgOf=(g,p)=>Object.values(g.players[p].units).reduce((s,u)=>s+u.damage+(u.wounded?5:0)+u.injuries*5,0);
