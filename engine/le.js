// Legendary Encounters (modo de 3 jugadores sobre el motor de 2): cadre A+B = jugador 0 (estado por cadre intercambiado en cada turno),
// Galactic Legend + Minions = jugador 1. Reglas: LegendaryEncounters_Rules.pdf (11/15/25) y misiones DOC32.
import {RNG} from './rng.js';
import {newGame,startGame,startActivation,beginTurn} from './game.js';
import {LEH,strainOwners,strainFlush} from './effects.js';
import {attackFlow} from './attack.js';
import {flowOptions,isEngaged} from './actions.js';
import {contesting} from './objectives.js';
import {DEPH} from './deploy.js';
import * as Geo from './geometry.js';
import {rollAttack} from './dice.js';

const announce=(g,text)=>{g.log.push({t:'announce',text});};
const rngOf=g=>{const r=new RNG(1);r.s=g.rngState;return r;};
const save=(g,r)=>{g.rngState=r.s;};

// Alert Level (Victory Tracker): casillas 0-2 Condition Green (0 V), 3-5 Yellow Alert (1 V), 6-8 Red Alert (2 V)
export const VT_MAX=8;
export const alertOf=pos=>pos>=6?{name:'Red Alert',force:2}:pos>=3?{name:'Yellow Alert',force:1}:{name:'Condition Green',force:0};

// ---- Misiones (DOC32) ----
// «Make an Entrance»: 3 Security Tiers con 5 Momentum cada uno; objetivos Tier 1 (2), Tier 2 (3), Tier 3 (4). Mesa 900×900, borde del cadre arriba y del Legend abajo.
export const LE_MISSIONS={
  entrance:{name:'Make an Entrance',sp:16,will:4,
    objectives:()=>{const o=[];const T=[[1,[[216,261],[675,261]]],[2,[[252,468],[441,468],[648,468]]],[3,[[108,738],[342,738],[567,738],[792,738]]]];
      for(const [t,ps] of T)ps.forEach((p,i)=>o.push({id:`t${t}_${i+1}`,tier:t,x:p[0],y:p[1],z:0,active:true,control:null}));return o;},
    setup(g){g.le.dash={tiers:{1:5,2:5,3:5}};},
    // Sabotage the Supplies: al final de cada Turno del Legend, por cada objetivo que controla el cadre se retira un Momentum de su Tier; Tier vacío → se retiran sus objetivos
    endLegendTurn(g){const d=g.le.dash;
      for(const o of g.objectives){if(!o.active||o.control!==0)continue;if(d.tiers[o.tier]>0){d.tiers[o.tier]--;announce(g,`Cadre controla el objetivo ${o.id}: se retira un Momentum del Security Tier ${o.tier} (quedan ${d.tiers[o.tier]}).`);}}
      for(const t of [1,2,3])if(d.tiers[t]===0)for(const o of g.objectives)if(o.tier===t&&o.active){o.active=false;o.removed=true;announce(g,`Security Tier ${t} neutralizado: se retiran sus objetivos.`);}},
    check(g){const d=g.le.dash;return d.tiers[1]+d.tiers[2]+d.tiers[3]===0?0:null;}}
};

// «Uninvited Guests» (DOC32): 3 Shield Generators (objetivos con ficha Prioritaria, numerados) y 6 Power Junctions; el Exposed Shield Generator es un Armored Target.
export const GEN_BOXES=[['D1','DASH'],['D1','DASH'],['D1','DASH'],['D1'],['DISARM','STRAIN','PIN','EXPOSE'],['DASH'],['DISARM','STRAIN','PIN','EXPOSE'],['D1','DASH'],['D1','DASH']];
export const GEN_STANCE={melee:{def:3},ranged:{def:4},defense:{name:'Plating',table:[['1-2','BLOCK'],['3+','BLOCK,BLOCK']]}};
const GEN_ID='__gen';
const icoMatch=(tokens,box)=>tokens.some(t=>box.includes(/^D\d+$/.test(t)?'D1':t));
export function leCover(g,tokens){const G=g.le.gen;if(!G||G.exposed>3)return false;const k=G.exposed;
  if(icoMatch(tokens,GEN_BOXES[G.cov[k]])){G.cov[k]++;announce(g,`Exposed Shield Generator ${k}: se cubre la casilla ${G.cov[k]}/${GEN_BOXES.length} del Damage Tracker.`);checkGen(g);return true;}
  announce(g,'La opción elegida no coincide con ninguna imagen de la siguiente casilla del Exposed Shield Generator: no se cubre.');return false;}
