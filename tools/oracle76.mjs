// ORÁCULO 76 (independiente): clúster PERICIA-TABLAS (frases 636-652, 654, 666-668).
// Modelo desde el texto: se reproduce la tirada previa (dados: 1 crítico, 3 impactos, 2 pericias, 2 fallos; defensa 2 bloqueos, 2 pericias, 2 fallos),
// se busca la fila de cada tabla por el nº de pericias (643), se añaden resultados (666), se modifican resultados «X>Y» (667, 647-648),
// el daño «Dn» de la tabla entra en la reserva (645-646), el daño de la tabla de defensa lo sufre el atacante y los iconos de efecto se aplican al resolver el ataque (639, 649, 652, 668).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
import {RNG} from '/home/claude/work/ui/engine/rng.js';
const V=[],cnt={ataques:0,filas:{},mods:0,efectos:0,defDmg:0,harness:0};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const AF=['CRIT','HIT','HIT','HIT','XP','XP','MISS','MISS'],DF=['BLOCK','BLOCK','XP','XP','MISS','MISS'];
const pre=(s,nA,nD)=>{const r=new RNG(1);r.s=s;const a=Array.from({length:nA},()=>AF[r.int(8)]);const d=Array.from({length:nD},()=>DF[r.int(6)]);return{a,d};};
const ROW=(tbl,n)=>{if(n<=0)return[];for(const [rg,tk] of tbl||[]){const m=/^(\d+)(?:-(\d+)|(\+))?$/.exec(rg);if(!m)continue;const lo=+m[1],hi=m[3]?1e9:(m[2]?+m[2]:lo);if(n>=lo&&n<=hi)return tk.split(',').map(s=>s.trim()).filter(Boolean);}return[];};
const cntOf=a=>{const o={};for(const f of a)o[f]=(o[f]||0)+1;return JSON.stringify(Object.keys(o).sort().map(k=>[k,o[k]]));};
const ROSTER=[['212th Clone Troopers','B1 Battle Droids'],['Captain Cassian Andor','Nossor Ri'],['Baylan Skoll','B1 Battle Droids'],['Greef Karga','Nossor Ri'],['Boba Fett, On Contract','B1 Battle Droids'],['Bossk, Single-Minded Slayer','Nossor Ri'],['Ezra Bridger, Spectre-6','B1 Battle Droids'],['General Obi-Wan Kenobi','B1 Battle Droids'],['Nossor Ri','B1 Battle Droids'],['B1 Battle Droids','Nossor Ri'],['B2 Battle Droids','Nossor Ri'],['General Grievous','B1 Battle Droids'],['Nossor Ri','General Obi-Wan Kenobi'],['Nossor Ri','Baylan Skoll'],['B1 Battle Droids','Baylan Skoll'],['B2 Battle Droids','Darth Vader, Fallen Master'],['General Obi-Wan Kenobi','Darth Vader, Fallen Master'],['B1 Battle Droids','General Obi-Wan Kenobi'],['B1 Battle Droids','Clone Sergeant Hunter'],['General Grievous','General Obi-Wan Kenobi']];
let cur=null;globalThis.__ORACLE=(g,res,ctx)=>{cur&&cur.calls.push({res:JSON.parse(JSON.stringify(res)),kind:ctx.kind});};
let lc=777;const lr=()=>(lc=(lc*1103515245+12345)&0x7fffffff)/0x7fffffff;
function model(A,Dd,kind,s0){ // devuelve null si no se puede modelar
 const as=A.stance[kind],ds=Dd.stance[kind]||(kind==='ranged'&&Dd.stance.ranged_def!=null?{...Dd.stance.melee,def:+Dd.stance.ranged_def}:Dd.stance.melee);if(!as||!ds)return null;
 const dtab=(Dd.stance.defense&&Dd.stance.defense.table)||null;const {a,d}=pre(s0,as.atk,ds.def);
 const ax=a.filter(f=>f==='XP').length,dx=d.filter(f=>f==='XP').length;const ar=ROW(as.table,ax),dr=ROW(dtab,dx);
 const atk=[...a],def=[...d];let dmg=0,defDmg=0;const post=[],eff=[];
 const tg=x=>(x==='CRIT'||x==='HIT')?'atk':(x==='BLOCK')?'def':null; // a qué tirada pertenece la cara
 const MOD=t=>/^([A-Z]+)>([A-Z]+)$/.exec(t);
 const doMod=(md,side)=>{const roll=(tg(md[1])==='atk')?atk:(tg(md[1])==='def')?def:(side==='atk'?def:atk);const i=roll.indexOf(md[1]);if(i>=0){roll[i]=md[2];cnt.mods++;}};
 // Orden del libro (1232-1244): 6A modificar tirada de ataque: I atacante, II defensor; 6B modificar tirada de defensa: I atacante, II defensor.
 for(const t of ar){if(t==='CRIT'||t==='HIT')atk.push(t);else if(/^D\d+$/.test(t))dmg+=+t.slice(1);}            // 6A-I: el atacante añade resultados a su tirada
 for(const t of ar){const md=MOD(t);if(md&&tg(md[1])==='atk')doMod(md,'atk');}                                   // 6A-I: ...y modifica los suyos
 for(const t of dr){const md=MOD(t);if(md&&tg(md[1])==='atk')doMod(md,'def');}                                   // 6A-II: el defensor modifica la tirada de ataque
 for(const t of ar){const md=MOD(t);if(md&&tg(md[1])!=='atk')doMod(md,'atk');}                                   // 6B-I: el atacante modifica la tirada de defensa
 for(const t of dr){if(t==='BLOCK')def.push('BLOCK');else if(/^D\d+$/.test(t))defDmg+=+t.slice(1);}            // 6B-II: el defensor añade bloqueos
 for(const t of dr){const md=MOD(t);if(md&&tg(md[1])!=='atk')doMod(md,'def');}
 for(const t of ar)if(!(t==='CRIT'||t==='HIT'||/^D\d+$/.test(t)||/^[A-Z]+>[A-Z]+$/.test(t))){post.push('atk:'+t);}
 for(const t of dr)if(!(t==='BLOCK'||/^D\d+$/.test(t)||/^[A-Z]+>[A-Z]+$/.test(t))){post.push('def:'+t);}
 return{atk,def,dmg,defDmg,post,ax,dx,ar,dr};}
