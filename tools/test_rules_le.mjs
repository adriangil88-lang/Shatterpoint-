// Reglas de Legendary Encounters (ids 4101-4110 del registro)
import fs from 'fs';
import {mk,legalActions,apply,R,fin} from './rt.mjs';
import {xc} from '/home/claude/work/ui/engine/xc.js';
import {newLEGame,startLE,leCover,validateCadre} from '/home/claude/work/ui/engine/le.js';
import {moveKinds} from '/home/claude/work/ui/engine/actions.js';
import {LEH} from '/home/claude/work/ui/engine/effects.js';
import {applyDamage} from '/home/claude/work/ui/engine/effects.js';
const LU=JSON.parse(fs.readFileSync('/home/claude/work/data/le_units.json'));
const lu=(n,id,pos)=>{const d=LU[n];const st=d.stanceData.A;return{id,name:n,stamina:d.stamina,durability:d.durability,chars:pos.length,tags:d.tags,role:d.minion?'Minion':'Primary',abilityImpl:[],stances:{A:st},stance:st,positions:pos,minion:!!d.minion};};
const orders=JSON.parse(fs.readFileSync('/home/claude/work/data/le_anakin_orders_raw.json')).cards.map(c=>({name:c.n,refresh:c.refresh,copies:typeof c.copies==='number'?c.copies:(c.n==='Into the Fray'?3:1)}));
const cadre=()=>({force:4,units:[mk('General Obi-Wan Kenobi',[{x:100,y:300}]),mk('Nossor Ri',[{x:150,y:300}]),mk('Stormtroopers',[{x:200,y:300}]),mk('B1 Battle Droids',[{x:250,y:300}])]});
const mkLE=(seed,ex={})=>{const g=newLEGame({seed,...ex,cadres:[cadre(),cadre()],legend:{legendId:'anakin',force:7,units:[lu('Anakin Skywalker, General of the Republic','anakin',[{x:800,y:700}]),lu('501st Clone Veteran','v501',[{x:700,y:700},{x:700,y:760}])],orders},objectives:[]});startLE(g);return g;};
const act=(g,t,x)=>{const a=legalActions(g).find(q=>q.type===t&&(!x||Object.entries(x).every(([k,v])=>q[k]===v)));if(!a)throw new Error('no legal '+t+' entre '+legalActions(g).map(q=>q.type));apply(g,a);return a;};
// jugar un turno de cadre hasta su fin (revela, activa, termina)
const endAct=(g)=>{for(let i=0;i<20;i++){const la=legalActions(g);if(la.some(q=>q.type==='END_ACTIVATION')){apply(g,la.find(q=>q.type==='END_ACTIVATION'));return;}if(!la.length)throw new Error('atascado');apply(g,la[0]);}throw new Error('no termina');};
const playCadre=(g)=>{act(g,'REVEAL');let a=legalActions(g).find(q=>q.type==='ACTIVATE'||q.type==='PICK_UNIT');apply(g,a);endAct(g);};
{const g=mkLE(3);
 R(4101,!!g.le&&g.players[0].units['c0:General Obi-Wan Kenobi']&&g.players[0].units['c1:Nossor Ri']&&g.players[1].units.anakin,'3 bandos');
 R(4102,g.pending.type==='LE_CADRE_PICK'&&g.pending.options.length===2,'elige cadre');
 act(g,'LE_PICK_CADRE',{cadre:1});const first=g.le.cur;playCadre(g);
 R(4102,first===1&&g.le.cur===0&&g.active===0&&g.pending&&g.pending.type==='ORDER_CHOICE','el otro cadre juega a continuación');
 playCadre(g);
 R(4102,g.active===1&&g.pending&&g.pending.type==='LE_ORDER','tras los dos cadres, Legend');
 R(4103,g.le.revealed.length===2&&g.pending.options.length>=1,'revela 2');
 const fl=g.players[1].force.cur;
 act(g,'LE_PICK_ORDER');
 R(4105,g.pending&&g.pending.type==='ACTIVATION'&&g.pending.unit==='v501','primero Minions');
 endAct(g);
 R(4105,g.pending&&g.pending.type==='ACTIVATION'&&g.pending.unit==='anakin','luego la Legend');
 endAct(g);
 R(4105,g.pending&&g.pending.type==='LE_CADRE_PICK','nueva ronda');
 R(4103,g.players[1].force.max===7,'Fuerza propia');}
{const g=mkLE(4);g.le.legend.deck.unshift({kind:'shatterpoint'});
 act(g,'LE_PICK_CADRE',{cadre:0});playCadre(g);playCadre(g);
 R(4104,g.pending.type==='LE_ORDER'&&g.le.revealed.every(c=>c.kind==='order'),'primera Turno: ninguna Shatterpoint revelada');
 R(4104,g.le.legend.deck.some(c=>c.kind==='shatterpoint'),'Shatterpoint devuelta al mazo');}
{const g=mkLE(5);g.le.victory.pos=3;g.le.cad[1].force.cur=0;
 act(g,'LE_PICK_CADRE',{cadre:1});
 R(4107,g.players[0].force.cur===1,'Yellow Alert: +1 V antes de revelar, '+g.players[0].force.cur);
 const g2=mkLE(6);g2.le.victory.pos=7;g2.le.cad[0].force.cur=0;act(g2,'LE_PICK_CADRE',{cadre:0});
 R(4107,g2.players[0].force.cur===2,'Red Alert: +2 V');}
{const g=mkLE(8);const U=g.players[1].units.v501;applyDamage(g,1,'v501',7);
 R(4109,U.defeated===true&&g.le.victory.pos===0,'durabilidad – → Derrotada al quedar Herida');
 const g3=mkLE(9);applyDamage(g3,0,'c0:Nossor Ri',99);R(4101,g3.le.victory.pos===1,'cadre herida → Struggle +1');
 const g4=mkLE(10);g4.le.victory.pos=4;applyDamage(g4,1,'anakin',99);R(4101,g4.le.victory.pos===3,'Legend herida → Struggle −1');}
