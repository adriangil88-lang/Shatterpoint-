// Oráculo 172 — cartas de lista (mitad inferior) de DOC50: coste (SP Primaria / PC resto), rol, nº de personajes y Fuerza, frente a game_data.json.
// 12 cartas transcritas a ojo en audit/doc50_list_cards.json (son todas las cartas de lista de DOC50). Resultado: 12/12 coinciden.
import fs from 'fs';
import {mkg,D} from './rt.mjs';
const V=[];const viol=(id,m)=>{if(V.length<40)V.push(id+' '+m);};const cnt={};const c=k=>{cnt[k]=(cnt[k]||0)+1;};
const J=JSON.parse(fs.readFileSync(new URL('../audit/doc50_list_cards.json',import.meta.url))).cartas;
for(const e of J){const d=D[e.unidad];if(!d){viol('unidad',e.unidad);continue;}const s=d.squad||{};
  if(s.points!==e.coste)viol('coste',`${e.unidad}: datos ${s.points} carta ${e.coste}`);
  if(s.force!==e.fuerza)viol('fuerza',`${e.unidad}: datos ${s.force} carta ${e.fuerza}`);
  if(d.role!==e.rol)viol('rol',`${e.unidad}: ${d.role} carta ${e.rol}`);
  if(d.chars!==e.chars)viol('chars',`${e.unidad}: ${d.chars} carta ${e.chars}`);
  if((d.role==='Primary'?'SP':'PC')!==e.tipo)viol('tipo',e.unidad);
  // el motor crea la Unidad con ese rol y nº de personajes
  const g=mkg({a:[[e.unidad,Array.from({length:e.chars},(_,i)=>({x:300+i*40,y:300}))]],b:[['B2 Battle Droids',[{x:700,y:700}]]],force:3});
  const U=Object.values(g.players[0].units)[0];if(U.role!==e.rol||U.chars!==e.chars||(U.characters||[]).length!==e.chars)viol('motor',`${e.unidad}: ${U.role}/${U.chars}`);c('carta');}
if(cnt.carta!==12)viol('muestra',JSON.stringify(cnt));
// coherencia de las 136: tipo de escuadra según el rol, coste y Fuerza razonables
for(const n in D){const s=D[n].squad||{};c('unidad');
  const okKind=(D[n].role==='Primary'&&s.kind==='PE')||(D[n].role!=='Primary'&&s.kind==='CP');if(!okKind)viol('kind',`${n}: ${D[n].role}/${s.kind}`);
  if(!(s.points>=2&&s.points<=12))viol('puntos',`${n}: ${s.points}`);
  if(!(s.force>=0&&s.force<=6))viol('fuerza-rango',`${n}: ${s.force}`);
  if(D[n].role!=='Primary'&&s.force>2)viol('fuerza-sec',`${n}: ${s.force}`);}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo las 12 cartas de lista de DOC50; coste, Fuerza y era de las demás Unidades vienen de shatterpoint-miniatures.eu (campo squad.source) y no se compararon con imagen.','La facción del icono de la carta no se compara.','Árbol de combate (nodos): sin forma fiable de leerlo por OCR; sin comparar.']}));
