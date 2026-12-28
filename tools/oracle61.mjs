// ORÁCULO 61 (independiente): Han and Chewie «Look Out, He's Loose» (id 17). Del texto: un personaje de la Unidad hace [DASH]; si queda Enzarzado con enemigos, se elige uno de ellos;
// éste puede hacer [DASH]; después, si ya no está Enzarzado con ningún personaje de la Unidad gana [DISARM]; si sigue Enzarzado con alguno, gana [EXPOSE].
import {mkg,act,legalActions,apply} from './rt.mjs';
const G2=76.2,gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r);
let s=+process.env.SEED||21;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
const N='Han and Chewie, In It for the Money',P=()=>({x:250+rnd()*300,y:250+rnd()*300});
const V=[],cnt={opc:0,auto:0,disarm:0,expose:0};let esc=0;
for(let it=0;it<700&&esc<120;it++){
 const me=[P(),P()],fo=[0,1,2].map(()=>P());if(rnd()<.7){const a=me[0];fo[0]={x:a.x+40+rnd()*80,y:a.y+rnd()*60};}
 try{const g=mkg({seed:it+1,a:[[N,me,{role:'Primary'}]],b:[['B1 Battle Droids',fo]],force:9});
  act(g,'REVEAL');for(let k=0;k<4&&legalActions(g).some(x=>x.type==='EFFECT_SKIP');k++)act(g,'EFFECT_SKIP');act(g,'ACTIVATE');
  act(g,'USE_ABILITY',{id:17});
  let la=legalActions(g);let m=la.filter(x=>x.type==='MOVE_CHAR');if(!m.length)continue;apply(g,m[Math.floor(rnd()*m.length)]);
  const chs=Object.values(g.chars).filter(c=>!c.defeated);
  const mine=chs.filter(c=>c.owner===0),foes=chs.filter(c=>c.owner===1);
  // el que se movió: el que esté Enzarzado según orden; esperado = unión de enemigos Enzarzados con ALGÚN personaje de la Unidad que se movió. Averiguamos el que se movió por diferencia de posición.
  const moved=mine.filter(c=>!me.some(p=>Math.abs(p.x-c.x)<1e-6&&Math.abs(p.y-c.y)<1e-6));
  if(moved.length!==1)continue;
  const exp=new Set(foes.filter(f=>gap(moved[0],f)<=G2+1e-9).map(f=>f.id));
  const sub=g.pending&&g.pending.sub;let got=null;
  if(sub&&sub.action==='TACTIC_CHOOSE'&&sub.options)got=new Set(sub.options.map(o=>o.id));
  let foeId=null;
  if(exp.size===0){if(sub&&sub.action==='TACTIC_CHOOSE'){V.push({it,motivo:'ofrece enemigo sin Enzarzado',got:[...got]});}esc++;continue;}
  if(exp.size===1){if(got){V.push({it,motivo:'1 opción debía elegirse sola',got:[...got]});esc++;continue;}foeId=[...exp][0];cnt.auto++;}
  else{cnt.opc++;if(!got||got.size!==exp.size||![...exp].every(x=>got.has(x))){V.push({it,motivo:'conjunto distinto',esperado:[...exp],motor:got&&[...got]});esc++;continue;}
   const pick=[...got][Math.floor(rnd()*got.size)];foeId=pick;apply(g,legalActions(g).find(x=>x.type==='TACTIC_CHOOSE'&&x.id===pick));}
  esc++;
  const fu=g.players[1].units['B1 Battle Droids'];const before=Object.keys(fu.status||{}).filter(k=>fu.status[k]);
  la=legalActions(g);m=la.filter(x=>x.type==='MOVE_CHAR');
  if(m.length)apply(g,m[Math.floor(rnd()*m.length)]);
  else{const sk=la.find(x=>x.type==='SKIP_CHAR');if(sk)apply(g,sk);}
  let w=0;while(g.pending&&g.pending.sub&&g.pending.sub.action==='MOVE'&&w++<5){const l2=legalActions(g);apply(g,l2.find(x=>x.type==='SKIP_CHAR')||l2[0]);}
  const f1=g.chars[foeId],mine2=Object.values(g.chars).filter(c=>c.owner===0&&!c.defeated);
  const still=mine2.some(c=>gap(c,f1)<=G2+1e-9),want=still?'EXPOSE':'DISARM';
  const st=Object.keys(fu.status||{}).filter(k=>fu.status[k]);
  const has=k=>st.includes(k);
  if(!has(want)||(want==='EXPOSE'&&has('DISARM')&&!before.includes('DISARM'))||(want==='DISARM'&&has('EXPOSE')&&!before.includes('EXPOSE')))V.push({it,motivo:'estado',want,st});
  else cnt[still?'expose':'disarm']++;
 }catch(e){cnt.setupErr=(cnt.setupErr||0)+1;}}
console.log(JSON.stringify({escenas:esc,cnt,violaciones:V.length,ejemplo:V.slice(0,2)},null,1));process.exit(V.length?1:0);
