// ORÁCULO 180 (independiente): hoja «UNIT UPDATES» de DOC50 v1.4 (19/05/2026), leída a ojo carta a carta (20 unidades): Resistencia/Durabilidad impresas, coste y Fuerza de Veers y CT-9904, Infiltración a ⊕2 y lista de cambios de la actualización 2026.
import {D} from './rt.mjs';
const V=[];const bad=(p,o)=>{if(V.length<30)V.push({regla:p,...o});};
const P={'B1 Battle Droids':[8,3],'B2 Battle Droids':[8,2],'General Veers, Tactical Genius':[9,3],'Snowtrooper Lieutenant':[9,2],'Snowtroopers':[8,2],'Imperial Special Forces':[8,2],'CT-9904, Elite Squad Leader':[9,3],'Elite Squad Troopers':[8,2],'Captain Cassian Andor':[10,3],'Rebel Commandos':[8,2],'Baze Malbus and Chirrut Imwe':[9,2],'Naboo Royal Handmaidens':[8,2],'Queen Padmé Amidala':[10,3],'Sabé, Royal Bodyguard':[9,2],'RC-1138 "Boss"':[10,3],'"Sev" and "Scorch"':[8,2],'Jedi Master Kit Fisto':[10,3],'Padawan Learners':[8,2],'Ewok Hunters':[8,2],'Ewok Trappers':[8,2]};
const cmp=Dm=>{const o=[];for(const u in P){const x=Dm[u];if(!x){o.push({u,falta:'ausente'});continue;}if(x.stamina!==P[u][0]||x.durability!==P[u][1])o.push({u,motor:[x.stamina,x.durability],doc50:P[u]});}return o;};
cmp(D).forEach(x=>bad('DOC50 v1.4: Resistencia/Durabilidad',x));
const S=(u,pts,f)=>{const q=D[u].squad;if(q.points!==pts||q.force!==f)bad('DOC50 v1.4: coste/Fuerza',{u,motor:[q.points,q.force],doc50:[pts,f]});};
S('General Veers, Tactical Genius',8,3);S('CT-9904, Elite Squad Leader',8,2);S('ES-04, Firebrand',4,0);S('Elite Squad Troopers',4,0);
if(JSON.stringify(D['General Veers, Tactical Genius'].squad.eras)!=='["Age of Rebellion"]')bad('Veers: era corregida a Age of Rebellion',{eras:D['General Veers, Tactical Genius'].squad.eras});
for(const u of ['Imperial Special Forces','Rebel Commandos']){const a=D[u].abilityImpl.find(a=>a.name==='Infiltration');if(!a||!/\[RANGE\]2 of the first placed/.test(a.text))bad('Infiltración a ⊕2',{u});}
const cl=()=>JSON.parse(JSON.stringify(D));let mut=0,det=0;
for(const u of Object.keys(P))for(const f of ['stamina','durability']){const c=cl();c[u][f]++;mut++;if(cmp(c).length)det++;}
if(det!==mut)bad('mutaciones sin detectar',{mut,det});
console.log(JSON.stringify({unidades:20,mutaciones:[mut,det],violaciones:V.length,V,limites:['Lectura visual de la hoja UNIT UPDATES (páginas 1-11 de DOC50 v1.4); el texto de las capacidades de esas unidades lo fija oracle170 y las Posturas oracle176.','shatterpointdb aún muestra Ewok Trappers con Resistencia 7: la carta DOC50 v1.4 imprime 8 y manda (fallo corregido en esta auditoría).','No medible aquí: partidas reales de mesa, gestos táctiles y rendimiento 3D en dispositivo.']}));
