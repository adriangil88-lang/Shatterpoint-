// Oráculo 170 — texto de las habilidades de las Unidades frente a las cartas ACTUALIZADAS de DOC50 v1.3/v1.4 (OCR de 56 cartas en audit/doc50_unit_ocr.json).
// Hallazgos reales: B1 Battle Droids no tenía la habilidad reactiva «Countless» (DOC50 v1.4 p.1) → añadida; Lobot «Lockdown» decía sólo «remove» (DOC50: «remove or replace»; el motor ya impedía ambos).
import fs from 'fs';
import {mkg,act,D,legalActions,apply} from './rt.mjs';
const V=[];const viol=(id,m)=>{if(V.length<40)V.push(id+' '+m);};const cnt={};const c=k=>{cnt[k]=(cnt[k]||0)+1;};
const J=JSON.parse(fs.readFileSync(new URL('../audit/doc50_unit_ocr.json',import.meta.url)));
const tok=s=>new Set((s.toLowerCase().match(/[a-z]{5,}/g)||[]));
const norm=s=>s.toLowerCase().replace(/[^a-z]/g,'');
// diferencias aceptadas tras triaje manual (ruido de OCR, símbolos, nombres de ficha): por carta, fichas OCR sin motor / motor sin OCR
const OK=JSON.parse(fs.readFileSync(new URL('../audit/doc50_unit_ocr_triaje.json',import.meta.url)));
for(const [k,e] of Object.entries(J.cartas)){const d=D[e.unidad];if(!d){viol('unidad',k+' '+e.unidad);continue;}
  const eng=tok(d.abilityImpl.map(a=>a.name+' '+a.text).join(' ')+' '+d.tags.join(' ')+' '+e.unidad);const oc=tok(e.ocr);
  const a=[...oc].filter(w=>!eng.has(w)).sort(),b=[...eng].filter(w=>!oc.has(w)).sort();
  const ok=OK[k]||{a:[],b:[]};
  const na=a.filter(w=>!ok.a.includes(w)),nb=b.filter(w=>!ok.b.includes(w));
  if(na.length)viol('ocr-sin-motor',`${k} ${e.unidad}: ${na.join(',')}`);if(nb.length)viol('motor-sin-ocr',`${k} ${e.unidad}: ${nb.join(',')}`);
  // cada habilidad del motor aparece (por nombre) en el OCR de su carta
  const t=norm(e.ocr);const falt=d.abilityImpl.filter(x=>x.status==='auto'||true).map(x=>x.name).filter(n=>!t.includes(norm(n))&&!(OK[k]&&OK[k].nombres||[]).includes(n));
  if(falt.length)viol('nombre',`${k} ${e.unidad}: ${falt.join(' | ')}`);c('carta');}
if(cnt.carta!==56)viol('muestra',JSON.stringify(cnt));
// B1 Countless
{const ab=D['B1 Battle Droids'].abilityImpl.find(x=>x.name==='Countless');
 if(!ab||ab.kind!=='R'||!ab.impl||ab.impl.event!=='self_wounded'||ab.impl.injuries!==1)viol('countless','falta o mal implementada');
 let ofrecida=0,usada=0;
 for(let seed=1;seed<=20;seed++)for(const usar of [true,false]){
  const g=mkg({seed,a:[['General Obi-Wan Kenobi',[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:330,y:300},{x:335,y:320}]]]});
  g.players[0].deck=[{kind:'unit',unit:'General Obi-Wan Kenobi'},{kind:'shatterpoint'}];
  const B=g.players[1].units['B1 Battle Droids'];B.damage=B.stamina*2-3;B.status={STRAIN:1};
  act(g,'REVEAL');act(g,'ACTIVATE');act(g,'ACTION',{action:'COMBAT'});act(g,'ATTACK',{kind:'melee'});
  let seen=false;for(let i=0;i<30&&g.phase!=='over';i++){const la=legalActions(g);if(!la.length)break;
   const r=la.find(x=>x.type==='REACT_USE'&&x.id===9485),s=la.find(x=>x.type==='REACT_SKIP');
   if(r){seen=true;ofrecida++;
     if(!B.wounded)viol('countless','se ofrece sin estar Herida');
     if(usar){const n0=Object.keys(B.status).length;apply(g,r);usada++;{const ps=legalActions(g).filter(x=>x.type==='TARGET_PICK');if(n0>1){if(!ps.length)viol('countless','no ofrece elegir la condición');else apply(g,ps[0]);}else if(ps.length)apply(g,ps[0]);}
       const rest=Object.keys(B.status).length;
       if(B.injuries!==1||B.wounded||B.damage!==0||rest!==Math.max(0,n0-1))viol('countless',`tras usarla: lesiones ${B.injuries} herida ${B.wounded} daño ${B.damage} estados ${n0}→${rest}`);}
     else{apply(g,s);if(B.injuries!==0||!B.wounded)viol('countless','rechazada pero cambió el estado');}
     break;}
   apply(g,la[0]);}
  if(!seen&&B.wounded)viol('countless',`Herida sin ofrecer la reacción (semilla ${seed})`);}
 if(!ofrecida||!usada)viol('countless','nunca se ofreció/usó');c('escena');
}
// Lobot: texto de DOC50
{const t=D['Lobot, Computer Liaison Officer'].abilityImpl.find(x=>x.name==='Lockdown').text;if(!/remove or replace your Control token/.test(t))viol('lobot',t);c('lobot');}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['OCR con ruido: las diferencias de fichas (palabras de 5+ letras) se triaron a mano y quedan fijadas en audit/doc50_unit_ocr_triaje.json; un cambio nuevo en datos o en OCR sale como violación.','Sólo las 56 cartas de Unidad con texto en DOC50 (págs. 1-12, 16-20, 22-37); las páginas de listas (21, 26, 4 inf.) y las Posturas (13-15, 39-48) no se comparan aquí.','El texto se compara por palabras, no por frase ni por símbolos (los iconos de la carta no pasan por OCR).']}));
