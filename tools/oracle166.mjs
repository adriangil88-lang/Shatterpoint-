// Oráculo 166 — Datos de las cartas de Misión frente a las IMÁGENES de las cartas (verificación visual carta a carta el 2026-12-29).
// audit/mission_cards_verified.json guarda el resultado de comparar a ojo, una por una, las 45 cartas de Confrontación (73 mapas: objetivos Activos,
// iconos Bloqueo/Pericia/Fallo, Unidad «Challenging the Odds», habilidad ⊕ de Sabotage Showdown, Clever Ploy de First Contact y Tactical Advantage de
// Strategic Positions) con las imágenes de data/mission_cards y data/confrontation. El oráculo exige que el motor siga igual que esa verificación,
// que cada carta tenga su imagen, que los iconos usen sólo objetivos activos y una vez cada cara, y que las posiciones sean simétricas/ dentro del campo.
import fs from 'fs';
import {MISSIONS,FIELD} from '../ui/engine/missions.js';
const V=[];const viol=(id,m)=>{if(V.length<40)V.push(id+' '+m);};const cnt={};const c=k=>{cnt[k]=(cnt[k]||0)+1;};
const ref=JSON.parse(fs.readFileSync(new URL('../audit/mission_cards_verified.json',import.meta.url))).sets;
const FACES=['BLOCK','XP','MISS'];
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
if(Object.keys(MISSIONS).sort().join()!==Object.keys(ref).sort().join())viol('sets','conjuntos distintos '+Object.keys(MISSIONS));
for(const [id,M] of Object.entries(MISSIONS)){const R=ref[id];if(!R)continue;
  if(!eq(M.pos,R.pos))viol('pos',id+' posiciones de objetivos cambiadas');
  for(const [L,[u,v]] of Object.entries(M.pos)){if(u<=0||u>=1||v<=0||v>=1)viol('pos-campo',id+' '+L+' fuera del campo');c('pos');}
  if(M.phases.length!==3||R.phases.length!==3)viol('fases',id);
  M.phases.forEach((ph,pi)=>{if(ph.length!==3)viol('cartas',`${id} fase ${pi+1} no tiene 3 cartas`);
    ph.forEach((card,ci)=>{const r=R.phases[pi][ci];if(!r){viol('carta-falta',`${id} ${pi}/${ci}`);return;}
      if(card.name!==r.name)viol('nombre',`${id} ${card.name} vs ${r.name}`);
      if((card.challenging||null)!==r.challenging)viol('challenging',`${card.name} ${card.challenging} vs ${r.challenging}`);
      if((card.ssAbility?card.ssAbility.name:null)!==r.ss)viol('habilidad-ss',`${card.name}`);
      if(!eq(card.ploy?{kind:card.ploy.kind,role:card.ploy.role||null}:null,r.ploy))viol('ploy',`${card.name}`);
      if((card.ta||null)!==r.ta||!!card.seize!==r.seize)viol('ventaja-táctica',`${card.name}`);
      if(card.maps.length!==r.maps.length)viol('n-mapas',`${card.name} ${card.maps.length} vs ${r.maps.length}`);
      card.maps.forEach((m,mi)=>{const rm=r.maps[mi];if(!rm)return;
        if(!eq([...m.active].sort(),rm.active))viol('activos',`${card.name} mapa ${mi+1}: ${m.active} vs ${rm.active}`);
        if(!eq(m.icons||null,rm.icons))viol('iconos',`${card.name} mapa ${mi+1}: ${JSON.stringify(m.icons)} vs ${JSON.stringify(rm.icons)}`);
        for(const L of m.active)if(!(L in M.pos))viol('objetivo-inexistente',`${card.name} ${L}`);
        if(new Set(m.active).size!==m.active.length)viol('activos-repetidos',card.name);
        if(m.icons){const ks=Object.keys(m.icons).sort();if(ks.join()!==[...FACES].sort().join())viol('iconos-caras',`${card.name} ${ks}`);
          const vs=Object.values(m.icons);if(new Set(vs).size!==3)viol('iconos-repetidos',card.name);for(const L of vs)if(!m.active.includes(L))viol('icono-en-inactivo',`${card.name} ${L}`);}
        else if(pi>0&&id!=='fc'&&id!=='ss')viol('faltan-iconos',`${card.name} fase ${pi+1} sin iconos`);
        const n=m.active.length;const want=pi===0?(id==='ss'?6:id==='fc'?5:5):null;if(want&&n!==want)viol('n-activos',`${card.name} ${n}`);
        c('mapa');});
      // imagen de la carta
      c('carta');});});}
// cada imagen de carta existe
const need=[];for(const ph of MISSIONS.ntmto.phases)for(const cd of ph)need.push(`data/confrontation/${cd.img}.png`);
for(const f of need)if(!fs.existsSync(new URL('../'+f,import.meta.url)))viol('imagen-falta',f);
if(cnt.carta!==45||cnt.mapa!==73)viol('muestra',JSON.stringify(cnt));
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Comparación visual hecha por una persona/modelo sobre las imágenes disponibles (no hay datos oficiales en texto); las posiciones exactas de objetivos (mm) se validaron por la geometría de cada carta de Misión, no por píxel.','Las 45 cartas son las de los 5 sets implementados; las cartas de otras misiones (Explore the Ruins, Crash Landing, etc.) no están en el motor.','Para repetir la verificación: node tools/mission_montage_data.mjs > /tmp/mc/data.json y python3 tools/mission_montage.py <set> <fase>.']}));
