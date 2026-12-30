// ORÁCULO 177 (independiente): datos de carta de unidad (Resistencia, Durabilidad, nº de personajes, rol, coste PC/SP, Fuerza) frente a las imágenes de carta del mod (revisión visual de 126 unidades, audit/unit_cards_back_verified.json).
// Excepciones por prioridad de fuente (el dato más reciente manda): B1 Battle Droids 8/3 (imagen 9/2), Padawan Learners Stamina 8 (imagen 7), Queen Padmé Stamina 10 (imagen 9): DOC50 v1.4.
import fs from 'fs';
import {D} from './rt.mjs';
const V=[];const bad=(p,o)=>{if(V.length<30)V.push({regla:p,...o});};
const P=JSON.parse(fs.readFileSync(new URL('../audit/unit_cards_back_verified.json',import.meta.url)));
const vec=v=>[v.stamina,v.durability,v.chars,v.role,v.squad&&v.squad.points,v.squad&&v.squad.kind,v.squad&&v.squad.force];
const cmp=(Pm,Dm)=>{const o=[];for(const u in Pm){if(!Dm[u]){o.push({u,falta:'ausente'});continue;}const a=JSON.stringify(vec(Dm[u])),b=JSON.stringify(Pm[u]);if(a!==b)o.push({u,motor:a,fijado:b});}
 for(const u in Dm)if(Dm[u].stamina!==undefined&&!(u in Pm))o.push({u,falta:'no fijada'});return o;};
cmp(P,D).forEach(x=>bad('carta de unidad = fijada',x));
const DOC={'Ewok Trappers':[8,2],'B1 Battle Droids':[8,3],'Padawan Learners':[8,2],'Queen Padmé Amidala':[10,3]};
for(const u in DOC)if(!D[u]||D[u].stamina!==DOC[u][0]||D[u].durability!==DOC[u][1])bad('DOC50 v1.4 manda',{u,got:D[u]&&[D[u].stamina,D[u].durability],want:DOC[u]});
const clone=JSON.parse(JSON.stringify(D));let mut=0,det=0;
for(const u of Object.keys(P)){for(const f of ['stamina','durability','chars']){const old=clone[u][f];clone[u][f]=old+1;mut++;if(cmp(P,clone).length)det++;clone[u][f]=old;}
 const o2=clone[u].squad.points;clone[u].squad.points=o2+1;mut++;if(cmp(P,clone).length)det++;clone[u].squad.points=o2;}
if(det!==mut)bad('mutaciones sin detectar',{mut,det});
console.log(JSON.stringify({unidadesFijadas:Object.keys(P).length,mutaciones:[mut,det],violaciones:V.length,V,limites:['Se fijan 136 unidades; 126 tienen imagen del mod revisada ahora, el resto solo la carta impresa de auditorías anteriores. Revisión visual a ojo de la parte delantera (Resistencia/Durabilidad) de 125 cartas y del dorso (coste, Fuerza, rol, nº de personajes) de 128; las etiquetas se repasaron a ojo y no están fijadas en el fichero.','Faltan imágenes del mod (CDN de asmodee) en 16 cartas: Boba Fett On Contract, Bossk, Dengar, IG-88B, Ki-Adi-Mundi (delante), Lando, Lobot, Padawan Learners (dorso), Wing Guard; Aurra Sing, Baylan, C-3PO, Rex, Lord Maul, Gar Saxon, Cassian y otras no tienen una de las dos caras.','Dorsos del mod mal emparejados (no verificables en coste/Fuerza): Fil’s Clones, Jedi Master Kit Fisto, Nahdar Vebb, Darth Vader Fallen Master.','Habilidades de carta: no se comparan aquí (anclan otros oráculos). La era no se imprime en la carta; viene de shatterpoint-miniatures.eu y no es verificable con la imagen.']}));
