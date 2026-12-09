import {apply,legalActions} from '../game.js';
import {stateHash} from './hash.js';
// Sesión de 3 jugadores en línea para Legendary Encounters (regla 4101): asiento 0 = cadre A, 1 = cadre B, 2 = Galactic Legend.
// Topología en estrella con el ANFITRIÓN (asiento 0) como secuenciador: los invitados envían {t:'REQ',seat,action} al anfitrión; éste
// comprueba que ese asiento puede decidir ahora, aplica la acción (si es ilegal el motor lanza y se rechaza) y la difunde con
// {t:'ACTION',n,action,hash}. Todos los pares ejecutan el mismo motor y comprueban el hash del estado tras cada acción.
// ASUNCIÓN documentada (igual que Session): los dados y los mazos usan la semilla compartida; es justo entre amigos, pero un par
// modificado podría conocer los mazos y las tiradas futuras.
// Qué asientos pueden decidir ahora. Legend → [2]. Cadre: si la decisión nombra una Unidad/personaje de un cadre → ese cadre; si no, ambos cadres.
export function seatsOf(g){
  const pd=g.pending;if(!pd||g.winner!=null||!g.le)return[];
  if(pd.player===1)return[2];
  if(pd.type==='DEPLOY'&&pd.le&&g.le.dep&&g.le.dep.order[g.le.dep.i]!==undefined)return[g.le.dep.order[g.le.dep.i]];
  const cad=id=>{if(id==null)return null;const u=g.players[0].units[id];if(u&&u.cadre!=null)return u.cadre;const c=g.chars&&g.chars[id];if(c&&c.owner===0){const uu=g.players[0].units[c.unit];if(uu&&uu.cadre!=null)return uu.cadre;}return null;};
  for(const id of [pd.char,pd.unit,pd.defender&&pd.defender.char,pd.defender&&pd.defender.unit,pd.target]){const k=cad(id);if(k!=null)return[k];}
  if(g.le.step==='cadre'&&g.le.cur!=null&&g.phase!=='le_pick'&&g.active===0)return[g.le.cur];
  return[0,1];
}
export class Session3{
  // links: anfitrión → [transporte al asiento 1, transporte al asiento 2]; invitado → [transporte al anfitrión]
  constructor({seat,links,makeGame}){
    this.seat=seat;this.links=links;this.g=makeGame();this.n=0;this.onChange=()=>{};this.desync=false;this.lastError=null;
    links.forEach((l,i)=>{l.onMessage=m=>this._recv(m,i);});
  }
  get host(){return this.seat===0;}
  get myTurnToDecide(){return this.g.winner==null&&seatsOf(this.g).includes(this.seat);}
  legal(){return legalActions(this.g);}
  _bcast(m,except=-1){this.links.forEach((l,i)=>{if(i!==except)l.send(m);});}
  // El anfitrión aplica y difunde; el invitado solicita al anfitrión (y aplica cuando éste difunde).
  async act(action){
    if(!this.myTurnToDecide)throw new Error('no es tu decisión');
    if(this.host)return this._hostApply(this.seat,action);
    this.links[0].send({t:'REQ',seat:this.seat,n:this.n,action:{...action}});
  }
  _hostApply(seat,action){
    if(!seatsOf(this.g).includes(seat)){return false;}
    const a={...action};
    try{apply(this.g,a);}catch(e){return false;}
    this.n++;this._bcast({t:'ACTION',n:this.n,seat,action:a,hash:stateHash(this.g)});this.onChange();return true;
  }
  _recv(m,from){
    if(m.t==='DESYNC'){this.desync=true;this.lastError=m.why;this.onChange();return;}
    if(this.host){
      if(m.t==='REQ'&&m.n===this.n)this._hostApply(m.seat,m.action); // un REQ de un estado anterior (otro asiento decidió antes) se descarta
      return;
    }
    if(m.t!=='ACTION')return;
    if(m.n!==this.n+1)return this._fail('secuencia inválida');
    try{apply(this.g,{...m.action});}catch(e){return this._fail('acción rechazada: '+e.message);}
    this.n=m.n;
    if(stateHash(this.g)!==m.hash)return this._fail('hash de estado distinto');
    this.onChange();
  }
  _fail(why){this.desync=true;this.lastError=why;this.links.forEach(l=>l.send({t:'DESYNC',why}));this.onChange();}
}
