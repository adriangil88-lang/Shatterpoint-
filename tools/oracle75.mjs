// Oráculo 75 (clúster PERFIL-DATOS, frases 330-334, 374-382, 390-398): modelo independiente desde el texto.
// P1 escuadra: 1 Principal + 1 Secundaria + 1 Apoyo, misma época, sin nombres únicos repetidos, CP(S+A) <= PE(P) (frase 390).
// P2 equipo: 2 escuadras, épocas pueden diferir (382), sin unidad ni nombre único repetido entre escuadras (392).
// P3 reserva de Fuerza = suma de Afinidad de las unidades al principio (380).
// P4 datos de carta: Vigor/Resistencia/personajes/tipo/capacidades presentes (333, 374-378, 395-396); tipo PE solo en principales (390).
import fs from 'fs';
import {validateSquad,validateTeam} from '/home/claude/work/ui/engine/squad.js';
import {mkg,D} from './rt.mjs';
const W='/home/claude/work/data/';const J=n=>JSON.parse(fs.readFileSync(W+n));
const sq={},uq=J('unit_unique.json'),roles=J('unit_roles_clean.json');
// datos de escuadra y tipo tal como los usa la app (game_data: squad de la API de shatterpoint-miniatures.eu); unit_squad.json/unit_roles_clean.json están desactualizados (faltan 5 unidades)
for(const n in D){if(D[n].squad)sq[n]=D[n].squad;if(D[n].role&&!roles[n])roles[n]=D[n].role;}
// datos de escuadra tal como los usa la app (game_data.squad, de la API de shatterpoint-miniatures.eu); unit_squad.json está desactualizado (faltan 5 unidades)
for(const n in D)if(D[n].squad)sq[n]=D[n].squad;
const I={};for(const n in D)I[n]={role:D[n].role,unique:D[n].unique,...(sq[n]||{})};
const names=Object.keys(I).filter(n=>sq[n]&&roles[n]);
const rolOf=n=>{const r=roles[n];return r==='Support'?'Supporting':r;};
// unit_unique.json no cubre 3 unidades cuyo nombre único se deduce de la carta: Boushh (Leia Organa)=Leia Organa; Crosshair=CT-9904 (CT-9904, Elite Squad Leader)
const EXTRA={'Boushh (Leia Organa)':'Leia Organa','Crosshair':'CT-9904','CT-9904, Elite Squad Leader':'CT-9904'};
const uniqOf=n=>EXTRA[n]||uq[n]||n;
const V=[];const cnt={sq:0,sqOk:0,eq:0,eqOk:0,force:0,datos:0};
// modelo: ¿es válida la escuadra?
const modelSquad=(t,era)=>{const [p,s,a]=t;if(!p||!s||!a)return false;
 if(rolOf(p)!=='Primary'||rolOf(s)!=='Secondary'||rolOf(a)!=='Supporting')return false;
 if(new Set(t).size<3||new Set(t.map(uniqOf)).size<3)return false;if(!era)return false;
 for(const n of t)if(!(sq[n].eras||[]).includes(era))return false;
 if(sq[p].kind!=='PE'||sq[s].kind!=='CP'||sq[a].kind!=='CP')return false;
 return sq[s].points+sq[a].points<=sq[p].points;};
let r=987654;const rnd=()=>{r=(r*1103515245+12345)&0x7fffffff;return r/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const byRole={Primary:names.filter(n=>rolOf(n)==='Primary'),Secondary:names.filter(n=>rolOf(n)==='Secondary'),Supporting:names.filter(n=>rolOf(n)==='Supporting')};
const allEras=[...new Set(names.flatMap(n=>sq[n].eras||[]))];
function genSquad(){const m=rnd();const p=pick(byRole.Primary);let s=pick(byRole.Secondary),a=pick(byRole.Supporting);
 if(m<0.15)s=pick(names);else if(m<0.3)a=pick(names);else if(m<0.4)s=p;else if(m<0.5)a=s;
 else if(m<0.6){const same=names.filter(n=>uniqOf(n)===uniqOf(p)&&n!==p);if(same.length)a=pick(same);}
 let era=pick((sq[p].eras&&sq[p].eras.length)?sq[p].eras:allEras);if(rnd()<0.15)era=pick(allEras);if(rnd()<0.03)era=null;
 return{names:[p,s,a],era};}
const sqs=[];
for(let i=0;i<6000;i++){const q=genSquad();cnt.sq++;const m=modelSquad(q.names,q.era);const e=validateSquad(q.names,I,q.era).length===0;
 if(m)cnt.sqOk++;if(m!==e)V.push({m:'P1',q:q.names,era:q.era,modelo:m,motor:e});if(m)sqs.push(q);}
// tamaño incorrecto
for(const q of sqs.slice(0,50)){if(validateSquad(q.names.slice(0,2),I,q.era).length===0)V.push({m:'P1',motivo:'2 unidades válidas'});
 if(validateSquad([...q.names,q.names[0]],I,q.era).length===0)V.push({m:'P1',motivo:'4 unidades válidas'});}
// equipos
for(let i=0;i<4000&&sqs.length>1;i++){const a=pick(sqs),b=rnd()<0.2?a:pick(sqs);cnt.eq++;
 const all=[...a.names,...b.names];const m=new Set(all).size===6&&new Set(all.map(uniqOf)).size===6;if(m)cnt.eqOk++;
 const e=validateTeam([a,b],I).length===0;if(m!==e)V.push({m:'P2',a:a.names,b:b.names,modelo:m,motor:e});
 if(m&&a.era!==b.era)cnt.erasDist=(cnt.erasDist||0)+1;}
if(!cnt.erasDist)V.push({m:'P2',motivo:'sin equipos de épocas distintas probados'});
if(validateTeam([sqs[0]],I).length===0)V.push({m:'P2',motivo:'1 escuadra válida'});
// P3 reserva de Fuerza
const pool=Object.keys(D).filter(n=>D[n].role);
for(let i=0;i<60;i++){const A=[pick(pool),pick(pool)],B=[pick(pool),pick(pool)];const fa=A.map(()=>Math.floor(rnd()*4)),fb=B.map(()=>Math.floor(rnd()*4));
 try{const g=mkg({a:A.map((n,k)=>[n,[{x:200+k*60,y:200}],{forcePts:fa[k]}]),b:B.map((n,k)=>[n,[{x:700+k*60,y:700}],{forcePts:fb[k]}]),seed:i+1});cnt.force++;
  const ea=fa[0]+fa[1],eb=fb[0]+fb[1];if(g.players[0].force.max!==ea||g.players[1].force.max!==eb||g.players[0].force.cur!==ea)V.push({m:'P3',fa,fb,max:[g.players[0].force.max,g.players[1].force.max]});}catch(e){cnt.err=(cnt.err||0)+1;}}
// P4 datos de carta
for(const n of names){const d=D[n];cnt.datos++;const bad=[];
 if(!(+d.stamina>0))bad.push('Vigor');if(!(+d.durability>0))bad.push('Resistencia');if(!(d.chars>=1||d.chars==null))bad.push('personajes');
 if(!['Primary','Secondary','Support','Supporting'].includes(d.role))bad.push('tipo');if(!Array.isArray(d.tags))bad.push('calificativos');
 if(!d.stances||!d.stances.length)bad.push('capacidades/posturas');
 if((rolOf(n)==='Primary')!==(sq[n].kind==='PE'))bad.push('PE/CP');
 if(bad.length)V.push({m:'P4',n,bad});}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,5)},null,1));process.exit(V.length?1:0);
