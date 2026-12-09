// Fichas de Resguardo (reglamento p.37 / hoja p.40): cada ficha otorga Cobertura [1] a los personajes de la Unidad (apilable: [n]).
// Una Unidad Enzarzada no puede recibir ni tener fichas, salvo efectos (coverWhileEngaged: Obi-Wan «Conocimiento y defensa», Baylan «Destruir para crear»).
// El icono de arco con triángulo de las cartas ES el Resguardo (hoja de referencia p.40); no existe ficha de «Concentración».
import * as Geo from './geometry.js';
import {coverWhileEngaged} from './effects.js';
const announce=(g,t)=>g.log.push({t:'announce',text:t});
const chars=g=>Object.values(g.chars||{});
export const unitEngaged=(g,owner,unitId)=>chars(g).some(c=>c.owner===owner&&c.unit===unitId&&!c.defeated&&
  chars(g).some(o=>o.owner!==owner&&!o.defeated&&!g.players[o.owner].units[o.unit].wounded&&Geo.engagedWith(c,o,g.terrain||[])));
export const canGainCover=(g,owner,unitId)=>{const U=g.players[owner].units[unitId];return !!U&&!U.defeated&&(!unitEngaged(g,owner,unitId)||coverWhileEngaged(g,owner,unitId));};
// Devuelve true si la Unidad recibió la ficha.
export function gainCover(g,owner,unitId,n=1,who){
  const U=g.players[owner].units[unitId];if(!U||U.defeated)return false;
  if(!canGainCover(g,owner,unitId)){announce(g,`${U.name}${who?` («${who}»)`:''}: está Enzarzada y no puede recibir Resguardo.`);return false;}
  U.cover=(U.cover||0)+n;announce(g,`${U.name}${who?` («${who}»)`:''} gana ${n>1?n+' fichas de Resguardo':'una ficha de Resguardo'} (total ${U.cover}).`);return true;}
// Retira todas las fichas; devuelve cuántas tenía.
export function loseAllCover(g,owner,unitId,why){
  const U=g.players[owner].units[unitId];const n=(U&&U.cover)||0;if(!n)return 0;U.cover=0;
  announce(g,`${U.name} retira ${n>1?n+' fichas de Resguardo':'su ficha de Resguardo'}${why?` (${why})`:''}.`);return n;}
