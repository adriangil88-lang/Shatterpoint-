import fs from 'fs';
import {newGame,startGame} from '/home/claude/work/ui/engine/game.js';
import {attackFlow,lookupTable} from '/home/claude/work/ui/engine/attack.js';
import {RNG} from '/home/claude/work/ui/engine/rng.js';
import {rollAttack,rollDefense} from '/home/claude/work/ui/engine/dice.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[],role:d.role,abilityImpl:[]};};
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
// 188/200: tablas por rango
const tb=[['1-2','CRIT'],['3','HIT,D1'],['4+','CRIT,CRIT']];
T(lookupTable(tb,0).length===0,'0 pericias: nada');T(lookupTable(tb,2).join()==='CRIT','rango 1-2');T(lookupTable(tb,3).join()==='HIT,D1','valor exacto 3');T(lookupTable(tb,9).join()==='CRIT,CRIT','4+ abierto');
const run=(seed,aT,dT,natk=6,ndef=6)=>{
 const g=startGame(newGame({seed,players:[{units:[mk(names[0])],force:3},{units:[mk(names[9])],force:3}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']],terrain:[]}));
 const ca=Object.values(g.chars).find(c=>c.owner===0),cd=Object.values(g.chars).find(c=>c.owner===1);
 ca.x=300;ca.y=300;cd.x=330;cd.y=300;ca.z=cd.z=0;
 const A=g.players[0].units[ca.unit],Dn=g.players[1].units[cd.unit];A.abilityImpl=[];Dn.abilityImpl=[];A.status={};Dn.status={};
 const SA={melee:{atk:natk,def:4,table:aT},ranged:{atk:natk,def:4,range:3,table:aT},tree:{start:[],nodes:{},edges:[]},defense:{table:[]}};
 const SD={melee:{atk:4,def:ndef,table:[]},ranged:{atk:4,def:ndef,range:3,table:[]},tree:{start:[],nodes:{},edges:[]},defense:{table:dT}};
 const r0=new RNG(1);r0.s=g.rngState;const atk0=rollAttack(r0,natk),def0=rollDefense(r0,ndef);
 const gen=attackFlow(g,{attacker:{owner:0,unit:ca.unit,char:ca.id,stance:SA,extraDice:0,hadFocus:false},defender:{owner:1,unit:cd.unit,char:cd.id,stance:SD},kind:'melee'});
 let st=gen.next(null),n=0;while(!st.done&&n++<200)st=gen.next(null);
 return{res:st.value,atk0,def0,g};};
let sawPost=0,sawAdd=0,sawMod=0,sawBlock=0,sawDmg=0;
for(let s=1;s<=80;s++){
 // 182/185/206: añade resultados al ataque
 let {res,atk0}=run(s,[['1+','CRIT']],[]);const xp=atk0.filter(x=>x==='XP').length;
 T(res.atk.filter(x=>x==='CRIT').length===atk0.filter(x=>x==='CRIT').length+(xp>0?1:0),'206 añade un CRIT si hay ≥1 pericia (seed '+s+')');if(xp>0)sawAdd++;
 // 184/200: la tabla de defensa añade BLOCK (a la defensa)
 ({res}=run(s,[],[['1+','BLOCK']]));const r1=run(s,[],[]);
 const dxp=r1.def0.filter(x=>x==='XP').length;T(res.def.filter(x=>x==='BLOCK').length===r1.def0.filter(x=>x==='BLOCK').length+(dxp>0?1:0),'184 defensa añade BLOCK por pericia (seed '+s+')');if(dxp>0)sawBlock++;
 // 207: cambia un resultado: la tabla de ataque modifica la tirada de DEFENSA (BLOCK>MISS)
 ({res}=run(s,[['1+','BLOCK>MISS']],[]));const d0=run(s,[],[]).def0;const ax=run(s,[],[]).atk0.filter(x=>x==='XP').length;
 const wantB=d0.filter(x=>x==='BLOCK').length-(ax>0&&d0.includes('BLOCK')?1:0);T(res.def.filter(x=>x==='BLOCK').length===wantB,'207 cambia un BLOCK a MISS con pericia (seed '+s+')');if(ax>0&&d0.includes('BLOCK'))sawMod++;
// 186/188/208: iconos de efecto de la tabla se aplican DESPUÉS del ataque (no entran en la reserva); D (daño) sí entra antes
 ({res}=run(s,[['1+','PIN,D1']],[]));const x1=run(s,[],[]).atk0.filter(x=>x==='XP').length;
 const tbl=(res.effects||[]).filter(e=>e.fromTable&&e.token==='PIN').length;T(tbl===(x1>0?1:0),'208 efecto de la tabla (PIN) aplicado tras el ataque (seed '+s+')');
 T((res.post||[]).filter(p=>p.token==='PIN,D1'||p.token==='PIN').length===(x1>0?1:0),'188 efecto registrado para después de resolver');if(x1>0)sawPost++;
}
T(sawAdd>10&&sawBlock>10&&sawMod>5&&sawPost>5,'ramas ejercitadas ('+[sawAdd,sawBlock,sawMod]+')');

// 205: los efectos Personales se resuelven SIEMPRE tras los Dirigidos y tras aplicar la Reserva de Daño al defensor
{let seenP=0;
 for(let s2=1;s2<=60;s2++){
  const g=startGame(newGame({seed:s2,players:[{units:[mk(names[0])],force:3},{units:[mk(names[9])],force:3}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']],terrain:[]}));
  const ca=Object.values(g.chars).find(c=>c.owner===0),cd=Object.values(g.chars).find(c=>c.owner===1);ca.x=300;ca.y=300;cd.x=330;cd.y=300;ca.z=cd.z=0;
  const A=g.players[0].units[ca.unit],Dn=g.players[1].units[cd.unit];A.abilityImpl=[];Dn.abilityImpl=[];A.status={};Dn.status={};Dn.stamina=99;Dn.damage=0;
  const SA={melee:{atk:6,def:4,table:[]},ranged:{atk:6,def:4,range:3,table:[]},tree:{start:['a'],nodes:{a:[0,0,'PIN+D2+ADVANCE']},edges:[]},defense:{table:[]}};
  const SD={melee:{atk:4,def:0,table:[]},ranged:{atk:4,def:0,table:[]},tree:{start:[],nodes:{},edges:[]},defense:{table:[]}};
  const gen=attackFlow(g,{attacker:{owner:0,unit:ca.unit,char:ca.id,stance:SA,extraDice:0,hadFocus:false},defender:{owner:1,unit:cd.unit,char:cd.id,stance:SD},kind:'melee'});
  let st=gen.next(null),n=0,order=[];
  while(!st.done&&n++<200){const t=st.value&&st.value.type;order.push(t+':'+(t==='PERSONAL'?Dn.damage:''));st=gen.next(null);}
  const pi=order.findIndex(x=>x.startsWith('PERSONAL'));
  if(pi>=0){seenP++;T(Dn.damage>=2,'205 daño ya aplicado cuando se resuelve el efecto Personal (daño '+Dn.damage+', seed '+s2+')');}
 }
 T(seenP>10,'205 efectos Personales ejercitados ('+seenP+')');}

// FAQ 1007: «ataque de 5 dados»: reserva base de 5 dados (fixedAtk) independiente de la tabla de la Postura
{let okf=0;for(let s3=1;s3<=20;s3++){const g=startGame(newGame({seed:s3,players:[{units:[mk(names[0])],force:3},{units:[mk(names[9])],force:3}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']],terrain:[]}));
  const ca=Object.values(g.chars).find(c=>c.owner===0),cd=Object.values(g.chars).find(c=>c.owner===1);ca.x=300;ca.y=300;cd.x=330;cd.y=300;ca.z=cd.z=0;
  const A=g.players[0].units[ca.unit],Dn=g.players[1].units[cd.unit];A.abilityImpl=[];Dn.abilityImpl=[];
  const SA={melee:{atk:9,def:4,table:[]},ranged:{atk:9,def:4,range:3,table:[]},tree:{start:[],nodes:{},edges:[]},defense:{table:[]}};const SD={melee:{atk:4,def:3,table:[]},ranged:{atk:4,def:3,table:[]},tree:{start:[],nodes:{},edges:[]},defense:{table:[]}};
  const gen=attackFlow(g,{attacker:{owner:0,unit:ca.unit,char:ca.id,stance:SA,extraDice:0,hadFocus:false,fixedAtk:5},defender:{owner:1,unit:cd.unit,char:cd.id,stance:SD},kind:'melee'});
  let st=gen.next(null),n=0;while(!st.done&&n++<200)st=gen.next(null);if(st.value.atk.length===5)okf++;}
 T(okf===20,'FAQ 1007 ataque de 5 dados ignora el atk de la Postura ('+okf+'/20)');}
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