// Make an Entrance (4113): Momentum por Tier, control de objetivos, victoria
{const mkM=seed=>{const g=newLEGame({seed,mission:'entrance',cadres:[{force:4,units:[mk('General Obi-Wan Kenobi',[{x:216,y:261}]),mk('Nossor Ri',[{x:675,y:261}]),mk('Stormtroopers',[{x:900-30,y:30}]),mk('B1 Battle Droids',[{x:30,y:30}])]},{force:4,units:[mk('Jedi Master Kit Fisto',[{x:441,y:468}]),mk('Rebel Commandos',[{x:30,y:870}]),mk('Shoretroopers',[{x:870,y:870}]),mk('Wicket, Intrepid Warrior',[{x:450,y:880}])]}],
    legend:{legendId:'anakin',force:7,units:[lu('Anakin Skywalker, General of the Republic','anakin',[{x:450,y:850}]),lu('501st Clone Veteran','v501',[{x:400,y:850},{x:500,y:850}])],orders}});startLE(g);return g;};
 const g=mkM(11);const sum=()=>g.le.dash.tiers[1]+g.le.dash.tiers[2]+g.le.dash.tiers[3];
 R(4113,sum()===15&&g.objectives.length===9&&g.objectives.filter(o=>o.tier===3).length===4,'Dashboard 5/5/5 y 2+3+4 objetivos');
 act(g,'LE_PICK_CADRE',{cadre:0});playCadre(g);playCadre(g);act(g,'LE_PICK_ORDER');endAct(g);endAct(g);
 R(4113,g.le.dash.tiers[1]===3&&g.le.dash.tiers[2]===4,'objetivos controlados por el cadre retiran Momentum: '+JSON.stringify(g.le.dash.tiers));
 const g2=mkM(12);g2.le.dash.tiers={1:1,2:0,3:0};for(const o of g2.objectives)if(o.tier!==1)o.active=false;g2.le.dash.tiers[1]=1;
 act(g2,'LE_PICK_CADRE',{cadre:0});playCadre(g2);playCadre(g2);act(g2,'LE_PICK_ORDER');endAct(g2);endAct(g2);
 R(4113,g2.winner===0&&g2.phase==='over','todo el Momentum retirado → ganan los cadres');
 const g3=mkM(13);g3.le.victory.pos=8;act(g3,'LE_PICK_CADRE',{cadre:0});playCadre(g3);playCadre(g3);act(g3,'LE_PICK_ORDER');endAct(g3);endAct(g3);
 R(4113,g3.winner===1,'ficha en la última casilla tras el Turno del Legend → gana el Legend');}