function checkGen(g){const G=g.le.gen;
  while(G.exposed<=3&&G.cov[G.exposed]>=GEN_BOXES.length){const k=G.exposed;G.destroyed[k]=true;G.cov[k]=0;const o=g.objectives.find(x=>x.gen===k);if(o){o.active=false;o.removed=true;}
    announce(g,`¡Shield Generator ${k} destruido! Se retiran sus fichas de daño y el siguiente Generador queda Expuesto.`);G.exposed++;}
}
export const LE_MISSIONS2={
  guests:{name:'Uninvited Guests',sp:17,will:4,
    objectives:()=>{const o=[];[[1,456,248],[2,456,461],[3,456,720]].forEach(([k,x,y])=>o.push({id:`gen${k}`,gen:k,priority:true,x,y,z:0,active:true,control:null}));
      [[306,248],[621,248],[212,483],[693,483],[306,720],[621,720]].forEach((p,i)=>o.push({id:`pj${i+1}`,pj:true,x:p[0],y:p[1],z:0,active:true,control:null}));return o;},
    setup(g){g.le.gen={exposed:1,cov:{1:0,2:0,3:0},destroyed:{}};},
    endLegendTurn(g){ // Wrench in the Gears
      const n=g.objectives.filter(o=>o.pj&&o.active&&o.control===0).length;if(!n)return false;
      const r=rngOf(g);let crits=0;for(let c=0;c<2;c++){const f=rollAttack(r,n);crits+=f.filter(x=>x==='CRIT').length;}save(g,r);
      announce(g,`Wrench in the Gears: el cadre controla ${n} Power Junction${n>1?'s':''}; cada jugador del cadre tira ${n} dados de ataque: ${crits} CRIT en total.`);
      if(!crits)return false;g.le.wrench=crits;return wrenchAsk(g);},
    check(g){return g.le.gen.destroyed[1]&&g.le.gen.destroyed[2]&&g.le.gen.destroyed[3]?0:null;}}
};
function wrenchAsk(g){const G=g.le.gen;const opts=[];for(let k=1;k<=3;k++)if(!G.destroyed[k])opts.push(k);
  if(g.le.wrench<=0||!opts.length){g.le.wrench=0;return false;}
  g.pending={type:'LE_WRENCH',player:0,left:g.le.wrench,options:opts};g.phase='le_wrench';return true;}
const MISS=m=>LE_MISSIONS[m]||LE_MISSIONS2[m];

