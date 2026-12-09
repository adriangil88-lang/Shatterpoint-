import {TYPES} from './features.js';
// Perfil adaptativo del rival: frecuencias suavizadas de agresividad, ocupación de objetivos y pasividad (decisiones observadas).
export class OpponentModel{
  constructor(){this.n=0;this.attack=0;this.move=0;this.end=0;}
  observe(a){const t=a.type==='ATTACK'?'ATTACK':a.type==='MOVE_CHAR'||a.type==='PERSONAL_MOVE'?'MOVE':a.type==='END_ACTIVATION'?'END':null;if(!t)return;
    this.n++;const k=0.05;this.attack+=k*((t==='ATTACK'?1:0)-this.attack);this.move+=k*((t==='MOVE'?1:0)-this.move);this.end+=k*((t==='END'?1:0)-this.end);}
  vector(){return[this.attack,this.move,this.end];}
  toJSON(){return{n:this.n,attack:this.attack,move:this.move,end:this.end};}
  static fromJSON(j){const m=new OpponentModel();Object.assign(m,j);return m;}
}