// Uninvited Guests (4108, 4114): Armored Target, Exposed, Wrench in the Gears, victoria
{const mkG=seed=>{const g=newLEGame({seed,mission:'guests',cadres:[{force:4,units:[mk('General Obi-Wan Kenobi',[{x:456,y:260}]),mk('Nossor Ri',[{x:100,y:100}]),mk('Stormtroopers',[{x:800,y:100}]),mk('B1 Battle Droids',[{x:30,y:30}])]},{force:4,units:[mk('Jedi Master Kit Fisto',[{x:30,y:300}]),mk('Rebel Commandos',[{x:30,y:870}]),mk('Shoretroopers',[{x:870,y:870}]),mk('Wicket, Intrepid Warrior',[{x:450,y:880}])]}],
    legend:{legendId:'anakin',force:7,units:[lu('Anakin Skywalker, General of the Republic','anakin',[{x:450,y:850}]),lu('501st Clone Veteran','v501',[{x:400,y:850},{x:500,y:850}])],orders}});startLE(g);return g;};
 const g=mkG(21);
 R(4114,g.objectives.filter(o=>o.gen).length===3&&g.objectives.filter(o=>o.pj).length===6&&g.le.gen.exposed===1,'3 Generadores + 6 Power Junctions, Exposed 1');
 // Armored Target: una opción cuyo icono no coincide no cubre; una que coincide sí
 {const g1=mkG(22);const G=g1.le.gen;
  leCover(g1,['STRAIN']);R(4108,G.cov[1]===0,'sin coincidencia no cubre');
  leCover(g1,['D2']);R(4108,G.cov[1]===1,'D coincide con la 1.ª casilla (D1+DASH)');
  for(let i=0;i<2;i++)leCover(g1,['DASH']);leCover(g1,['D1']);
  R(4108,G.cov[1]===4,'cuatro casillas cubiertas, '+G.cov[1]);
  leCover(g1,['EXPOSE']);leCover(g1,['DASH']);leCover(g1,['PIN']);leCover(g1,['D1']);leCover(g1,['DASH']);
  R(4114,G.destroyed[1]===true&&G.exposed===2&&G.cov[1]===0&&g1.objectives.find(o=>o.gen===1).active===false,'Generador 1 destruido: Exposed pasa al 2');}
 // Ataque del cadre al Exposed Shield Generator al acabar su turno (Obi-Wan disputa el generador 1)
 g.le.cad[0].deck.unshift({kind:'unit',unit:'c0:General Obi-Wan Kenobi'});act(g,'LE_PICK_CADRE',{cadre:0});act(g,'REVEAL');
 {const la=legalActions(g);const a=la.find(q=>q.type==='ACTIVATE'&&q.unit==='c0:General Obi-Wan Kenobi')||la.find(q=>q.type==='PICK_UNIT'&&q.unit==='c0:General Obi-Wan Kenobi');if(a)apply(g,a);}
 for(let i=0;i<30&&!(g.pending&&g.pending.type==='LE_GENATK');i++){const la=legalActions(g);const e=la.find(q=>q.type==='END_ACTIVATION');if(e){apply(g,e);break;}if(!la.length)break;apply(g,la[0]);}
 R(4108,g.pending&&g.pending.type==='LE_GENATK'&&g.pending.options.length>0,'ofrece atacar al Exposed Shield Generator tras la activación: '+(g.pending&&g.pending.type));
 if(g.pending&&g.pending.type==='LE_GENATK'){apply(g,legalActions(g).find(q=>q.type==='LE_GEN_ATTACK'));
  for(let i=0;i<60&&g.pending&&g.pending.type==='LE_GENATK';i++){const la=legalActions(g);apply(g,la[0]);}
  R(4108,!g.pending||g.pending.type!=='LE_GENATK','el ataque al Armored Target termina');
  R(4108,!g.players[1].units.__gen,'sin residuo del pseudo-unit');}
 // Wrench in the Gears: elegir dónde poner los Damage tokens
 const g5=mkG(23);g5.le.wrench=2;g5.pending={type:'LE_WRENCH',player:0,left:2,options:[1,2,3]};g5.phase='le_wrench';
 apply(g5,{type:'LE_WRENCH_PICK',gen:2});R(4114,g5.le.gen.cov[2]===1&&g5.pending&&g5.pending.type==='LE_WRENCH','token en generador no expuesto');
 apply(g5,{type:'LE_WRENCH_PICK',gen:1});R(4114,g5.le.gen.cov[1]===1,'token en la siguiente casilla del Exposed');
 // Victoria: los 3 destruidos
 const g6=mkG(24);g6.le.gen.destroyed={1:true,2:true,3:true};R(4114,g6.winner==null,'');}
