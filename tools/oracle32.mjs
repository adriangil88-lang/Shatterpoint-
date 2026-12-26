// ORÁCULO 32 (trigésima segunda auditoría; independiente). Cierra los límites «Trabado/Engaged» que dejaron sin verificar los oráculos 29-31 (usa la reconstrucción independiente de oracle23, no el motor).
//  A) PRECONDICIÓN «if/While this Unit is not Engaged» en Reactivas: una Reactiva ofrecida con esa precondición no puede tener ningún personaje de su Unidad trabado con un enemigo (regla 614: Engaged es geométrico, también con Unidades heridas) (`e-reactiva-no-trabado`).
//  B) ELECCIÓN de Activas con «Engaged» («Choose a character in this Unit and an enemy character it is Engaged with», «Choose an enemy character Engaged with one or more characters in this Unit and one of the allied characters it is Engaged with»):
//     personajes propios ofrecidos = los trabados con alguno enemigo; enemigos ofrecidos = los trabados con el propio elegido (`e-par-propio`, `e-par-enemigo`).
//  C) EFECTO de «Hunting Horn» (Wicket): cada Unidad enemiga a [RANGE]3 gana PIN si no está trabada y EXPOSE si lo está (`e-horn-pin`, `e-horn-expose`).
import {engagedOracle} from './oracle23.mjs';
export const O32={n:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O32.V[k]=(O32.V[k]||0)+1;(O32.ex[k]=O32.ex[k]||[]).length<6&&O32.ex[k].push(String(m).slice(0,1200));};
const good=k=>{O32.ok[k]=(O32.ok[k]||0)+1;};const cv=k=>{O32.cov[k]=(O32.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
export const NO_VERIFICADO32=[
  'Mutación M4 (Once per Turn sin marcar en disparo por herida): sólo el lado DATOS está cubierto (s-wound-once-dato, detecta mutación de datos); el lado dinámico exige que Han&Chewie/Ahsoka Fulcrum Hieran dos veces en un Turno (raro incluso con FORCEU0/FORCEU1).',
  'Mutación M5 (Reactiva «not Engaged» ofrecida trabada): sólo el lado DATOS (s-notengaged-dato); cobertura dinámica e-reactiva-ofrecida=0 (Cad Bane casi nunca ofrecido).',
  'Trabado en los límites «borde» (distancia, nivel o LOS en el umbral): se aceptan ambas respuestas; sólo se exige lo que es «sí» seguro y se prohíbe lo que es «no» seguro.',
  'Precondición «if this Unit is not Engaged» sólo se verifica sobre Reactivas OFRECIDAS (validez), no la completitud de la oferta (falta de oferta cuando no está trabada).',
  'Condiciones de Postura Activa («if its Active Stance is…») en efectos de Activas/Reactivas: la Postura la verifica oracle22; su efecto aquí no se recalcula.',
  'Efectos de Activas que dependen del Trabado distintos de «Hunting Horn» (Imperial Brutality, Look Out He\'s Loose, Furious Rush, Both Hunter and Prey): se cubren sólo en la elección/movimiento por oracle31.',
  'Identidades (I) con «Engaged» (Pack Hunter, Strength in Numbers, Expendable Distraction…): sus dados extra los cubren oracle19/oracle30 por ofertas, no su recuento exacto.',
  'Modos KO/LE y partidas sin misión: no se conectan.',
];
const RG={1:25.4,2:76.2,3:152.4,4:203.2,5:254};
const alive=c=>!c.defeated&&!c.mounted&&c.x!=null&&c.placed!==false;
const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r);
function engInfo(g,ch){const sure=new Set(),maybe=new Set();
  for(const o of Object.values(g.chars)){if(!alive(o)||o.owner===ch.owner)continue;const U=g.players[o.owner].units[o.unit];if(U.defeated)continue;
    const e=engagedOracle(ch,o,g.terrain||[]);if(e==='si')sure.add(o.id);else if(e==='borde')maybe.add(o.id);}
  return {sure,maybe};}
const unitEngaged=(g,p,u)=>{let sure=false,maybe=false;for(const c of Object.values(g.chars))if(alive(c)&&c.owner===p&&c.unit===u){const e=engInfo(g,c);if(e.sure.size)sure=true;if(e.maybe.size)maybe=true;}return sure?'si':maybe?'borde':'no';};
const stOf=U=>Object.keys(U.status||{}).filter(k=>U.status[k]).sort();
import fs from 'fs';
const ABT=new Map();try{const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));for(const [n,u] of Object.entries(D))for(const a of u.abilityImpl||[])if(/Once per [Tt]urn/.test(a.text||''))ABT.set(n+'|'+a.name,a.text);}catch(e){}
export function installO32(){
  const prs=globalThis.__O4STEP,pa=globalThis.__O4AFT,pf=globalThis.__FORCEACT;let sd=1234567;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;};
  const FN=new Set(['Hunting Horn','Low Blow','For the Empire','For the Empire!','Imperial Brutality','Feigned Retreat','Furious Rush','Look Out, He\'s Loose']);
  const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  let LP=0,TN=-1,OPT=new Map(),CUR=null,L=null,SEEN=new WeakSet(),CNT=new WeakMap(),CH=new WeakMap(),HORN=null;
  globalThis.__FORCEACT=(g,la,a)=>{const r=pf?pf(g,la,a):null;if(r)return r;try{if(process.env.NOFORCE||!std(g))return null;const pd=g.pending;if(!pd||pd.type!=='ACTIVATION'||pd.sub||pd.tac||a.type==='USE_ABILITY')return null;
    const p=pd.activePlayer??pd.player,U=g.players[p].units[pd.unit];if(!U)return null;const c=la.filter(x=>x.type==='USE_ABILITY'&&!x.free&&!x.pay&&!x.cov&&(U.abilityImpl||[]).some(y=>y.id===x.id&&FN.has(y.name)));if(c.length&&rnd()<0.9)return c[Math.floor(rnd()*c.length)];}catch(e){}return null;};
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{L=null;if(!std(g))return;if(CUR!==g){CUR=g;SEEN=new WeakSet();CNT=new WeakMap();O32.n++;LP=0;TN=-1;OPT=new Map();}
    const pd=g.pending;
    if(pd&&pd.type==='REACTION'&&pd.options){for(const id of pd.options){let ab=null,R=null;for(const U of Object.values(g.players[pd.player].units))for(const x of (U.abilityImpl||[]))if(String(x.id)===String(id)&&x.kind==='R'){ab=x;R=U;}
        if(ab&&/(?:if|While|while) this Unit is not Engaged/.test(ab.text||'')){cv('e-reactiva-ofrecida');const e=unitEngaged(g,pd.player,R.id);if(e==='borde')cv('e-reactiva-borde');else chk(e==='no','e-reactiva-no-trabado',()=>`«${ab.name}» de ${R.name} ofrecida estando trabada con un enemigo`);}}}
    if(pd&&pd.tac&&pd.sub&&a.type==='TACTIC_CHOOSE'&&pd.sub.options){const o=pd.sub.options.find(x=>x.id===a.id);if(o)CH.set(pd.tac,o);}
    if(a.type==='USE_ABILITY'&&pd&&pd.type==='ACTIVATION'){const p=pd.activePlayer??pd.player,U=g.players[p].units[pd.unit],ab=U&&(U.abilityImpl||[]).find(x=>x.id===a.id);
      if(ab&&ab.name==='Hunting Horn'&&!a.free){const snap={};const mine=Object.values(g.chars).filter(c=>alive(c)&&c.owner===p&&c.unit===pd.unit);
        for(const o of Object.values(g.players)[1-p]?[g.players[1-p]]:[])for(const V of Object.values(o.units)){if(V.defeated)continue;const cs=Object.values(g.chars).filter(c=>alive(c)&&c.owner===1-p&&c.unit===V.id);
          if(!cs.length||!cs.some(c=>mine.some(m=>gap(m,c)<=RG[3]+1e-9)))continue;
          const amb=cs.some(c=>mine.some(m=>Math.abs(gap(m,c)-RG[3])<0.5));
          snap[V.id]={st0:stOf(V),eng:unitEngaged(g,1-p,V.id),amb,name:V.name};}
        HORN={p,snap,ll:g.log.length};}}
  }catch(e){console.log('O32ERR',e.stack||e);}};
  globalThis.__O4AFT=(g,a)=>{if(pa)pa(g,a);try{if(g!==CUR||!std(g))return;const pd=g.pending;
    // D) «Once per Turn»: cada capacidad de Unidad (I/U/R) con un único disparador y «Once per Turn» se «activa» como máximo una vez por Turno
    if(g.turn!==TN){TN=g.turn;OPT=new Map();LP=g.log.length;}
    for(let i=LP;i<g.log.length;i++){const t=g.log[i]&&g.log[i].text;if(!t)continue;const m=/^(.+?): «(.+?)» se activa\.$/.exec(t);if(!m)continue;
      const key=m[1]+'|'+m[2],tx=ABT.get(key);if(!tx)continue;
      const trig=(tx.match(/(?:^|\. )(?:Once per [Tt]urn, )?(?:[Ww]hen|[Aa]fter|[Aa]t) /g)||[]).length,once=(tx.match(/Once per [Tt]urn/g)||[]).length;
      if(once!==1||trig!==1){cv('e-once-no-simple');continue;}
      if(g.players[0].units&&Object.values(g.players[0].units).some(u=>u.name===m[1])&&Object.values(g.players[1].units).some(u=>u.name===m[1])){cv('e-once-espejo');continue;}
      const n=(OPT.get(key)||0)+1;OPT.set(key,n);cv('e-once-activacion');chk(n<=1,'e-once-por-turno',()=>`«${m[2]}» de ${m[1]} se activa ${n} veces en el Turno ${g.turn}: ${tx.slice(0,120)}`);}
    LP=g.log.length;

    if(HORN&&!(pd&&pd.sub&&pd.sub.action==='RES_REACT')&&((!pd||!pd.tac)&&a.type==='USE_ABILITY'||a.type!=='USE_ABILITY')){const h=HORN;HORN=null;
      const lines=g.log.slice(h.ll).map(e=>e&&e.text).filter(Boolean).join(' // ');
      for(const [id,s] of Object.entries(h.snap)){const V=g.players[1-h.p].units[id];if(!V||s.amb)continue;cv('e-horn-unidad');
        const imm=lines.includes(s.name)&&/inmune|no puede recibir|previene|en lugar de ganar/.test(lines);const st=stOf(V);
        if(s.eng==='no'){chk(st.includes('PIN')||s.st0.includes('PIN')||imm||V.defeated,'e-horn-pin',()=>`${s.name} no trabada a [RANGE]3 sin PIN: ${st} // ${lines.slice(0,1400)}`);}
        else if(s.eng==='si'){chk(st.includes('EXPOSE')||s.st0.includes('EXPOSE')||imm||V.defeated,'e-horn-expose',()=>`${s.name} trabada a [RANGE]3 sin EXPOSE: ${st} // ${lines.slice(0,1400)}`);}}}
    if(!pd||!pd.tac||!pd.tac.ab||pd.tac.ab.kind!=='A'||!pd.sub||pd.sub.action!=='TACTIC_CHOOSE'||!pd.sub.options||SEEN.has(pd.sub))return;
    const ab=pd.tac.ab,txt=ab.text||'';
    const p=pd.activePlayer??pd.player;
    const isPair=/^\s*(?:\(cost \d+ Force\)\s*)?(?:Action:\s*)?Choose (?:a character in this Unit and an enemy character it is Engaged with|an enemy character Engaged with one or more characters in this Unit and one of the allied characters it is Engaged with)\./.test(txt);
    if(!isPair)return;SEEN.add(pd.sub);const n=(CNT.get(pd.tac)||0);CNT.set(pd.tac,n+1);
    const opts=pd.sub.options.map(o=>String(o.id));cv('e-par');
    const first=g.chars[opts[0]];if(!first)return;
    if(first.owner===p){const sure=new Set(),maybe=new Set();for(const c of Object.values(g.chars))if(alive(c)&&c.owner===p&&c.unit===pd.unit){const e=engInfo(g,c);if(e.sure.size)sure.add(c.id);else if(e.maybe.size)maybe.add(c.id);}
      const got=new Set(opts);chk([...sure].every(x=>got.has(x))&&[...got].every(x=>sure.has(x)||maybe.has(x)),'e-par-propio',()=>`«${ab.name}» propios trabados esperados ${[...sure]}(+borde ${[...maybe]}) ofrecidos ${opts}`);}
    else{const chs=CH.get(pd.tac)||pd.tac.own||pd.tac.chosen;const c0=chs&&g.chars[chs.id];
      if(!c0){cv('e-par-sin-elegido');return;}const e=engInfo(g,c0);const got=new Set(opts);
      chk([...e.sure].every(x=>got.has(x))&&[...got].every(x=>e.sure.has(x)||e.maybe.has(x)),'e-par-enemigo',()=>`«${ab.name}» enemigos trabados con ${chs.id}: esperados ${[...e.sure]}(+borde ${[...e.maybe]}) ofrecidos ${opts}`);}
  }catch(e){console.log('O32ERR',e.stack||e);}};
}

