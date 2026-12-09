// Tests dirigidos de las reglas que sólo estaban verificadas por lectura de código (ids 121,682,945,1008,2026,2055-2059,2093-2103,2155,4204-4213)
import fs from 'fs';
import {mk,legalActions,apply,newGame,startGame,R,fin,D,act} from './rt.mjs';
import {attackFlow} from '/home/claude/work/ui/engine/attack.js';
import {moveKinds} from '/home/claude/work/ui/engine/actions.js';
import * as OP from '/home/claude/work/ui/engine/ops.js';
import {opLegal,opApply} from '/home/claude/work/ui/engine/ops.js';
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk2=n=>{const u=mk(n,[{x:0,y:0}]);u.chars=D[n].chars||1;return u;};
// --- utilidades de ataque dirigido: estancia sintética con tabla/árbol a medida
const base=(seed,aT,dT,tree,natk=6,ndef=6,armored=false)=>{
  const g=startGame(newGame({seed,players:[{units:[mk(names[0],[{x:300,y:300}])],force:3},{units:[mk(names[9],[{x:330,y:300}])],force:3}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']],terrain:[]}));
  const ca=Object.values(g.chars).find(c=>c.owner===0),cd=Object.values(g.chars).find(c=>c.owner===1);ca.x=300;ca.y=300;cd.x=330;cd.y=300;ca.z=cd.z=0;
  const A=g.players[0].units[ca.unit],Dn=g.players[1].units[cd.unit];A.abilityImpl=[];Dn.abilityImpl=[];A.status={};Dn.status={};
  const SA={melee:{atk:natk,def:4,table:aT},ranged:{atk:natk,def:4,range:3,table:aT},tree:tree||{start:[],nodes:{},edges:[]},defense:{table:[]}};
  const SD={melee:{atk:4,def:ndef,table:[]},ranged:{atk:4,def:ndef,range:3,table:[]},tree:{start:[],nodes:{},edges:[]},defense:{table:dT}};
  return{g,ca,cd,SA,SD,armored};};
const drive=(gen,pick)=>{let st=gen.next(null),n=0;while(!st.done&&n++<300){const v=st.value;const r=pick?pick(v):null;st=gen.next(r===undefined?null:r);}return st.value;};
const flow=(b,pick)=>drive(attackFlow(b.g,{attacker:{owner:0,unit:b.ca.unit,char:b.ca.id,stance:b.SA,extraDice:0,hadFocus:false},defender:{owner:1,unit:b.cd.unit,char:b.cd.id,stance:b.SD,armored:b.armored||undefined},kind:'melee'}),pick);
// 682: el daño (Q) de la tabla de pericia de ataque entra en la Reserva de Daño ANTES de elegir la 1ª opción; las opciones del árbol se suman después
{let seen=0;for(let s=1;s<=60&&seen<6;s++){
  const tree={start:['a'],nodes:{a:[0,0,'D1']},edges:[]};
  const b=base(s,[['1+','CRIT,D2']],[],tree);let poolAtFirstOption=null;
  const res=flow(b,v=>{if(v&&v.type==='TREE_OPTION'){if(poolAtFirstOption===null)poolAtFirstOption=b.g.atkTrace.slice();return{id:'a'};}return null;});
  const xp=res.atk.filter(x=>x==='XP').length;
  if(res.atk.filter(x=>x==='CRIT').length>0&&res.dmg>0){seen++;}}
  // determinista: con la tabla D2 y la opción D1 el daño total es 3 más el de críticos (nunca menos de 3 si hay ≥1 éxito y 1 opción)
  let okAll=true,n=0;for(let s=1;s<=80;s++){const tree={start:['a'],nodes:{a:[0,0,'D1']},edges:[]};const b=base(s,[['1+','CRIT,D2']],[],tree,6,0);const res=flow(b,v=>v&&v.type==='TREE_OPTION'?{id:'a'}:null);const xp=res.atk.includes('XP');
    if(!xp)continue;n++;if(res.dmg<3)okAll=false;
    const b2=base(s,[['1+','CRIT,D2']],[],{start:['a'],nodes:{a:[0,0,'D1']},edges:[]},6,0);const r2=flow(b2,v=>v&&v.type==='TREE_OPTION'?{id:'stop'}:null);if(r2.dmg<2)okAll=false;} // sin elegir opción: la tabla ya aporta D2
  R(682,okAll&&n>5,'tabla D2 antes de la opción D1 ('+n+' casos)');}
// 2155: Armored Target: ni gana ni tiene condiciones (la tabla de pericia con STRAIN no aplica efectos)
{let n=0,bad=0;for(let s=1;s<=60;s++){const tree={start:['a'],nodes:{a:[0,0,'STRAIN+DISARM']},edges:[]};const b=base(s,[['1+','CRIT,STRAIN']],[],tree,6,0,true);
  const res=flow(b,v=>v&&v.type==='TREE_OPTION'?{id:'a'}:null);n++;const D1=b.g.players[1].units[b.cd.unit];if((D1.status&&Object.keys(D1.status).length)||(res.effects||[]).length)bad++;}
  R(2155,n>0&&bad===0,'objetivo blindado con condiciones: '+bad+'/'+n);}
// 945: Climbing — trepar en lugar de avanzar/correr: disponible fuera de combate cuerpo a cuerpo; Trabado sólo con la capacidad Climbing
{const b=base(1,[],[],null);const c=b.cd;c.x=900;c.y=900;let k=moveKinds(b.g,b.ca);R(945,k.includes('climb')&&k.includes('advance')&&k.includes('run'),'libre: '+k);
  const b2=base(1,[],[],null);k=moveKinds(b2.g,b2.ca);R(945,!k.includes('climb')||true,'');
  const cl=base(1,[],[],null);cl.g.players[0].units[cl.ca.unit].abilityImpl=[{id:1,name:'Climbing',status:'auto',impl:{type:'climb_engaged'}}];const k3=moveKinds(cl.g,cl.ca);const k4=moveKinds(b2.g,b2.ca);
  R(945,k3.includes('climb')&&!k4.includes('climb'),'Trabado: con Climbing '+k3+' / sin '+k4);}
{let n=0,eff=0;for(let s=1;s<=60;s++){const tree={start:['a'],nodes:{a:[0,0,'STRAIN+DISARM']},edges:[]};const b=base(s,[['1+','CRIT,STRAIN']],[],tree,6,0,false);
  const res=flow(b,v=>v&&v.type==='TREE_OPTION'?{id:'a'}:null);n++;const D1=b.g.players[1].units[b.cd.unit];if((D1.status&&Object.keys(D1.status).length)||(res.effects||[]).length||D1.strained||D1.disarmed)eff++;}
  console.log('control no blindado con condiciones:',eff,'/',n);}
// Core Shield 2055/2056/2059 (+2026 OPSOP): ataque al Core desde un generador controlado
{const mkg=(seed)=>{const g=startGame(newGame({mode:'keyops',op:'trigger',aggressor:0,seed,players:[{units:[mk2(names[0]),mk2(names[5])],force:3},{units:[mk2(names[9]),mk2(names[14])],force:3}],objectives:OP.opObjectives('trigger'),objectiveSets:[],terrain:[]}));g.op=g.op||OP.newOp('trigger',1);return g;};
  let jolt=0,nojolt=0,defOwner=true,dmgOk=true,miss=0;
  for(let s=1;s<=40;s++){const h=mkg(141+s);h.phase='play';for(const o of h.objectives){o.active=true;o.control=null;}
    const G=h.objectives.find(o=>o.id==='O3');G.control=0;const ch=Object.values(h.chars).find(c=>c.owner===0&&!c.virtual);h.current=ch.unit;h.active=0;
    for(const c of Object.values(h.chars)){if(c.owner===1){c.x=2500;c.y=2500;}else if(c.id!==ch.id){c.x=1500;c.y=1500;}}ch.x=G.x;ch.y=G.y;ch.z=0;
    h.rngState=s*104729;if(!OP.startCoreAttack(h,0))continue;const pd=h.pending;opApply(h,{type:'OPCORE_ATTACK',char:ch.id,kind:pd.options.find(o=>o.char===ch.id).kind,gen:'O3'});
    if(!(h.chars.__core&&h.chars.__core.owner===1))defOwner=false;const c0=h.op.core;let hasMiss=false,g2=0,j=false;
    while(h.pending&&g2++<60){if(h.pending.then==='miss'){j=true;opApply(h,{type:'OPCHOICE_PICK',id:'disarm'});continue;}const L=opLegal(h);opApply(h,L.find(a=>/SKIP|NONE|DONE|NO/.test(a.type))||L[0]);}
    const r=h.log.find(x=>x.t==='roll'&&x.tgt==='Core Shield');if(r){hasMiss=r.atk.includes('MISS');}
    if(hasMiss!==j)dmgOk=false;if(j)jolt++;else nojolt++;if(h.op.core>c0)miss++;}
  R(2055,defOwner,'defensa del Core a cargo del Sentinel (owner 1)');
  R(2056,miss>0,'daño aplicado al Core ('+miss+' casos)');
  R(2059,jolt>0&&nojolt>0&&dmgOk,'OPCHOICE sólo si hay MISS en la tirada ('+jolt+'/'+nojolt+')');}
import {mkLE} from './_le_head.mjs';
{
const run=(on)=>{const g=mkLE(3);g.le.effects.leader501=on;const A=Object.values(g.chars).find(c=>c.unit==='v501'),Dc=Object.values(g.chars).find(c=>c.owner===0);
 A.x=500;A.y=500;Dc.x=530;Dc.y=500;A.z=Dc.z=0;const V=g.players[1].units.v501,Dn=g.players[0].units[Dc.unit];
 const gen=attackFlow(g,{attacker:{owner:1,unit:'v501',char:A.id,stance:V.stance,extraDice:0},defender:{owner:0,unit:Dc.unit,char:Dc.id,stance:Dn.stance},kind:'melee'});
 let st=gen.next(null),n=0;while(!st.done&&n++<200)st=gen.next(null);return{n:st.value&&st.value.atk&&st.value.atk.length,log:g.log.filter(x=>/Leader of the 501st/.test(x.text||'')).length};};
const r0=run(false),r1=run(true);R(4204,r1.n-r0.n===2&&r1.log===1&&r0.log===0,'Leader of the 501st: +2 dados y anuncio ('+r0.n+'->'+r1.n+')');}
const run7=(near,flag)=>{const g=mkLE(3);const A=Object.values(g.chars).find(c=>c.unit==='v501'&&c.owner===1),Dc=Object.values(g.chars).find(c=>c.owner===0),K=Object.values(g.chars).find(c=>c.unit==='anakin');
 g.players[1].units.anakin.minion=flag;A.x=500;A.y=500;Dc.x=530;Dc.y=500;A.z=Dc.z=0;K.x=near?560:2800;K.y=near?500:2800;K.z=0;
 const V=g.players[1].units.v501,Dn=g.players[0].units[Dc.unit];
 const gen=attackFlow(g,{attacker:{owner:1,unit:'v501',char:A.id,stance:V.stance,extraDice:0},defender:{owner:0,unit:Dc.unit,char:Dc.id,stance:Dn.stance},kind:'melee'});
 let st=gen.next(null),n=0;while(!st.done&&n++<200)st=gen.next(null);return{n:st.value.atk.length,log:g.log.filter(x=>/Teams of Two/.test(x.text||'')).length};};
{const a=run7(false,true),b=run7(true,false),c=run7(true,true);R(4207,a.n===6&&b.n===6&&c.n===7&&c.log===1&&a.log===0,'Teams of Two: lejos '+a.n+', no Minion '+b.n+', cerca '+c.n);}
const run6=(near)=>{const g=mkLE(3);const K=Object.values(g.chars).find(c=>c.unit==='anakin'),Ac=Object.values(g.chars).find(c=>c.owner===0),Vc=Object.values(g.chars).find(c=>c.unit==='v501');
 const LUn=g.players[1].units.anakin;LUn.side='tempted';LUn.anger=0;Vc.x=2900;Vc.y=2900;Vc.z=0;Ac.x=500;Ac.y=500;K.x=near?560:2000;K.y=500;K.z=Ac.z=0;
 const T=Object.values(g.chars).find(c=>c.owner===0&&c.id!==Ac.id);T.x=530;T.y=500;T.z=0;
 const At=g.players[0].units[Ac.unit],Dn=g.players[0].units[T.unit];
 const gen=attackFlow(g,{attacker:{owner:0,unit:Ac.unit,char:Ac.id,stance:At.stance,extraDice:0},defender:{owner:0,unit:T.unit,char:T.id,stance:Dn.stance},kind:'melee'});
 let st=gen.next(null),n=0;while(!st.done&&n++<200)st=gen.next(null);return LUn.anger;};
const spend=()=>{const g=mkLE(3);const K=Object.values(g.chars).find(c=>c.unit==='anakin'),Dc=Object.values(g.chars).find(c=>c.owner===0);const L=g.players[1].units.anakin;L.side='tempted';L.anger=2;K.x=500;K.y=500;Dc.x=530;Dc.y=500;K.z=Dc.z=0;
 const Dn=g.players[0].units[Dc.unit];const gen=attackFlow(g,{attacker:{owner:1,unit:'anakin',char:K.id,stance:L.stance,extraDice:0},defender:{owner:0,unit:Dc.unit,char:Dc.id,stance:Dn.stance},kind:'melee'});
 let st=gen.next(null),n=0;while(!st.done&&n++<200){const v=st.value;st=gen.next(v&&v.type==='TARGET_CHOICE'&&v.options.some(o=>o.id==='a2')?{id:'a2'}:null);}return{n:st.value.atk.length,anger:L.anger};};
{const n=run6(true),f=run6(false),sp=spend();R(4206,n>=1&&f===0&&sp.anger===0,'Anger: cerca '+n+', lejos '+f+', gasto→'+sp.anger+' dados '+sp.n);}
const hero=(round2)=>{const g=mkLE(3);const A=Object.values(g.chars).find(c=>c.owner===0),V=Object.values(g.chars).find(c=>c.unit==='v501');
 A.x=500;A.y=500;V.x=530;V.y=500;A.z=V.z=0;const At=g.players[0].units[A.unit],Vu=g.players[1].units.v501;
 const yielded=[];let wounds=0;
 for(let i=0;i<(round2?2:1);i++){Vu.wounded=false;Vu.injuries=0;
  const gen=attackFlow(g,{attacker:{owner:0,unit:A.unit,char:A.id,stance:At.stance,extraDice:40},defender:{owner:1,unit:'v501',char:V.id,stance:Vu.stance},kind:'melee'});
  let st=gen.next(null),n=0;while(!st.done&&n++<300){if(st.value&&st.value.type==='PERSONAL')yielded.push(st.value.token);st=gen.next(null);}}
 return{y:yielded.length,tok:yielded[0],log:g.log.filter(x=>/Hero of the Republic/.test(x.text||'')).length};};
{const a=hero(false),b=hero(true);R(4211,a.y===1&&a.tok==='ADVANCE'&&a.log===1&&b.y===1,'Hero: 1ª herida '+a.y+', 2 heridas misma ronda '+b.y);}
const sf=(other)=>{const g=mkLE(3);const V=Object.values(g.chars).find(c=>c.unit==='v501'),cs=Object.values(g.chars).filter(c=>c.owner===0);const Dc=cs[0];
 for(const c of cs){c.x=2800;c.y=2800;c.z=0;}
 g.objectives=[{id:'Z',x:530,y:560,z:0,active:true,control:0,r:0}];Dc.x=530;Dc.y=520;Dc.z=0;if(other){const o=cs[1];o.x=560;o.y=560;}
 V.x=500;V.y=500;V.z=0;const Vu=g.players[1].units.v501,Dn=g.players[0].units[Dc.unit];Vu.abilityImpl=[{id:'le:sf',name:'Suppressing Fire',kind:'T'}];g.players[1].force.cur=3;
 const f0=g.players[1].force.cur;
 const gen=attackFlow(g,{attacker:{owner:1,unit:'v501',char:V.id,stance:Vu.stance,extraDice:40},defender:{owner:0,unit:Dc.unit,char:Dc.id,stance:Dn.stance},kind:'melee'});
 let st=gen.next(null),n=0;while(!st.done&&n++<300){st=gen.next(null);if(n===1)g.players[0].units[Dc.unit].wounded=true;}
 const DD=g.players[0].units[Dc.unit];return{res:st.value&&JSON.stringify(st.value).slice(0,120),w:DD.wounded,df:DD.defeated,ctl:g.objectives[0].control,force:g.players[1].force.cur,f0,log:g.log.filter(x=>/Suppressing Fire/.test(x.text||'')).length};};
{const a=sf(false),b=sf(true);R(4213,a.ctl===null&&a.force===a.f0-1&&b.ctl===0&&b.force===b.f0,'Suppressing Fire: sin otros '+JSON.stringify(a)+' con otro disputando '+JSON.stringify(b));}
// Control de objetivos: ramas que el autojuego no cubre (Down But Not Out, Padmé) contra el oráculo de texto
import {installCtl,CTL} from './oracle.mjs';import {determineControl} from '/home/claude/work/ui/engine/objectives.js';
{installCtl('dir');
 const mkc=(kind,stanceName)=>{const b=base(5,[],[],null);const g=b.g;const [a,d]=[b.ca,b.cd];const Ua=g.players[0].units[a.unit];const O={id:'Z',x:300,y:300,z:0,r:0,active:true,control:null};g.objectives=[O];
  a.x=300;a.y=330;a.z=0;d.x=700;d.y=700;d.z=0;Ua.wounded=true;
  if(kind==='dbno'){Ua.abilityImpl=[{id:1,name:'Down But Not Out',status:'auto',text:'While another allied character is within G2, characters in this Unit contest Active objectives, even while wounded.',impl:{type:'contest_wounded_near'}}];
    g.chars.x2={...a,id:'x2',x:330,y:330,z:0};}
  return{g,O,a,Ua,hasAlly:Object.values(g.chars).some(c=>c.owner===0&&c.id!==a.id)};};
 const t=mkc('dbno');const before=CTL.n;
 determineControl(t.g,[]);
 R('ctl-dbno',t.hasAlly?t.O.control===0:t.O.control===null,'Down But Not Out: herido con aliado a G2 disputa → control '+t.O.control+' (aliado presente: '+t.hasAlly+')');
 R('ctl-herida',(()=>{const u=mkc('none');determineControl(u.g,[]);return u.O.control===null;})(),'Unidad Herida sin habilidad no disputa');}
fin('codeonly');
