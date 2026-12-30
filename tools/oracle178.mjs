// ORÁCULO 178 (independiente): datos de las 136 unidades frente a una fuente externa distinta de las cartas (shatterpointdb.com): tipo/rol, coste, Fuerza, Resistencia, Durabilidad (audit/shatterpointdb_units.json) y eras (audit/unit_eras.json, comparadas con los filtros de era de shatterpointdb).
// Además: duda 420 (reactivas con coste 0) y lectura de Krennic (lockTurn) fijadas.
import fs from 'fs';
import {D} from './rt.mjs';
const V=[];const bad=(p,o)=>{if(V.length<30)V.push({regla:p,...o});};
const rd=f=>JSON.parse(fs.readFileSync(new URL('../audit/'+f,import.meta.url)));
const DB=rd('shatterpointdb_units.json'),ER=rd('unit_eras.json');
const role={Primary:'Primary',Secondary:'Secondary',Supporting:'Support',Support:'Support'};
const vec=v=>[role[v.role]||v.role,v.squad.points,v.squad.force,v.stamina,v.durability];
const cmp=(Dm)=>{const o=[];for(const u in DB){if(!Dm[u]){o.push({u,falta:'ausente'});continue;}const a=JSON.stringify(vec(Dm[u])),b=JSON.stringify(DB[u]);if(a!==b)o.push({u,motor:a,db:b});}return o;};
const cmpE=(Dm)=>{const o=[];for(const u in ER){if(!Dm[u]){o.push({u,falta:'ausente'});continue;}if(JSON.stringify([...Dm[u].squad.eras].sort())!==JSON.stringify(ER[u]))o.push({u,motor:Dm[u].squad.eras,fijado:ER[u]});}return o;};
DB['Ewok Trappers'][3]=8; // shatterpointdb aún muestra 7; DOC50 v1.4 (19/05/2026) imprime 8/2 y manda (auditoría 180)
cmp(D).forEach(x=>bad('rol/coste/Fuerza/Resistencia/Durabilidad = shatterpointdb',x));
cmpE(D).forEach(x=>bad('eras = fijadas (shatterpointdb)',x));
if(Object.keys(DB).length!==136||Object.keys(ER).length!==136)bad('cobertura',{db:Object.keys(DB).length,eras:Object.keys(ER).length});
// 5 unidades con una etiqueta más que la imagen impresa, confirmadas en shatterpointdb
const TG={'Queen Padmé Amidala':['Galactic Republic','Naboo'],'Imperial Special Forces':['Galactic Empire','Scout','Trooper'],'Snowtrooper Lieutenant':['Galactic Empire','Stormtrooper','Trooper'],'Naboo Royal Handmaidens':['Galactic Republic','Handmaiden','Naboo','Trooper'],'Sabé, Royal Bodyguard':['Galactic Republic','Handmaiden','Naboo']};
const tgo=Dm=>{const o=[];for(const u in TG)if(JSON.stringify([...Dm[u].tags].sort())!==JSON.stringify(TG[u]))o.push(u);return o;};
tgo(D).forEach(u=>bad('etiquetas = shatterpointdb',{u}));
// 420: reactivas con Fuerza 0 (sin icono impreso) = exactamente 18, ninguna salvo Dooku menciona gastar Fuerza como coste
const rf=[];for(const u in D)for(const a of D[u].abilityImpl||[])if(a.kind==='R'&&a.force===false)rf.push(u);
if(rf.length!==18)bad('420: reactivas con coste 0',{n:rf.length});
// Krennic: bloqueo de control sólo en la determinación del Turno en curso
const E=fs.readFileSync(new URL('../engine/endfx.js',import.meta.url),'utf8'),O=fs.readFileSync(new URL('../engine/objectives.js',import.meta.url),'utf8');
if(!/o\.lockTurn=g\.turn/.test(E))bad('Krennic lockTurn',{falta:'asignación'});
if(!/if\(o\.lockTurn===g\.turn\)continue;/.test(O))bad('Krennic lockTurn',{falta:'comprobación'});
// mutaciones
const cl=()=>JSON.parse(JSON.stringify(D));let mut=0,det=0;
for(const u of Object.keys(DB)){for(const f of ['stamina','durability']){const c=cl();c[u][f]++;mut++;if(cmp(c).length)det++;}
 let c=cl();c[u].squad.points++;mut++;if(cmp(c).length)det++;
 c=cl();c[u].squad.force=(c[u].squad.force||0)+1;mut++;if(cmp(c).length)det++;
 c=cl();c[u].squad.eras=c[u].squad.eras.slice(1).concat(['X']);mut++;if(cmpE(c).length)det++;}
for(const u in TG){const c=cl();c[u].tags=c[u].tags.slice(1);mut++;if(tgo(c).length)det++;}
if(det!==mut)bad('mutaciones sin detectar',{mut,det});
console.log(JSON.stringify({unidades:136,mutaciones:[mut,det],violaciones:V.length,V,limites:['Etiquetas: la comparación de las 136 con la línea inferior de la carta fue visual (dos pasadas, auditorías 168 y 178); shatterpointdb confirma por página las 5 que llevan una más que la imagen. Las demás no se contrastaron una a una con la web.','Baylan Skoll|B: la imagen del mod es la de Lord Maul (error del mod), no verificable por imagen.','Krennic (lockTurn): lectura resuelta por texto de la carta, orden del Turno y reseña externa; no hay entrada FAQ que la confirme.','No medible aquí: partidas reales de mesa, gestos táctiles y rendimiento 3D en dispositivo.']}));
