import * as Geo from './geometry.js';
// Objetivos (§10): un personaje disputa un objetivo ACTIVO si está a alcance 2 y su unidad NO está herida.
// Al final de cada turno: más personajes disputando en el MISMO nivel de altura que la ficha → controla; empate sin cambio.
// Si ninguno está en el mismo nivel: gana quien tenga más personajes disputando (niveles distintos).
export function contesting(g,o){
  const out={0:[],1:[]};
  for(const c of Object.values(g.chars)){
    const U=g.players[c.owner].units[c.unit];if(U.defeated||c.mounted)continue;
    if(U.wounded){ // Ventaja «Down But Not Out»: disputa aunque esté Herida mientras otro personaje aliado esté a G2
      const dn=(U.abilityImpl||[]).some(x=>x.status==='auto'&&x.impl&&(x.impl.type==='multi'?x.impl.parts:[x.impl]).some(q=>q.type==='contest_wounded_near'));
      if(!dn||!Object.values(g.chars).some(a=>a.owner===c.owner&&a.id!==c.id&&!a.defeated&&Geo.inRange(a,c,2)))continue;}
    if(Geo.gap(c,{x:o.x,y:o.y,r:o.r||0})<=Geo.rangeMM(2)+1e-9||(c.contestObj&&c.contestObj.includes(o.id)))out[c.owner].push(c);
  }
  // 487 (Padmé, Faith in Diplomacy): mientras no está Herida y uno de sus personajes disputa el objetivo, los personajes aliados Galactic Republic de apoyo pueden disputarlo aunque estén Heridos
  for(const ow of [0,1]){for(const P of Object.values(g.players[ow].units)){if(P.defeated||P.wounded)continue;
    const ab=(P.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type==='multi'&&x.impl.parts.some(q=>q.type==='contest_wounded'));if(!ab)continue;const pt=ab.impl.parts.find(q=>q.type==='contest_wounded');
    if(!(P.stance&&P.stance.stance===pt.stance))continue;if(!out[ow].some(c=>c.unit===P.id))continue;
    for(const c of Object.values(g.chars)){if(c.owner!==ow||c.defeated||out[ow].includes(c))continue;const U=g.players[ow].units[c.unit];
      if(!U.wounded||U.defeated||U.role!=='Supporting'||!(U.tags||[]).includes('Galactic Republic'))continue;
      if(Geo.gap(c,{x:o.x,y:o.y,r:0})<=Geo.rangeMM(2)+1e-9)out[ow].push(c);}}}
  return out;
}
export const keepsControl=(g,cs,p)=>cs[p].some(c=>(g.players[p].units[c.unit].abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&ab.impl.type==='keep_control'));
export function determineControl(g,log=[]){
  const H=globalThis.__ORCTL,pre=H?H.pre(g):null;
  determineControl0(g,log);
  if(H)H.post(g,pre);
}
function determineControl0(g,log=[]){
  for(const o of g.objectives||[]){
    if(!o.active)continue;
    if(o.noControl){o.control=null;continue;} // Power Surge: no puede controlarse
    if(o.lockTurn===g.turn)continue; // «No puedes perder el control de ese objetivo hasta el próximo turno»
    const cs=contesting(g,o);
    if(o.control!==null&&o.control!==undefined&&keepsControl(g,cs,o.control))continue; // «tu oponente no puede retirar ni reemplazar tu ficha de Control»
    const lvl=p=>cs[p].filter(c=>Math.abs(c.z-o.z)<=Geo.rangeMM(Geo.CFG.levelDiff)).length;
    let a=lvl(0),b=lvl(1);
    if(a===0&&b===0){a=cs[0].length;b=cs[1].length;}
    if(a===b&&a>0){const tb=q=>cs[q].some(c=>{const Uq=g.players[q].units[c.unit];return(Uq.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&[ab.impl,...(ab.impl.type==='multi'?ab.impl.parts:[])].some(x=>x.type==='tie_control'&&(!x.stance||(Uq.stance&&Uq.stance.stance===x.stance))));});
      const t0=tb(0),t1=tb(1);if(t0&&!t1){a++;}else if(t1&&!t0){b++;}}
    if(o.kind==='agent'&&a===b){if(o.control!==null&&o.control!==undefined){o.control=null;log.push({t:'announce',text:'Empate por el control del Agente: se retiran todas las fichas de Control.'});}continue;}
    // (la habilidad «si hay empate, toma el control» —texto de carta— prevalece sobre la regla especial del Agente: libro p.15, el texto de habilidad sustituye a la regla)
    if(a>b&&o.control!==0){o.control=0;log.push({t:'announce',text:`Jugador 1 controla el objetivo ${o.id}.`});}
    else if(b>a&&o.control!==1){o.control=1;log.push({t:'announce',text:`Jugador 2 controla el objetivo ${o.id}.`});}
  }
}
export const controlledBy=(g,p)=>(g.objectives||[]).filter(o=>o.active&&o.control===p).length;
// Final de confrontación: objetivos a inactivos y sin fichas de Control (§11)
export function resetObjectives(g){for(const o of g.objectives||[]){o.active=false;o.control=null;delete o.priority;}} // una ficha de Objetivo prioritario sólo marca un objetivo ACTIVO (reglas básicas): al voltearse inactivo se retira
export function activate(g,ids){for(const o of g.objectives||[])o.active=ids.includes(o.id);}
