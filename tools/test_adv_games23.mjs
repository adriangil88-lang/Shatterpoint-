// Partidas completas de Key Operations con Ventajas de Campaña activas (las 18 de DOC18 repartidas): sin excepciones, sin bloqueos, efectos anunciados
import fs from 'fs';
import {Policy} from '/home/claude/work/ui/engine/ai/policy.js';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
import * as OP from '/home/claude/work/ui/engine/ops.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const pol=Policy.fromJSON(JSON.parse(fs.readFileSync('/home/claude/work/ui/data/policy.json')));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:d.abilityImpl};};
const AGG=['Skulk','Silver Tongued','Sleeper Agent','Hidden Cache','Scrappy','Nothing to Lose','Ruthless','Remorseless','Provide Intel'];
const SENT=['Operator','Convincing Cover','Unexpected Attack','Superior Equipment','Imperial Authority','Friends in High Places','Down But Not Out','Lie in Wait','Remorseless'];
let rs=(+process.argv[2]||1)*7919;const rnd=()=>{rs=(rs*1664525+1013904223)>>>0;return rs/4294967296;};
const pick=(L,k)=>{const a=[...L],o=[];while(o.length<k&&a.length)o.push(a.splice(Math.floor(rnd()*a.length),1)[0]);return o;};
let f=0,ok=0,games=0,eff={};const T=(c,m)=>{if(!c){f++;if(f<10)console.log('FALLO',m);}else ok++;};
const N=+process.argv[3]||6;
for(const opn of ['trigger','extract','jailbreak'])for(let seed=1;seed<=N;seed++){
 const ag=seed%2,A=[mk(names[(seed*3)%40]),mk(names[(seed*5+1)%40]),mk(names[(seed*7+2)%40])],B=[mk(names[(seed*11+3)%40]),mk(names[(seed*13+4)%40]),mk(names[(seed*17+5)%40])];
 const teams=ag===0?[A,B]:[B,A];const adv=[null,null];adv[ag]={unit:teams[ag][0].id,names:pick(AGG,1+Math.floor(rnd()*3))};adv[1-ag]={unit:teams[1-ag][1].id,names:pick(SENT,1+Math.floor(rnd()*3))};
 let g;try{g=startGame(newGame({mode:'keyops',op:opn,aggressor:ag,seed,players:[{units:teams[0],force:3},{units:teams[1],force:3}],objectives:OP.opObjectives(opn),objectiveSets:[],terrain:[],adv}));}catch(e){T(false,`${opn} s${seed} newGame: ${e.message}`);continue;}
 games++;let n=0,err=null;
 try{while(g.winner==null&&n++<9000){const la=legalActions(g);if(!la.length)break;const pd=g.pending,P=pd.player,rq=pd.sub&&pd.sub.request;const ch=pol.choose(g,la,P,{request:rq,char:rq&&rq.char},rnd,true);apply(g,la[ch.idx]);}}catch(e){err=e;}
 T(!err,`${opn} s${seed} [${adv[0]&&adv[0].names}|${adv[1]&&adv[1].names}] excepción: ${err&&err.stack.split('\n').slice(0,3).join(' / ')}`);
 T(g.winner!=null||n>=9000,`${opn} s${seed} bloqueada (pending=${g.pending&&g.pending.type}, n=${n})`);
 for(const l of g.log){const m=/\(«([^»]+)»\)/.exec(l.text||'');if(m&&[...AGG,...SENT].includes(m[1]))eff[m[1]]=(eff[m[1]]||0)+1;}
 for(const l of g.log){if(/arma emplazada/.test(l.text||""))eff["FP-ataque"]=(eff["FP-ataque"]||0)+1;if(/Escape Line enemiga/.test(l.text||""))eff["EL-PIN"]=(eff["EL-PIN"]||0)+1;}
 for(const l of g.log){if(/«Deft»: (añade|quita)/.test(l.text||""))eff["Deft-mod"]=(eff["Deft-mod"]||0)+1;if(/«Deft»: la Carta/.test(l.text||""))eff["Deft-ask"]=(eff["Deft-ask"]||0)+1;}
}
console.log(ok+' ok',f+' fallos','(partidas',games+')','efectos vistos:',JSON.stringify(eff));process.exit(f?1:0);
