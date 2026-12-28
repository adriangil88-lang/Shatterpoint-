// ORÁCULO 78 (independiente): clúster EQUIPO-ESCUADRAS (frases 750-766, 768, 770-771).
//  Q1 exhaustivo: para toda Principal, época elegible y toda pareja Secundaria×Apoyo, validez = misma época que se escogió entre las de la Principal (757-758, 770), CP(S+A) ≤ PE(P) (764, 771), sin nombre único repetido (753), exactamente 1 P + 1 S + 1 A (755, 765).
//  Q2 selector de unidades: la lista de candidatos para Secundaria/Apoyo es justo la de la misma época y sin nombre único repetido (756, 760, 770).
//  Q3 los equipos que fabrican randomTeam y el autoaprendizaje de escuadras (SquadLearner) son siempre válidos: 2 escuadras de 3 unidades (750, 752, 753) y las escuadras de un equipo pueden ser de épocas distintas.
import fs from 'fs';
import {validateSquad,validateTeam,candidates,randomSquad,randomTeam} from '/home/claude/work/ui/engine/squad.js';
import {SquadLearner} from '/home/claude/work/ui/engine/ai/squadlearn.js';
import {D} from './rt.mjs';
const W='/home/claude/work/data/';const J=n=>JSON.parse(fs.readFileSync(W+n));
const sq={},uq=J('unit_unique.json'),roles=J('unit_roles_clean.json');
// datos de escuadra y tipo tal como los usa la app (game_data: squad de la API de shatterpoint-miniatures.eu); unit_squad.json/unit_roles_clean.json están desactualizados (faltan 5 unidades)
for(const n in D){if(D[n].squad)sq[n]=D[n].squad;if(D[n].role&&!roles[n])roles[n]=D[n].role;}
// datos de escuadra tal como los usa la app (game_data.squad, de la API de shatterpoint-miniatures.eu); unit_squad.json está desactualizado (faltan 5 unidades)
for(const n in D)if(D[n].squad)sq[n]=D[n].squad;
const I={};for(const n in D)I[n]={role:D[n].role,unique:D[n].unique,...(sq[n]||{})};
const names=Object.keys(I).filter(n=>sq[n]&&roles[n]);
const rolOf=n=>roles[n]==='Support'?'Supporting':roles[n];
const EXTRA={'Boushh (Leia Organa)':'Leia Organa','Crosshair':'CT-9904','CT-9904, Elite Squad Leader':'CT-9904'};
const uniqOf=n=>EXTRA[n]||uq[n]||n;
const P=names.filter(n=>rolOf(n)==='Primary'),S=names.filter(n=>rolOf(n)==='Secondary'),A=names.filter(n=>rolOf(n)==='Supporting');
const V=[],cnt={pares:0,validas:0,limitePE:0,cand:0,equipos:0,erasDist:0,aprend:0};
const model=(p,s,a,era)=>{if(!era||!(sq[p].eras||[]).includes(era))return false;
 for(const n of [s,a])if(!(sq[n].eras||[]).includes(era))return false;
 if(new Set([p,s,a].map(uniqOf)).size<3)return false;
 return sq[s].points+sq[a].points<=sq[p].points;};
// Q1
for(const p of P)for(const era of sq[p].eras||[]){
 const Se=S.filter(n=>(sq[n].eras||[]).includes(era)),Ae=A.filter(n=>(sq[n].eras||[]).includes(era));
 for(const s of Se)for(const a of Ae){cnt.pares++;const m=model(p,s,a,era);const e=validateSquad([p,s,a],I,era).length===0;if(m)cnt.validas++;
  if(sq[s].points+sq[a].points===sq[p].points||sq[s].points+sq[a].points===sq[p].points+1)cnt.limitePE++;
  if(m!==e)V.push({p:'Q1',unidades:[p,s,a],era,modelo:m,motor:e});}
 // época no elegible para la Principal
 for(const era2 of [...new Set(names.flatMap(n=>sq[n].eras||[]))])if(!(sq[p].eras||[]).includes(era2)&&Se.length){const s=S.find(n=>(sq[n].eras||[]).includes(era2)),a=A.find(n=>(sq[n].eras||[]).includes(era2));if(s&&a&&validateSquad([p,s,a],I,era2).length===0)V.push({p:'Q1',motivo:'época que la Principal no tiene',p0:p,era2});}
 if(V.length>20)break;}
// Q2 candidatos
for(const p of P)for(const era of sq[p].eras||[]){
 const es=n=>(sq[n].eras||[]).includes(era)&&uniqOf(n)!==uniqOf(p)&&n!==p;
 for(const [rol,pool] of [['Secondary',S],['Supporting',A]]){cnt.cand++;
  const exp=pool.filter(es).sort().join('|'),got=candidates(rol,[p],I,era).slice().sort().join('|');
  if(exp!==got)V.push({p:"Q2",unidad:p,era,rol,sobra:got.split("|").filter(x=>!exp.split("|").includes(x)),falta:exp.split("|").filter(x=>!got.split("|").includes(x))});}
 const s=S.find(es);if(s){const exp=A.filter(n=>es(n)&&uniqOf(n)!==uniqOf(s)&&n!==s).sort().join('|'),got=candidates('Supporting',[p,s],I,era).slice().sort().join('|');
  if(exp!==got)V.push({p:'Q2',unidad:p,era,rol:'Supporting tras Secundaria',esperado:exp.split('|').length,motor:got.split('|').length});}}
// Q3 equipos fabricados
let r=424242;const rnd=()=>{r=(r*1103515245+12345)&0x7fffffff;return r/0x7fffffff;};
const okTeam=T=>{if(!T||T.length!==2)return false;const all=[];for(const q of T){if(q.names.length!==3||!model(q.names[0],q.names[1],q.names[2],q.era)||rolOf(q.names[0])!=='Primary'||rolOf(q.names[1])!=='Secondary'||rolOf(q.names[2])!=='Supporting')return false;all.push(...q.names);}
 return new Set(all).size===6&&new Set(all.map(uniqOf)).size===6;};
for(let i=0;i<1500;i++){const T=randomTeam(I,rnd);if(!T)continue;cnt.equipos++;if(T[0].era!==T[1].era)cnt.erasDist++;if(!okTeam(T))V.push({p:'Q3',motivo:'randomTeam inválido',T});}
const L=new SquadLearner();
for(let i=0;i<300;i++){const en=randomTeam(I,rnd);const T=L.choose(I,rnd,en?en.flatMap(q=>q.names):[]);cnt.aprend++;if(!okTeam(T))V.push({p:'Q3',motivo:'equipo del autoaprendizaje inválido',T});if(T)L.observe(T.flatMap(q=>q.names),en?en.flatMap(q=>q.names):[],I,rnd()<0.5?1:0);}
// tamaño de escuadra/equipo (752, 755, 765)
{const p=P[0],era=(sq[p].eras||[])[0];const s=S.find(n=>(sq[n].eras||[]).includes(era)),a=A.find(n=>(sq[n].eras||[]).includes(era));
 for(const t of [[p,s],[p,s,a,a],[p],[]])if(validateSquad(t,I,era).length===0)V.push({p:'Q1',motivo:'escuadra de '+t.length+' unidades válida'});
 const T=randomTeam(I,rnd);if(validateTeam([T[0]],I).length===0)V.push({p:'Q3',motivo:'equipo de 1 escuadra válido'});if(validateTeam([T[0],T[1],T[0]],I).length===0)V.push({p:'Q3',motivo:'equipo de 3 escuadras válido'});}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,5)},null,1));process.exit(V.length?1:0);
