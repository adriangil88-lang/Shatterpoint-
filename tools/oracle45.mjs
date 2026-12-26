// ORÁCULO 45 (cuadragésima quinta auditoría; independiente). PALABRAS CLAVE TEMPORALES «hasta el final del Turno» (Impact/Sharpshooter/Scale) concedidas por 11 capacidades (Kallus, Bounty Hunters, Covert Mandalorians, Covert Operations ×4, Naboo/Sabé Expose Flank, Wing Guard, Grievous Scuttle), Tácticas y Punto de fractura (shatter_kw).
//  k-grant-texto   : toda concesión anunciada («los personajes de U tienen K n [y K2 n2] hasta el final del Turno») coincide con un par (K,n) que el TEXTO de alguna capacidad de U (D[U].abilityImpl[].text, «have K [n] … until the end of the Turn») o la regla de Punto de fractura permite.
//  k-delta         : el contador kwArg[K] de la Unidad sube EXACTAMENTE n en la acción de la concesión (sin otra concesión en la misma acción); Scale: la palabra clave pasa a la Unidad.
//  k-caduca        : al empezar el Turno siguiente ninguna Unidad conserva concesiones: kwArg[K] y la palabra clave Scale vuelven al valor del inicio del Turno anterior (misma Postura, no derrotada).
//  k-focus-near    : «hay enemigos a Alcance N; realiza una acción de Concentración» sólo si algún personaje de la Unidad queda a ≤ Alcance N (borde a borde) de un enemigo (geometría propia).
//  k-fractura      : sólo Unidades con la etiqueta de shatter_kw (Rebel Alliance) y con valores del dato.
import fs from 'fs';
export const O45={n:0,V:{},ok:{},ex:{},cov:{}};
export const NO_VERIFICADO45=[
 'Condición «termina en una Elevación más alta» (Naboo Royal Handmaidens / Sabé: Expose Flank) y «termina a Alcance 4 de un enemigo» (Covert Operations) sólo se verifican por el anuncio de Concentración (k-focus-near); no se audita la exhaustividad (que se conceda siempre que procede).',
 'Efectos de las palabras clave concedidas sobre los dados (Impact/Sharpshooter/Scale): los audita el oráculo 18.',
 'Concesiones por Ventajas de Campaña y efectos de misión no enumerados: no auditados.',
 'Texto fuente en inglés; si un par aparece con otra redacción («Impact [1] and Sharpshooter [1]») se reconoce sólo el patrón K [n].',
];
const bad=(k,m)=>{O45.V[k]=(O45.V[k]||0)+1;(O45.ex[k]=O45.ex[k]||[]).length<6&&O45.ex[k].push(String(m).slice(0,1100));};
const good=k=>{O45.ok[k]=(O45.ok[k]||0)+1;};const cv=k=>{O45.cov[k]=(O45.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json','utf8'));
const KW=['Impact','Sharpshooter','Scale'];
// pares permitidos por unidad, desde el TEXTO
const ALLOW={};let SHATTER=null;
const walk=(o,f)=>{if(Array.isArray(o))o.forEach(x=>walk(x,f));else if(o&&typeof o==='object'){f(o);Object.values(o).forEach(x=>walk(x,f));}};
for(const [nm,u] of Object.entries(D)){const set=new Set();for(const ab of u.abilityImpl||[]){const t=ab.text||'';
  for(const m of t.matchAll(/(?:characters in this Unit|this Unit)[^.•/]*?have ([^.•/]*?) until the end of the Turn/gi)){for(const p of m[1].matchAll(/(Impact|Sharpshooter|Scale)(?: \[(\d+)\])?/g))set.add(p[1]+':'+(p[2]||''));}
  for(const m of t.matchAll(/have (Sharpshooter|Impact|Scale)(?: \[(\d+)\])?(?: and (Sharpshooter|Impact|Scale)(?: \[(\d+)\])?)? until the end of the Turn/gi)){set.add(m[1]+':'+(m[2]||''));if(m[3])set.add(m[3]+':'+(m[4]||''));}
  walk(ab.impl,o=>{if(o.type==='shatter_kw')SHATTER=o;});
  // Tácticas/Reacciones de otras Unidades que conceden kw a esta (Tactics list): se leen del texto de toda carta
}
ALLOW[nm]=set;}
const GLOBAL=new Set();for(const s of Object.values(ALLOW))for(const x of s)GLOBAL.add(x);
const vis=c=>!c.defeated;
function snap(g){const U={};g.players.forEach((P,o)=>{for(const u of Object.values(P.units))U[o+':'+u.id]={o,id:u.id,name:u.name,tags:u.tags||[],stance:u.stanceKey,def:!!u.defeated,kwArg:{...(u.kwArg||{})},kws:(u.keywords||[]).slice(),temp:(u.tempKw||[]).length+(u.tempKwNames||[]).length};});
  return {U,ch:Object.values(g.chars).map(c=>({id:c.id,z:c.z||0,x:c.x,y:c.y,r:c.r,owner:c.owner,unit:c.unit,def:!!c.defeated,mounted:!!c.mounted,hidden:!!c.hidden,placed:c.placed!==false}))};}
const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r);
const RNG={1:25.4,2:76.2,3:152.4,4:203.2,5:254};
export function installO45(){
  const ps=globalThis.__O4STEP,pa=globalThis.__O4AFT;const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;let CUR=null,PRE=null,TURN=-1,BASE=null;
  globalThis.__O4STEP=(g,la,a)=>{if(ps)ps(g,la,a);PRE=null;try{if(!std(g))return;if(CUR!==g){CUR=g;O45.n++;TURN=-1;BASE=null;}
    if(g.turn!==TURN){const S=snap(g);
      if(BASE){for(const k of Object.keys(S.U)){const b=BASE.U[k],u=S.U[k];if(!b||b.def||u.def||b.stance!==u.stance)continue;
        for(const K of ['Impact','Sharpshooter']){cv('k-caduca-eval');chk((u.kwArg[K]||0)===(b.kwArg[K]||0),'k-caduca',()=>`${u.name}: kwArg[${K}] ${b.kwArg[K]||0} al inicio del Turno anterior vs ${u.kwArg[K]||0} al inicio de éste (concesión sin caducar o contador perdido)`);}
        chk(b.kws.includes('Scale')===u.kws.includes('Scale'),'k-caduca',()=>`${u.name}: Scale ${b.kws.includes('Scale')} → ${u.kws.includes('Scale')} entre turnos`);
        chk(u.temp===0,'k-caduca',()=>`${u.name}: ${u.temp} concesiones temporales siguen vivas al empezar el Turno`);}}
      BASE=S;TURN=g.turn;}
    PRE={S:snap(g),li:g.log.length};}catch(e){console.log('O45ERR',e.stack||e);}};
  globalThis.__O4AFT=(g,a)=>{if(pa)pa(g,a);try{const P=PRE;PRE=null;if(!P||g!==CUR||!std(g))return;const S1=snap(g);
    const L=g.log.slice(P.li).map(e=>e&&e.text).filter(Boolean);
    const grants=[];for(const t of L){let m;if((m=/^(?:«[^»]+»: )?[Ll]os personajes de (.+?) tienen (.+?) hasta el final del Turno\./.exec(t))||(m=/^(.+?) se activa con una carta de Punto de fractura: sus personajes tienen (.+?) hasta el final del Turno\./.exec(t))){
        const pairs=[...m[2].matchAll(/(Impact|Sharpshooter|Scale)(?: (\d+))?/g)].map(x=>[x[1],x[2]?+x[2]:null]);grants.push({name:m[1],pairs,frac:/Punto de fractura/.test(t),t});}}
    const byUnit={};for(const gr of grants)(byUnit[gr.name]=byUnit[gr.name]||[]).push(gr);
    for(const [name,arr] of Object.entries(byUnit)){const ks=Object.keys(S1.U).filter(k=>S1.U[k].name===name);if(ks.length!==1){cv('k-espejo-omitido');continue;}const k=ks[0],u1=S1.U[k],u0=P.S.U[k];
      for(const gr of arr){for(const [K,n] of gr.pairs){cv('k-grant');
        if(gr.frac){chk(!!SHATTER&&u1.tags.includes(SHATTER.tags[0])&&n===(SHATTER[K]||1),'k-fractura',()=>`${name}: Punto de fractura concede ${K} ${n} (dato ${JSON.stringify(SHATTER)}; etiquetas ${u1.tags})`);}
        else chk((ALLOW[name]&&(ALLOW[name].has(K+':'+(n==null?'':n))))||GLOBAL.has(K+':'+(n==null?'':n))&&ALLOW[name]&&[...ALLOW[name]].some(x=>x.startsWith(K+':')),'k-grant-texto',()=>`${name}: concede ${K} ${n} pero el texto de sus capacidades sólo permite ${[...(ALLOW[name]||[])].join(',')}`);}}
      if(arr.length===1&&!arr[0].frac||arr.length===1&&arr[0].frac){const gr=arr[0];for(const [K,n] of gr.pairs){if(n!=null){const d=(u1.kwArg[K]||0)-(u0.kwArg[K]||0);chk(d===n,'k-delta',()=>`${name}: ${K} sube ${d} y el anuncio dice ${n} (acción ${a.type})`);}
        else chk(u1.kws.includes(K),'k-delta',()=>`${name}: anuncia ${K} y la Unidad no lo tiene`);}}}
    for(const [name,arr] of Object.entries(byUnit)){if(!/^(Naboo Royal Handmaidens|Sabé, Royal Bodyguard)$/.test(name)||!BASE)continue;const ks=Object.keys(S1.U).filter(k=>S1.U[k].name===name);if(ks.length!==1)continue;const u=S1.U[ks[0]];cv('k-higher');
      chk(S1.ch.some(c=>c.owner===u.o&&c.unit===u.id&&!c.def&&BASE.ch.some(b=>b.id===c.id&&c.z>b.z+1e-9)),'k-higher',()=>`${name}: concede Sharpshooter por terminar más alto pero ningún personaje está más alto que al inicio del Turno`);}
    for(const t of L){const m=/^(.+?): (?:hay enemigos a|termina el movimiento a) Alcance (\d)(?: de un enemigo)?[;y]? ?(?:realiza|y realiza) inmediatamente una acción de Concentración\./.exec(t);if(!m)continue;const ks=Object.keys(S1.U).filter(k=>S1.U[k].name===m[1]);if(ks.length!==1)continue;const u=S1.U[ks[0]];cv('k-focus-near');
      const mine=S1.ch.filter(c=>c.owner===u.o&&c.unit===u.id&&!c.def&&c.placed&&!c.mounted),en=S1.ch.filter(c=>c.owner!==u.o&&!c.def&&c.placed&&!c.mounted&&!c.hidden);
      chk(mine.some(c=>en.some(e=>gap(c,e)<=RNG[+m[2]]+1e-6)),'k-focus-near',()=>`${m[1]}: anuncia enemigos a Alcance ${m[2]} y la geometría no lo confirma`);}
  }catch(e){console.log('O45ERR',e.stack||e);}};
}
export function staticAudit45(){let n=0,pairs=0;for(const s of Object.values(ALLOW)){if(s.size)n++;pairs+=s.size;}chk(n>=8,'k-fuentes-texto',()=>`sólo ${n} Unidades con concesiones temporales en el texto (se esperaban ≥ 8)`);cv('d-unidades:'+n);cv('d-pares:'+pairs);chk(!!SHATTER,'k-fractura-dato','sin shatter_kw en los datos');}