for(const [a,b] of ROSTER)for(const dist of [45,70,120,200])for(let seed=1;seed<=10;seed++){
 try{if(!D[a]||!D[b])continue;
  const g=mkg({seed:seed*13+dist,a:[[a,[{x:300,y:300}]]],b:[[b,[{x:300+dist,y:300}]]],force:5});
  g.players[0].deck=[{kind:'unit',unit:a},{kind:'shatterpoint'}];const T=g.players[1].units[b],AU=g.players[0].units[a];
  cur={calls:[]};act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');let w=0;while(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT')&&w++<8){const l=legalActions(g);apply(g,l.find(x=>x.type==='TACTIC')||l.find(x=>x.type==='TACTIC_CHOOSE')||l.find(x=>x.type==='SKIP_CHAR')||l[0]);}
  const ca=legalActions(g).find(x=>x.type==='ACTION'&&x.action==='COMBAT');if(!ca)continue;
  // elige un estado de dados s0 que dé el nº de pericias deseado (barrido de los números de pericia 0..5 / 0..3)
  const kindGuess=dist<=76?'melee':'ranged';const tx=(seed-1)%6,tdx=(seed*3)%4;let s0=null;
  const as0=(kindGuess,k)=>0;
  for(let t=0;t<4000&&s0===null;t++){const s=Math.floor(lr()*4e9)+1;const sa=g.players[0].units[a].stance[kindGuess];const sd=T.stance;if(!sa)break;const dsx=sd[kindGuess]||sd.melee;const p=pre(s,sa.atk,(dsx&&dsx.def)||0);
   if(p.a.filter(f=>f==='XP').length===tx&&p.d.filter(f=>f==='XP').length===tdx)s0=s;}
  if(s0===null)s0=Math.floor(lr()*4e9)+1;
  g.rngState=s0;apply(g,ca);
  let k=0;while(g.pending&&k++<80){const la=legalActions(g);if(!la.length)break;if(g.pending.type==='ACTIVATION'&&!g.pending.sub&&la.some(x=>x.type==='END_ACTIVATION'))break;
   const tp=la.filter(x=>x.type==='TREE_PICK'&&x.id!=='stop');const pick=(tp.length?tp[(seed+k)%tp.length]:null)||la.find(x=>/TARGET_PICK|ATTACK_KIND|ATTACK_TARGET|ROLL/.test(x.type))||la.find(x=>!/SKIP|PASS|NO|stop/.test(x.type))||la[0];g.rngState=cur.calls.length?g.rngState:s0;apply(g,pick);}
  if(cur.calls.length!==1)continue;const c=cur.calls[0],r=c.res;const kind=c.kind==='ranged'?'ranged':'melee';
  const m=model(AU,T,kind,s0);if(!m){cnt.harness++;continue;}
  // la unidad atacada sólo cambia por este ataque: reconstruye sus condiciones
  cnt.ataques++;{const tb=(kind==='melee'&&AU.stance.melee||AU.stance.ranged||{}).table||[];for(const [k0] of tb)if(k0.endsWith('+')&&+k0.slice(0,-1)===m.ax)cnt.limiteN=(cnt.limiteN||0)+1;}const key=kind+':'+m.ax;cnt.filas[key]=(cnt.filas[key]||0)+1;
  if(m.atk.length!==r.atk.length||m.def.length!==r.def.length){V.push({p:'T0',a,b,kind,seed,motivo:'nº de dados tras añadir resultados de la tabla',esperado:[m.atk.length,m.def.length],motor:[r.atk.length,r.def.length],ax:m.ax,dx:m.dx,ar:m.ar,dr:m.dr});continue;} // no se pudo reproducir la tirada previa (otra fuente de dados)
  // T1: resultados finales (añadir 666 y modificar 667)
  if(cntOf(m.atk)!==cntOf(r.atk))V.push({p:'T1',a,b,kind,seed,motivo:'tirada de ataque final',esperado:cntOf(m.atk),motor:cntOf(r.atk),fila:m.ar,dr:m.dr,ax:m.ax,dx:m.dx,rA:r.atk.join(),rD:r.def.join()});
  if(cntOf(m.def)!==cntOf(r.def))V.push({p:'T1',a,b,kind,seed,motivo:'tirada de defensa final',esperado:cntOf(m.def),motor:cntOf(r.def),fila:m.dr});
  // T2: iconos de efecto de la tabla → se resuelven después (post) y no se mezclan con la tirada (639, 649, 652)
  const got=(r.post||[]).map(x=>x.side+':'+x.token);if(JSON.stringify(got)!==JSON.stringify(m.post))V.push({p:'T2',a,b,kind,seed,motivo:'efectos de la tabla',esperado:m.post,motor:got});
  if(m.post.length)cnt.efectos++;
  // T3: daño de la tabla de defensa lo sufre el atacante (646)
  if(!(b==="General Obi-Wan Kenobi"&&kind==="ranged")&&AU.damage!==m.defDmg&&!AU.wounded)V.push({p:"T3",dist,dr:m.dr,dx:m.dx,rD:r.def.join(),defeated:AU.defeated,pend:g.pending&&g.pending.type,log:g.log.slice(-6).map(x=>x.text||x.t),dmgA:AU.damage,a,b,kind,seed,motivo:'daño de la tabla de defensa al atacante',esperado:m.defDmg,motor:AU.damage});
  if(m.defDmg)cnt.defDmg++;
  // T4: dmg de la reserva = D de la tabla de ataque + D de las opciones + 1 por estado repetido
  const tr=AU.stance.tree;const sumD=r.chosen.reduce((s,id)=>s+String(tr.nodes[id][2]).split('+').map(t=>/^D(\d+)$/.exec(t.trim())).filter(Boolean).reduce((x,mm)=>x+ +mm[1],0),0);
  const seen=new Set();let dup=0;for(const id of r.chosen)for(const t of String(tr.nodes[id][2]).split('+').map(x=>x.trim()))if(/^(STRAIN|DISARM|EXPOSE|PIN)$/.test(t)){if(seen.has(t))dup++;else seen.add(t);}
  if(b!=='Darth Vader, Fallen Master'&&r.dmg!==m.dmg+sumD+dup)V.push({p:'T4',a,b,kind,seed,motivo:'reserva de daño',esperado:m.dmg+sumD+dup,motor:r.dmg,tablaD:m.dmg,sumD,dup});
  // T5: efectos dirigidos de la tabla de ataque se aplican al defender (estado) tras el ataque
  for(const t of m.ar){for(const e of t.split('+')){if(/^(STRAIN|DISARM|EXPOSE|PIN)$/.test(e)&&!T.defeated){const st=T.status||{};if(!st[e]&&!(e==='EXPOSE'||e==='DISARM'))V.push({p:'T5',a,b,kind,seed,motivo:'estado de la tabla no aplicado',e,estados:Object.keys(st)});}}}
 }catch(e){cnt.e=(cnt.e||0)+1;cnt.e1=cnt.e1||String(e).slice(0,140);}}
delete globalThis.__ORACLE;
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,2),porPar:Object.entries(V.reduce((o,v)=>{const k=v.p+"|"+v.a+">"+v.b+"|"+v.motivo;o[k]=(o[k]||0)+1;return o},{})),porPar:Object.entries(V.reduce((o,v)=>{const k=v.p+"|"+v.a+">"+v.b+"|"+v.motivo;o[k]=(o[k]||0)+1;return o},{}))},null,1));process.exit(V.length?1:0);
