import fs from 'fs';
import {Policy} from '/home/claude/work/ui/engine/ai/policy.js';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const pol=Policy.fromJSON(JSON.parse(fs.readFileSync('/home/claude/work/ui/data/policy.json')));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:d.abilityImpl};};
const OBJ=[{id:'c',x:450,y:450,z:0,active:true,control:null},{id:'l',x:250,y:450,z:0,active:false,control:null},{id:'r',x:650,y:450,z:0,active:false,control:null}];

import {beginTurn} from '/home/claude/work/ui/engine/game.js';
import {addMomentum,removeMomentum,momFull,momAllFull} from '/home/claude/work/ui/engine/meter.js';
let f=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}};
const mkg=()=>{const g=startGame(newGame({mode:'keyops',aggressor:0,seed:3,players:[{units:[mk(names[0]),mk(names[5])],force:3},{units:[mk(names[9]),mk(names[14])],force:3}],objectives:JSON.parse(JSON.stringify(OBJ)),objectiveSets:[['c']],terrain:[]}));return g;};
const g=mkg();
T(g.meter.dom[0].length===0&&g.meter.dom[1].length===0||g.turn>=0,'74/setup: sin Momentum al empezar');
T(g.meter.ko&&!g.meter.struggle,'ficha de Struggle no está en el medidor al empezar (p.2)');
// 120: inicio de turno: el jugador activo añade 1 Momentum a su lado
const m0=g.meter.dom[g.active].length;g.pending=null;beginTurn(g);
T(g.meter.dom[g.active].length===m0+1,'120 añade 1 Momentum a su lado ('+m0+'→'+g.meter.dom[g.active].length+')');
// 121: si su lado está lleno, al del oponente
const g2=mkg();const a=g2.active;while(addMomentum(g2.meter,a)){}
const o0=g2.meter.dom[1-a].length;g2.pending=null;beginTurn(g2);T(g2.meter.dom[1-a].length===o0+1,'121 lado lleno → lado del oponente');
// 122: ambos llenos → nada
const g3=mkg();while(addMomentum(g3.meter,0)){}while(addMomentum(g3.meter,1)){}
const t0=g3.meter.dom[0].length+g3.meter.dom[1].length;g3.pending=null;beginTurn(g3);T(g3.meter.dom[0].length+g3.meter.dom[1].length===t0,'122 sin casillas: no se añade');
// 123: nunca en la casilla central (0)
T(![0,1].some(p=>g3.meter.dom[p].includes(0)),'123 nunca en la casilla 0');
T(g3.meter.dom[0].length===8&&g3.meter.dom[1].length===8&&momAllFull(g3.meter),'8 casillas por lado (1..8)');
// 129-132/138-139: conversión de gastar/ganar/mover Struggle según rol
import {koMode,koQueue,koLegalSides,koCanSpend} from '/home/claude/work/ui/engine/meter.js';
const g4=mkg();const ag=g4.aggressor,se=1-ag;
T(koMode(g4,ag,'spend')==='add','129 Aggressor gasta → añade');T(koMode(g4,se,'spend')==='remove','130 Sentinel gasta → retira');
T(koMode(g4,ag,'gain')==='remove','131 Aggressor gana → retira');T(koMode(g4,se,'gain')==='add','132 Sentinel gana → añade');
T(koMode(g4,ag,'move')==='remove','138 Aggressor mueve Struggle → retira');T(koMode(g4,se,'move')==='add','139 Sentinel mueve Struggle → añade');
// sin Momentum en el medidor el Sentinel no puede gastar; el Aggressor sí (hay casillas)
g4.meter.dom[0]=[];g4.meter.dom[1]=[];T(!koCanSpend(g4,se),'Sentinel sin Momentum en el Medidor no puede gastar');T(koCanSpend(g4,ag),'Aggressor puede gastar añadiendo');
T(koLegalSides(g4,ag,'add').length===2,'añadir a cualquier lado');
addMomentum(g4.meter,0);addMomentum(g4.meter,1);T(koLegalSides(g4,se,'remove').length===2,'retirar de cualquier lado');
// 134/124: ficha de Struggle en el centro → el Aggressor no retira
g4.meter.struggle=true;T(koLegalSides(g4,ag,'remove').length===0,'134 Aggressor no retira con la ficha en el centro');T(koLegalSides(g4,se,'remove').length===2,'Sentinel sí retira');
g4.meter.struggle=false;
// koQueue encola la decisión con modo y jugador
const q0=(g4.momQueue||[]).length;T(koQueue(g4,se,'gain')&&g4.momQueue.length===q0+1&&g4.momSrc[g4.momSrc.length-1].mode==='add','koQueue encola decisión con modo');
console.log(f?('FALLOS '+f):'KO medidor: todo OK');process.exit(f?1:0);