// cfg: {seed,cadres:[{units:[unit,...4],force:4},{...}],legend:{units:[legendUnit,...minionUnits],force:V,orders:[{name,refresh,copies,...}],legendId},mission,objectives,terrain}
export function newLEGame(cfg){
  if(cfg.deploy){const strip=u=>{const v={...u};delete v.positions;return v;};cfg={...cfg,cadres:cfg.cadres.map(c=>({...c,units:c.units.map(strip)})),legend:{...cfg.legend,units:cfg.legend.units.map(strip)}};}
  const cadres=cfg.cadres;
  const all=[];for(let k=0;k<2;k++)for(const u of cadres[k].units)all.push({...u,id:`c${k}:${u.id}`,cadre:k});
  const g=newGame({seed:cfg.seed,players:[{units:all,force:cadres[0].force},{units:cfg.legend.units,force:cfg.legend.force}],
    objectives:cfg.objectives||(cfg.mission&&MISS(cfg.mission)?MISS(cfg.mission).objectives():[]),terrain:cfg.terrain||[],mission:undefined});
  // sin mazo ni Struggle clásico: cada cadre tiene su mazo, el Legend el suyo
  const r=rngOf(g);
  const mkDeck=(k)=>{const cards=all.filter(u=>u.cadre===k).map(u=>({kind:'unit',unit:u.id}));cards.push({kind:'shatterpoint'});return r.shuffle(cards);};
  const cad=[0,1].map(k=>({deck:mkDeck(k),discard:[],removed:[],force:{max:cadres[k].force,cur:cadres[k].force},revealed:null,reservedThisTurn:false}));
  const L=cfg.legend,orders=[];
  for(const o of L.orders)for(let i=0;i<(o.copies||1);i++)orders.push({...o,uid:orders.length});
  const ldeck=r.shuffle([...orders.map(o=>({kind:'order',uid:o.uid})),{kind:'shatterpoint'}]);
  g.le={deployMode:!!cfg.deploy,cad,cur:0,done:[false,false],reserve:null,round:0,step:'cadre',
    legend:{id:L.legendId,minions:L.units.filter(u=>u.minion).map(u=>u.id),orders,deck:ldeck,discard:[],force:{max:L.force,cur:L.force},first:true,anger:0,
      sideKeys:L.sideKeys||null},
    victory:{pos:0},effects:{},queue:[],mission:cfg.mission||null,firstTurnDone:false};
  {const LU=g.players[1].units[L.legendId];if(LU){LU.legendUnit=true;if(L.legendId==='anakin')setAnakinAbilities(LU);}}
  for(const id of Object.keys(g.players[1].units)){const M=g.players[1].units[id];if(M&&M.minion&&/501st/.test(M.name||'')){M.abilityImpl=[{id:'le:tm',name:'Tactical Maneuvers',kind:'T',force:0,status:'auto',text:'Each character in this Unit may Advance.',impl:{type:'triggered',trigger:'start_activation',ops:[{op:'move',who:{raw:'Each character in this Unit',all:true,scope:'self',rel:null,unit:true,char:true,range:null,los:false,role:[],tags:['Each']},move:'advance',toward:null}]}},{id:'le:sf',name:'Suppressing Fire',kind:'I',force:1,status:'auto',text:'When a character in this Unit targets an enemy character contesting Active objectives, choose one the defender contests; after the attack, if no enemy contests it, spend 1 Force to remove an opponent control token from it.',impl:{type:'le_suppress'}}];}} // Legendary Determination (4110): xc() no cuenta Heridas/Lesiones
  for(const u of g.players[1].units?Object.values(g.players[1].units):[])if(u.durability==='U'){u.unique=true;u.durability=99;}
  g.meter.le=true;const M=cfg.mission&&MISS(cfg.mission);if(M){M.setup(g);g.le.missionCheck=null;}
  g.players[1].deck=[];g.players[1].force={max:L.force,cur:L.force};
  save(g,r);
  loadCad(g,0);
  g.phase='turn_start';g.active=0;
  return g;
}
export function startLE(g){ // tras el despliegue (o, con deployMode, desplegando primero)
  if(g.le.deployMode&&Object.values(g.chars).some(c=>c.placed===false)){leDeployStart(g);return g;}
  beginCadreRound(g);return g;
}
// ---- Despliegue de la misión (DOC32): los cadres se turnan desplegando una escuadra (Secundaria + Apoyo) cada vez; después el Legend ----
const CAD_EDGE=0,LEG_EDGE=900;
function leDeployStart(g){
  const P=g.players[0];const sq={0:[],1:[]};
  for(const k of [0,1]){const us=Object.values(P.units).filter(u=>u.cadre===k);
    const sec=us.filter(u=>u.role==='Secondary'),sup=us.filter(u=>u.role!=='Secondary');const base=sec.length?sec:us.slice(0,1);
    base.forEach((u,i)=>{u.squad=k*10+i;sq[k].push(k*10+i);});
    us.filter(u=>!base.includes(u)).forEach((u,i)=>{u.squad=k*10+(i%base.length);});}
  g.le.dep={left:sq,order:[0,1,0,1].slice(0,sq[0].length+sq[1].length),i:0};
  g.deployedSquads={0:[],1:[]};
  g.pending={type:'DEPLOY',le:true,player:0,phase:'pick',queue:[],anchor:null,edge:CAD_EDGE};
  announce(g,'Despliegue: los cadres se turnan para desplegar una escuadra cada vez (un personaje de una Unidad Secundaria a G2 del borde; el resto de su escuadra a G1).');
  leDeployTurn(g);
}
function leDeployTurn(g){const d=g.le.dep,pd=g.pending;
  if(d.i>=d.order.length){ // turno del Legend
    pd.player=1;pd.edge=LEG_EDGE;pd.phase='primary';pd.anchor=null;
    const L=g.players[1],ids=Object.values(L.units).filter(u=>!u.virtual);const lg=ids.filter(u=>u.id===g.le.legend.id),mn=ids.filter(u=>u.id!==g.le.legend.id);
    pd.queue=[];for(const u of [...lg,...mn])for(const c of Object.values(g.chars).filter(c=>c.owner===1&&c.unit===u.id))pd.queue.push(c.id);
    announce(g,'El Galactic Legend despliega: un personaje de su Unidad a G2 del borde; el resto de la Unidad y los Minions a G1.');return;}
  const k=d.order[d.i];pd.player=0;pd.edge=CAD_EDGE;pd.le=true;
  const rem=d.left[k];
  if(rem.length>1){pd.phase='pick';pd.squadOpts=[...rem];announce(g,`Cadre ${k+1}: elige qué escuadra despliega.`);}
  else leDeploySquad(g,rem[0]);}
function leDeploySquad(g,sqId){const d=g.le.dep,pd=g.pending,k=d.order[d.i];
  d.left[k]=d.left[k].filter(x=>x!==sqId);pd.phase='primary';pd.squadOpts=null;pd.anchor=null;pd.curSquad=sqId;
  const us=Object.values(g.players[0].units).filter(u=>u.squad===sqId).sort((a,b)=>(a.role==='Secondary'?0:1)-(b.role==='Secondary'?0:1));
  pd.queue=[];for(const u of us)for(const c of Object.values(g.chars).filter(c=>c.owner===0&&c.unit===u.id))pd.queue.push(c.id);
  announce(g,`Cadre ${k+1} despliega su escuadra (${us.map(u=>u.name).join(', ')}).`);}
function leDeployNext(g){const d=g.le.dep,pd=g.pending;
  if(pd.player===1){g.pending=null;g.deployed=true;announce(g,'Despliegue terminado.');beginCadreRound(g);return;}
  d.i++;pd.anchor=null;leDeployTurn(g);}
DEPH.squad=leDeploySquad;DEPH.next=leDeployNext;

