import {DIM,featuresOf} from './features.js';
import {OpponentModel} from './opponent.js';
import {SquadLearner} from './squadlearn.js';
// Política softmax lineal con bloque de interacción con el perfil del rival (adaptativa). Aprendizaje REINFORCE con línea base.
export class Policy{
  constructor(fx){this.F=fx||{DIM,featuresOf};this.w=new Float64Array(this.F.DIM*4);this.games=0;this.base=0;this.lr=0.05;this.opp=new OpponentModel();this.squads=new SquadLearner();}
  eps(){return Math.max(0.03,0.30*Math.exp(-this.games/400));}              // exploración decreciente
  ext(f){const DM=this.F.DIM,o=this.opp.vector(),x=new Float64Array(DM*4);x.set(f,0);for(let k=0;k<3;k++)for(let i=0;i<DM;i++)x[DM*(k+1)+i]=f[i]*o[k];return x;}
  score(x){let s=0;for(let i=0;i<x.length;i++)s+=this.w[i]*x[i];return s;}
  probs(X,temp=1){const s=X.map(x=>this.score(x)/temp),m=Math.max(...s),e=s.map(v=>Math.exp(v-m)),z=e.reduce((a,b)=>a+b,0);return e.map(v=>v/z);}
  // Elige entre opciones; devuelve {idx,record}. rng(): función 0..1 (determinista si se pasa la del juego, o Math.random en entrenamiento)
  choose(g,acts,p,ctx,rng,learn=true,temp=1){
    if(acts.length===1)return{idx:0,record:null};
    const X=acts.map(a=>this.ext(this.F.featuresOf(g,a,p,ctx)));const pr=this.probs(X,temp);
    let idx;if(learn&&rng()<this.eps())idx=Math.floor(rng()*acts.length);
    else{let r=rng(),c=0;idx=pr.length-1;for(let i=0;i<pr.length;i++){c+=pr[i];if(r<=c){idx=i;break;}}}
    return{idx,record:learn?{X,pr,idx}:null};
  }
  best(g,acts,p,ctx){if(acts.length===1)return{idx:0};const X=acts.map(a=>this.ext(this.F.featuresOf(g,a,p,ctx)));const pr=this.probs(X);let b=0;for(let i=1;i<pr.length;i++)if(pr[i]>pr[b])b=i;return{idx:b};} // dificultad Difícil: sin exploración
  update(records,returns){ // REINFORCE: w += lr*(G-b)*(x_chosen - E[x])
    for(let t=0;t<records.length;t++){const {X,pr,idx}=records[t];const adv=returns[t]-this.base;
      for(let i=0;i<this.w.length;i++){let ex=0;for(let k=0;k<X.length;k++)ex+=pr[k]*X[k][i];
        this.w[i]+=this.lr*adv*(X[idx][i]-ex)/Math.sqrt(records.length);}}
    const mean=returns.reduce((a,b)=>a+b,0)/Math.max(1,returns.length);this.base+=0.1*(mean-this.base);this.games++;
  }
  toJSON(){return{w:Array.from(this.w),games:this.games,base:this.base,opp:this.opp.toJSON(),squads:this.squads.toJSON()};}
  static fromJSON(j,fx){const p=new Policy(fx);p.w=Float64Array.from(j.w);p.games=j.games;p.base=j.base;p.opp=OpponentModel.fromJSON(j.opp);p.squads=SquadLearner.fromJSON(j.squads);return p;}
}
