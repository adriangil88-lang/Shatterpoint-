// Medidor de Confrontación (§11): 17 casillas -8..+8. Jugador 0 = lado positivo, jugador 1 = lado negativo.
export const sideSign=p=>p===0?1:-1;
export function newMeter(){
  return{conf:0,dom:{0:[8],1:[-8]},claimed:{0:0,1:0}}; // dom: casillas con ficha de Predominio (valor con signo)
}
const occupied=(m,sq)=>m.dom[0].includes(sq)||m.dom[1].includes(sq);
// Añade 1 Predominio al lado de p (siguiente casilla vacía más alejada del centro). Devuelve evento de victoria o null.
export function addDominance(m,p,log=[]){
  const s=sideSign(p);
  for(let k=8;k>=1;k--){const sq=s*k;
    if(!m.dom[p].includes(sq)){
      if(sq===m.conf){log.push({t:'confrontation_won',p,how:'dominance_on_conf'});return{win:p};}
      m.dom[p].push(sq);log.push({t:'dominance',p,sq});return null;}}
  log.push({t:'dominance_full',p});return null;
}
// Mueve la ficha de Confrontación n casillas hacia el lado de p; si va a entrar en casilla con Predominio de p, p gana.
export function moveConf(m,p,n,log=[]){
  const s=sideSign(p);
  for(let i=0;i<n;i++){
    const nx=m.conf+s; if(Math.abs(nx)>8)break;
    if(m.dom[p].includes(nx)){log.push({t:'confrontation_won',p,how:'conf_into_dominance'});return{win:p};}
    m.conf=nx;log.push({t:'conf_move',p,to:nx});
  }
  return null;
}
// Paso 9 del turno + recepción de Predominio (p.20) para el jugador activo p.
export function endOfTurnMeter(m,p,activeObjectivesControlled,firstTurnOfGame,log=[]){
  if(firstTurnOfGame)return null;
  let r=moveConf(m,p,activeObjectivesControlled,log);if(r)return r;
  const opp=1-p;
  if(m.conf===0){ for(const q of [p,opp]){r=addDominance(m,q,log);if(r)return r;} }
  else if(Math.sign(m.conf)===sideSign(opp)){ r=addDominance(m,p,log);if(r)return r; }
  return null;
}
export function resetMeter(m){m.conf=0;m.dom={0:[8],1:[-8]};}

// ---- Key Operations (rules2 EN): Momentum, ficha de Struggle y Countdown ----
export function newMeterKO(){return{conf:0,dom:{0:[],1:[]},claimed:{0:0,1:0},ko:true,struggle:false};} // sin Momentum al empezar; la ficha de Struggle NO está en el medidor
export const momFull=(m,p)=>m.dom[p].length>=8;
export const momAllFull=m=>momFull(m,0)&&momFull(m,1);
export function addMomentum(m,p,log=[]){ // nunca en la casilla central; siguiente casilla vacía más alejada del centro
  const s=sideSign(p);for(let k=8;k>=1;k--){const sq=s*k;if(!m.dom[p].includes(sq)){m.dom[p].push(sq);log.push({t:'dominance',p,sq});return true;}}return false;}
export function removeMomentum(m,p,log=[]){ // retira el más cercano al centro (el último añadido)
  if(!m.dom[p].length)return false;const s=sideSign(p);let best=null;for(const sq of m.dom[p])if(best===null||Math.abs(sq)<Math.abs(best))best=sq;
  m.dom[p]=m.dom[p].filter(x=>x!==best);log.push({t:'momentum_removed',p,sq:best});return true;}

// Key Operations (libro KO p.5): «gastar/ganar Momentum» y «mover la ficha de Struggle hacia tu Momentum» se resuelven de otro modo:
// Aggressor: gastar→añadir 1 a cualquier lado; ganar→retirar 1 de cualquier lado; mover ficha→retirar 1. Sentinel: gastar→retirar 1; ganar→añadir 1; mover ficha→añadir 1.
// El jugador elige el lado en una decisión (cola g.momQueue con modo); se resuelve al final de la activación.
export const koMode=(g,p,kind)=>(p===g.aggressor?{gain:'remove',spend:'add',move:'remove'}:{gain:'add',spend:'remove',move:'add'})[kind];
export function koLegalSides(g,p,mode){const m=g.meter,out=[];
  for(const side of [0,1]){if(mode==='add'&&!momFull(m,side))out.push(side);
    if(mode==='remove'&&m.dom[side].length&&!(p===g.aggressor&&m.struggle))out.push(side);}return out;}
export function koQueue(g,p,kind){if(!g.meter||!g.meter.ko)return false;const mode=koMode(g,p,kind);
  if(!koLegalSides(g,p,mode).length)return false;
  (g.momQueue=g.momQueue||[]).push(p);(g.momSrc=g.momSrc||[]).push({conv:true,mode,asked:true,kind});return true;}
export const koCanSpend=(g,p)=>!!(g.meter&&g.meter.ko&&koLegalSides(g,p,koMode(g,p,'spend')).length>0);