// ---- intercambio del estado por cadre ----
function loadCad(g,k){const P=g.players[0],C=g.le.cad[k];
  P.deck=C.deck;P.discard=C.discard;P.removed=C.removed;P.force=C.force;P.revealed=C.revealed;P.reservedThisTurn=C.reservedThisTurn;P.reserve=g.le.reserve;g.le.cur=k;}
const cadOf=id=>String(id).startsWith('c1:')?1:0;
function saveCad(g,k){const P=g.players[0],C=g.le.cad[k];
  // una carta de la reserva compartida activada por el otro cadre vuelve al descarte de su cadre
  {const mine=[],other=[];for(const c of P.discard)(c.kind==='unit'&&cadOf(c.unit)!==k?other:mine).push(c);P.discard=mine;for(const c of other)g.le.cad[cadOf(c.unit)].discard.push(c);}
  C.deck=P.deck;C.discard=P.discard;C.removed=P.removed;C.force=P.force;C.revealed=P.revealed;C.reservedThisTurn=P.reservedThisTurn;g.le.reserve=P.reserve;}

// Inicio de ronda: los cadres eligen quién juega primero (turnos en cualquier orden)
export function beginCadreRound(g){
  g.le.done=[false,false];g.le.step='cadre';g.active=0;
  g.phase='le_pick';g.pending={type:'LE_CADRE_PICK',player:0,options:[0,1]};
  announce(g,`Ronda ${g.le.round+1}: los jugadores del cadre eligen qué cadre juega primero (Alert Level: ${alertOf(g.le.victory.pos).name}).`);
}
function startCadreTurn(g,k){
  saveCad(g,g.le.cur);loadCad(g,k);g.active=0;
  const al=alertOf(g.le.victory.pos);const P=g.players[0];
  if(al.force>0){const n=Math.min(al.force,P.force.max-P.force.cur);if(n>0){P.force.cur+=n;announce(g,`Cadre ${k+1}: ${al.name}, refresca ${n} de Fuerza antes de revelar su primera carta.`);}}
  announce(g,`Turno del cadre ${k+1}.`);
  beginTurn(g);
}

// Llamado desde endTail (game.js) al acabar una activación/turno. Devuelve true si LE se ocupa del flujo.
export function leAfterActivation(g,p,u){
  if(!g.le)return false;
  if(p===0){ // fin de turno de un cadre
    if(g.le.gen&&u&&!u.defeated&&g.le.gen.exposed<=3){const opts=genOptions(g,u);if(opts.length){g.pending={type:'LE_GENATK',player:0,unit:u.id,stage:'pick',options:opts};g.phase='le_gen';announce(g,'Un personaje de la Unidad que acaba de activarse puede atacar el Exposed Shield Generator.');return true;}}
    finishCadreTurn(g);return true;}
  legendNext(g);return true;
}
function finishCadreTurn(g){
    const k=g.le.cur;g.le.done[k]=true;saveCad(g,k);
    g.turn++;
    if(g.le.done[0]&&g.le.done[1]){startLegendTurn(g);}
    else{const n=g.le.done[0]?1:0;startCadreTurn(g,n);}
}
function genOptions(g,U){const out=[],G=g.objectives.find(o=>o.gen===g.le.gen.exposed);if(!G||!U.stance)return out;
  for(const c of Object.values(g.chars)){if(c.owner!==0||c.unit!==U.id||c.defeated||c.placed===false)continue;
    if(U.stance.melee&&contesting(g,G)[0].some(x=>x.id===c.id))out.push({type:'LE_GEN_ATTACK',char:c.id,kind:'melee'});
    if(U.stance.ranged&&!isEngaged(g,c)&&Geo.inRange(c,{x:G.x,y:G.y,r:0},U.stance.ranged.range)&&Geo.hasLOS(c,{x:G.x,y:G.y,r:0},g.terrain||[]))out.push({type:'LE_GEN_ATTACK',char:c.id,kind:'ranged'});}
  return out;}
function genStep(g,pd,r){
  while(!r.done&&r.value&&r.value.type==='PERSONAL')r=pd.flow.next(null);
  if(!r.done){pd.request=r.value;pd.stage='flow';pd.player=r.value.player!==undefined?r.value.player:pd.player;return;}
  delete g.chars[GEN_ID];delete g.players[1].units[GEN_ID];g.pending=null;finishCadreTurn(g);
}

