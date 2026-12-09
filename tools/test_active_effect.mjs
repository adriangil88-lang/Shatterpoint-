import fs from 'fs';
import {Policy} from '/home/claude/work/ui/engine/ai/policy.js';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const pol=Policy.fromJSON(JSON.parse(fs.readFileSync('/home/claude/work/ui/data/policy.json')));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:d.abilityImpl};};
const OBJ=[{id:'c',x:450,y:450,z:0,active:true,control:null},{id:'l',x:250,y:450,z:0,active:false,control:null},{id:'r',x:650,y:450,z:0,active:false,control:null}];
const V={};const bad=(k,m)=>{(V[k]=V[k]||[]).push(m)};const ok={};
const N=+process.argv[2]||60;
for(let seed=1;seed<=N;seed++){
 const a=names[seed%names.length],b=names[(seed*7+3)%names.length],c=names[(seed*11+5)%names.length],d=names[(seed*13+9)%names.length];
 if(new Set([a,b,c,d]).size<4)continue;
 const g=startGame(newGame({seed:seed*17,players:[{units:[mk(a),mk(b)],force:3},{units:[mk(c),mk(d)],force:3}],objectives:JSON.parse(JSON.stringify(OBJ)),objectiveSets:[['c']],terrain:[]}));
 // deck: cada jugador 2 unidades + 1 Shatterpoint
 for(const p of [0,1]){const all=[...g.players[p].deck,...g.players[p].discard,...(g.players[p].reserve?[g.players[p].reserve]:[])];const sh=all.filter(x=>x.kind==='shatterpoint'||x.kind==='shatt'||/shatt/.test(x.kind)).length;ok.deck1=(ok.deck1||0)+1;if(sh!==1&&g.players[p].deck.length)bad('deck1','seed '+seed+' p'+p+' shatt='+sh);}
 let n=0,prevForce=[g.players[0].force.cur,g.players[1].force.cur];let lastTurn=g.turn;let flips=0,lastAct=null;
 while(g.winner==null&&n++<2500){
  const la=legalActions(g);if(!la.length)break;
  for(const p of[0,1]){const f=g.players[p].force;if(f.cur<0)bad('force>=0','seed '+seed);if(f.cur>f.max)bad('force<=max','seed '+seed+' '+f.cur+'>'+f.max);}
  for(const p of[0,1]){const P=g.players[p];
    if(P.reserve&&/shatt/.test(P.reserve.kind||''))bad('shatt-no-reserva','seed '+seed);
    const key=c=>(c.kind||'u')+':'+(c.unit||'');
    const rem=new Set((P.removed||[]).map(key));ok.removed=(ok.removed||0)+1;
    for(const c of[...P.deck,...P.discard]){if(c.hidden)continue;if((P.removed||[]).some(r=>r.unit&&r.unit===c.unit&&c.kind!=='shatterpoint'&&c.kind!=='shatt'))bad('removida-fuera-mazo','seed '+seed+' '+c.unit);}
    const tot=P.deck.length+P.discard.length+(P.reserve?1:0)+(P.revealed?1:0)+(P.removed||[]).length;
    (g._tot=g._tot||{});if(g._tot[p]==null&&g.phase!=null&&!g.deploy)g._tot[p]=tot;
  }
  for(const x of la)if(x.type==='PUT_IN_RESERVE'){const P=g.players[g.pending.player];if(P.reservedThisTurn||P.reserve!==null)bad('reserva-1-por-turno','seed '+seed);ok.reserva=(ok.reserva||0)+1;}
  if(g.pending&&g.pending.type==='ACTIVATION'&&g.pending.actionsUsed){const au=g.pending.actionsUsed;ok.acciones=(ok.acciones||0)+1;
    if(au.length>2)bad('max2acciones','seed '+seed+' '+au.join(','));
    const dup=au.filter((x,i)=>au.indexOf(x)!==i);
    if(dup.some(x=>x!=='COMBAT'))bad('accion-1-vez','seed '+seed+' '+au.join(','));}
  // una vez por activación: FLIP no ofrecido tras flip
  const pd=g.pending;
  if(pd&&pd.type==='ACTIVATION'){const flips=la.filter(x=>x.type==='FLIP').length;if(pd.flipped&&flips)bad('flip1','seed '+seed);ok.flip1=(ok.flip1||0)+1;}
  const p=g.pending.player;const rq=g.pending.sub&&g.pending.sub.request;if(rq&&rq.type==='PERSONAL'&&rq.token==='ACTIVE'){globalThis.S=globalThis.S||{seen:0,skip:0,opt:0,ex:new Set()};S.seen++;if(la.every(x=>x.type==='PERSONAL_SKIP'))S.skip++;else{S.opt++;S.ex.add(la.map(x=>x.type).join(','));}}const ch=pol.choose(g,la,p,{request:rq,char:rq&&rq.char},Math.random,true);
  const act=la[ch.idx];if(act.free){globalThis.F=globalThis.F||{n:0,bad:0};F.n++;const pp=g.pending.player,b4=g.players[pp].force.cur;globalThis.chk=[pp,b4];}else if(globalThis.chk){}
  // coste mínimo de Fuerza: USE_ABILITY/REACT_USE no ofrecido si no alcanza
  for(const x of la)if((x.type==='USE_ABILITY'||x.type==='REACT_USE')&&x.cost!=null&&p!=null&&x.cost>g.players[p].force.cur)bad('forcecost','seed '+seed+' id'+x.id+' cost'+x.cost+' cur'+g.players[p].force.cur);
  apply(g,act);if(act.free&&globalThis.chk){if(g.players[chk[0]].force.cur<chk[1])F.bad++;globalThis.chk=null;}
 }
}
console.log('invariantes comprobadas:',JSON.stringify(ok));console.log('violaciones:',Object.keys(V).length?JSON.stringify(Object.fromEntries(Object.entries(V).map(([k,v])=>[k,v.slice(0,3)]))):'ninguna');

console.log('ACTIVE',JSON.stringify({...globalThis.S,ex:[...(globalThis.S?globalThis.S.ex:[])]}));
console.log('FREE',JSON.stringify(globalThis.F));
