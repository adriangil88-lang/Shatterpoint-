// ORÁCULO 179 (independiente): etiquetas de las 136 unidades frente a la página de cada personaje en shatterpointdb.com (audit/shatterpointdb_tags.json).
// Kallus, Boba Fett y Lando muestran en la web (y en game_data) la unión de las opciones de «elegir al final de la preparación»; el motor las retira hasta elegir (game.js, choose_tags).
import fs from 'fs';
import {D} from './rt.mjs';
const V=[];const bad=(p,o)=>{if(V.length<30)V.push({regla:p,...o});};
const T=JSON.parse(fs.readFileSync(new URL('../audit/shatterpointdb_tags.json',import.meta.url)));
const cmp=Dm=>{const o=[];for(const u in T){if(!Dm[u]){o.push({u,falta:'ausente'});continue;}if(JSON.stringify([...Dm[u].tags].sort())!==JSON.stringify([...T[u]].sort()))o.push({u,motor:Dm[u].tags,db:T[u]});}
 for(const u in Dm)if(Dm[u].stamina!==undefined&&!(u in T))o.push({u,falta:'no fijada'});return o;};
cmp(D).forEach(x=>bad('etiquetas = shatterpointdb',x));
// las unidades con elección de etiquetas: la elección debe cubrir todas las etiquetas que la unión añade a la carta impresa
const ch={'Agent Kallus, Inside Man':['Galactic Empire','Spy','Trooper','Rebel Alliance','Scoundrel','Spectre'],'Boba Fett, On Contract':['Galactic Empire','Scoundrel'],'Lando Calrissian, Galactic Entrepreneur':['Galactic Empire','Rebel Alliance']};
for(const u in ch){const got=new Set();for(const a of D[u].abilityImpl||[]){const parts=a.impl&&a.impl.type==='multi'?a.impl.parts:[a.impl];for(const p of parts)if(p&&p.ops)for(const o of p.ops)if(o.op==='choose_tags')for(const c of o.choices)c.tags.forEach(t=>got.add(t));}
 if(JSON.stringify([...got].sort())!==JSON.stringify([...ch[u]].sort()))bad('choose_tags cubre la unión',{u,got:[...got]});}
const G=fs.readFileSync(new URL('../engine/game.js',import.meta.url),'utf8');
if(!/Etiquetas que solo se tienen tras elegir/.test(G))bad('motor retira etiquetas por elegir',{falta:'bloque'});
const cl=()=>JSON.parse(JSON.stringify(D));let mut=0,det=0;
for(const u of Object.keys(T)){let c=cl();c[u].tags=c[u].tags.slice(1);mut++;if(cmp(c).length)det++;
 c=cl();c[u].tags=[...c[u].tags,'Zzz'];mut++;if(cmp(c).length)det++;}
if(det!==mut)bad('mutaciones sin detectar',{mut,det});
console.log(JSON.stringify({unidades:Object.keys(T).length,mutaciones:[mut,det],violaciones:V.length,V,limites:['Etiquetas de Lando, Kallus y Boba Fett: la web lista la unión de las opciones; la carta impresa de Lando trae solo Bespin y Scoundrel (confirmado en una transcripción de terceros); la elección en partida se mide por el código, no por una partida real.','shatterpointdb es una base de la comunidad, no un documento oficial; coincide con la carta impresa y con DOC50 en las comprobaciones de las auditorías 168, 178 y 179.','Baylan Skoll|B no verificable por imagen (error del mod).','No medible aquí: partidas reales de mesa, gestos táctiles y rendimiento 3D en dispositivo.']}));
