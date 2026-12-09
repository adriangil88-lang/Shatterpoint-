// Elección de equipo de asalto por autoaprendizaje (muestreo de Thompson sobre tasas de victoria por unidad y por unidad-vs-primaria rival).
import {randomTeam} from '../squad.js';
const norm=r=>{let u=0,v=0;while(u===0)u=r();while(v===0)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);};
export class SquadLearner{
  constructor(){this.u={};this.vs={};this.n=0;}
  _s(tab,k,r){const e=tab[k]||[0,0];const m=(e[0]+1)/(e[1]+2),sd=0.5/Math.sqrt(e[1]+2);return m+sd*norm(r);}
  score(names,enemy,info,r){let s=0;for(const n of names)s+=this._s(this.u,n,r);
    const ep=(enemy||[]).filter(n=>info[n]&&info[n].role==='Primary');
    for(const n of names)for(const e of ep)s+=0.5*this._s(this.vs,n+'|'+e,r);return s;}
  // enemy: nombres de las unidades del equipo rival si ya se conocen; devuelve [escuadra1,escuadra2]
  choose(info,r,enemy=[],ok=()=>true,N=24){let best=null,bs=-1e9;
    for(let i=0;i<N;i++){const T=randomTeam(info,r,ok);if(!T)continue;const s=this.score(T.flatMap(q=>q.names),enemy,info,r);if(s>bs){bs=s;best=T;}}
    return best;}
  // result: 1 victoria, 0 derrota, 0.5 sin ganador claro
  observe(names,enemy,info,result){this.n++;const up=(tab,k)=>{const e=tab[k]||(tab[k]=[0,0]);e[0]+=result;e[1]+=1;};
    for(const n of names){up(this.u,n);for(const e of (enemy||[]))if(info[e]&&info[e].role==='Primary')up(this.vs,n+'|'+e);}}
  toJSON(){return{u:this.u,vs:this.vs,n:this.n};}
  static fromJSON(j){const s=new SquadLearner();if(j){s.u=j.u||{};s.vs=j.vs||{};s.n=j.n||0;}return s;}
}
