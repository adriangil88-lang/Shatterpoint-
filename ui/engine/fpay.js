// 396 (Jyn Erso, «The Time to Fight Is Now»): cuando una Unidad aliada Rebel Alliance fuera a gastar Fuerza para usar una capacidad,
// si no tienes suficiente Fuerza lista, puede gastar 1 Momentum en su lugar. Punto central para todas las capacidades reactivas.
import {koQueue,koCanSpend} from './meter.js';
export function momOk(g,P,U){const p=g.players.indexOf(P);if(!g.meter||!g.meter.ko||!koCanSpend(g,p))return false;
  if(U&&(U.advs||[]).includes('Reckless'))return true; // Ventaja «Reckless» (DOC18): puede añadir un Momentum en lugar de gastar la Fuerza
  if(!U||!(U.tags||[]).includes('Rebel Alliance'))return false;
  return g.players[p]&&Object.values(g.players[p].units).some(J=>!J.defeated&&(J.abilityImpl||[]).some(a=>a.status==='auto'&&a.impl&&a.impl.type==='momentum_pay_heal'));}
export const fok=(g,P,U,c)=>P.force.cur>=c||(c>0&&momOk(g,P,U));
export function fpay(g,P,U,c){const p=g.players.indexOf(P);
  if(P.force.cur>=c){P.force.cur-=c;
    // «Reckless»: con Fuerza suficiente la decisión es del jugador (ventana ADV_ASK): puede recuperar la Fuerza y añadir un Momentum en su lugar
    if(c>0&&(U.advs||[]).includes('Reckless')&&g.meter&&g.meter.ko&&koCanSpend(g,p))(g.advQ=g.advQ||[]).push({kind:'reckless',player:p,holder:U.id,unit:U.id,cost:c});
    return;}
  koQueue(g,p,'spend');g.log.push({t:'announce',text:(U.advs||[]).includes('Reckless')&&!(U.tags||[]).includes('Rebel Alliance')?`${U.name} («Reckless»): añade un Momentum al Struggle Tracker en lugar de gastar ${c} de Fuerza.`:`${U.name}: no hay Fuerza suficiente y se gasta 1 Momentum en su lugar («The Time to Fight Is Now»).`});}
