// ORÁCULO 57 (independiente): operación «choose_pair» de las cartas («Elige un personaje de esta Unidad y un personaje enemigo a Alcance N de ese personaje» / «Enzarzado con él»).
// Del TEXTO: sólo se puede elegir un PAR (aliado, enemigo) que exista: el aliado ha de ser un personaje vivo de la Unidad que tenga al menos un enemigo vivo a Alcance N
// (hueco entre peanas ≤ N; «Enzarzado»: ≤ Alcance 2 y mismo nivel, sin terreno en estas escenas) y el enemigo, de entre los del par. Compara con las opciones que ofrece el motor.
import fs from 'fs';
import {mkg,act,legalActions,apply} from './rt.mjs';
const D=JSON.parse(fs.readFileSync(new URL('../ui/data/game_data.json',import.meta.url)));
const G={1:25.4,2:76.2,3:152.4,4:203.2,5:254};
const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r);
let s=+process.env.SEED||3;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
const ABS=[];for(const n of Object.keys(D))for(const ab of D[n].abilityImpl||[])for(const o of (ab.impl&&ab.impl.ops)||[])if(o.op==='choose_pair')ABS.push({n,id:ab.id,range:o.range,eng:!!o.engaged,name:ab.name});
const V=[],ok={},cov={};let escenas=0,sinAlcanzar=[];
for(const A of ABS){let reached=0;
 for(let it=0;it<120&&reached<12;it++){
  const nchar=D[A.n].chars||1;const pos=[];for(let i=0;i<nchar;i++)pos.push({x:300+rnd()*300,y:300+rnd()*300});
  const en=[[ 'B1 Battle Droids',[0,1,2].map(()=>({x:300+rnd()*500,y:300+rnd()*500}))]];
  if(rnd()<.7){const p0=pos[Math.floor(rnd()*pos.length)],ang=rnd()*6.283,d=(A.eng?30+rnd()*60:90+rnd()*130);en[0][1][0]={x:p0.x+d*Math.cos(ang),y:p0.y+d*Math.sin(ang)};}
  let g;try{g=mkg({seed:it+1,a:[[A.n,pos,{role:'Primary'}]],b:[[en[0][0],en[0][1]]],force:9});}catch(e){continue}
  try{act(g,'REVEAL');act(g,'ACTIVATE');
   let w=0,la;while(w++<40){la=legalActions(g);const u=la.find(x=>x.id===A.id&&(x.type==='TACTIC'||x.type==='USE_ABILITY'));if(u){apply(g,u);break;}const t=la.find(x=>x.type==='SKIP_CHAR')||la.find(x=>x.type==='TACTIC_CHOOSE')||la.find(x=>x.type==='TACTIC');if(!t)break;apply(g,t);}
   const sub=g.pending&&g.pending.sub;if(!sub||sub.into!=='own'){continue;}
   const mine=Object.values(g.chars).filter(c=>c.owner===0&&c.unit===A.n&&!c.defeated),foes=Object.values(g.chars).filter(c=>c.owner===1&&!c.defeated);
   const valid=m=>foes.filter(f=>A.eng?gap(m,f)<=G[2]+1e-9&&Math.abs((m.z||0)-(f.z||0))<G[2]:gap(m,f)<=G[A.range]+1e-9);
   const exp=new Set(mine.filter(m=>valid(m).length).map(m=>m.id)),got=new Set(sub.options.map(o=>o.id));
   escenas++;reached++;
   const key='opciones-propias:'+A.n;
   const same=exp.size===got.size&&[...exp].every(x=>got.has(x));
   if(same)ok[key]=(ok[key]||0)+1;else V.push({A:A.n,tipo:'propias',esperado:[...exp],motor:[...got],pos:mine.map(m=>[m.id,Math.round(m.x),Math.round(m.y)]),foes:foes.map(f=>[Math.round(f.x),Math.round(f.y)])});
   // segundo paso: para cada elección propia que el motor ofrece y es válida, comprobar el conjunto de enemigos
   for(const o of sub.options){if(!exp.has(o.id))continue;const g2=structuredClone?JSON.parse(JSON.stringify(g)):g;
    try{apply(g2,{type:'TACTIC_CHOOSE',id:o.id});const s2=g2.pending&&g2.pending.sub;const me=g2.chars[o.id];
     const e2=new Set(Object.values(g2.chars).filter(f=>f.owner===1&&!f.defeated&&(A.eng?gap(me,f)<=G[2]+1e-9&&Math.abs((me.z||0)-(f.z||0))<G[2]:gap(me,f)<=G[A.range]+1e-9)).map(f=>f.id));
     const g3=new Set(s2?s2.options.map(x=>x.id):[]);const same2=e2.size===g3.size&&[...e2].every(x=>g3.has(x));
     if(same2)ok['enemigos:'+A.n]=(ok['enemigos:'+A.n]||0)+1;else V.push({A:A.n,tipo:'enemigos',esperado:[...e2],motor:[...g3]});}catch(e){V.push({A:A.n,tipo:'excepcion',msg:String(e.message).slice(0,100)});}}
  }catch(e){}
 }
 if(!reached)sinAlcanzar.push(A.n);}
const por={};for(const v of V)por[v.A+'|'+v.tipo]=(por[v.A+'|'+v.tipo]||0)+1;
console.log(JSON.stringify({habilidades:ABS.length,escenas,violaciones:V.length,por,sinAlcanzar,ejemplo:V[0]||null},null,1));
fs.writeFileSync('/tmp/oracle57.json',JSON.stringify({V,ok,sinAlcanzar,escenas}));process.exit(V.length?1:0);
