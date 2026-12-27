// Partidas de AUTOAPRENDIZAJE de la IA usadas como AUDITORÍA de las reglas (frase a frase).
// Uso: node tools/audit_selfplay.mjs <modo: std|ko|le|all> <partidas de entrenamiento> <partidas de auditoría> [semilla]
// Cada paso de cada partida pasa por tools/audit_lib.mjs (invariantes del libro de reglas); la política aprende (REINFORCE) mientras juega.
import fs from 'fs';
import {installO9,O9,staticAudit as staticAudit9,NO_VERIFICADO9} from './oracle9.mjs';
import {installO10,O10,NO_VERIFICADO10} from './oracle10.mjs';
import {installO11,O11,NO_VERIFICADO11,staticAudit11} from './oracle11.mjs';
import {installO12,O12,NO_VERIFICADO12,staticAudit12} from './oracle12.mjs';
import {installO13,O13,NO_VERIFICADO13,staticAudit13} from './oracle13.mjs';
import {installO14,O14,NO_VERIFICADO14,staticAudit14} from './oracle14.mjs';
import {installO15,O15,NO_VERIFICADO15,staticAudit15} from './oracle15.mjs';
import {installO16,O16,NO_VERIFICADO16,staticAudit16} from './oracle16.mjs';
import {installO17,O17,NO_VERIFICADO17,staticAudit17} from './oracle17.mjs';
import {installO18,O18,NO_VERIFICADO18,staticAudit18} from './oracle18.mjs';
import {installO19,O19,NO_VERIFICADO19,staticAudit19} from './oracle19.mjs';
import {installO20,O20,NO_VERIFICADO20,staticAudit20} from './oracle20.mjs';
import {installO21,O21,NO_VERIFICADO21,staticAudit21} from './oracle21.mjs';
import {installO22,O22,NO_VERIFICADO22,staticAudit22} from './oracle22.mjs';
import {installO23,O23,NO_VERIFICADO23,staticAudit23} from './oracle23.mjs';
import {installO24,O24,NO_VERIFICADO24,staticAudit24} from './oracle24.mjs';
import {installO25,O25,NO_VERIFICADO25,staticAudit25} from './oracle25.mjs';
import {installO26,O26,NO_VERIFICADO26,staticAudit26} from './oracle26.mjs';
import {installO27,O27,NO_VERIFICADO27,staticAudit27} from './oracle27.mjs';
import {installO28,O28,NO_VERIFICADO28,staticAudit28} from './oracle28.mjs';
import {installO30,O30,NO_VERIFICADO30} from './oracle30.mjs';
import {installO52,O52,NO_VERIFICADO52} from './oracle52.mjs';
import {installO51,O51,NO_VERIFICADO51} from './oracle51.mjs';
import {installO50,O50,NO_VERIFICADO50} from './oracle50.mjs';
import {installO49,O49,NO_VERIFICADO49} from './oracle49.mjs';
import {installO48,O48,NO_VERIFICADO48} from './oracle48.mjs';
import {installO47,O47,NO_VERIFICADO47,staticAudit47} from './oracle47.mjs';
import {installO46,O46,NO_VERIFICADO46,staticAudit46} from './oracle46.mjs';
import {installO45,O45,NO_VERIFICADO45,staticAudit45} from './oracle45.mjs';
import {installO44,O44,NO_VERIFICADO44,staticAudit44} from './oracle44.mjs';
import {installO43,O43,NO_VERIFICADO43,staticAudit43} from './oracle43.mjs';
import {installO42,O42,NO_VERIFICADO42,staticAudit42} from './oracle42.mjs';
import {installO41,O41,NO_VERIFICADO41,staticAudit41} from './oracle41.mjs';
import {installO40,O40,NO_VERIFICADO40,staticAudit40} from './oracle40.mjs';
import {installO39,O39,NO_VERIFICADO39,staticAudit39} from './oracle39.mjs';
import {installO38,O38,NO_VERIFICADO38,staticAudit38} from './oracle38.mjs';
import {installO37,O37,NO_VERIFICADO37,staticAudit37} from './oracle37.mjs';
import {installO36,O36,NO_VERIFICADO36,staticAudit36} from './oracle36.mjs';
import {installO35,O35,NO_VERIFICADO35} from './oracle35.mjs';
import {installO34,O34,NO_VERIFICADO34} from './oracle34.mjs';
import {installO32,O32,NO_VERIFICADO32,staticAudit32} from './oracle32.mjs';
import {installO31,O31,NO_VERIFICADO31,staticAudit31} from './oracle31.mjs';
import {installO29,O29,NO_VERIFICADO29,staticAudit29} from './oracle29.mjs';
import * as FKO from '/home/claude/work/ui/engine/ai/features_ko.js';
import {makeAuditor,INV} from './audit_lib.mjs';
import {decStat,DEC,FORCED} from './dec_lib.mjs';
import {install as oraInstall,ORC,MOV,CTL,installCtl,LOSO,installAtk} from './oracle.mjs';
import * as GEO from '/home/claude/work/ui/engine/geometry.js';
globalThis.__ENG_LOS=(a,b,t)=>GEO.hasLOS(a,b,t);
oraInstall();installCtl();installAtk();
import * as F0 from '/home/claude/work/ui/engine/ai/features.js';
import {Policy} from '/home/claude/work/ui/engine/ai/policy.js';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
import {playGame} from '/home/claude/work/ui/engine/ai/selfplay.js';
import {randomTeam} from '/home/claude/work/ui/engine/squad.js';
import * as OP from '/home/claude/work/ui/engine/ops.js';
const OLDF=process.env.OLDPOL?await import('/home/claude/work/tools/_f_old.mjs'):null;
const MODE=process.argv[2]||'all',NTRAIN=+process.argv[3]||40,NAUD=+process.argv[4]||30,SEED0=+process.argv[5]||1;
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const TERR=JSON.parse(fs.readFileSync('/home/claude/work/data/terrain_default.json'));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
let s0=SEED0*7919;const rng=()=>{s0=(s0*1664525+1013904223)>>>0;return s0/4294967296;};
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:d.abilityImpl};};
const pick=(L,k)=>{const a=[...L],o=[];while(o.length<k&&a.length)o.push(a.splice(Math.floor(rng()*a.length),1)[0]);return o;};
// ---- Estándar (escaramuza): equipos aleatorios con la selección de escuadras de la IA
const stancesOf=d=>{const o={};for(const nm of d.stances){const k=nm.split('|').pop();if(d.stanceData[nm]&&(d.stanceData[nm].melee||d.stanceData[nm].ranged))o[k]=d.stanceData[nm];}return o;};
const UU=n=>{const d=D[n];const ss=stancesOf(d);const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:d.tags||[],role:d.role,abilityImpl:d.abilityImpl||[],forcePts:(d.squad&&d.squad.force)??0};};
const allNames=Object.keys(D).filter(n=>D[n].role&&D[n].stances.length&&D[n].stanceData[D[n].stances[0]]);
const INFO={};for(const n of allNames){const d=D[n];INFO[n]={role:d.role,points:d.squad.points,kind:d.squad.kind,eras:d.squad.eras,unique:d.unique};}
let TEAMS=null;
const OBJ=()=>[{id:'c',x:450,y:450,z:0,active:true,control:null},{id:'l',x:250,y:450,z:0,active:false,control:null},{id:'r',x:650,y:450,z:0,active:false,control:null}];
const FORCEU=(T0,T1)=>{for(const [T,k] of [[T0,'FORCEU0'],[T1,'FORCEU1']]){const e=process.env[k];if(e&&T[0])for(const nm of e.split('|').filter(x=>x&&!T.some(q=>q.names.includes(x))))T[0].names=[...T[0].names,nm];}};
const mkStd=seed=>{const pl=TEAMS.map(t=>({units:t.flatMap((q,k)=>q.names.map(n=>({...UU(n),squad:k}))),force:3}));const ids=['ntmto','ss','fc','sp','stp'];return newGame({seed,players:pl,objectives:OBJ(),objectiveSets:[['c']],terrain:(process.env.O40MAP?(()=>{const L=process.env.O40MAP.split(',');const m=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/maps/m'+String(L[seed%L.length]).padStart(3,'0')+'.json'));return m.terrain;})():TERR),mission:ids[seed%5],missionSets:[ids[seed%5],ids[(seed*7+3)%5]]});};
const REPORT={fecha:new Date().toISOString(),modo:MODE,ntrain:NTRAIN,naud:NAUD,secciones:[]};
const stepHook=A=>(g,la,a,when)=>{if(when==='before'){if(globalThis.__O4STEP)globalThis.__O4STEP(g,la,a);if(globalThis.__O51PRE)globalThis.__O51PRE(g,a);if(globalThis.__O52PRE)globalThis.__O52PRE(g,a);A.before(g,la,a);if(g.pending)decStat(g,la,F0,g.pending.player,{request:g.pending.sub&&g.pending.sub.request});}else if(when==='after'){if(globalThis.__O4AFT)globalThis.__O4AFT(g,a);if(globalThis.__O51AFT)globalThis.__O51AFT(g,a);if(globalThis.__O52AFT)globalThis.__O52AFT(g,a);A.after(g,a,null)}else if(when==='end')A.end(g);};
function runStd(){
  const pol=process.env.OLDPOL?Policy.fromJSON(JSON.parse(fs.readFileSync('/home/claude/work/data/bk64/policy.json')),OLDF):(fs.existsSync('/home/claude/work/ui/data/policy.json')?Policy.fromJSON(JSON.parse(fs.readFileSync('/home/claude/work/ui/data/policy.json'))):new Policy());
  const base=pol.games;const A=makeAuditor('std');const evalVsRandom=(P,n,seed0)=>{let w=0,l=0;for(let i=0;i<n;i++){const T0=randomTeam(INFO,rng),T1=randomTeam(INFO,rng);TEAMS=i%2?[T1,T0]:[T0,T1];const pols=i%2?[null,P]:[P,null];const r=playGame({mk:mkStd,policies:pols,seed:seed0+i,rng,learn:false});const me=i%2?1:0;if(r.winner===me)w++;else if(r.winner!=null)l++;}return `${w}/${l} de ${n}`;};
  const before=evalVsRandom(pol,NAUD,880000);
  const t0=Date.now();let errs=0;
  for(let i=0;i<NTRAIN;i++){const T0=pol.squads.choose(INFO,rng,[]),nm0=T0.flatMap(q=>q.names),T1=pol.squads.choose(INFO,rng,nm0);FORCEU(T0,T1);TEAMS=[T0,T1];A.start(SEED0*1000+i);
    try{playGame({mk:mkStd,policies:[pol,pol],seed:SEED0*1000+i,rng,learn:true,onStep:stepHook(A)});}catch(e){errs++;A.after({players:[],chars:{},log:[]},{type:'EXC'},e);}}
  const after=evalVsRandom(pol,NAUD,880000);
  fs.writeFileSync('/home/claude/work/ui/data/policy_audit.json',JSON.stringify(pol.toJSON()));
  // partidas de auditoría con la política ya aprendida (ambos lados)
  for(let i=0;i<NAUD;i++){const T0=pol.squads.choose(INFO,rng,[]),nm0=T0.flatMap(q=>q.names),T1=pol.squads.choose(INFO,rng,nm0);FORCEU(T0,T1);TEAMS=[T0,T1];A.start(990000+i);
    try{playGame({mk:mkStd,policies:[pol,pol],seed:990000+i,rng,learn:false,onStep:stepHook(A)});}catch(e){A.after({players:[],chars:{},log:[]},{type:'EXC'},e);}}
  const r=A.report();r.aprendizaje={partidasPrevias:base,partidasTrasEntrenar:pol.games,vsAzarAntes:before,vsAzarDespues:after,segundos:Math.round((Date.now()-t0)/1000),excepciones:errs};REPORT.secciones.push(r);}
// ---- Key Operations: las tres operaciones con Ventajas de campaña (DOC18+DOC23)
const AGG=['Covert Operations','Reckless','Reset the Clock','Escape Lines','Vendetta','Stalwart','Deft','Strong with the Force','Bulwark','Skulk','Silver Tongued','Sleeper Agent','Hidden Cache','Scrappy','Nothing to Lose','Ruthless','Remorseless','Provide Intel'];
const SENT=['Special Surprise','Imposing','Stalwart','Vendetta','Driven','Fortified Position','Strong with the Force','Fight to the Last','Run Out the Clock','Operator','Convincing Cover','Unexpected Attack','Superior Equipment','Imperial Authority','Friends in High Places','Down But Not Out','Lie in Wait'];
function runKO(){
  const PK=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/policy_ko.json'));const polA=Policy.fromJSON(PK.aggressor,FKO),polS=Policy.fromJSON(PK.sentinel,FKO);const A=makeAuditor('ko');let errs=0,bloq=0;const fin={};
  for(const opn of ['trigger','extract','jailbreak'])for(let i=0;i<NAUD;i++){const seed=SEED0*100+i,ag=seed%2;
    const NP=process.env.KOPOOL?process.env.KOPOOL.split('|'):names;const mkT=k=>[0,1,2].map(j=>mk(NP[(seed*(3+k*8)+j*7+k)%NP.length]));const Ta=mkT(0),Tb=mkT(1);const teams=ag===0?[Ta,Tb]:[Tb,Ta];
    const adv=[null,null];adv[ag]={unit:teams[ag][0].id,names:process.env.KOADV_A?process.env.KOADV_A.split(','):pick(AGG,1+Math.floor(rng()*3))};adv[1-ag]={unit:teams[1-ag][1].id,names:process.env.KOADV_S?process.env.KOADV_S.split(','):pick(SENT,1+Math.floor(rng()*3))};
    let g;try{g=startGame(newGame({mode:'keyops',op:opn,aggressor:ag,seed,players:[{units:teams[0],force:3},{units:teams[1],force:3}],objectives:OP.opObjectives(opn),objectiveSets:[],terrain:[],adv}));}catch(e){errs++;A.start(seed);A.after({players:[],chars:{},log:[]},{type:'NEWGAME '+opn},e);continue;}
    A.start(seed);let n=0;
    try{while(g.winner==null&&n++<9000){const la=legalActions(g);A.before(g,la,null);if(globalThis.__O47STEP)globalThis.__O47STEP(g,la,null);if(globalThis.__O49STEP)globalThis.__O49STEP(g,la);if(globalThis.__O50STEP)globalThis.__O50STEP(g,la);if(!la.length)break;if(g.pending)decStat(g,la,FKO,g.pending.player,{request:g.pending.sub&&g.pending.sub.request});const pd=g.pending,P=pd.player,rq=pd.sub&&pd.sub.request;const pol=P===g.aggressor?polA:polS;const ch=pol.choose(g,la,P,{request:rq,char:rq&&rq.char},rng,false);const a=(process.env.KOFORCE49&&(la.find(x=>x.type==='ATTACK'&&x.fort)||la.find(x=>x.heal)))||la[ch.idx];if(globalThis.__O47STEP&&a.type==='ATTACK')globalThis.__O47ATK=a;if(globalThis.__O48PRE)globalThis.__O48PRE(g,a);if(globalThis.__O49PRE)globalThis.__O49PRE(g,a);if(globalThis.__O50PRE)globalThis.__O50PRE(g,a);if(globalThis.__O51PRE)globalThis.__O51PRE(g,a);if(globalThis.__O52PRE)globalThis.__O52PRE(g,a);apply(g,a);A.after(g,a,null);if(globalThis.__O48AFT)globalThis.__O48AFT(g,a);if(globalThis.__O49AFT)globalThis.__O49AFT(g,a);if(globalThis.__O50AFT)globalThis.__O50AFT(g,a);if(globalThis.__O51AFT)globalThis.__O51AFT(g,a);if(globalThis.__O52AFT)globalThis.__O52AFT(g,a);}A.end(g);}
    catch(e){errs++;A.after(g,{type:'EXC '+opn},e);}
    fin[opn]=fin[opn]||{ganaAgg:0,ganaSen:0,sinFin:0};if(g.winner==null)fin[opn].sinFin++;else if(g.winner===ag)fin[opn].ganaAgg++;else fin[opn].ganaSen++;}
  const r=A.report();r.operaciones=fin;r.excepciones=errs;REPORT.secciones.push(r);}

// ---- Legendary Encounters (cadres vs Legend, misiones entrance/guests)
import {newLEGame,startLE} from '/home/claude/work/ui/engine/le.js';
import {mk as mkRT} from './rt.mjs';
{const OB=await import('/home/claude/work/ui/engine/objectives.js');globalThis.__ENG_CONT=(g,o)=>OB.contesting(g,o);}
{const AC=await import('/home/claude/work/ui/engine/actions.js');globalThis.__ENG_ISENG=(g,c)=>AC.isEngaged(g,c);}
const LU=JSON.parse(fs.readFileSync('/home/claude/work/data/le_units.json'));
const lu=(n,id,pos)=>{const d=LU[n];const st=d.stanceData.A;return{id,name:n,stamina:d.stamina,durability:d.durability,chars:pos.length,tags:d.tags,role:d.minion?'Minion':'Primary',abilityImpl:[],stances:{A:st},stance:st,positions:pos,minion:!!d.minion};};
const LORD=JSON.parse(fs.readFileSync('/home/claude/work/data/le_anakin_orders_raw.json')).cards.map(c=>({name:c.n,refresh:c.refresh,copies:typeof c.copies==='number'?c.copies:(c.n==='Into the Fray'?3:1)}));
const LNAMES=['General Obi-Wan Kenobi','Nossor Ri','Stormtroopers','B1 Battle Droids','Jedi Master Kit Fisto','Rebel Commandos','Shoretroopers','Wicket, Intrepid Warrior'];
function mkLE(i){const mission=i%2?'guests':'entrance';const orders=LORD;
  const mkC=(off)=>({force:4,units:LNAMES.slice(off,off+4).map((n,k)=>mkRT(n,[{x:60+k*150+off*20,y:40+off*10}]))});
  const g=newLEGame({seed:i+1,mission,cadres:[mkC(0),mkC(4)],legend:{legendId:'anakin',force:7,units:[lu('Anakin Skywalker, General of the Republic','anakin',[{x:450,y:850}]),lu('501st Clone Veteran','v501',[{x:400,y:850},{x:500,y:850}])],orders}});startLE(g);return g;}
function runLE(){
  let PJ;try{PJ=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/policy_le.json'));}catch(e){PJ=null;}
  const PC=PJ?Policy.fromJSON(PJ.cadre):new Policy(),PL=PJ?Policy.fromJSON(PJ.legend):new Policy();const A=makeAuditor('le');let errs=0;const fin={cadres:0,legend:0,sinFin:0};
  for(let i=0;i<NAUD;i++){const g=mkLE(SEED0*1000+i);A.start(SEED0*1000+i);let n=0;
    try{while(g.winner==null&&n++<4000){const la=legalActions(g);A.before(g,la,null);if(!la.length)break;if(g.pending)decStat(g,la,FKO,g.pending.player,{request:g.pending.sub&&g.pending.sub.request});const P=g.pending.player;const pol=P===0?PC:PL;const ch=pol.choose(g,la,P,{},rng,false);const a=la[ch.idx];apply(g,a);A.after(g,a,null);}A.end(g);}
    catch(e){errs++;A.after(g,{type:'EXC le'},e);}
    if(g.winner==null)fin.sinFin++;else if(g.winner===0)fin.cadres++;else fin.legend++;}
  const r=A.report();r.resultados=fin;r.excepciones=errs;REPORT.secciones.push(r);}
installO9();installO10();installO11();installO12();installO13();installO14();installO15();installO16();installO17();installO18();installO19();installO20();installO21();installO22();installO23();installO24();installO25();installO26();installO27();installO28();installO29();installO31();installO32();installO34();installO35();installO36();installO37();installO38();installO39();if(!process.env.O40OFF)installO40();installO41();installO42();installO43();installO44();installO45();installO46();installO47();installO48();installO49();installO50();installO51();installO52();installO30();
if(MODE==='std'||MODE==='all')runStd();
if(MODE==='ko'||MODE==='all')runKO();
if(MODE==='le'||MODE==='all')runLE();
REPORT.oraculo=ORC;REPORT.oraculoLos=LOSO;console.log('ORÁCULO LOS/Trabado:',LOSO.n,'pares LOS; trabado/libre',JSON.stringify(LOSO.eng),'; ok',JSON.stringify(LOSO.ok),'violaciones',JSON.stringify(LOSO.V),JSON.stringify(LOSO.ex));REPORT.oraculoCtl=CTL;console.log('ORÁCULO control objetivos:',CTL.n,'comprobados; cobertura',JSON.stringify(CTL.cov),'; ok',JSON.stringify(CTL.ok),'violaciones',JSON.stringify(CTL.V),JSON.stringify(CTL.ex));REPORT.oraculoMov=MOV;console.log('ORÁCULO movimiento:',MOV.n,'movimientos; ok',JSON.stringify(MOV.ok),'violaciones',JSON.stringify(MOV.V),JSON.stringify(MOV.ex));globalThis.__REPORT=REPORT;console.log('ORÁCULO independiente:',ORC.ataques,'ataques; ok',JSON.stringify(ORC.ok),'violaciones',JSON.stringify(ORC.V),JSON.stringify(ORC.ex));
staticAudit9();REPORT.oraculo9=O9;REPORT.noVerificado9=NO_VERIFICADO9;console.log('ORÁCULO 9 pasos:',O9.n,'ok',JSON.stringify(O9.ok),'cov',JSON.stringify(O9.cov),'VIOLACIONES',JSON.stringify(O9.V),'| ESTÁTICO ok',JSON.stringify(O9.S.ok),'VIOLACIONES',JSON.stringify(O9.S.V));
REPORT.oraculo10=O10;REPORT.noVerificado10=NO_VERIFICADO10;console.log('ORÁCULO 10 pasos:',O10.n,'ok',JSON.stringify(O10.ok),'cov',JSON.stringify(O10.cov),'VIOLACIONES',JSON.stringify(O10.V));
staticAudit11();REPORT.oraculo11=O11;REPORT.noVerificado11=NO_VERIFICADO11;console.log('ORÁCULO 11 pasos:',O11.n,'ataques',O11.ataques,'ok',JSON.stringify(O11.ok),'cov',JSON.stringify(O11.cov),'VIOLACIONES',JSON.stringify(O11.V));for(const [k,v] of Object.entries(O11.ex))console.log('  O11',k,JSON.stringify(v).slice(0,700));await staticAudit12();REPORT.oraculo12=O12;REPORT.noVerificado12=NO_VERIFICADO12;console.log('ORÁCULO 12 pasos:',O12.n,'empujes',O12.empujes,'ataques',O12.ataques,'ok',JSON.stringify(O12.ok),'cov',JSON.stringify(O12.cov),'VIOLACIONES',JSON.stringify(O12.V));for(const [k,v] of Object.entries(O12.ex))for(const e of v.slice(0,2))console.log('  O12',k,e.slice(0,1800));await staticAudit13();REPORT.oraculo13=O13;REPORT.noVerificado13=NO_VERIFICADO13;console.log('ORÁCULO 13 pasos:',O13.n,'ataques',O13.ataques,'ok',JSON.stringify(O13.ok),'cov',JSON.stringify(O13.cov),'VIOLACIONES',JSON.stringify(O13.V));for(const [k,v] of Object.entries(O13.ex))console.log('  O13',k,JSON.stringify(v).slice(0,1800));
await staticAudit14();REPORT.oraculo14=O14;REPORT.noVerificado14=NO_VERIFICADO14;console.log('ORÁCULO 14 pasos:',O14.n,'ok',JSON.stringify(O14.ok),'cov',JSON.stringify(O14.cov),'VIOLACIONES',JSON.stringify(O14.V));for(const [k,v] of Object.entries(O14.ex))console.log('  O14',k,JSON.stringify(v).slice(0,1800));await staticAudit15();REPORT.oraculo15=O15;REPORT.noVerificado15=NO_VERIFICADO15;console.log('ORÁCULO 15 pasos:',O15.n,'ok',JSON.stringify(O15.ok),'cov',JSON.stringify(O15.cov),'VIOLACIONES',JSON.stringify(O15.V));for(const [k,v] of Object.entries(O15.ex))console.log('  O15',k,JSON.stringify(v).slice(0,1800));await staticAudit16();REPORT.oraculo16=O16;REPORT.noVerificado16=NO_VERIFICADO16;console.log('ORÁCULO 16 pasos:',O16.n,'ataques',O16.ataques,'ok',JSON.stringify(O16.ok),'cov',JSON.stringify(O16.cov),'VIOLACIONES',JSON.stringify(O16.V));for(const [k,v] of Object.entries(O16.ex))console.log('  O16',k,JSON.stringify(v).slice(0,1800));await staticAudit17();REPORT.oraculo17=O17;REPORT.noVerificado17=NO_VERIFICADO17;console.log('ORÁCULO 17 pasos:',O17.n,'ok',JSON.stringify(O17.ok),'cov',JSON.stringify(O17.cov),'VIOLACIONES',JSON.stringify(O17.V));for(const [k,v] of Object.entries(O17.ex))console.log('  O17',k,JSON.stringify(v).slice(0,1800));await staticAudit18();REPORT.oraculo18=O18;REPORT.noVerificado18=NO_VERIFICADO18;console.log('ORÁCULO 18 pasos:',O18.n,'ataques',O18.ataques,'ok',JSON.stringify(O18.ok),'cov',JSON.stringify(O18.cov),'VIOLACIONES',JSON.stringify(O18.V));for(const [k,v] of Object.entries(O18.ex))console.log('  O18',k,JSON.stringify(v).slice(0,1800));await staticAudit19();REPORT.oraculo19=O19;REPORT.noVerificado19=NO_VERIFICADO19;console.log('ORÁCULO 19 pasos:',O19.n,'ataques',O19.ataques,'ok',JSON.stringify(O19.ok),'cov',JSON.stringify(O19.cov),'VIOLACIONES',JSON.stringify(O19.V));for(const [k,v] of Object.entries(O19.ex))console.log('  O19',k,JSON.stringify(v).slice(0,1500));await staticAudit20();REPORT.oraculo20=O20;REPORT.noVerificado20=NO_VERIFICADO20;console.log('ORÁCULO 20 pasos:',O20.n,'ok',JSON.stringify(O20.ok),'cov',JSON.stringify(O20.cov),'VIOLACIONES',JSON.stringify(O20.V));for(const [k,v] of Object.entries(O20.ex))console.log('  O20',k,JSON.stringify(v).slice(0,1500));await staticAudit21();REPORT.oraculo21=O21;REPORT.noVerificado21=NO_VERIFICADO21;console.log('ORÁCULO 21 pasos:',O21.n,'ok',JSON.stringify(O21.ok),'cov',JSON.stringify(O21.cov),'VIOLACIONES',JSON.stringify(O21.V));for(const [k,v] of Object.entries(O21.ex))console.log('  O21',k,JSON.stringify(v).slice(0,1800));await staticAudit22();REPORT.oraculo22=O22;REPORT.noVerificado22=NO_VERIFICADO22;console.log('ORÁCULO 22 pasos:',O22.n,'ok',JSON.stringify(O22.ok),'cov',JSON.stringify(O22.cov),'VIOLACIONES',JSON.stringify(O22.V));for(const [k,v] of Object.entries(O22.ex))console.log('  O22',k,JSON.stringify(v).slice(0,1800));await staticAudit23();REPORT.oraculo23=O23;REPORT.noVerificado23=NO_VERIFICADO23;console.log('ORÁCULO 23 pasos:',O23.n,'ok',JSON.stringify(O23.ok),'cov',JSON.stringify(O23.cov),'VIOLACIONES',JSON.stringify(O23.V));for(const [k,v] of Object.entries(O23.ex))console.log('  O23',k,JSON.stringify(v).slice(0,1800));await staticAudit24();REPORT.oraculo24=O24;REPORT.noVerificado24=NO_VERIFICADO24;console.log('ORÁCULO 24 pasos:',O24.n,'ok',JSON.stringify(O24.ok),'cov',JSON.stringify(O24.cov),'VIOLACIONES',JSON.stringify(O24.V));for(const [k,v] of Object.entries(O24.ex))console.log('  O24',k,JSON.stringify(v).slice(0,1800));
await staticAudit25();REPORT.oraculo25=O25;REPORT.noVerificado25=NO_VERIFICADO25;console.log('ORÁCULO 25 pasos:',O25.n,'ok',JSON.stringify(O25.ok),'cov',JSON.stringify(O25.cov),'VIOLACIONES',JSON.stringify(O25.V));for(const [k,v] of Object.entries(O25.ex))console.log('  O25',k,JSON.stringify(v).slice(0,1800));
await staticAudit26();REPORT.oraculo26=O26;REPORT.noVerificado26=NO_VERIFICADO26;console.log('ORÁCULO 26 pasos:',O26.n,'ok',JSON.stringify(O26.ok),'cov',JSON.stringify(O26.cov),'VIOLACIONES',JSON.stringify(O26.V));for(const [k,v] of Object.entries(O26.ex))console.log('  O26',k,JSON.stringify(v).slice(0,1800));
await staticAudit27();REPORT.oraculo27=O27;REPORT.noVerificado27=NO_VERIFICADO27;console.log('ORÁCULO 27 pasos:',O27.n,'ok',JSON.stringify(O27.ok),'cov',JSON.stringify(O27.cov),'VIOLACIONES',JSON.stringify(O27.V));for(const [k,v] of Object.entries(O27.ex))console.log('  O27',k,JSON.stringify(v).slice(0,1500));
await staticAudit28();REPORT.oraculo28=O28;REPORT.noVerificado28=NO_VERIFICADO28;console.log('ORÁCULO 28 pasos:',O28.n,'ok',JSON.stringify(O28.ok),'cov',JSON.stringify(O28.cov),'VIOLACIONES',JSON.stringify(O28.V));for(const [k,v] of Object.entries(O28.ex))console.log('  O28',k,JSON.stringify(v));
REPORT.oraculo30=O30;REPORT.noVerificado30=NO_VERIFICADO30;console.log('ORÁCULO 30 pasos:',O30.n,'ok',JSON.stringify(O30.ok),'cov',JSON.stringify(O30.cov),'VIOLACIONES',JSON.stringify(O30.V));for(const [k,v] of Object.entries(O30.ex))console.log('  O30',k,JSON.stringify(v));
await staticAudit29();REPORT.oraculo29=O29;REPORT.noVerificado29=NO_VERIFICADO29;console.log('ORÁCULO 29 pasos:',O29.n,'ok',JSON.stringify(O29.ok),'cov',JSON.stringify(O29.cov),'VIOLACIONES',JSON.stringify(O29.V));for(const [k,v] of Object.entries(O29.ex))console.log('  O29',k,JSON.stringify(v));
await staticAudit31();REPORT.oraculo31=O31;REPORT.noVerificado31=NO_VERIFICADO31;console.log('ORÁCULO 31 pasos:',O31.n,'ok',JSON.stringify(O31.ok),'cov',JSON.stringify(O31.cov),'VIOLACIONES',JSON.stringify(O31.V));for(const [k,v] of Object.entries(O31.ex))for(const e of v)console.log('  O31',k,JSON.stringify([e]).slice(0,1400));
await staticAudit32();
REPORT.oraculo32=O32;REPORT.noVerificado32=NO_VERIFICADO32;console.log('ORÁCULO 32 pasos:',O32.n,'ok',JSON.stringify(O32.ok),'cov',JSON.stringify(O32.cov),'VIOLACIONES',JSON.stringify(O32.V));for(const [k,v] of Object.entries(O32.ex))for(const e of v)console.log('  O32',k,JSON.stringify([e]).slice(0,1400));
REPORT.oraculo34=O34;REPORT.noVerificado34=NO_VERIFICADO34;console.log('ORÁCULO 34 pasos:',O34.n,'ok',JSON.stringify(O34.ok),'cov',JSON.stringify(O34.cov),'VIOLACIONES',JSON.stringify(O34.V));for(const [k,v] of Object.entries(O34.ex))for(const e of v)console.log('  O34',k,JSON.stringify([e]).slice(0,900));
REPORT.oraculo35=O35;REPORT.noVerificado35=NO_VERIFICADO35;console.log('ORÁCULO 35 pasos:',O35.n,'ok',JSON.stringify(O35.ok),'cov',JSON.stringify(O35.cov),'VIOLACIONES',JSON.stringify(O35.V));for(const [k,v] of Object.entries(O35.ex))for(const e of v)console.log('  O35',k,JSON.stringify([e]).slice(0,900));
staticAudit36();REPORT.oraculo36=O36;REPORT.noVerificado36=NO_VERIFICADO36;console.log('ORÁCULO 36 pasos:',O36.n,'ok',JSON.stringify(O36.ok),'cov',JSON.stringify(O36.cov),'VIOLACIONES',JSON.stringify(O36.V));for(const [k,v] of Object.entries(O36.ex))for(const e of v)console.log('  O36',k,JSON.stringify([e]).slice(0,900));
staticAudit37();REPORT.oraculo37=O37;REPORT.noVerificado37=NO_VERIFICADO37;console.log('ORÁCULO 37 pasos:',O37.n,'ok',JSON.stringify(O37.ok),'cov',JSON.stringify(O37.cov),'VIOLACIONES',JSON.stringify(O37.V));for(const [k,v] of Object.entries(O37.ex))for(const e of v)console.log('  O37',k,JSON.stringify([e]).slice(0,1100));
staticAudit38();REPORT.oraculo38=O38;REPORT.noVerificado38=NO_VERIFICADO38;console.log('ORÁCULO 38 pasos:',O38.n,'ok',JSON.stringify(O38.ok),'cov',JSON.stringify(O38.cov),'VIOLACIONES',JSON.stringify(O38.V));for(const [k,v] of Object.entries(O38.ex))for(const e of v)console.log('  O38',k,JSON.stringify([e]).slice(0,1100));
staticAudit39();REPORT.oraculo39=O39;REPORT.noVerificado39=NO_VERIFICADO39;console.log('ORÁCULO 39 pasos:',O39.n,'ok',JSON.stringify(O39.ok),'cov',JSON.stringify(O39.cov),'VIOLACIONES',JSON.stringify(O39.V));for(const [k,v] of Object.entries(O39.ex))for(const e of v)console.log('  O39',k,JSON.stringify([e]).slice(0,1300));
await staticAudit40();REPORT.oraculo40=O40;REPORT.noVerificado40=NO_VERIFICADO40;console.log('ORÁCULO 40 pasos:',O40.n,'ok',JSON.stringify(O40.ok),'cov',JSON.stringify(O40.cov),'VIOLACIONES',JSON.stringify(O40.V));for(const [k,v] of Object.entries(O40.ex))for(const e of v)console.log('  O40',k,JSON.stringify([e]).slice(0,1100));
staticAudit41();REPORT.oraculo41=O41;REPORT.noVerificado41=NO_VERIFICADO41;console.log('ORÁCULO 41 pasos:',O41.n,'ok',JSON.stringify(O41.ok),'cov',JSON.stringify(O41.cov),'VIOLACIONES',JSON.stringify(O41.V));for(const [k,v] of Object.entries(O41.ex))for(const e of v)console.log('  O41',k,JSON.stringify([e]).slice(0,1100));
staticAudit42();REPORT.oraculo42=O42;REPORT.noVerificado42=NO_VERIFICADO42;console.log('ORÁCULO 42 pasos:',O42.n,'ok',JSON.stringify(O42.ok),'cov',JSON.stringify(O42.cov),'VIOLACIONES',JSON.stringify(O42.V));for(const [k,v] of Object.entries(O42.ex))for(const e of v)console.log('  O42',k,JSON.stringify([e]).slice(0,1000));
staticAudit43();REPORT.oraculo43=O43;REPORT.noVerificado43=NO_VERIFICADO43;console.log('ORÁCULO 43 pasos:',O43.n,'ok',JSON.stringify(O43.ok),'cov',JSON.stringify(O43.cov),'VIOLACIONES',JSON.stringify(O43.V));for(const [k,v] of Object.entries(O43.ex))for(const e of v)console.log('  O43',k,JSON.stringify([e]).slice(0,1000));
staticAudit44();REPORT.oraculo44=O44;REPORT.noVerificado44=NO_VERIFICADO44;console.log('ORÁCULO 44 pasos:',O44.n,'ok',JSON.stringify(O44.ok),'cov',JSON.stringify(O44.cov),'VIOLACIONES',JSON.stringify(O44.V));for(const [k,v] of Object.entries(O44.ex))for(const e of v)console.log('  O44',k,JSON.stringify([e]).slice(0,1000));
staticAudit45();REPORT.oraculo45=O45;REPORT.noVerificado45=NO_VERIFICADO45;console.log('ORÁCULO 45 pasos:',O45.n,'ok',JSON.stringify(O45.ok),'cov',JSON.stringify(O45.cov),'VIOLACIONES',JSON.stringify(O45.V));for(const [k,v] of Object.entries(O45.ex))for(const e of v)console.log('  O45',k,JSON.stringify([e]).slice(0,1000));
staticAudit46();REPORT.oraculo46=O46;REPORT.noVerificado46=NO_VERIFICADO46;console.log('ORÁCULO 46 pasos:',O46.n,'ok',JSON.stringify(O46.ok),'cov',JSON.stringify(O46.cov),'VIOLACIONES',JSON.stringify(O46.V));for(const [k,v] of Object.entries(O46.ex))for(const e of v)console.log('  O46',k,JSON.stringify([e]).slice(0,1000));
staticAudit47();REPORT.oraculo47=O47;REPORT.noVerificado47=NO_VERIFICADO47;console.log('ORÁCULO 47 pasos:',O47.n,'ok',JSON.stringify(O47.ok),'cov',JSON.stringify(O47.cov),'VIOLACIONES',JSON.stringify(O47.V));for(const [k,v] of Object.entries(O47.ex))for(const e of v)console.log('  O47',k,JSON.stringify([e]).slice(0,1000));
REPORT.oraculo48=O48;REPORT.noVerificado48=NO_VERIFICADO48;console.log('ORÁCULO 48 pasos:',O48.n,'ok',JSON.stringify(O48.ok),'cov',JSON.stringify(O48.cov),'VIOLACIONES',JSON.stringify(O48.V));for(const [k,v] of Object.entries(O48.ex))for(const e of v)console.log('  O48',k,JSON.stringify([e]).slice(0,1100));
REPORT.oraculo49=O49;REPORT.noVerificado49=NO_VERIFICADO49;console.log('ORÁCULO 49 pasos:',O49.n,'ok',JSON.stringify(O49.ok),'cov',JSON.stringify(O49.cov),'VIOLACIONES',JSON.stringify(O49.V));for(const [k,v] of Object.entries(O49.ex))for(const e of v)console.log('  O49',k,JSON.stringify([e]).slice(0,1100));
REPORT.oraculo50=O50;REPORT.noVerificado50=NO_VERIFICADO50;console.log('ORÁCULO 50 pasos:',O50.n,'ok',JSON.stringify(O50.ok),'cov',JSON.stringify(O50.cov),'VIOLACIONES',JSON.stringify(O50.V));for(const [k,v] of Object.entries(O50.ex))for(const e of v)console.log('  O50',k,JSON.stringify([e]).slice(0,1100));
REPORT.oraculo51=O51;REPORT.noVerificado51=NO_VERIFICADO51;console.log('ORÁCULO 51 pasos:',O51.n,'ok',JSON.stringify(O51.ok),'cov',JSON.stringify(O51.cov),'VIOLACIONES',JSON.stringify(O51.V),'noparse',Object.keys(O51.noparse).length);for(const [k,v] of Object.entries(O51.ex))for(const e of v)console.log('  O51',k,JSON.stringify([e]).slice(0,1300));
REPORT.oraculo52=O52;REPORT.noVerificado52=NO_VERIFICADO52;console.log('ORÁCULO 52 pasos:',O52.n,'ok',JSON.stringify(O52.ok),'cov',JSON.stringify(O52.cov),'VIOLACIONES',JSON.stringify(O52.V));for(const [k,v] of Object.entries(O52.ex))for(const e of v)console.log('  O52',k,JSON.stringify([e]).slice(0,1300));
const out=`/home/claude/work/data/audit_selfplay_${MODE}.json`;fs.writeFileSync(out,JSON.stringify(REPORT,null,1));
for(const s of REPORT.secciones){console.log(`== ${s.label}: ${s.games} partidas, ${s.steps} pasos, ${s.attacks} ataques ==`);if(s.aprendizaje)console.log('aprendizaje',JSON.stringify(s.aprendizaje));if(s.operaciones)console.log('operaciones',JSON.stringify(s.operaciones));
  console.log('invariantes comprobadas:',JSON.stringify(s.seen));console.log('violaciones:',Object.keys(s.violaciones).length?JSON.stringify(s.violaciones,null,1):'ninguna');}
{const rows=Object.entries(DEC.byKey).sort((a,b)=>b[1].indist-a[1].indist);fs.writeFileSync(`/home/claude/work/data/audit_decisions_${MODE}.json`,JSON.stringify(DEC,null,1));
console.log('DECISIONES con UNA sola opción legal (tipo pendiente/acción):',JSON.stringify(Object.entries(FORCED).sort((a,b)=>b[1]-a[1])));
 console.log('DECISIONES indistinguibles por la política (pendiente: decisiones con >=2 opciones idénticas en características):');for(const [k,v] of rows)console.log(' ',k,'decisiones',v.dec,'con opciones indistinguibles',v.indist,JSON.stringify(v.tipos));}
