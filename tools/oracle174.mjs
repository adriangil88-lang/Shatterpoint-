// Oráculo 174 — texto de las habilidades de las 136 Unidades frente a las cartas IMPRESAS (ui/assets/cards/*.jpg, OCR de 3 pasadas en audit/printed_cards_ocr.json).
// Complementa a la 170 (que cubre las 56 cartas actualizadas de DOC50): aquí se cubren también las ~80 Unidades que DOC50 no actualiza. Compara palabras de 5+ letras en ambos sentidos
// con coincidencia aproximada (ratio ≥0.75, por el ruido de OCR) y los nombres de habilidad; las diferencias restantes están triadas a mano en audit/printed_cards_triaje.json.
import fs from 'fs';
import {D} from './rt.mjs';
const V=[];const viol=(id,m)=>{if(V.length<40)V.push(id+' '+m);};const cnt={};const c=k=>{cnt[k]=(cnt[k]||0)+1;};
const P=JSON.parse(fs.readFileSync(new URL('../audit/printed_cards_ocr.json',import.meta.url))).cartas;
const J=JSON.parse(fs.readFileSync(new URL('../audit/doc50_unit_ocr.json',import.meta.url))).cartas;const upd=new Set(Object.values(J).map(e=>e.unidad));
const T=JSON.parse(fs.readFileSync(new URL('../audit/printed_cards_triaje.json',import.meta.url)));
const ICON=new Set('range ranged melee strain pin hunker damage expose reposition advance climb disarm strike resguardo force dash jump heal active momentum impact cover value expertise critical block shatterpoint'.split(' '));
const toks=s=>(s.toLowerCase().match(/[a-z]{5,}/g)||[]);
function lev(a,b){const m=a.length,n=b.length;const d=Array.from({length:m+1},(_,i)=>[i,...Array(n).fill(0)]);for(let j=0;j<=n;j++)d[0][j]=j;for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[m][n];}
const ratio=(a,b)=>1-lev(a,b)/Math.max(a.length,b.length);
const near=(w,S)=>{for(const x of S)if(ratio(w,x)>=0.75)return true;return false;};
const norm=s=>s.toLowerCase().replace(/[^a-z]/g,'');
function nameFound(name,text){const n=norm(name.replace(/\[[A-Z0-9_]+\]/g,''));if(n.length<4)return true;const t=norm(text);if(t.includes(n))return true;
  for(let i=0;i+n.length<=t.length+2;i++){const w=t.slice(i,i+n.length);if(lev(n,w)<=Math.max(2,Math.floor(n.length*0.15)))return true;}return false;}
const OCRD=t=>(t.match(/(\d|S)\s*(?:attack\s+)?(?:dice|die)\b/gi)||[]).map(x=>{const q=x[0].toUpperCase();return q==='S'?'5':q==='7'?'1':q;}).sort().join('');
const ENGD=d=>(d.abilityImpl.map(a=>a.text).join(' ').match(/\b(\d)\s*(?:attack\s+)?(?:dice|die)\b/gi)||[]).map(x=>x[0]).sort().join('');
const out={};
for(const [u,e] of Object.entries(P)){const d=D[u];if(!d){viol('unidad',u);continue;}c('carta');
  const title=new Set(toks(u+' '+d.tags.join(' ')));
  const eng=toks(d.abilityImpl.map(a=>a.name+' '+a.text.replace(/\[[A-Z0-9_]+\]/g,' ')).join(' ')).filter(w=>!ICON.has(w)&&!title.has(w));
  const oc=toks([e.texto,e.texto2,e.texto3,e.pie].join(' '));const engS=new Set(eng),ocS=new Set(oc);
  const all=new Set([...engS,...title,...ICON]);
  const a=[...ocS].filter(w=>!engS.has(w)&&!title.has(w)&&!near(w,all)).sort();
  const b=[...engS].filter(w=>!ocS.has(w)&&!near(w,ocS)).sort();
  const txt=[e.texto,e.texto2,e.texto3].join(' ');
  const nom=d.abilityImpl.map(x=>x.name).filter(n=>!nameFound(n,txt));
  const ed=ENGD(d);const od=[e.texto,e.texto2,e.texto3].map(OCRD);const dadosOk=od.some(x=>x===ed);if(!dadosOk&&(T[u]||{}).dados!==ed)viol('dados',`${u}: motor «${ed}» carta ${JSON.stringify(od)}`);
  c('habilidad');cnt.habilidades=(cnt.habilidades||0)+d.abilityImpl.length;
  out[u]={a,b,n:nom};if(!od.some(x=>x===ed))out[u].dados=ed;
  const t=T[u]||{a:[],b:[],n:[]};
  const na=a.filter(w=>!t.a.includes(w)),nb=b.filter(w=>!t.b.includes(w)),nn=nom.filter(w=>!(t.n||[]).includes(w));
  if(na.length)viol('ocr-sin-motor',`${u}: ${na.join(',')}`);if(nb.length)viol('motor-sin-ocr',`${u}: ${nb.join(',')}${upd.has(u)?' (carta actualizada DOC50)':''}`);if(nn.length)viol('nombre',`${u}: ${nn.join(' | ')}`);
  // lo triado ya no ocurre → triaje obsoleto (se avisa para mantenerlo ajustado)
  const ob=[...(t.a||[]).filter(w=>!a.includes(w)),...(t.b||[]).filter(w=>!b.includes(w))];if(ob.length)viol('triaje-obsoleto',`${u}: ${ob.join(',')}`);}
if(cnt.carta!==136)viol('muestra',JSON.stringify(cnt));
if(process.argv[2]==='--gen'){fs.writeFileSync(new URL('../audit/printed_cards_triaje.json',import.meta.url),JSON.stringify(Object.fromEntries(Object.entries(out).filter(([k,v])=>v.a.length||v.b.length||v.n.length||v.dados!==undefined)),null,0));console.log('generado',Object.keys(out).filter(k=>out[k].a.length||out[k].b.length||out[k].n.length||out[k].dados!==undefined).length);process.exit(0);}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['OCR tesseract de imágenes de carta (1024×683 o 698×461): las palabras garabateadas se triaron a mano; una diferencia sólo de símbolos/iconos o de una sola palabra corta puede pasar inadvertida.','Para las 56 Unidades de DOC50 la carta impresa está desfasada: manda DOC50 (auditoría 170); sus diferencias aquí son las esperadas y se pinchan sin juzgarlas.','Paz Vizsla «I\'ll Cover the Rear»: la carta impresa pone el alcance 2 sobre el personaje aliado objetivo y la Postura sólo para el efecto; el motor exige la Postura para ofrecer la reacción (equivalente para un jugador racional: sin Postura la reacción no hace nada y cuesta 1 Fuerza).','No se compara el orden de las habilidades ni los iconos de tipo (Acción/Reacción/Pasiva/Táctica) de la carta; los tipos los cubren las auditorías 164-166.']}));
