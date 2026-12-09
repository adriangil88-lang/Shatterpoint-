import {R,fin,act,D,mk,legalActions,apply,newGame,startGame,OBJ} from './rt.mjs';
const mkko=(aggr,seed=5)=>startGame(newGame({seed,mode:'keyops',aggressor:aggr,players:[{units:[mk('Nossor Ri',[{x:300,y:300}])],force:3},{units:[mk('B1 Battle Droids',[{x:700,y:700}])],force:3}],objectives:OBJ(),objectiveSets:[['c']],terrain:[]}));
const fill=g=>{g.meter.dom[0]=[1,2,3,4,5,6,7,8];g.meter.dom[1]=[-1,-2,-3,-4,-5,-6,-7,-8];};
const playTurn=g=>{const t=g.turn;let n=0;while(g.turn===t&&!g.winner&&n++<60){const la=legalActions(g);if(!la.length)break;const a=la.find(x=>x.type==='REVEAL')||la.find(x=>x.type==='ACTIVATE')||la.find(x=>x.type==='PICK_UNIT')||la.find(x=>x.type==='END_ACTIVATION')||la.find(x=>/SKIP|NO|PASS|MOM/.test(x.type))||la[0];apply(g,a);}};
// 2082/2085: roles elegidos o asignados; el Aggressor despliega primero y juega primero
{for(const ag of [0,1]){const g=mkko(ag);R(2082,g.aggressor===ag,'rol Aggressor '+g.aggressor);
  const h=startGame(newGame({seed:5,mode:'keyops',aggressor:ag,players:[{units:[mk('Nossor Ri',[{x:0,y:0}],{positions:[]})],force:3},{units:[mk('B1 Battle Droids',[{x:0,y:0}],{positions:[]})],force:3}],objectives:OBJ(),objectiveSets:[['c']],terrain:[]}));
  R(2085,h.deploy===true&&h.active===ag,'despliega primero el Aggressor: deploy='+h.deploy+' active='+h.active+' phase='+h.phase);}}
// 2134: al final del Turno del Sentinel con todas las casillas llenas → ficha de Struggle al centro (sin ganar)
{const g=mkko(0);playTurn(g);fill(g);g.meter.struggle=false;playTurn(g);R(2134,g.meter.struggle===true&&g.winner==null&&g.active===0,'Struggle al centro: '+g.meter.struggle+' winner='+g.winner);}
// 2141/2142/2143/2072: al final de un Turno del Aggressor con todo lleno y sin haber ganado → gana el Sentinel por Countdown
{const g=mkko(0);fill(g);playTurn(g);R(2141,g.winner===1,'gana el Sentinel: '+g.winner);R(2071,g.winner===1,'');R(2142,g.winner===1,'');R(2143,g.winner===1&&g.phase==='over','');R(2072,g.winner===1,'');}
// 2113/2099: fin de turno cede el turno al oponente
{const g=mkko(0);const a0=g.active;playTurn(g);R(2113,g.active===1-a0&&g.turn===1,'turno del oponente');}
// 2120: al quedar Herida una Unidad el rival puede añadir o retirar Momentum de cualquier lado
{const {applyDamage}=await import('../ui/engine/effects.js');const {koLegalSides,koMode}=await import('../ui/engine/meter.js');const g=mkko(0);g.meter.dom[0]=[8];g.meter.dom[1]=[-8];applyDamage(g,1,'B1 Battle Droids',99);
 R(2120,(g.momQueue||[]).includes(0),'el rival (Aggressor 0) encola decisión de Momentum');
 const modeA=koMode(g,0,'gain');const sides=koLegalSides(g,0,modeA);R(2120,sides.length===2||modeA==='remove','puede elegir cualquier lado ('+modeA+': '+sides+')');}
// 2097/2099: carta de Unidad Derrotada se retira al revelarla y se revela otra; la Unidad de la carta revelada se activa
{const g=startGame(newGame({seed:5,mode:'keyops',aggressor:0,players:[{units:[mk('Nossor Ri',[{x:300,y:300}]),mk('B1 Battle Droids',[{x:350,y:300}])],force:3},{units:[mk('General Obi-Wan Kenobi',[{x:700,y:700}])],force:3}],objectives:OBJ(),objectiveSets:[['c']],terrain:[]}));
 const P=g.players[0];P.units['B1 Battle Droids'].defeated=true;P.deck=[{kind:'unit',unit:'B1 Battle Droids'},{kind:'unit',unit:'Nossor Ri'},{kind:'shatterpoint'}];act(g,'REVEAL');
 R(2097,P.removed.some(c=>c.unit==='B1 Battle Droids')&&g.pending.type==='REVEALED_UNIT'&&g.pending.unit==='Nossor Ri','retira y revela otra');act(g,'ACTIVATE');R(2099,g.pending.type==='ACTIVATION'&&g.pending.unit==='Nossor Ri','activa la Unidad de la carta revelada: '+g.pending.unit);}
fin('ko');
