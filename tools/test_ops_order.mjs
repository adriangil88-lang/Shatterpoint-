// regla 858: el jugador elige el orden de sus propios efectos simultáneos (fin de activación)
import fs from 'fs';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:6,stances:ss,stance:ss[k0],role:'Primary',chars:1,tags:[],abilityImpl:[],squad:0};};
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
import {advanceTactic} from '/home/claude/work/ui/engine/actions.js';
const run=(opsList)=>{const g=startGame(newGame({mode:'standard',seed:3,players:[{units:[mk(names[0])],force:6},{units:[mk(names[9])],force:6}],objectives:[],objectiveSets:[]}));
 const U=Object.values(g.players[0].units)[0];const n0=g.log.length;
 g.active=0;g.current=U.id;g.phase='activation';const pd={type:'ACTIVATE',player:0,unit:U.id};g.pending=pd;
 pd.tac={ab:{id:1,name:'Orden1008',impl:{ops:opsList}},i:0,chosen:null};
 try{advanceTactic(g,pd);}catch(e){return ['ERR '+e.message];}
 return g.log.slice(n0).map(x=>typeof x==='string'?x:(x.text||JSON.stringify(x)));};
const A=run([{op:'temp_kw',kw:{Armor:1}},{op:'temp_kw',kw:{Sentinel:2}}]),B=run([{op:'temp_kw',kw:{Sentinel:2}},{op:'temp_kw',kw:{Armor:1}}]);
console.log(A.join(' || ').slice(0,300));console.log(B.join(' || ').slice(0,300));
const ia=A.findIndex(s=>/Armor/.test(s)),ja=A.findIndex(s=>/Sentinel/.test(s)),ib=B.findIndex(s=>/Armor/.test(s)),jb=B.findIndex(s=>/Sentinel/.test(s));
T(ia>=0&&ja>=0&&ib>=0&&jb>=0,'1008: ambas operaciones se ejecutan ('+[ia,ja,ib,jb]+')');
T(ia<ja&&jb<ib,'1008: las operaciones se resuelven en el orden escrito (A: Armor<Sentinel, B: Sentinel<Armor)');
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