// ---- turno del Legend ----
function startLegendTurn(g){
  g.active=1;
  {const LU=g.players[1].units[g.le.legend.id];if(LU&&g.le.legend.id==='anakin'&&LU.side!=='tempted'&&(LU.anger||0)>=4)flipAnakin(g,LU);} // Impatient and Unorthodox
 g.le.step='legend';g.used={};const L=g.le.legend,r=rngOf(g);
  const draw=()=>{if(!L.deck.length){L.deck=r.shuffle([...L.discard]);L.discard=[];}return L.deck.shift();};
  let a=draw(),b=draw();
  if(g.le.firstTurnDone===false){ // primera Turno del Legend: Shatterpoint apartada y se roba otra; luego se baraja de vuelta
    for(const k of ['a','b']){const c=k==='a'?a:b;if(c&&c.kind==='shatterpoint'){const sp=c;const nc=draw();if(k==='a')a=nc;else b=nc;L.deck.push(sp);r.shuffle(L.deck);announce(g,'Primera Turno del Legend: la carta Shatterpoint se aparta, se roba otra y se baraja de vuelta.');}}
    g.le.firstTurnDone=true;}
  save(g,r);
  g.le.revealed=[a,b].filter(Boolean);
  const sp=g.le.revealed.find(c=>c.kind==='shatterpoint');
  announce(g,`Turno del Galactic Legend: revela ${g.le.revealed.map(c=>c.kind==='order'?L.orders[c.uid].name:'Shatterpoint').join(' y ')}.`);
  if(sp){const o=g.le.revealed.find(c=>c.kind==='order');if(o){pickOrder(g,o,true);return;}}
  g.phase='le_order';g.pending={type:'LE_ORDER',player:1,options:g.le.revealed.filter(c=>c.kind==='order').map(c=>c.uid)};
}
function pickOrder(g,card,shatter){
  const L=g.le.legend,def=L.orders[card.uid];
  announce(g,`El Galactic Legend usa «${def.name}»${shatter?' junto con su Shatterpoint (se resuelve la Legend Ability)':''}.`);
  const r=g.players[1].force;r.cur=Math.min(r.max,r.cur+(def.refresh||0));
  // limpiar efectos previos (Hasta el inicio del siguiente Turno del Legend)
  for(const c of Object.values(g.chars))if(c.jumpAdv)delete c.jumpAdv;for(const V of Object.values(g.players[1].units)){if(V.leKwNames){V.keywords=(V.keywords||[]).filter(k=>!V.leKwNames.includes(k));V.leKwNames=[];}if(V.abilityImpl&&V.abilityImpl.some(x=>x.id==='le:rallydash'))V.abilityImpl=V.abilityImpl.filter(x=>x.id!=='le:rallydash');if(V.legendUnit&&g.le.legend.id==='anakin'&&V.abilityImpl&&V.abilityImpl.some(x=>x.name==='Do Not Fear the Dark Side'))setAnakinAbilities(V);}
  g.le.effects={card:def.name,shatter:!!shatter,uid:card.uid};
  applyOrderEffects(g,def,shatter);
  L.discard.push(...g.le.revealed);g.le.revealed=null;g.pending=null;
  g.le.queue=g.le.legend.minions.filter(id=>{const U=g.players[1].units[id];return U&&!U.defeated&&!U.wounded;}); // únicos heridos no activan
  legendNext(g);
}
// Efectos de las cartas de Orden de Anakin (DOC37 p8-9). Legend Ability solo con Shatterpoint.
function applyOrderEffects(g,def,shatter){const E=g.le.effects,LU=g.players[1].units[g.le.legend.id];
  if(def.name==='On the Offensive'){E.offensive=true;if(shatter&&LU){LU.anger=(LU.anger||0)+3;E.dontFear=true;LU.abilityImpl=(LU.abilityImpl||[]).map(x=>x.id==='le:under'?{...x,id:'le:under',name:'Do Not Fear the Dark Side',text:'Choose one character in this Unit; it Dashes and then may Advance; then that character may make a 5 dice melee attack.'}:x);announce(g,'Legend Ability: la Legend gana 3 Anger y sustituye «You Underestimate My Power» por «Do Not Fear the Dark Side».');}}
  else if(def.name==='Into the Fray'){E.jumpAdvance=true;for(const c of Object.values(g.chars))if(c.owner===1)c.jumpAdv=true;announce(g,'«Into the Fray»: este Turno, cuando un personaje Legend hace Jump, usa la herramienta de Advance.');if(shatter)E.redeployAbility=true;}
  else if(def.name==='Rally to Me!'){E.redeployFirst=true;
    for(const V of Object.values(g.players[1].units)){if(V.virtual||V.defeated)continue;if(!(V.keywords||[]).includes('Protection')){V.keywords=[...(V.keywords||[]),'Protection'];(V.leKwNames=V.leKwNames||[]).push('Protection');}}
    if(LU)LU.abilityImpl=[...(LU.abilityImpl||[]),{id:'le:rallydash',name:'Rally to Me!',kind:'T',force:0,status:'auto',text:'Al inicio de la activación de la Unidad Legend, elige un personaje Legend; hace Dash.',impl:{type:'triggered',trigger:'start_activation',ops:[{op:'choose',what:{raw:'one Galactic Legend character',all:false,scope:'filter',rel:'allied',unit:false,char:true,range:null,los:false,role:[],tags:[]}},{op:'move',who:{raw:'The chosen character',all:false,scope:'filter',rel:null,unit:false,char:true,range:null,los:false,role:[],tags:[]},move:'run',toward:null}]}}];
    if(shatter)E.leader501=true;}
}
function legendNext(g){
  g.active=1;
  if(g.le.effects&&g.le.effects.redeployFirst&&!g.le.redeployed){g.le.redeployed=true;strategicRedeploy(g);}
  while(g.le.queue.length){const id=g.le.queue.shift();const U=g.players[1].units[id];if(!U||U.defeated)continue;
    g.le.cur1=id;startActivation(g,id);return;}
  if(!g.le.redeployed){g.le.redeployed=true;strategicRedeploy(g);}
  if(!g.le.legendActed){g.le.legendActed=true;const id=g.le.legend.id;const U=g.players[1].units[id];if(U&&!U.defeated){startActivation(g,id);return;}}
  // fin del turno del Legend
  g.le.redeployed=false;g.le.legendActed=false;
  {const M=g.le.mission&&MISS(g.le.mission);if(M&&M.endLegendTurn&&M.endLegendTurn(g)===true)return;}
  finishLegend(g);
}
function finishLegend(g){
  if(g.winner==null)checkVictory(g);
  if(g.winner!=null){g.phase='over';g.pending=null;return;}
  g.le.round++;g.turn++;
  beginCadreRound(g);
}
// Paso Strategic Redeployment: Minions derrotados vuelven (sin Q, condiciones, Heridas/Lesiones) a G2 del Legend; únicos heridos se curan.
function strategicRedeploy(g){
  const P=g.players[1];
  for(const id of g.le.legend.minions){const U=P.units[id];if(!U)continue;
    if(U.unique&&U.wounded&&!U.defeated){U.damage=0;U.wounded=false;const st=Object.keys(U.status||{});if(st.length)delete U.status[st[0]];announce(g,`${U.name} (único): retira todo el daño, su Herida y una condición.`);}
    if(U.defeated){U.defeated=false;U.damage=0;U.wounded=false;U.injuries=0;U.status={};
      const lg=Object.values(g.chars).find(c=>c.owner===1&&c.unit===g.le.legend.id&&!c.defeated);
      let k=0;for(const c of Object.values(g.chars)){if(c.owner===1&&c.unit===id){c.defeated=false;c.placed=true;if(lg){k++;c.z=lg.z||0;let done=false;
        // posición libre más cercana al Legend: dentro del campo y sin solapar otras peanas (anillos crecientes)
        for(let ring=0;ring<12&&!done;ring++){const rr=lg.r+c.r+20+ring*(c.r*2+6);for(let j=0;j<16&&!done;j++){const a=(j+k*3)*(Math.PI/8),x=lg.x+rr*Math.cos(a),y=lg.y+rr*Math.sin(a);
          if(!Geo.inField({x,y,r:c.r}))continue;if(Object.values(g.chars).some(o=>o!==c&&!o.defeated&&o.placed!==false&&o.x!=null&&Math.hypot(o.x-x,o.y-y)<o.r+c.r))continue;c.x=x;c.y=y;done=true;}}}}}
      announce(g,`${U.name} se redespliega a G2 del Galactic Legend.`);}}
}
export function checkVictory(g){
  if(g.le.victory.pos>=VT_MAX){g.winner=1;announce(g,'El Galactic Legend ha ejecutado su plan: gana el Galactic Legend.');return;}
  const L=g.players[1].units[g.le.legend.id];
  if(L&&L.defeated){g.winner=0;announce(g,'El Galactic Legend ha sido derrotado: ganan los cadres.');return;}
  {const M=g.le.mission&&MISS(g.le.mission);const w=M&&M.check?M.check(g):null;if(w!=null){g.winner=w;announce(g,g.le.gen?'Los cadres han destruido todos los Shield Generators: ganan los cadres.':'Los cadres han retirado todo el Momentum del Encounter Dashboard: ganan los cadres.');}}
}
// Marcador: cadre herida → derecha; Legend herida → izquierda
export function leWounded(g,owner,unitId){
  if(!g.le)return;const v=g.le.victory;
  if(owner===0){v.pos=Math.min(VT_MAX,v.pos+1);announce(g,`Una Unidad del cadre queda Herida: la ficha de Struggle avanza a la casilla ${v.pos} (${alertOf(v.pos).name}).`);}
  else if(unitId===g.le.legend.id){v.pos=Math.max(0,v.pos-1);announce(g,`El Galactic Legend queda Herido: la ficha de Struggle retrocede a la casilla ${v.pos}.`);}
}