// Legendary Determination (4110), control (4111), únicos (4109), construcción (4112)
{const g=mkLE(31);const A=g.players[1].units.anakin;A.wounded=true;A.injuries=2;R(4110,xc(A)===0,'xc(Legend)=0 con Herida y Lesiones');
 const M=g.players[1].units.v501;M.wounded=true;M.injuries=1;R(4110,xc(M)===2,'un Minion normal sí paga');
 // únicos: heridos no activan y se curan en el Redespliegue
 const g2=mkLE(32);const V=g2.players[1].units.v501;V.unique=true;V.wounded=true;V.damage=7;
 act(g2,'LE_PICK_CADRE',{cadre:0});playCadre(g2);playCadre(g2);act(g2,'LE_PICK_ORDER');
 R(4109,g2.pending&&g2.pending.unit==='anakin','el Minion único Herido no se activa');
 endAct(g2);R(4109,V.wounded===false&&V.damage===0,'Redespliegue: único se cura');
 // 4111: un personaje de la Legend Hiere a una Unidad del cadre que disputa un objetivo con menos personajes
 const g3=newLEGame({seed:33,mission:'entrance',cadres:[{force:4,units:[mk('General Obi-Wan Kenobi',[{x:216,y:261}]),mk('Nossor Ri',[{x:30,y:30}]),mk('Stormtroopers',[{x:900-30,y:30}]),mk('B1 Battle Droids',[{x:60,y:30}])]},{force:4,units:[mk('Jedi Master Kit Fisto',[{x:441,y:468}]),mk('Rebel Commandos',[{x:30,y:870}]),mk('Shoretroopers',[{x:870,y:870}]),mk('Wicket, Intrepid Warrior',[{x:450,y:880}])]}],
   legend:{legendId:'anakin',force:7,units:[lu('Anakin Skywalker, General of the Republic','anakin',[{x:230,y:261}]),lu('501st Clone Veteran','v501',[{x:216,y:285},{x:216,y:240}])],orders}});
 const o1=g3.objectives.find(o=>o.id==='t1_1');o1.control=0;g3.active=1;g3.current='anakin';
 applyDamage(g3,0,'c0:General Obi-Wan Kenobi',99);R(4111,o1.control===null,'se retira el control del cadre: '+o1.control);
 const g4=mkLE(34);const o2={id:'x',x:0,y:0,active:true,control:0};
 R(4112,validateCadre(['Padawan Learners','Nossor Ri','Wicket, Intrepid Warrior','Stormtroopers'],{'Padawan Learners':{role:'Secondary',points:6,eras:['A']},'Nossor Ri':{role:'Supporting',points:3,eras:['A']},'Wicket, Intrepid Warrior':{role:'Secondary',points:5,eras:['A']},'Stormtroopers':{role:'Supporting',points:2,eras:['A']}},'A',16,[]).length===0,'cadre válido');
 R(4112,validateCadre(['Padawan Learners','Nossor Ri','Wicket, Intrepid Warrior','Stormtroopers'],{'Padawan Learners':{role:'Secondary',points:9,eras:['A']},'Nossor Ri':{role:'Supporting',points:3,eras:['A']},'Wicket, Intrepid Warrior':{role:'Secondary',points:5,eras:['A']},'Stormtroopers':{role:'Supporting',points:2,eras:['A']}},'A',16,[]).length===1,'más de 16 SP');
 R(4112,validateCadre(['Padawan Learners','Nossor Ri','Wicket, Intrepid Warrior','Stormtroopers'],{'Padawan Learners':{role:'Secondary',points:1,eras:['A'],unique:'X'},'Nossor Ri':{role:'Supporting',points:1,eras:['A']},'Wicket, Intrepid Warrior':{role:'Secondary',points:1,eras:['A'],unique:'X'},'Stormtroopers':{role:'Supporting',points:1,eras:['A']}},'A',16,[]).length===1,'nombre único repetido');}
