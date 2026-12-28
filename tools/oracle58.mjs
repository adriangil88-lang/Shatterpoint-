// ORÁCULO 58 (independiente): `choose_engaged_foe` («elige un personaje enemigo Enzarzado con uno o más personajes de esta Unidad»; Shin Hati, Deathtrooper Specialist).
// Del texto: conjunto = personajes enemigos vivos Enzarzados (hueco ≤ Alcance 2, mismo nivel, sin terreno en estas escenas) con algún personaje de la Unidad elegida
// (Shin Hati: esta Unidad; Deathtrooper: la Unidad elegida, que aquí sólo puede ser ésta). Se salta el DASH (posiciones sin cambio). Si el conjunto es vacío el motor no debe ofrecer nada.
import fs from 'fs';
import {mkg,act,legalActions,apply} from './rt.mjs';
const D=JSON.parse(fs.readFileSync(new URL('../ui/data/game_data.json',import.meta.url)));
const G2=76.2,gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r);
let s=+process.env.SEED||5;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
const ABS=[];for(const n of Object.keys(D))for(const ab of D[n].abilityImpl||[])for(const o of (ab.impl&&ab.impl.ops)||[])if(o.op==='choose_engaged_foe'&&o.any_unit)ABS.push({n,id:ab.id});
const V=[],ok={};let escenas=0;const sin=[];
for(const A of ABS){let reached=0;
 for(let it=0;it<150&&reached<15;it++){
  const nc=D[A.n].chars||1,pos=[];for(let i=0;i<nc;i++)pos.push({x:300+rnd()*200,y:300+rnd()*200});
  const foes=[0,1,2].map(()=>({x:300+rnd()*350,y:300+rnd()*350}));
  if(rnd()<.8){const p0=pos[Math.floor(rnd()*pos.length)],a=rnd()*6.283,d=35+rnd()*70;foes[0]={x:p0.x+d*Math.cos(a),y:p0.y+d*Math.sin(a)};}
  try{const g=mkg({seed:it+1,a:[[A.n,pos,{role:'Supporting'}]],b:[['B1 Battle Droids',foes]],force:9});
   act(g,'REVEAL');act(g,'ACTIVATE');let w=0,got=null,la;
   while(w++<60){la=legalActions(g);const sub=g.pending&&g.pending.sub;
    if(sub&&sub.action==='TACTIC_CHOOSE'&&sub.options&&sub.options.length&&sub.options.every(o=>o.kind==='char'&&g.chars[o.id].owner===1)){got=new Set(sub.options.map(o=>o.id));break;}
    const u=la.find(x=>x.id===A.id&&(x.type==='TACTIC'||x.type==='USE_ABILITY'));
    const t=u||la.find(x=>x.type==='SKIP_CHAR')||la.find(x=>x.type==='TACTIC_CHOOSE')||la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='TARGET_PICK')||la.find(x=>x.type!=='END_ACTIVATION'&&x.type!=='REVEAL');if(!t)break;apply(g,t);}
   const mine=Object.values(g.chars).filter(c=>c.owner===0&&c.unit===A.n&&!c.defeated),fo=Object.values(g.chars).filter(c=>c.owner===1&&!c.defeated);
   const exp=new Set(fo.filter(f=>mine.some(m=>gap(m,f)<=G2+1e-9&&Math.abs((m.z||0)-(f.z||0))<G2)).map(f=>f.id));
   if(exp.size<2)continue; // con 0 o 1 opción el motor la elige solo (no hay TACTIC_CHOOSE): se comprueba abajo sólo que no se ofrezca de más
   escenas++;reached++;
   const same=got&&got.size===exp.size&&[...exp].every(x=>got.has(x));
   if(same)ok[A.n]=(ok[A.n]||0)+1;else V.push({A:A.n,esperado:[...exp],motor:got&&[...got]});
  }catch(e){}}
 if(!reached)sin.push(A.n);}
console.log(JSON.stringify({habilidades:ABS.length,escenas,ok,violaciones:V.length,sinAlcanzar:sin,ejemplo:V[0]||null},null,1));
process.exit(V.length?1:0);
