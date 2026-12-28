// ORÁCULO 62 (independiente): Ventaja «Silver Tongued» (Veterana, KO). Texto: «Elige un personaje enemigo de Apoyo a G3 o un personaje enemigo Secundario a G3. Tira 1 dado de ataque.
// Con IMPACTO o CRÍTICO, el personaje elegido hace DASH y tú resuelves ese movimiento. Con PERICIA o FALLO, elige Extenuado o Desarmado: el personaje elegido gana esa condición.»
import {mk,OBJ,newGame,startGame,legalActions,apply} from './rt.mjs';
const G3=152.4,gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r);
let s=+process.env.SEED||31;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
const P=()=>({x:200+rnd()*500,y:200+rnd()*500}),A='General Obi-Wan Kenobi';
const ROLES=['Primary','Secondary','Supporting'],EN=['B1 Battle Droids','B2 Battle Droids','Kalani, Super Tactical Droid','Aqua Droids'];
const V=[],cnt={opc:0,hit:0,miss:0};let esc=0;
for(let it=0;it<500&&esc<150;it++){
 try{const en=EN.map((n,i)=>mk(n,[rnd()<.6?{x:450+(rnd()*2-1)*260,y:450+(rnd()*2-1)*260}:P()],{role:ROLES[Math.floor(rnd()*3)]}));
  if(rnd()<.7){const o={x:450,y:450};en[0].positions[0]={x:o.x+60+rnd()*140,y:o.y+rnd()*80};}
  const g=startGame(newGame({seed:it+1,mode:'keyops',aggressor:0,players:[{units:[mk(A,[{x:450,y:450}],{role:'Primary'})],force:3},{units:en,force:3}],objectives:JSON.parse(JSON.stringify(OBJ())),objectiveSets:[['c']],terrain:[],adv:[{unit:A,names:['Silver Tongued']}]}));
  let la=legalActions(g);apply(g,la.find(x=>x.type==='REVEAL'));apply(g,legalActions(g).find(x=>x.type==='ACTIVATE'));
  la=legalActions(g);const u=la.find(x=>x.id==='adv:Silver Tongued');if(!u)continue;
  const me=Object.values(g.chars).find(c=>c.owner===0);
  const exp=new Set(Object.values(g.chars).filter(c=>c.owner===1&&!c.defeated&&['Supporting','Secondary'].includes(g.players[1].units[c.unit].role)&&gap(me,c)<=G3+1e-9).map(c=>c.id));
  apply(g,u);const sub=g.pending&&g.pending.sub;
  const got=sub&&sub.action==='TACTIC_CHOOSE'?new Set(sub.options.map(o=>o.id)):null;
  esc++;
  if(!exp.size){if(got)V.push({it,motivo:'ofrece sin candidatos',got:[...got]});continue;}
  if(!got||got.size!==exp.size||![...exp].every(x=>got.has(x))){
   if(exp.size===1&&!got){} else {V.push({it,motivo:'conjunto',esperado:[...exp],motor:got&&[...got]});continue;}}
  cnt.opc++;
  const pick=got?[...got][Math.floor(rnd()*got.size)]:[...exp][0];
  if(got)apply(g,legalActions(g).find(x=>x.type==='TACTIC_CHOOSE'&&x.id===pick));
  const logs=(g.log||[]).filter(l=>l.text&&/tirada de 1 dado de ataque/.test(l.text));const last=logs[logs.length-1];
  const face=last&&last.text.match(/→ (\w+)/)&&last.text.match(/→ (\w+)/)[1];
  const sub2=g.pending&&g.pending.sub,tu=g.players[1].units[g.chars[pick].unit];
  if(face==='HIT'||face==='CRIT'){cnt.hit++;
   if(!(sub2&&sub2.action==='MOVE'&&sub2.queue.includes(pick)&&(sub2.decider===undefined||sub2.decider===0)))V.push({it,motivo:'IMPACTO/CRÍTICO sin DASH resuelto por mí',face,sub:sub2&&sub2.action,dec:sub2&&sub2.decider});}
  else{cnt.miss++;
   const ids=sub2&&sub2.request&&sub2.request.options?sub2.request.options.map(o=>o.id).sort().join():null;
   if(ids!=='DISARM,STRAIN'||sub2.request.player!==0){V.push({it,motivo:'PERICIA/FALLO sin elección Extenuado/Desarmado',face,ids});continue;}
   apply(g,legalActions(g).find(x=>x.type==='TARGET_PICK'&&x.id==='DISARM'));
   if(!(tu.status&&tu.status.DISARM))V.push({it,motivo:'no ganó Desarmado',face});}
 }catch(e){cnt.err=(cnt.err||0)+1;cnt.e1=cnt.e1||String(e).slice(0,90);}}
console.log(JSON.stringify({escenas:esc,cnt,violaciones:V.length,ejemplo:V.slice(0,3)},null,1));process.exit(V.length?1:0);
