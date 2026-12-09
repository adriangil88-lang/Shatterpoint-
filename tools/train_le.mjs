// Autoaprendizaje de la IA para Legendary Encounters: dos políticas (cadres y Legend) que se entrenan jugando entre sí; después se evalúan los 3 niveles contra el azar.
import fs from 'fs';
import {mk,legalActions,apply} from './rt.mjs';
import {newLEGame,startLE} from '/home/claude/work/ui/engine/le.js';
import {Policy} from '../ui/engine/ai/policy.js';
const LU=JSON.parse(fs.readFileSync('/home/claude/work/data/le_units.json'));
const lu=(n,id,pos)=>{const d=LU[n];const st=d.stanceData.A;return{id,name:n,stamina:d.stamina,durability:d.durability,chars:pos.length,tags:d.tags,role:d.minion?'Minion':'Primary',abilityImpl:[],stances:{A:st},stance:st,positions:pos,minion:!!d.minion};};
const orders=JSON.parse(fs.readFileSync('/home/claude/work/data/le_anakin_orders_raw.json')).cards.map(c=>({name:c.n,refresh:c.refresh,copies:typeof c.copies==='number'?c.copies:(c.n==='Into the Fray'?3:1)}));
const names=['General Obi-Wan Kenobi','Nossor Ri','Stormtroopers','B1 Battle Droids','Jedi Master Kit Fisto','Rebel Commandos','Shoretroopers','Wicket, Intrepid Warrior'];
const N=+process.argv[2]||60,MAXA=+process.argv[3]||1500;
function rnd(seed){let s=seed>>>0||1;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
const mkG=(i)=>{const mission=i%2?'guests':'entrance',r=rnd(1000+i);
  const mkC=(off)=>({force:4,units:names.slice(off,off+4).map((n,k)=>mk(n,[{x:60+k*150+off*20,y:40+off*10}]))});
  const g=newLEGame({seed:i+1,mission,cadres:[mkC(0),mkC(4)],legend:{legendId:'anakin',force:7,units:[lu('Anakin Skywalker, General of the Republic','anakin',[{x:450,y:850}]),lu('501st Clone Veteran','v501',[{x:400,y:850},{x:500,y:850}])],orders}});startLE(g);return g;};
const dmg=(g,p)=>Object.values(g.players[p].units).reduce((s,u)=>s+(u.damage||0)+(u.wounded?5:0),0);
// nivel: easy 40% azar, normal muestreo, hard mejor jugada
function level(P,lv){return lv==='easy'?{choose:(g,la,p,c,r,l)=>Math.random()<0.4?{idx:Math.floor(Math.random()*la.length)}:P.choose(g,la,p,c,r,false),opp:P.opp}:lv==='hard'?{choose:(g,la,p,c,r,l)=>({idx:P.best(g,la,p,c).idx}),opp:P.opp}:{choose:(g,la,p,c,r,l)=>P.choose(g,la,p,c,r,false),opp:P.opp};}
// progreso del cadre (positivo = bien para los cadres): daño a la Legend y a sus Minions, generadores destruidos / Momentum del Dash retirado, menos daño propio y Struggle
const prog=g=>{const L=g.players[1].units[g.le.legend.id];let pr=0;pr+=0.04*((L&&L.damage)||0)+0.02*dmg(g,1)-0.03*dmg(g,0)-0.05*g.le.victory.pos;
  if(g.le.gen)pr+=0.5*Object.keys(g.le.gen.destroyed||{}).length+0.02*Object.values(g.le.gen.cov||{}).reduce((a,b)=>a+b,0);
  if(g.le.dash)pr+=0.04*(15-Object.values(g.le.dash.tiers).reduce((a,b)=>a+b,0));return pr;};
function play(i,pols,learn){const g=mkG(i);const rec=[[],[]],rew=[[],[]];let n=0;const rng=Math.random;
  while(g.winner==null&&n++<MAXA){const la=legalActions(g);if(!la.length)break;const p=g.pending.player;const pol=pols[p];let a;
    const p0=prog(g);
    if(!pol)a=la[Math.floor(rng()*la.length)];else{const ch=pol.choose(g,la,p,{},rng,learn);a=la[ch.idx];if(ch.record){rec[p].push(ch.record);rew[p].push(0);}}
    apply(g,a);
    if(learn){const d=prog(g)-p0;for(const q of [0,1])if(rew[q].length&&pols[q]&&g.pending&&true&&rec[q].length&&q===p)rew[q][rew[q].length-1]+=(q===0?d:-d);}}
  const w=g.winner;const score=w===0?1:w===1?-1:Math.max(-0.6,Math.min(0.6,prog(g)));
  if(learn)for(const q of [0,1]){if(!rec[q].length||!pols[q])continue;const R=q===0?score:-score;rew[q][rew[q].length-1]+=R;const G=[];let acc=0;for(let t=rew[q].length-1;t>=0;t--){acc=rew[q][t]+0.995*acc;G[t]=acc;}pols[q].update(rec[q],G);}
  return w;}
let PC=new Policy(),PL=new Policy();if(process.env.RESUME){const J=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/policy_le.json'));PC=Policy.fromJSON(J.cadre);PL=Policy.fromJSON(J.legend);}
let wins=0;for(let i=0;i<N;i++){const w=play(i,[PC,PL],true);if(w===0)wins++;}
console.log('entrenamiento',N,'partidas; victorias cadres',wins);
const ev=(A,B,tag,n=30)=>{let c=0,l=0,x=0;for(let i=0;i<n;i++){const w=play(5000+i,[A,B],false);if(w===0)c++;else if(w===1)l++;else x++;}console.log(tag,'cadres',c,'legend',l,'sin fin',x);};
for(const lv of ['easy','normal','hard'])ev(level(PC,lv),null,'cadre '+lv+' vs azar');
for(const lv of ['easy','normal','hard'])ev(null,level(PL,lv),'azar vs legend '+lv);
ev(level(PC,'hard'),level(PL,'hard'),'cadre hard vs legend hard');
fs.writeFileSync('/home/claude/work/ui/data/policy_le.json',JSON.stringify({cadre:PC.toJSON(),legend:PL.toJSON()}));