// ---- acciones propias (pending LE_*) ----
export function leLegal(g){const pd=g.pending;
  if(pd.type==='LE_CADRE_PICK')return pd.options.map(k=>({type:'LE_PICK_CADRE',cadre:k}));
  if(pd.type==='LE_ORDER')return pd.options.map(uid=>({type:'LE_PICK_ORDER',uid}));
  if(pd.type==='LE_WRENCH')return[{type:'LE_WRENCH_SKIP'},...pd.options.map(k=>({type:'LE_WRENCH_PICK',gen:k}))];
  if(pd.type==='LE_GENATK')return pd.stage==='pick'?[{type:'LE_GEN_SKIP'},...pd.options]:flowOptions(g,{request:pd.request});
  return[];}
export function leApply(g,act){const pd=g.pending;
  if(act.type==='LE_PICK_CADRE'){g.pending=null;startCadreTurn(g,act.cadre);return g;}
  if(act.type==='LE_PICK_ORDER'){const c=g.le.revealed.find(x=>x.kind==='order'&&x.uid===act.uid);pickOrder(g,c,false);return g;}
  if(act.type==='LE_WRENCH_SKIP'){g.pending=null;g.le.wrench=0;finishLegend(g);return g;}
  if(act.type==='LE_WRENCH_PICK'){const G=g.le.gen;
    if(act.gen===G.exposed){if(G.cov[act.gen]<GEN_BOXES.length){G.cov[act.gen]++;announce(g,`Wrench in the Gears: Damage token en la siguiente casilla del Exposed Shield Generator ${act.gen}.`);}}
    else{G.cov[act.gen]=Math.min(GEN_BOXES.length,G.cov[act.gen]+1);announce(g,`Wrench in the Gears: Damage token sobre el Shield Generator ${act.gen} (no Expuesto).`);}
    checkGen(g);g.le.wrench--;g.pending=null;if(wrenchAsk(g))return g;finishLegend(g);return g;}
  if(pd.type==='LE_GENATK'){
    if(act.type==='LE_GEN_SKIP'){g.pending=null;announce(g,'No se ataca el Exposed Shield Generator.');finishCadreTurn(g);return g;}
    if(act.type==='LE_GEN_ATTACK'){const ch=g.chars[act.char],AU=g.players[0].units[ch.unit];const Gm=g.objectives.find(o=>o.gen===g.le.gen.exposed);
      g.players[1].units[GEN_ID]={id:GEN_ID,name:`Exposed Shield Generator ${g.le.gen.exposed}`,virtual:true,defeated:true,wounded:false,damage:0,injuries:0,durability:99,stamina:99,role:'Core',status:{},tags:[],keywords:[],kwArg:{},cover:0,abilityImpl:[],stance:GEN_STANCE,stances:{},characters:[]};
      g.chars[GEN_ID]={id:GEN_ID,owner:1,unit:GEN_ID,x:Gm.x,y:Gm.y,z:0,r:10,base:20,defeated:true,virtual:true};
      pd.flow=attackFlow(g,{attacker:{owner:0,unit:ch.unit,char:ch.id,stance:AU.stance,extraDice:0,hadFocus:false},defender:{owner:1,unit:GEN_ID,char:GEN_ID,stance:GEN_STANCE,armored:true},kind:act.kind});
      pd.stage='flow';genStep(g,pd,pd.flow.next());return g;}
    const val=act.type==='TREE_PICK'||act.type==='REACT_USE'||act.type==='TARGET_PICK'?{id:act.id}:(act.type==='DISPLACE_YES'?{yes:true}:(act.type==='DISPLACE_ANGLE'?{deg:act.deg}:(act.type==='CHANGE_STANCE'?{key:act.key}:null)));
    const sp=act.type==='REACT_USE'?strainOwners(g,pd.request,act.id):null;const rr=pd.flow.next(val);strainFlush(g,sp,rr);genStep(g,pd,rr);return g;}
  throw new Error('Acción LE desconocida');}
