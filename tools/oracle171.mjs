// Oráculo 171 — Posturas ACTUALIZADAS de DOC50 v1.3/v1.4 (págs. 13-15 y 39-48, 37 Posturas) frente a stanceData de game_data.json.
// audit/doc50_stances.json = transcripción visual (alcance, ataque/defensa, filas de las 3 tablas con conteo de golpe/crítico/bloqueo/otros iconos).
// Resultado de la auditoría: 37/37 coinciden (dos dudas de lectura propia se resolvieron ampliando la imagen).
import fs from 'fs';
import {mkg,D} from './rt.mjs';
const V=[];const viol=(id,m)=>{if(V.length<40)V.push(id+' '+m);};const cnt={};const c=k=>{cnt[k]=(cnt[k]||0)+1;};
const J=JSON.parse(fs.readFileSync(new URL('../audit/doc50_stances.json',import.meta.url))).posturas;
const conteo=r=>{let H=0,C=0,B=0,X=0;for(const k of r.split(',').filter(x=>x!=='')){if(k==='HIT')H++;else if(k==='CRIT')C++;else if(k==='BLOCK')B++;else X++;}return (H?'H'+H:'')+(C?'C'+C:'')+(B?'B'+B:'')+(X?'X'+X:'');};
const canon=x=>{const m={H:0,C:0,B:0,X:0};for(const [,k,n] of x.matchAll(/([HCBX])(\d+)/g))m[k]+=+n;return (m.H?'H'+m.H:'')+(m.C?'C'+m.C:'')+(m.B?'B'+m.B:'')+(m.X?'X'+m.X:'');};
const uniq=new Set();
for(const e of J){const n=Object.keys(D).find(x=>x.toLowerCase().includes(e.unidad.toLowerCase()));if(!n){viol('unidad',e.unidad);continue;}
  uniq.add(n+'|'+e.postura);
  const cands=Object.values(D[n].stanceData).filter(v=>(v.stance||'').toLowerCase().includes(e.postura.toLowerCase()));
  if(!cands.length){viol('postura',n+' '+e.postura);continue;}
  // basta una Postura con ese nombre que coincida (501st tiene una A actualizada y una B antigua con el mismo nombre)
  const difs=cands.map(v=>{const m=[];
    const R=v.ranged?[v.ranged.range,v.ranged.atk,v.ranged.def]:null;if(JSON.stringify(R)!==JSON.stringify(e.R))m.push('R '+JSON.stringify(R)+'≠'+JSON.stringify(e.R));
    const M=v.melee?[v.melee.atk,v.melee.def]:null;if(JSON.stringify(M)!==JSON.stringify(e.M))m.push('M '+JSON.stringify(M)+'≠'+JSON.stringify(e.M));
    for(const [k,src] of [['rr','ranged'],['mr','melee'],['dr','defense']]){const t=v[src]&&v[src].table?v[src].table.map(r=>[r[0],conteo(r[1])]):[];
      const x=e[k].map(r=>[r[0],canon(r[1])]);if(JSON.stringify(t)!==JSON.stringify(x))m.push(k+' '+JSON.stringify(t)+'≠'+JSON.stringify(x));}
    return m;});
  const mejor=difs.reduce((a,b)=>a.length<=b.length?a:b);
  if(mejor.length)viol('stance',`${n} / ${e.postura} (p.${e.pagina}): ${mejor.join(' | ')}`);c('postura');}
if(cnt.postura!==37||uniq.size!==37)viol('muestra',JSON.stringify(cnt)+' '+uniq.size);
// el motor usa esas Posturas tal cual (cada Unidad creada parte con stanceData de la carta)
for(const [u,p] of [['B1 Battle Droids','Combat Protocols'],['Gwarm','Enforcer'],['Elite Squad Troopers','Imperial Marksmanship']]){
  const g=mkg({a:[[u,[{x:300,y:300}]]],b:[['B2 Battle Droids',[{x:700,y:700}]]],force:3});const U=Object.values(g.players[0].units)[0];
  const ok=Object.values(U.stances).some(s=>(s.stance||'').includes(p.split(' ')[0]));if(!ok)viol('motor',`${u} no tiene la Postura ${p}`);c('motor');}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Transcripción visual a ojo (conteo de iconos por fila); no se comparan los nodos del árbol de combate (iconos de la red) ni la posición de la Postura en la carta.','Sólo las 37 Posturas actualizadas de DOC50; las demás Posturas de las 136 Unidades no tienen imagen local con la que compararlas.','501st Clone Troopers: dos Posturas con el mismo nombre (ver dudas del índice).']}));
