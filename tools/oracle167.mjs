// Oráculo 167 — Stamina y Durability de las 136 cartas de Unidad frente a las IMÁGENES de las cartas (verificación visual 2026-12-29).
// audit/unit_cards_verified.json = valores leídos a ojo de cada carta (ui/assets/cards/*.jpg: icono rojo = Stamina, icono azul = Durability).
// Referencia = carta impresa, salvo 4 unidades con carta ACTUALIZADA en DOC50 v1.4 (B1 8/3, Padawan Learners 8/2, Queen Padmé 10/3, Ewok Trappers 8/2 [auditoría 180]): el dato más reciente manda. Sin fallos reales de datos (una primera lectura sólo con la imagen impresa los dio por erróneos y se revirtió).
import fs from 'fs';
import {mkg,D} from './rt.mjs';
const V=[];const viol=(id,m)=>{if(V.length<40)V.push(id+' '+m);};const cnt={};const c=k=>{cnt[k]=(cnt[k]||0)+1;};
const ref=JSON.parse(fs.readFileSync(new URL('../audit/unit_cards_verified.json',import.meta.url))).unidades;
const U2=JSON.parse(fs.readFileSync(new URL('../data/game_units.json',import.meta.url)));
const names=Object.keys(D);
if(names.length!==136||Object.keys(ref).length!==136)viol('n',`unidades ${names.length}/${Object.keys(ref).length}`);
for(const n of names){const r=ref[n];if(!r){viol('sin-ref',n);continue;}
  if(+D[n].stamina!==r.stamina)viol('stamina',`${n}: datos ${D[n].stamina} carta ${r.stamina}`);
  if(+D[n].durability!==r.durability)viol('durability',`${n}: datos ${D[n].durability} carta ${r.durability}`);
  if(!r.fuente&&U2[n]&&(+U2[n].stamina!==r.stamina||+U2[n].durability!==r.durability))viol('game_units',`${n}: ${U2[n].stamina}/${U2[n].durability} vs carta ${r.stamina}/${r.durability}`);
  if(!fs.existsSync(new URL('../ui/'+D[n].img,import.meta.url)))viol('imagen',n);
  if(![2,3].includes(r.durability)||r.stamina<7||r.stamina>12)viol('rango',n);
  c('unidad');}
// el motor usa esos valores al crear la partida (cada personaje parte con la Stamina de la carta, la Unidad con su Durability)
for(const n of ['B1 Battle Droids','Padawan Learners','Queen Padmé Amidala','Chewie',"Darth Vader, The Emperor's Servant"]){
  const g=mkg({a:[[n,[{x:300,y:300}]]],b:[['B2 Battle Droids',[{x:700,y:700}]]],force:3});
  const U=Object.values(g.players[0].units)[0];const r=ref[n];
  if(U.stamina!==r.stamina||U.durability!==r.durability)viol('motor',`${n}: motor ${U.stamina}/${U.durability} carta ${r.stamina}/${r.durability}`);c('motor');}
if(cnt.unidad!==136)viol('muestra',JSON.stringify(cnt));
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo Stamina y Durability (números de las dos insignias); el rol, el nº de personajes, las etiquetas y las tablas de dados de cada Postura no se comparan aquí con la imagen (auditoría 168).','Lectura visual de las imágenes de ui/assets/cards (copia de las cartas oficiales); no se pudo leer la carta original del mod.','Repetir: python3 tools/unit_montage.py (desde la raíz) y comparar /tmp/mc/units_N.png.']}));
