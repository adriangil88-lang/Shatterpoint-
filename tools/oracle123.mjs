// ORÁCULO 123 (independiente): FORMACIÓN DE ESCUADRAS PASO A PASO (750, 751, 754, 756, 760, 766, 768).
// Modelo desde el texto: el jugador trae un equipo de asalto = UN Set de Misión + 2 escuadras (750-752); las escuadras se crean antes de la partida eligiendo una combinación de unidades (754):
// primero se elige la unidad PRINCIPAL, que lidera la escuadra y fija la época (756, 757-758, 768); luego una SECUNDARIA y una de APOYO de la misma época (760, 770), sin repetir unidad ni nombre único (753)
// y con CP(S)+CP(A) ≤ PE(P) (764, 771). Pasos de formación (766): 1 principal → 2 secundaria+apoyo.
// Pruebas: (A) `candidates(rol, ya elegidas, época)` = modelo propio (rol, época, sin repetir ni nombre único) en 4000 estados; (B) `randomSquad`/`randomTeam` (lo que usan IA y red para crear escuadras antes de empezar) producen SIEMPRE equipos válidos según el modelo
// con la principal en primer lugar; (C) los pasos: tras fijar principal+época, ninguna candidata a secundaria/apoyo es de otra época ni de otro rol; elegir cualquier candidata de cada paso que quepa en PE da una escuadra válida; (D) equipo con 1 o 3 escuadras se rechaza (752).
import fs from 'fs';
import {candidates,randomSquad,randomTeam,validateSquad,validateTeam} from '/home/claude/work/ui/engine/squad.js';
import {D} from './rt.mjs';
const W='/home/claude/work/data/';const J=n=>JSON.parse(fs.readFileSync(W+n));
const uq=J('unit_unique.json'),sq={},roles={};
for(const n in D){if(D[n].squad)sq[n]=D[n].squad;if(D[n].role)roles[n]=D[n].role;}
const EXTRA={'Boushh (Leia Organa)':'Leia Organa','Crosshair':'CT-9904','CT-9904, Elite Squad Leader':'CT-9904'};
const uniqOf=n=>EXTRA[n]||uq[n]||n;
const I={};for(const n in D)I[n]={role:D[n].role,unique:D[n].unique,...(sq[n]||{})};
const rolOf=n=>roles[n]==='Support'?'Supporting':roles[n];
const names=Object.keys(I).filter(n=>sq[n]&&roles[n]);
const V=[],cnt={A:0,B:0,Bq:0,C:0,Cok:0,D:0};const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let r=20271203;const rnd=()=>{r=(r*1103515245+12345)&0x7fffffff;return r/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const byRole=ro=>names.filter(n=>rolOf(n)===ro);
const allEras=[...new Set(names.flatMap(n=>sq[n].eras||[]))];
const modelSquad=(t,era)=>{const [p,s,a]=t;if(!p||!s||!a)return false;if(rolOf(p)!=='Primary'||rolOf(s)!=='Secondary'||rolOf(a)!=='Supporting')return false;
 if(new Set(t).size<3||new Set(t.map(uniqOf)).size<3)return false;if(!era)return false;for(const n of t)if(!(sq[n].eras||[]).includes(era))return false;
 return sq[s].points+sq[a].points<=sq[p].points;};
// A: candidatos de un paso
for(let i=0;i<4000;i++){const ro=pick(['Secondary','Supporting']);const p=pick(byRole('Primary'));const chosen=[p];if(ro==='Supporting'&&rnd()<0.8)chosen.push(pick(byRole('Secondary')));
 const era=rnd()<0.85?pick(sq[p].eras&&sq[p].eras.length?sq[p].eras:allEras):pick(allEras);
 const got=candidates(ro,chosen,I,era).sort(),exp=names.filter(n=>rolOf(n)===ro&&!chosen.includes(n)&&!chosen.some(c=>uniqOf(c)===uniqOf(n))&&(sq[n].eras||[]).includes(era)).sort();cnt.A++;
 if(JSON.stringify(got)!==JSON.stringify(exp))bad('756/760/768 candidatas de cada paso (rol, época, sin repetir ni nombre único)',{ro,chosen,era,sobran:got.filter(x=>!exp.includes(x)),faltan:exp.filter(x=>!got.includes(x))});}
// B: generadores de equipos
for(let i=0;i<300;i++){const T=randomTeam(I,rnd);cnt.B++;if(!T){bad('754 las escuadras se pueden crear antes de la partida (randomTeam no devuelve equipo)',{i});continue;}
 if(T.length!==2)bad('750/752 el equipo tiene 2 escuadras',{n:T.length});
 const all=T.flatMap(q=>q.names);if(new Set(all).size!==6||new Set(all.map(uniqOf)).size!==6)bad('753 sin repetir unidad ni nombre único en el equipo',{all});
 for(const q of T){cnt.Bq++;if(!modelSquad(q.names,q.era))bad('755/766 escuadra generada válida (principal, secundaria, apoyo, época, PE)',{q});
  if(rolOf(q.names[0])!=='Primary')bad('756 la principal va primero',{q});}}
// C: pasos secuenciales
for(let i=0;i<1500;i++){const p=pick(byRole('Primary'));const eras=sq[p].eras||[];if(!eras.length)continue;const era=pick(eras);
 const S=candidates('Secondary',[p],I,era);if(!S.length)continue;const s=pick(S);const A=candidates('Supporting',[p,s],I,era);if(!A.length)continue;cnt.C++;
 for(const c of S)if(!(sq[c].eras||[]).includes(era)||rolOf(c)!=='Secondary')bad('760/770 la secundaria es de la misma época y rol',{c,era});
 const a=pick(A),fits=sq[s].points+sq[a].points<=sq[p].points;const ok=validateSquad([p,s,a],I,era).length===0;
 if(ok!==fits)bad('764/771 elegidas secundaria y apoyo candidatas, la escuadra vale sólo si CP ≤ PE',{p,s,a,era,fits,ok});else if(ok)cnt.Cok++;}
// D: tamaño del equipo (752)
{const sqa=randomTeam(I,rnd);const [a,b]=sqa;cnt.D++;
 if(validateTeam([a],I).length===0)bad('752 un equipo con 1 escuadra se rechaza',{});
 if(validateTeam([a,b,a],I).length===0)bad('752 un equipo con 3 escuadras se rechaza',{});
 if(validateTeam([a,b],I).length!==0)bad('752 un equipo de 2 escuadras válidas se acepta',{e:validateTeam([a,b],I)});}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['750-751: el Set de Misión único por equipo es un dato de interfaz (missionSets de 2 jugadores) y no lo valida validateTeam; no se ancla la parte «un único Set de Misión».','766/768 son el orden de los pasos de la interfaz de formación: se verifica por sus consecuencias (candidatas filtradas por principal y época), no el orden de las pantallas.','La validez de las épocas depende de los datos de squad de game_data.json (API shatterpoint-miniatures.eu), no del texto de la carta.','Reutiliza el modelo de oracle75 (misma tabla de nombres únicos).','Mutantes equivalentes (3): candidates que repite la elegida (el filtro de nombre único ya la excluye), randomSquad sin época y randomTeam sin exclusión (ambos se corrigen con la validación final y reintento).']}));
