// Ventajas de Campaña de Momentum: Reset the Clock (1ª vez, fin del 1er Turno del Aggressor), Run Out the Clock (1ª Herida a enemigo), Reckless (pago voluntario con Momentum)
import fs from 'fs';
import {Policy} from '/home/claude/work/ui/engine/ai/policy.js';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
import * as OP from '/home/claude/work/ui/engine/ops.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const pol=Policy.fromJSON(JSON.parse(fs.readFileSync('/home/claude/work/ui/data/policy.json')));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:d.abilityImpl};};
let f=0,ok=0,rc=0,rot=0,reck=0,games=0;const T=(c,m)=>{if(!c){f++;if(f<8)console.log('FALLO',m);}else ok++;};
for(const opn of ['trigger','extract','jailbreak'])for(let seed=1;seed<=8;seed++){
 const ag=seed%2,A=[mk(names[(seed*3)%40]),mk(names[(seed*5+1)%40]),mk(names[(seed*7+2)%40])],B=[mk(names[(seed*11+3)%40]),mk(names[(seed*13+4)%40]),mk(names[(seed*17+5)%40])];
 const teams=ag===0?[A,B]:[B,A];
 const adv=[null,null];adv[ag]={unit:teams[ag][0].id,names:['Reset the Clock','Reckless']};adv[1-ag]={unit:teams[1-ag][0].id,names:['Run Out the Clock']};
 const g=startGame(newGame({mode:'keyops',op:opn,aggressor:ag,seed,players:[{units:teams[0],force:3},{units:teams[1],force:3}],objectives:OP.opObjectives(opn),objectiveSets:[],terrain:[],adv}));games++;
 let n=0,sawReck=false;
 while(g.winner==null&&n++<9000){const la=legalActions(g);if(!la.length)break;
  if(la.some(a=>a.type==='USE_ABILITY'&&a.pay==='momentum'))sawReck=true;
  const pd=g.pending,P=pd.player,rq=pd.sub&&pd.sub.request;const ch=pol.choose(g,la,P,{request:rq,char:rq&&rq.char},Math.random,true);apply(g,la[ch.idx]);}
 const L=g.log.map(l=>l.text||'').filter(Boolean);
 const nRC=L.filter(t=>t.includes('(«Reset the Clock»)')).length,nRO=L.filter(t=>t.includes('(«Run Out the Clock»)')).length;
 T(nRC===1,`${opn} s${seed}: «Reset the Clock» se resuelve exactamente 1 vez (${nRC})`);
 T(nRO<=1,`${opn} s${seed}: «Run Out the Clock» como máximo 1 vez (${nRO})`);
 if(nRO===1)rot++;rc+=nRC;if(sawReck)reck++;
 T(g.winner!=null,opn+' s'+seed+' la partida termina (n='+n+', pending='+(g.pending&&g.pending.type)+')');
}
console.log(ok+' ok',f+' fallos','(partidas',games+', Reset the Clock',rc+', Run Out the Clock',rot+', partidas con pago Reckless ofrecido',reck+')');process.exit(f?1:0);
