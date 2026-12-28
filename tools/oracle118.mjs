// ORÁCULO 118 (independiente): ANATOMÍA DE LA CARTA DE POSTURA (598, 599, 600, 602, 605, 608, 614, 632, 633) y consulta de tablas de pericia.
// Modelo desde el texto: toda carta de Postura de combate lleva (1) nombre de la unidad, (2) nombre de la postura, (3) una tabla de pericia por cada ataque disponible (cuerpo a cuerpo O / a distancia N), con su arma y tipo, y una de defensa (F),
// (4) puntuaciones de Ataque y Defensa cuerpo a cuerpo (O) y a distancia (N) si tiene ese ataque, (6) un árbol de combate. Todas las armas/defensas van indicadas en la carta (nombre de arma no vacío).
// Las tablas se consultan por la SUMA de pericias n: la fila «a-b» cubre a..b, «a» sólo a, «a+» a o más; n = 0 no da nada; cada n da a lo sumo una fila; la última fila abierta «a+» cubre todo n ≥ a.
// A) datos: 191 caras de la base (las de relleno `placeholder` no son cartas de combate y se excluyen); B) lookupTable del motor = modelo propio para n = 0..14 en todas las tablas reales.
import {D} from './rt.mjs';
import {lookupTable} from '../ui/engine/attack.js';
const V=[],cnt={caras:0,placeholder:0,tablas:0,consultas:0,armas:0,arboles:0};
const bad=(r,o)=>{if(V.length<20)V.push({regla:r,...o});};
const parseRow=k=>{let m;if((m=/^(\d+)\+$/.exec(k)))return[+m[1],Infinity];if((m=/^(\d+)-(\d+)$/.exec(k)))return[+m[1],+m[2]];if((m=/^(\d+)$/.exec(k)))return[+k,+k];return null;};
const modelo=(tabla,n)=>{if(n<=0)return[];const f=tabla.filter(([k])=>{const r=parseRow(k);return r&&n>=r[0]&&n<=r[1];});if(f.length!==1)return f.length?'AMBIGUA':[];return f[0][1].split(',').map(s=>s.trim()).filter(Boolean);};
for(const [n,u] of Object.entries(D))for(const k of u.stances||[]){const sd=u.stanceData&&u.stanceData[k];if(!sd)continue;
 if(!(sd.melee||sd.ranged)){if(sd.placeholder||sd._nota)cnt.placeholder++;else bad('598-608 cada cara es una carta de combate o un relleno marcado',{n,k});continue;}
 cnt.caras++;
 if(!/\|/.test(k)||!k.split('|')[0])bad('598 nombre de la unidad en la carta',{n,k});
 if(!sd.stance||typeof sd.stance!=='string')bad('599 nombre de la postura',{n,k});
 const tablas=[];
 for(const kind of ['melee','ranged'])if(sd[kind]){const a=sd[kind];
  if(!a.weapon||typeof a.weapon!=='string'){bad('633/614 cada ataque indica su arma',{n,k,kind});}else cnt.armas++;
  if(!Array.isArray(a.table)||!a.table.length)bad('600/632 cada ataque disponible tiene su tabla de pericia',{n,k,kind});else tablas.push([`${n}|${k}|${kind}`,a.table]);
  if(!(Number.isInteger(a.atk)&&Number.isInteger(a.def)))bad(kind==='melee'?'602 puntuaciones de Ataque y Defensa cuerpo a cuerpo':'605 puntuaciones de Ataque y Defensa a distancia',{n,k,kind});}
 if(!sd.defense||!Array.isArray(sd.defense.table)||!sd.defense.table.length||!sd.defense.name)bad('600 la defensa tiene nombre y tabla de pericia',{n,k});else tablas.push([`${n}|${k}|def`,sd.defense.table]);
 if(!sd.tree||!sd.tree.start||!sd.tree.nodes||!Object.keys(sd.tree.nodes).length)bad('608 cada carta de combate tiene árbol de combate',{n,k});else cnt.arboles++;
 for(const [id,t] of tablas){cnt.tablas++;
  const rows=t.map(r=>parseRow(r[0]));if(rows.some(r=>!r))bad('600 filas de tabla con formato a, a-b o a+',{id,t});
  if(t.length&&parseRow(t[t.length-1][0])&&parseRow(t[t.length-1][0])[1]!==Infinity)bad('601 la última fila de la tabla cubre todas las sumas mayores',{id,t});
  for(let m=0;m<=14;m++){const e=modelo(t,m),g=lookupTable(t,m);cnt.consultas++;
   if(e==='AMBIGUA')bad('601 una suma de pericias cae en una sola fila',{id,m,t});
   else if(JSON.stringify(e)!==JSON.stringify(g))bad('601 la consulta de la tabla por la suma de pericias',{id,m,esperado:e,motor:g});}}
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Es una auditoría de DATOS y de la función de consulta de tablas; que el motor use la tabla del arma correcta al atacar (601) y la de defensa al defender sólo la miden de forma indirecta oracle11/18 y no se ancla 601.','Las caras `placeholder` (unidades de una sola postura con carta trasera de relleno) no son cartas de combate.','598-599: se mide que el nombre de la unidad y de la postura existen y no están vacíos, no que coincidan con la impresión de la carta.','617 y 626 son rótulos de una carta de ejemplo; 600/632/633 se anclan a la existencia de una tabla por ataque disponible.']}));