LEH.defeated=(g,owner,u)=>{if(owner===0||!(u.durability==='-'||u.minionDef))angerOnWound(g);}; // Impatient and Unorthodox: también al Derrotar (los Minions ya contaron al quedar Heridos)
LEH.wounded=(g,owner,unitId,u)=>{leWounded(g,owner,unitId);angerOnWound(g);legendWoundControl(g,owner,unitId);if(owner===1&&(u.durability==='-'||u.minionDef)){u.defeated=true;for(const c of Object.values(g.chars))if(c.owner===1&&c.unit===unitId)c.defeated=true;announce(g,`${u.name} (durabilidad –): queda Derrotada y se retira del campo.`);}};

// 4111: cuando un personaje del Galactic Legend Hiere a una Unidad, se retira la ficha de control del cadre de cada objetivo disputado por la Unidad Herida
// si el cadre tiene menos personajes disputándolo que el Legend.
function legendWoundControl(g,owner,unitId){
  if(!g.le||owner!==0||g.active!==1||g.current!==g.le.legend.id)return;
  for(const o of g.objectives||[]){if(o.active===false||o.control!==0)continue;const c=contesting(g,o);
    const mine=Object.values(g.chars).filter(x=>x.owner===0&&x.unit===unitId&&!x.defeated&&Geo.gap(x,{x:o.x,y:o.y,r:o.r||0})<=Geo.rangeMM(2)+1e-9).length; // la Unidad ya está Herida (no cuenta en contesting): se suma
    if(!mine)continue;
    if(c[0].filter(x=>x.unit!==unitId).length+mine<c[1].length){o.control=null;announce(g,`El Galactic Legend Hirió a una Unidad: se retira el control del cadre del objetivo ${o.id}.`);}}
}
// 4112: construcción de un cadre (info[nombre]={role,points,eras,unique}); names=[Sec,Apoyo,Sec,Apoyo]; limit = SP combinados de la misión (16/17)
export function validateCadre(names,info,era,limit,banned){
  const e=[];if(!Array.isArray(names)||names.length!==4)return['Un cadre se compone de 2 Unidades Secundarias y 2 de Apoyo.'];
  const want=['Secondary','Supporting','Secondary','Supporting'];
  names.forEach((n,k)=>{const i=info[n];if(!i){e.push('Unidad desconocida: '+n);return;}const r=i.role==='Support'?'Supporting':i.role;if(r!==want[k])e.push(`${n} no es ${want[k]==='Secondary'?'Secundaria':'de Apoyo'}.`);
    if(i.eras&&era&&!i.eras.includes(era))e.push(`${n} no pertenece a la época ${era}.`);});
  if(!era)e.push('Elige una época para el cadre.');
  const u=names.map(n=>(info[n]&&info[n].unique)||n);if(new Set(u).size!==4)e.push('No puede haber dos Unidades con el mismo nombre único.');
  if((banned||[]).length&&u.some(x=>banned.includes(x)))e.push('El cadre comparte un nombre único con el Galactic Legend o sus Minions.');
  const sp=names.reduce((a,n)=>a+((info[n]&&info[n].points)||0),0);if(sp>limit)e.push(`El cadre suma ${sp} SP (máximo ${limit}).`);
  return e;}

