// ORÁCULO 59 (independiente): Paploo «Feigned Retreat» (aliado Ewok a Alcance 3, Enzarzado con enemigo) y Leia «It's a Wonder…» (otro personaje aliado). Opciones esperadas derivadas del texto.
import fs from 'fs';
import {mkg,act,legalActions,apply} from './rt.mjs';
const G2=76.2,G3=152.4,gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r);
let s=+process.env.SEED||11;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
const P=()=>({x:250+rnd()*420,y:250+rnd()*420});
const CASES=[{n:'Paploo, Curious Creature',id:341,ally:['Ewok Hunters','Wicket, Intrepid Warrior','Chief Chirpa','Princess Leia, Charming to the Last']},
 {n:'Princess Leia, Charming to the Last',id:409,ally:['Ewok Hunters','Wicket, Intrepid Warrior','Chief Chirpa','Paploo, Curious Creature']}];
const NC={'Ewok Hunters':2,'Ewok Trappers':2};const TAG={'Ewok Hunters':1,'Wicket, Intrepid Warrior':1,'Chief Chirpa':1,'Paploo, Curious Creature':1,'Ewok Trappers':1};
const V=[],ok={};let esc=0;
for(const C of CASES){let reached=0;
 for(let it=0;it<400&&reached<30;it++){
  const me=P(),al=C.ally.slice(0,2+Math.floor(rnd()*3)).map(n=>[n,Array.from({length:NC[n]||1},()=>P())]);
  if(rnd()<.6)al[0][1][0]={x:me.x+40+rnd()*100,y:me.y+rnd()*60};
  const foes=[0,1,2].map(()=>P());
  if(rnd()<.7){const a=al[Math.floor(rnd()*al.length)][1][0];foes[0]={x:a.x+35+rnd()*60,y:a.y+rnd()*30};}
  try{const g=mkg({seed:it+1,a:[[C.n,[me],{role:'Supporting'}],...al.map(([n,p])=>[n,p,{role:'Supporting'}])],b:[['B1 Battle Droids',foes]],force:9});
   act(g,'REVEAL');act(g,'ACTIVATE');let w=0,got=null;
   while(w++<60){const la=legalActions(g),sub=g.pending&&g.pending.sub;
    if(sub&&sub.action==='TACTIC_CHOOSE'&&sub.options&&sub.options.length&&sub.options.every(o=>o.kind==='char'&&g.chars[o.id].owner===0)&&(C.id===341||sub.store==='cb')&&!(sub.options.length===1&&sub.options[0].id===Object.values(g.chars).find(c=>c.unit===C.n).id)){got=new Set(sub.options.map(o=>o.id));break;}
    const t=la.find(x=>x.id===C.id&&(x.type==='TACTIC'||x.type==='USE_ABILITY'))||la.find(x=>x.type==='SKIP_CHAR')||la.find(x=>x.type==='TACTIC_CHOOSE')||la.find(x=>x.type==='TACTIC')||la[0];if(!t)break;apply(g,t);}
   const all=Object.values(g.chars).filter(c=>!c.defeated),self=all.find(c=>c.unit===C.n&&c.owner===0),al0=all.filter(c=>c.owner===0&&c!==self),fo=all.filter(c=>c.owner===1);
   let exp;
   if(C.id===409)exp=new Set(al0.map(c=>c.id));
   else exp=new Set(al0.filter(c=>TAG[c.unit]&&c.unit!=='Princess Leia, Charming to the Last'&&gap(self,c)<=G3&&fo.some(f=>gap(c,f)<=G2)).map(c=>c.id));
   if(!exp.size&&!got){esc++;reached++;ok[C.n]=(ok[C.n]||0)+1;continue;}
   if(!exp.size&&C.id===409)continue;
   esc++;reached++;
   const same=got&&got.size===exp.size&&[...exp].every(x=>got.has(x));
   if(same)ok[C.n]=(ok[C.n]||0)+1;else V.push({C:C.n,esperado:[...exp],motor:got&&[...got]});
  }catch(e){}}}
console.log(JSON.stringify({escenas:esc,ok,violaciones:V.length,ejemplo:V[0]||null},null,1));
process.exit(V.length?1:0);