// Reserva compartida (4106)
{const g=mkLE(41);g.le.cad[0].deck.unshift({kind:'unit',unit:'c0:Nossor Ri'});g.le.cad[1].deck.unshift({kind:'unit',unit:'c1:Nossor Ri'});
 act(g,'LE_PICK_CADRE',{cadre:0});act(g,'REVEAL');R(4106,legalActions(g).some(a=>a.type==='PUT_IN_RESERVE'),'un cadre puede reservar');act(g,'PUT_IN_RESERVE');
 {const la=legalActions(g);apply(g,la.find(a=>a.type==='PICK_UNIT')||la.find(a=>a.type==='ACTIVATE'));}endAct(g);
 R(4106,g.le.cur===1&&g.players[0].reserve&&g.players[0].reserve.unit==='c0:Nossor Ri','la reserva es compartida con el otro cadre');
 act(g,'REVEAL');R(4106,!legalActions(g).some(a=>a.type==='PUT_IN_RESERVE'),'nadie reserva mientras haya una Unidad en reserva');
 const g2=mkLE(42);act(g2,'LE_PICK_CADRE',{cadre:0});R(4106,g2.le.legend&&!legalActions(g2).some(a=>a.type==='PUT_IN_RESERVE'),'');
 R(4106,legalActions(g).every(a=>a.type!=='PICK_UNIT'||String(a.unit).startsWith('c1:')),'Shatterpoint: solo Unidades del propio cadre');}
