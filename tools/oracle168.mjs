// Oráculo 168 — etiquetas de las 136 cartas de Unidad frente a la línea inferior de cada carta (verificación visual 2026-12-29; DOC50 v1.4 manda sobre la imagen impresa).
import fs from 'fs';
import {mkg,D} from './rt.mjs';
const V=[];const viol=(id,m)=>{if(V.length<40)V.push(id+' '+m);};const cnt={};const c=k=>{cnt[k]=(cnt[k]||0)+1;};
const ref=JSON.parse(fs.readFileSync(new URL('../audit/unit_tags_verified.json',import.meta.url))).unidades;
const names=Object.keys(D);
if(names.length!==136||Object.keys(ref).length!==136)viol('n',`${names.length}/${Object.keys(ref).length}`);
const same=(a,b)=>JSON.stringify([...a].sort())===JSON.stringify([...b].sort());
for(const n of names){const r=ref[n];if(!r){viol('sin-ref',n);continue;}
  if(!same(D[n].tags||[],r))viol('tags',`${n}: datos ${D[n].tags} carta ${r}`);c('unidad');}
// el motor: cada unidad parte con las etiquetas de la carta, salvo las que se eligen al final de la preparación
const choose=new Set(['Agent Kallus, Inside Man','Boba Fett, On Contract','Lando Calrissian, Galactic Entrepreneur','Lando and R2-D2, Inside Job']);
for(const n of ['Sabé, Royal Bodyguard','Queen Padmé Amidala','Snowtrooper Lieutenant','Imperial Special Forces','Naboo Royal Handmaidens','Chewie']){
  const g=mkg({a:[[n,[{x:300,y:300}]]],b:[['B2 Battle Droids',[{x:700,y:700}]]],force:3});
  const U=Object.values(g.players[0].units)[0];
  if(!same(U.tags||[],ref[n]))viol('motor',`${n}: motor ${U.tags} carta ${ref[n]}`);c('motor');}
// Las elegidas en preparación: las etiquetas base del motor son un subconjunto de la carta
for(const n of choose){if(!D[n])continue;const g=mkg({a:[[n,[{x:300,y:300}]]],b:[['B2 Battle Droids',[{x:700,y:700}]]],force:3});
  const U=Object.values(g.players[0].units)[0];const base=U.baseTags||U.tags||[];
  if(!base.every(t=>ref[n].includes(t)))viol('base',`${n}: ${base}`);c('eleccion');}
if(cnt.unidad!==136)viol('muestra',JSON.stringify(cnt));
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Etiquetas de las cartas leídas a ojo (montajes de la línea inferior); el nº de personajes y las tablas de dados de las Posturas no se comparan aquí.','La referencia de las 5 unidades con carta actualizada es DOC50 v1.4, no la imagen impresa.']}));
