// Coste adicional de capacidades [ACTIVE]/[REACTIVE] por fichas de Herida y Lesión (+1 cada una). 308: las Unidades Mandalorianas aliadas no lo aumentan.
export const xc=U=>U.exemptWoundCost||U.legendUnit?0:(U.wounded?1:0)+(U.injuries||0);
// Innatas (I/U/T) no tienen coste de Fuerza: sólo las Activas (A) y Reactivas (R) pagan el extra por Herida/Lesión (SWP01 «Becoming Wounded»)
export const xcA=(ab,U)=>(ab&&ab.kind&&!'AR'.includes(ab.kind))?0:xc(U);
export function refreshExempt(g){for(const P of g.players){const on=Object.values(P.units).some(h=>!h.defeated&&(h.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='no_wound_cost'));
  for(const U of Object.values(P.units))U.exemptWoundCost=!!(on&&(U.tags||[]).includes('Mandalorian'));}}

// 24 (Shin Hati, «Impatience»): al gastar 1+ Fuerza en una capacidad, puede retirar una o más fichas de Resguardo de la Unidad (icono de arco, hoja p.40);
// reduce el coste en 1 de Fuerza por ficha retirada. coverDisc = máximo descuento posible (la elección concreta es del jugador).
export const coverDisc=(U,cost)=>cost>=1&&(U.cover||0)>0&&(U.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&(ab.impl.type==='multi'?ab.impl.parts:[ab.impl]).some(x=>x.type==='cover_discount'))?Math.min(U.cover,cost):0;
export const strainDisc=coverDisc;