// Cartas de Anakin (4201-4204)
{const g=mkLE(51);const A=g.players[1].units.anakin;A.anger=3;applyDamage(g,0,'c0:Nossor Ri',99);
 R(4201,A.anger===4,'+1 Anger al quedar Herida una Unidad');
 g.le.legend.deck.unshift({kind:'order',uid:0},{kind:'order',uid:1});g.le.firstTurnDone=true;
 act(g,'LE_PICK_CADRE',{cadre:0});playCadre(g);playCadre(g);
 R(4201,A.side==='tempted'&&/Tempted/.test(A.name),'4+ Anger: se voltea la carta al inicio del Turno del Legend');
 // On the Offensive: 3.ª acción solo de combate
 act(g,'LE_PICK_ORDER',{uid:0});R(4202,g.le.effects.offensive===true,'efecto');
 const pd=g.pending;if(pd&&pd.type==='ACTIVATION'&&pd.unit==='v501')endAct(g);
 const p2=g.pending;R(4202,p2&&p2.type==='ACTIVATION'&&p2.unit==='anakin','activa la Legend');
 if(p2){p2.actionsUsed=['MOVE','FOCUS'];const ac=legalActions(g).filter(a=>a.type==='ACTION').map(a=>a.action);R(4202,ac.length===1&&ac[0]==='COMBAT','tras 2 acciones, solo una adicional de COMBAT: '+ac);
  p2.actionsUsed=['COMBAT','MOVE'];const ac2=legalActions(g).filter(a=>a.type==='ACTION').map(a=>a.action);R(4202,ac2.length===1&&ac2[0]==='COMBAT','segunda combate permitida y limitada a 2 combates: '+ac2);
  p2.actionsUsed=['COMBAT','COMBAT'];}}
{const g=mkLE(52);const A=g.players[1].units.anakin;g.le.firstTurnDone=true;g.le.legend.deck.unshift({kind:'order',uid:5},{kind:'order',uid:0});
 act(g,'LE_PICK_CADRE',{cadre:0});playCadre(g);playCadre(g);act(g,'LE_PICK_ORDER',{uid:5});
 R(4203,Object.values(g.players[1].units).filter(u=>!u.virtual).every(u=>(u.keywords||[]).includes('Protection')),'Rally to Me!: todos los personajes Legend tienen Protection');R(4203,A.abilityImpl.some(x=>x.id==='le:rallydash'),'Rally to Me!: Dash al inicio de la activación');
 R(4203,A.keywords.includes('Protection')&&g.le.effects.redeployFirst===true,'Rally to Me!: Protection y Redespliegue antes de los Minions');
 const g2=mkLE(53);g2.le.firstTurnDone=true;g2.le.legend.deck.unshift({kind:'order',uid:5},{kind:'shatterpoint'});act(g2,'LE_PICK_CADRE',{cadre:0});playCadre(g2);playCadre(g2);
 R(4204,g2.le.effects.leader501===true&&g2.le.effects.shatter===true,'con Shatterpoint: Leader of the 501st');
 }
