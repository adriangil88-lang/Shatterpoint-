// ORÁCULO 142 (independiente): RESERVAS DE FUERZA AL PRINCIPIO DE LA PARTIDA (715) y FICHAS DE OBJETIVO (303-304).
// Modelo desde el TEXTO: (715-717) al principio de la partida cada jugador crea su reserva de Fuerza con tantas fichas como la suma de las Afinidades con la Fuerza de las unidades de su equipo, todas preparadas (boca arriba); los dos jugadores la crean de forma independiente y a la vez, antes de jugar nada (turno 0, sin cartas reveladas).
// (303-304) las fichas de Objetivo tienen dos caras (activa/inactiva), empiezan la partida con la cara INACTIVA visible y sólo las activan las cartas de Confrontación (u otros efectos): al crear un Set de Misión todas las fichas salen inactivas; al preparar la partida las activas son exactamente las que nombra la carta de la primera Confrontación; el resto sigue inactiva y sin control (control null).
// A) 300 equipos aleatorios (1-5 unidades reales, Afinidad = squad.force) por jugador, sin Fuerza explícita: reserva = suma y Fuerza actual = reserva para ambos, y no depende del otro jugador (se intercambian los equipos: mismos números).
// B) para los 5 Sets: missionObjectives → todas inactivas y sin control; newGame con el Set (200 semillas) → activas = mapa 0 de la carta I; las demás inactivas sin control; ficha con dos caras (booleano active).
import {newGame,mk,D} from './rt.mjs';
import {MISSIONS as M,missionObjectives} from '../ui/engine/missions.js';
const V=[],cnt={A:0,swap:0,B:0,sets:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20601229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const names=Object.keys(D).filter(n=>D[n]&&D[n].stances&&D[n].stamina&&D[n].squad!==undefined);
if(names.length<20)throw new Error('pool vacío');
const team=()=>Array.from({length:1+Math.floor(rnd()*5)},()=>pick(names));
const forcePts=n=>(D[n].squad&&+D[n].squad.force)||0;
const mkTeam=(t)=>({units:t.map((n,i)=>({...mk(n,[{x:60+i*40,y:60}]),forcePts:forcePts(n),id:n+'#'+i})),force:0});
for(let i=0;i<300;i++){
 const ta=team(),tb=team();
 const g=newGame({seed:i+5,players:[mkTeam(ta),mkTeam(tb)],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']],terrain:[]});
 cnt.A++;
 const ea=ta.reduce((t,n)=>t+forcePts(n),0),eb=tb.reduce((t,n)=>t+forcePts(n),0);
 for(const [p,e] of [[0,ea],[1,eb]]){const f=g.players[p].force;if(f.max!==e)bad('716 la reserva = suma de Afinidades del equipo',{p,max:f.max,e});if(f.cur!==e)bad('717 todas las fichas empiezan preparadas',{p,cur:f.cur,e});}
 const g2=newGame({seed:i+5,players:[mkTeam(tb),mkTeam(ta)],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']],terrain:[]});cnt.swap++;
 if(g2.players[0].force.max!==eb||g2.players[1].force.max!==ea)bad('715 cada jugador crea su reserva con independencia del otro',{});
}
for(const id of Object.keys(M)){cnt.sets++;
 const mo=missionObjectives(M[id]);
 for(const o of mo){if(o.active!==false||o.control!==null)bad('304 al crear el Set las fichas empiezan inactivas y sin control',{id,o});}
 for(let sd=1;sd<=200;sd++){
  const g=newGame({seed:sd*11+1,players:[{units:[mk('General Obi-Wan Kenobi',[{x:60,y:60}])],force:3},{units:[mk('B1 Battle Droids',[{x:840,y:840}])],force:3}],mission:id,objectiveSets:[['x']],terrain:[]});cnt.B++;
  const mp=g.mission.deck[0].maps[0];
  for(const o of g.objectives){if(typeof o.active!=='boolean')bad('303 la ficha tiene dos caras (activa/inactiva)',{id,o});
   const debe=mp.active.includes(o.id);if(o.active!==debe)bad('304 sólo la carta de Confrontación activa fichas (inactiva por defecto)',{id,o:o.id,active:o.active,debe});
   if(o.control!==null)bad('304 sin control al inicio',{id,o:o.id});}
 }}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Afinidad = D[unidad].squad.force; no se prueban las reglas especiales de misión sobre fichas (305), ni las activaciones de fichas en confrontaciones posteriores (oráculos 90/114/119).','El modelo de dos caras es el booleano active; la cara física no se mide.']}));
