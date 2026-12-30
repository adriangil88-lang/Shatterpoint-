// ORÁCULO 176 (independiente): cifras de cabecera de las Posturas (ataque/defensa a distancia y cuerpo a cuerpo, y defensa a distancia de las Posturas solo CaC)
// frente a las imágenes de las cartas de Postura del mod (revisión visual hoja a hoja, audit/stance_img_verified.json). Excluye las 37 Posturas de DOC50 (manda DOC50, más reciente) y Baylan Skoll|B (la imagen del mod es la de Lord Maul).
import fs from 'fs';
import {D} from './rt.mjs';
const V=[];const bad=(p,o)=>{if(V.length<30)V.push({regla:p,...o});};
const P=JSON.parse(fs.readFileSync(new URL('../audit/stance_img_verified.json',import.meta.url)));
const DOC=new Set(JSON.parse(fs.readFileSync(new URL('../audit/doc50_keys.json',import.meta.url))));
const vec=(s)=>[s.ranged?s.ranged.atk:null,s.ranged?s.ranged.def:null,s.melee?s.melee.atk:null,s.melee?s.melee.def:null,s.ranged_def===undefined?null:s.ranged_def];
const cmp=(Pm,Dm)=>{const o=[];const seen=new Set();
 for(const u in Dm)for(const k in (Dm[u].stanceData||{})){if(DOC.has(k)||k==='Baylan Skoll|B')continue;seen.add(k);
  if(!(k in Pm)){o.push({k,falta:'no está en el fichero verificado'});continue;}
  const a=JSON.stringify(vec(Dm[u].stanceData[k])),b=JSON.stringify(Pm[k]);if(a!==b)o.push({k,motor:a,carta:b});}
 for(const k in Pm)if(!seen.has(k))o.push({k,falta:'verificada pero ausente del motor'});return o;};
const base=cmp(P,D);base.forEach(x=>bad('cifras de Postura = carta',x));
// defensa a distancia de Posturas sin ataque a distancia: la carta muestra dos cuadrados azules (izq. = defensa contra distancia)
const corr={'Asajj Ventress, Sith Assassin|A':5,'Asajj Ventress, Sith Assassin|B':5,'Barriss Offee, Jedi Padawan|A':4,'Fifth Brother|A':5,'General Obi-Wan Kenobi|B':5,'Jedi Master Luminara Unduli|A':5,'Third Sister|A':5};
for(const u in D)for(const k in D[u].stanceData||{})if(k in corr&&D[u].stanceData[k].ranged_def!==corr[k])bad('ranged_def corregido',{k,got:D[u].stanceData[k].ranged_def,want:corr[k]});
const fixes={'Echo and Tech|A':['melee','def',4],'General Solo|A':['melee','def',5],'Hera Syndulla, Spectre-2|B':['ranged','def',4],'Moff Gideon|B':['ranged','atk',7],'Rebel Commandos|A':['ranged','def',5]};
for(const u in D)for(const k in D[u].stanceData||{})if(k in fixes){const [w,f,v]=fixes[k];if(D[u].stanceData[k][w][f]!==v)bad('cifra corregida',{k,got:D[u].stanceData[k][w][f],want:v});}
// mutaciones: cambiar una cifra del motor (copia) o del fichero debe detectarse
const clone=JSON.parse(JSON.stringify(D));let mut=0,det=0;
const keys=Object.keys(P);
for(let i=0;i<keys.length;i++){const k=keys[i];const u=Object.keys(clone).find(x=>clone[x].stanceData&&k in clone[x].stanceData);const s=clone[u].stanceData[k];
 const f=[s.ranged&&['ranged','atk'],s.ranged&&['ranged','def'],s.melee&&['melee','atk'],s.melee&&['melee','def']].filter(Boolean)[i%2+(s.ranged&&s.melee?i%3:0)]||null;
 if(!f)continue;const old=s[f[0]][f[1]];s[f[0]][f[1]]=old+1;mut++;if(cmp(P,clone).length>0)det++;s[f[0]][f[1]]=old;}
let mr=0,dr=0;for(const k in corr){if(!(k in P))continue;const u=Object.keys(clone).find(x=>clone[x].stanceData&&k in clone[x].stanceData);const s=clone[u].stanceData[k];const old=s.ranged_def;s.ranged_def=null;mr++;if(cmp(P,clone).length>0)dr++;s.ranged_def=old;}
if(det!==mut||dr!==mr)bad('mutaciones sin detectar',{mut,det,mr,dr});
console.log(JSON.stringify({posturasFijadas:keys.length,mutacionesCifras:[mut,det],mutacionesRangedDef:[mr,dr],violaciones:V.length,V,
 limites:['Comparación visual hecha a ojo sobre las imágenes del mod: cifras de cabecera revisadas en las 153 Posturas no-DOC50; las tablas de dados y los árboles se revisaron por componentes (nodos/aristas/iconos) y a ojo, no con OCR.','37 Posturas DOC50 no se comparan con el mod (imagen antigua); Baylan Skoll|B: la imagen del mod es la de Lord Maul → no verificable.','Las cifras fijadas parten del motor ya corregido tras la revisión visual, no son una lectura automática de la imagen.']}));
