// Oráculo 173 — árboles de combate (nodos, iconos, explosiones D<n>, aristas, inicio) de las 37 Posturas actualizadas de DOC50 frente a game_data.json.
// Transcripción fijada en audit/doc50_trees.json tras comparar a ojo los 37 árboles icono a icono con renders de DOC50 (pp.13-15 y 39-48): 37/37 coinciden.
import fs from 'fs';
import {D,mkg} from './rt.mjs';
const V=[];const viol=(id,m)=>{if(V.length<40)V.push(id+' '+m);};const cnt={};const c=k=>{cnt[k]=(cnt[k]||0)+1;};
const J=JSON.parse(fs.readFileSync(new URL('../audit/doc50_trees.json',import.meta.url))).arboles;
const TOK=/^(STRAIN|DISPLACE|PIN|REPOSITION|HEAL|JUMP|CLIMB|DISARM|DASH|EXPOSE|ACTIVE|D\d)$/;
for(const e of J){const d=D[e.unidad];const sd=d&&d.stanceData&&d.stanceData[e.clave];if(!sd||!sd.tree){viol('postura',e.clave);continue;}const t=sd.tree;c('arbol');
  if((sd.stance||'')!==e.postura)viol('nombre',`${e.clave}: ${sd.stance}`);
  if(JSON.stringify(t.start)!==JSON.stringify(e.inicio))viol('inicio',e.clave);
  const ids=Object.keys(e.nodos);if(JSON.stringify(Object.keys(t.nodes).sort())!==JSON.stringify(ids.slice().sort()))viol('ids',e.clave);
  for(const id of ids){const a=t.nodes[id],b=e.nodos[id];if(!a)continue;c('nodo');
    if(a[0]!==b[0]||a[1]!==b[1])viol('posicion',`${e.clave} ${id}: ${a[0]},${a[1]} carta ${b[0]},${b[1]}`);
    if(a[2]!==b[2])viol('iconos',`${e.clave} ${id}: ${a[2]} carta ${b[2]}`);}
  const ed=t.edges.map(x=>x[0]+'>'+x[1]).join(' ');if(ed!==e.aristas)viol('aristas',`${e.clave}: ${ed} carta ${e.aristas}`);
  if(!t.edges.every(x=>x[2]==='='))viol('tipo-arista',e.clave);
  // coherencia: vocabulario, rejilla, alcanzable desde el inicio, aristas sólo hacia arriba/abajo/derecha (§19)
  const seen=new Set(t.start);const q=[...t.start];while(q.length){const x=q.pop();for(const ee of t.edges)if(ee[0]===x&&!seen.has(ee[1])){seen.add(ee[1]);q.push(ee[1]);}}
  for(const id of Object.keys(t.nodes)){const [col,row,tk]=t.nodes[id];if(!seen.has(id))viol('inalcanzable',`${e.clave} ${id}`);
    if(row<0||row>2||col<0||col>5)viol('rejilla',`${e.clave} ${id}`);for(const x of tk.split('+'))if(!TOK.test(x))viol('icono',`${e.clave} ${id}: ${x}`);}
  for(const ee of t.edges){const a=t.nodes[ee[0]],b=t.nodes[ee[1]];if(!a||!b){viol('arista-rota',e.clave);continue;}if(b[0]<a[0])viol('izquierda',`${e.clave} ${ee[0]}>${ee[1]}`);}
  for(const id of t.start){const n=t.nodes[id];if(!n)viol('inicio-roto',e.clave);}
}
if(cnt.arbol!==37)viol('muestra',JSON.stringify(cnt));
// el motor ofrece exactamente los vecinos del árbol: arranque y primer paso de cada árbol (extremo izquierdo = inicio)
import {treeNeighbors} from '../engine/attack.js';
for(const e of J){const t=D[e.unidad].stanceData[e.clave].tree;for(const id of Object.keys(t.nodes)){const exp=e.aristas.split(' ').filter(s=>s.split('>')[0]===id).map(s=>s.split('>')[1]);if(JSON.stringify(treeNeighbors(t,id))!==JSON.stringify(exp)&&e.aristas)viol('vecinos',`${e.clave} ${id}`);}c('vecinos');}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo los árboles de las 37 Posturas actualizadas de DOC50; los árboles de las demás Posturas vienen de las imágenes de carta ya incluidas (shatterpoint-miniatures.eu / mod) y no se transcribieron icono a icono.','La transcripción es mía (lectura visual de renders), no OCR: puede contener un error común con los datos si ambos se leyeron igual; las dudas de D<n> se resolvieron ampliando a 250-400 dpi.','El significado de cada icono (efecto en el motor) lo cubren auditorías anteriores; aquí sólo la forma del árbol.']}));
