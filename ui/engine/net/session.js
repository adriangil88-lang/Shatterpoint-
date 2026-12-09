import {sha256,stateHash,stable} from './hash.js';
import {newGame,startGame,apply,legalActions} from '../game.js';
// Sesión lockstep P2P. Ambos pares ejecutan el mismo motor; sólo el jugador cuyo turno de decisión es (g.pending.player) envía acciones.
// Mensajes: {t:'HELLO',...} {t:'DECK',commits:[...]} {t:'ACTION',n,action,hash} {t:'DESYNC'} {t:'CHEAT',why}
// Información oculta: mazo de Orden barajado en privado; el rival sólo ve compromisos SHA-256 y verifica cada carta al revelarse.
// ASUNCIÓN documentada: los dados usan la semilla compartida (ambos pares calculan lo mismo); es justo entre amigos pero un par
// modificado podría predecir tiradas. Mejora futura: semilla por commit-reveal en cada tirada.
export class Session{
  constructor({me,transport,config,secret}){
    this.me=me;this.tr=transport;this.cfg=config;this.n=0;this.commits={};this.pend=[];this.onChange=()=>{};this.desync=false;this.ready=false;
    this.g=newGame({...config,viewer:me,privateSeed:secret});startGame(this.g);
    this.tr.onMessage=m=>this._recv(m);
  }
  async start(){await this._flushEpochs();this.ready=true;}
  // Compromisos SHA-256 de cada baraje propio (época): se envían ANTES de la acción que los usa
  async _flushEpochs(){
    while(this.g.epochDecks.length){const e=this.g.epochDecks.shift();const commits=[];
      for(const c of e.cards)commits.push(await sha256(stable(c)));
      this.tr.send({t:'DECK',epoch:e.epoch,commits});}
  }
  emote(e){this.tr.send({t:'EMOTE',e});}
  get myTurnToDecide(){return this.g.pending&&this.g.pending.player===this.me&&this.g.winner==null;}
  legal(){return legalActions(this.g);}
  // Acción local (la decide el jugador humano o la IA)
  async act(action){
    if(!this.myTurnToDecide)throw new Error('no es tu decisión');
    const g=this.g,me=this.me;g.drawnLog=[];
    const a={...action};
    apply(g,a);
    const cards=g.drawnLog.filter(d=>d.p===me).map(d=>d.card);if(cards.length)a.cards=cards;
    await this._flushEpochs();
    this.n++;this.tr.send({t:'ACTION',n:this.n,action:a,hash:stateHash(g)});
    this.onChange();
  }
  async _recv(m){
    if(m.t==='DECK'){const o=1-this.me;(this.commits[o]=this.commits[o]||{})[m.epoch]=m.commits;this.onChange();return;}
    if(m.t==='EMOTE'){this.onEmote&&this.onEmote(m.e);return;}
    if(m.t==='DESYNC'||m.t==='CHEAT'){this.desync=true;this.lastError=m.why||m.t;this.onChange();return;}
    if(m.t!=='ACTION')return;
    const g=this.g,o=1-this.me;
    if(m.n!==this.n+1||g.pending.player===this.me){return this._fail('secuencia inválida');}
    g.drawnLog=[];
    try{apply(g,m.action);}catch(e){return this._fail('acción rechazada: '+e.message);}
    for(const d of g.drawnLog.filter(d=>d.p===o)){ // verificar cada carta revelada contra el compromiso del rival
      const com=this.commits[o]&&this.commits[o][d.epoch]&&this.commits[o][d.epoch][d.idx];
      const ok=com&&(await sha256(stable(d.card)))===com;
      if(!ok){this.tr.send({t:'CHEAT',why:'carta no coincide con el compromiso'});return this._fail('carta no coincide con el compromiso');}
    }
    this.n=m.n;
    if(stateHash(g)!==m.hash)return this._fail('hash de estado distinto');
    this.onChange();
  }
  _fail(why){this.desync=true;this.lastError=why;this.tr.send({t:'DESYNC',why});this.onChange();}
}