// Anakin: «Impatient and Unorthodox»: +1 Anger cuando una Unidad queda Herida o Derrotada; al inicio del Turno del Legend con 4+ Anger se voltea su carta de Unidad.
export function angerOnWound(g){const LU=g.players[1]&&g.players[1].units&&g.le&&g.players[1].units[g.le.legend.id];
  if(LU&&g.le.legend.id==='anakin'&&LU.side!=='tempted'&&!LU.defeated){LU.anger=(LU.anger||0)+1;}}
const SELF1={rel:'allied',scope:'self',all:false,range:null,los:false,unit:false,char:true,this_unit:true,raw:'a character in this Unit'};
const AB_UNDER={id:'le:under',name:'You Underestimate My Power',kind:'A',force:2,status:'auto',text:'Choose one character in this Unit. The chosen character Dashes and then may Advance. Then that character may make a 5 dice melee attack.',impl:{type:'active_ops',action:false,ops:[{op:'choose',what:SELF1},{op:'dash_attack_free',dice:5,melee:true,adv:true}]}};
export const ANAKIN_ABIL={
 general:[AB_UNDER,
  {id:'le:hero',name:'Hero of the Republic',kind:'P',force:0,status:'auto',text:'Allied Minion characters within G4 have Protection.',impl:{type:'aura_keywords',keywords:['Protection'],range:4,minion:true,tags:[]}},
  {id:'le:fun',name:'This Is Where the Fun Begins',kind:'A',force:1,status:'auto',text:'One character in this Unit may Jump. Then that character may gain Strained. If it does, choose an enemy character Engaged with it. The chosen character gains Strained.',impl:{type:'active_ops',action:false,ops:[{op:'move',one:true,move:'jump'},{op:'mode',options:[{label:'Gana Strained y un enemigo Enzarzado también',ops:[{op:'self_status',statuses:['STRAIN']},{op:'choose_engaged_foe',any_unit:true},{op:'foe_status',status:'STRAIN'}]},{label:'No ganar Strained',ops:[]}]}]}}],
 tempted:[
  {id:'le:grasp',name:'Force Grasp',kind:'A',force:2,status:'auto',text:'Choose a character in this Unit and an enemy character within G5 of it. Pull the chosen enemy G3 toward the chosen allied character. Roll 5 Attack Dice. The chosen Unit suffers 1 damage for each Crit and Strike result. Finally if it did not suffer damage, this Unit gains an Anger token.',impl:{type:'active_ops',action:false,ops:[{op:'choose_own'},{op:'choose',what:{rel:'enemy',scope:'self',all:false,range:5,los:false,unit:false,char:true,raw:'an enemy character within G5'}},{op:'push',n:3,dir:'toward'},{op:'roll_damage',dice:5,count:['CRIT','HIT'],anger_if_none:true}]}},
  AB_UNDER,
  {id:'le:fjump',name:'Force Jump',kind:'A',force:1,status:'auto',text:'One character in this Unit may Jump.',impl:{type:'active_ops',action:false,ops:[{op:'move',one:true,move:'jump'}]}}]};
export function setAnakinAbilities(LU){LU.abilityImpl=(ANAKIN_ABIL[LU.side==='tempted'?'tempted':'general']||[]).map(x=>({...x}));}
function flipAnakin(g,LU){LU.side='tempted';setAnakinAbilities(LU);LU.name='Anakin Skywalker, Tempted by the Dark Side';g.le.legend.side='tempted';announce(g,`Anakin tiene ${LU.anger} Anger: se voltea su carta de Unidad (Tempted by the Dark Side).`);}