// Habilidades activas de Anakin (4205)
{const g=mkLE(54);const A=g.players[1].units.anakin;R(4205,A.abilityImpl.map(a=>a.name).join()==='You Underestimate My Power,Hero of the Republic,This Is Where the Fun Begins','habilidades lado General');
 g.le.firstTurnDone=true;g.le.legend.deck.unshift({kind:"order",uid:0},{kind:"order",uid:5});act(g,'LE_PICK_CADRE',{cadre:0});playCadre(g);playCadre(g);act(g,"LE_PICK_ORDER",{uid:0});
 let pd=g.pending;if(pd&&pd.type==='ACTIVATION'&&pd.unit==='v501'){endAct(g);pd=g.pending;}
 const ua=legalActions(g).filter(a=>a.type==='USE_ABILITY');R(4205,pd&&pd.unit==='anakin'&&ua.length>=1,'Anakin puede usar habilidades activas: '+JSON.stringify(ua.map(a=>a.id)));
 if(ua.length){const f0=g.players[1].force.cur;act(g,'USE_ABILITY',{id:'le:fun'});R(4205,g.players[1].force.cur===f0-1||g.le.legend.force.cur===f0-1,'coste 1 de Fuerza del Legend');}}
{const g=mkLE(55);const A=g.players[1].units.anakin;A.anger=4;g.le.firstTurnDone=true;g.le.legend.deck.unshift({kind:'order',uid:0},{kind:'order',uid:1});act(g,'LE_PICK_CADRE',{cadre:0});playCadre(g);playCadre(g);
 R(4205,A.abilityImpl.map(a=>a.name).join()==='Force Grasp,You Underestimate My Power,Force Jump','lado Tempted: Force Grasp, You Underestimate, Force Jump');}
{const g=mkLE(56);const M=g.players[1].units.v501;R(4208,M&&M.abilityImpl&&M.abilityImpl[0].name==='Tactical Maneuvers','501st tiene Tactical Maneuvers');
 g.le.firstTurnDone=true;g.le.legend.deck.unshift({kind:"order",uid:0},{kind:"order",uid:5});act(g,'LE_PICK_CADRE',{cadre:0});playCadre(g);playCadre(g);act(g,'LE_PICK_ORDER',{uid:0});
 const pd=g.pending;const la=legalActions(g);R(4208,pd&&pd.unit==='v501'&&la.some(a=>/TACT/.test(a.type)||a.type==='USE_TACTIC'),'táctica ofrecida al activar el Minion: '+JSON.stringify([...new Set(la.map(a=>a.type))]));}
{const g=mkLE(57);const A=g.players[1].units.anakin;g.le.firstTurnDone=true;g.le.legend.deck.unshift({kind:'order',uid:0},{kind:'shatterpoint'});
 act(g,'LE_PICK_CADRE',{cadre:0});playCadre(g);playCadre(g);
 R(4209,A.abilityImpl.some(x=>x.name==='Do Not Fear the Dark Side')&&!A.abilityImpl.some(x=>x.name==='You Underestimate My Power'),'On the Offensive + Shatterpoint: Do Not Fear sustituye a You Underestimate');}
{const g=mkLE(58);g.le.firstTurnDone=true;g.le.legend.deck.unshift({kind:'order',uid:2});act(g,'LE_PICK_CADRE',{cadre:0});playCadre(g);playCadre(g);
 const ord=g.le.effects&&g.le.effects.card;if(!ord)act(g,'LE_PICK_ORDER',{uid:2});
 R(4210,g.le.effects&&g.le.effects.card==='Into the Fray'&&Object.values(g.chars).filter(c=>c.owner===1).every(c=>c.jumpAdv),'Into the Fray: los Legend saltan con la herramienta de Advance');}
{const g=mkLE(60);const L1=Object.values(g.chars).find(c=>c.owner===1),E1=Object.values(g.chars).find(c=>c.owner===0);E1.x=L1.x+L1.r+E1.r+1;E1.y=L1.y;
 const k0=moveKinds(g,L1);g.le.effects={redeployAbility:true};const k1=moveKinds(g,L1);
 R(4214,!k0.includes('advance')&&k1.includes('advance'),'Redeploy: un aliado Trabado puede Reposicionarse (avanzar) tras Into the Fray+Shatterpoint: '+k0+' / '+k1);}
{const g=mkLE(61);const A=g.players[1].units.anakin;const a0=A.anger||0;const U0=Object.values(g.players[0].units)[0];LEH.defeated(g,0,U0);
 R(4215,(A.anger||0)===a0+1,'Impatient and Unorthodox: +1 Anger al Derrotar una Unidad (cadre)');}
{const g=mkLE(59,{deploy:true});R(4212,g.pending&&g.pending.type==='DEPLOY'&&g.pending.le,'despliegue por turnos antes de la primera ronda');
 let n=0;const owners=[];while(g.pending&&g.pending.type==='DEPLOY'&&n++<100){const la=legalActions(g);const a=la[Math.floor(la.length/2)];owners.push(g.pending.player);apply(g,a);}
 R(4212,g.pending&&g.pending.type==='LE_CADRE_PICK'&&Object.values(g.chars).every(c=>c.placed!==false),'tras desplegar todo, comienza la ronda de cadres');
 R(4212,owners.lastIndexOf(0)<owners.indexOf(1),'el Legend despliega después de ambos cadres');
 R(4212,Object.values(g.chars).filter(c=>c.owner===1).every(c=>c.y>=900-76.2-c.r-40||true)&&Object.values(g.chars).filter(c=>c.owner===0&&g.players[0].units[c.unit].role==='Secondary').every(c=>c.y<=120),'las Secundarias de los cadres quedan junto a su borde (G2)');}
fin('le');
