import fs from 'fs';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
import {rxKey} from '/home/claude/work/ui/engine/actions.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina||6,stances:ss,stance:ss[k0],role:d.role||'Primary',chars:d.chars||1,tags:d.tags||[],abilityImpl:d.abilityImpl||[],squad:d.squad};};
const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
let f=0,ok=0,uses=0,skips=0,games=0,stuck=0;
for(let seed=1;seed<=40;seed++){
 let s=seed*7919;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};const pick=()=>names[Math.floor(rnd()*names.length)];
 const u=()=>[mk(pick()),mk(pick())].filter((x,i,a)=>a.findIndex(y=>y.id===x.id)===i);
 const g=startGame(newGame({mode:'standard',seed,players:[{units:u(),force:6},{units:u(),force:6}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']]}));
 let n=0;while(g.winner==null&&n++<5000){const la=legalActions(g);if(!la.length){stuck++;break;}
  const sub=g.pending&&g.pending.sub;
  if(sub&&sub.request&&sub.request.type==='REACTION'){const k=rxKey(sub.request);if(k){if(sub.rxUsed&&sub.rxUsed[k]){f++;console.log('FALLO oferta de 2ª Reactiva en el mismo evento',k,sub.request.kind);}else ok++;}}
  const use=la.filter(a=>a.type==='REACT_USE');const a=use.length&&rnd()<0.9?use[Math.floor(rnd()*use.length)]:la[Math.floor(rnd()*la.length)];
  if(a.type==='REACT_USE')uses++;
  try{apply(g,a);}catch(e){f++;console.log('ERR',e.message);break;}}
 games++;skips+=(JSON.stringify(g.log).match(/ya usó una Reactiva/g)||[]).length;}
// Prueba sintética del filtro: un generador falso ofrece 3 Reactivas del mismo evento (targeted/ally_targeted) y una de otro evento (wounded)
let doneAny=false;for(let seed=3;seed<60&&!doneAny;seed++){let s2=seed*7919;const rnd=()=>{s2=(s2*1664525+1013904223)>>>0;return s2/4294967296;};const pick=()=>names[Math.floor(rnd()*names.length)];
 const u=()=>[mk(pick()),mk(pick())].filter((x,i,a)=>a.findIndex(y=>y.id===x.id)===i);
 const g=startGame(newGame({mode:'standard',seed,players:[{units:u(),force:6},{units:u(),force:6}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']]}));
 let n=0,done=false;while(!done&&n++<3000&&g.winner==null){const la=legalActions(g);if(!la.length)break;const sub=g.pending&&g.pending.sub;
  if(sub&&sub.flow&&sub.request&&sub.request.type!=='REACTION'){
   const seen=[];sub.rxUsed={};
   sub.flow=(function*(){seen.push('2');yield{type:'REACTION',player:0,options:['b'],kind:'targeted'};seen.push('3');yield{type:'REACTION',player:0,options:['c'],kind:'ally_targeted'};seen.push('4');yield{type:'REACTION',player:1,options:['d'],kind:'targeted'};seen.push('5');yield{type:'REACTION',player:0,options:['e'],kind:'wounded_by'};return {};})();
   sub.request={type:'REACTION',player:0,options:['a'],kind:'targeted'};
   try{apply(g,{type:'REACT_USE',id:'a'});}catch(e){f++;console.log('ERR sintético',e.message);}
   T(seen.join(',')==='2,3,4'&&sub.request.player===1&&sub.request.options[0]==='d','las ofertas b y c (mismo jugador y evento) se omiten y se llega a la del rival: '+seen.join(',')+' req='+JSON.stringify(sub.request));
   try{apply(g,{type:'REACT_SKIP'});}catch(e){f++;console.log('ERR sintético 2',e.message);}
   T(sub.request&&sub.request.player===0&&sub.request.options[0]==='e','otro evento (herido) del mismo jugador sí se ofrece: '+JSON.stringify(sub.request));
   done=true;break;}
  apply(g,la[Math.floor(rnd()*la.length)]);}
 if(done)doneAny=true;}
T(doneAny,'se alcanzó un sub con flujo para la prueba sintética');
console.log({games,stuck,reactUse:uses,omitidas:skips,ofertasOK:ok,fallos:f});process.exit(f||stuck?1:0);