// ESTÁTICO 32: datos ↔ texto de las capacidades (cierra el lado «datos» de M4/M5 de la mutación)
export async function staticAudit32(){
  const fs=await import('fs');const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json','utf8'));
  const part=(ab)=>{const im=ab.impl;if(!im)return null;return im.type==='multi'?(im.parts||[]).find(x=>x.type==='reactive'&&x.event==='wounds'):(im.type==='reactive'&&im.event==='wounds'?im:null);};
  for(const [u,v] of Object.entries(D))for(const ab of (v.abilityImpl||[])){
    const tx=ab.text||'',p=part(ab);
    if(p&&ab.kind!=='R'){cv('s-wound-U');chk(!!p.once_per_turn===/Once per [Tt]urn/.test(tx),'s-wound-once-dato',()=>`${u} «${ab.name}»: once_per_turn=${p.once_per_turn} vs texto «${tx.slice(0,80)}»`);}
    if(ab.kind==='R'&&ab.impl&&ab.impl.type==='reactive'&&/(?:if|While|while) this Unit is not Engaged/.test(tx)){cv('s-notengaged-R');chk(!!ab.impl.not_engaged,'s-notengaged-dato',()=>`${u} «${ab.name}»: impl sin not_engaged aunque el texto lo exige`);}
    if(ab.impl&&ab.impl.type!=='multi'&&ab.impl.not_engaged&&ab.kind==='R'){cv('s-notengaged-inv');chk(/not Engaged|not end this movement Engaged/.test(tx),'s-notengaged-inverso',()=>`${u} «${ab.name}»: not_engaged en impl sin texto`);}
    if(ab.name==='Hunting Horn'){const o=(ab.impl.ops||[]).find(x=>x.op==='area_status_enemy_units');cv('s-horn');chk(o&&o.range===3&&o.free==='PIN'&&o.engaged==='EXPOSE'&&/not Engaged gains \[PIN\]/.test(tx)&&/is Engaged gains \[EXPOSE\]/.test(tx),'s-horn-dato',()=>`Hunting Horn: ${JSON.stringify(ab.impl).slice(0,200)}`);}
  }
}
