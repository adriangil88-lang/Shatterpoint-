import {mkg,R,fin,act,D,mk,legalActions,apply,newGame,startGame,OBJ} from './rt.mjs';
import {newMeterKO,addMomentum,removeMomentum,moveConf,endOfTurnMeter,newMeter} from '../ui/engine/meter.js';
import {determineControl} from '../ui/engine/objectives.js';
// 376: nuevo Momentum en la siguiente casilla libre más lejana del centro
{const m=newMeterKO();addMomentum(m,0,[]);addMomentum(m,0,[]);R(376,m.dom[0].join()==='8,7','8 y 7: '+m.dom[0]);
 addMomentum(m,1,[]);R(376,m.dom[1].join()==='-8','lado 1 negativo');
 // 381: gastar retira (el más cercano al centro)
 removeMomentum(m,0,[]);R(381,m.dom[0].join()==='8','retira el último añadido: '+m.dom[0]);}
// 358/366: la ficha Struggle (Confrontación) al entrar en casilla con Momentum propio → gana
{const m=newMeter();m.dom[0]=[8,3];const r=moveConf(m,0,5,[]);R(358,r&&r.win===0,'gana al entrar en su Momentum');R(366,m.conf===2,'se detiene antes de entrar: conf='+m.conf);

 // y gana si el jugador coloca Momentum donde está la ficha (addDominance)
 }
{const m=newMeter();m.conf=8;m.dom[0]=[];const m3={...m};const {addDominance}=await import('../ui/engine/meter.js');const r=addDominance(m,0,[]);R(358,r&&r.win===0,'Momentum colocado en la casilla de la ficha → gana');}
// 414: el jugador activo mueve la ficha 1 casilla por objetivo Activo controlado
{const m=newMeter();endOfTurnMeter(m,0,2,false,[]);R(414,m.conf===2,'2 objetivos → 2 casillas: '+m.conf);const m2=newMeter();endOfTurnMeter(m2,1,3,false,[]);R(414,m2.conf===-3,'jugador 1 hacia su lado');}
// 346: control reemplaza ficha del rival
{const g=mkg({a:[['Nossor Ri',[{x:450,y:450}]]],b:[['B1 Battle Droids',[{x:700,y:700}]]]});g.objectives[0].control=1;determineControl(g,[]);R(346,g.objectives[0].control===0,'Control pasa al jugador 0: '+g.objectives[0].control);}
// 378 (KO): Unidad Herida → el rival gana Momentum
{const g=startGame(newGame({seed:5,mode:'keyops',aggressor:0,players:[{units:[mk('Nossor Ri',[{x:300,y:300}])],force:3},{units:[mk('B1 Battle Droids',[{x:700,y:700}])],force:3}],objectives:OBJ(),objectiveSets:[['c']],terrain:[]}));
 const {applyDamage}=await import('../ui/engine/effects.js');const d0=g.meter.dom[0].length+g.meter.dom[1].length;
 applyDamage(g,0,'Nossor Ri',99);R(378,g.players[0].units['Nossor Ri'].wounded&&(g.momQueue||[]).includes(1),'Herida → el oponente (1) encola ganar Momentum: '+JSON.stringify(g.momQueue));}
{const g=startGame(newGame({seed:5,players:[{units:[mk('Nossor Ri',[{x:300,y:300}])],force:3},{units:[mk('B1 Battle Droids',[{x:700,y:700}])],force:3}],objectives:OBJ(),objectiveSets:[['c']],terrain:[]}));
 const {applyDamage}=await import('../ui/engine/effects.js');const n0=g.meter.dom[1].length;applyDamage(g,0,'Nossor Ri',99);R(378,g.meter.dom[1].length===n0+1,'clásico: el rival gana 1 Predominio');}
fin('meter');
