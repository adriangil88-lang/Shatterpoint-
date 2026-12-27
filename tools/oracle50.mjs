// ORÁCULO 50 (quincuagésima auditoría; independiente). Ventajas KO restantes, desde el TEXTO de las cartas (DOC18/DOC23):
//  dep-covert-* : Covert Operations: personajes no Primarios de la escuadra de la Veterana a G3 de algún personaje de la Unidad Primaria; otras escuadras a G1.
//  dep-liw-*    : Lie in Wait: como máximo UN personaje Primario de la escuadra de la Veterana a más de G2 (y ≤G3) del borde; el resto de personajes Primarios a ≤G2.
//  res-*        : Lie in Wait / Sleeper Agent: la Carta de Orden de la Veterana está en reserva y no queda en el Mazo.
//  deft-*       : Deft: sólo si algún personaje de la Veterana disputa un objetivo Activo; tirada = base±1 (mínimo 1) y el nº de dados del lanzamiento coincide.
//  op-*         : Operator (Jail Break, Etapa I): oferta = fichas de Noise + 1 del Pool; las fichas se conservan (Pool+Noise antes = Pool después); Suspicion = suma de las reveladas; sólo con el Sentinel Veterano.
//  st-*         : Silver Tongued: 1 dado; IMPACTO/CRÍTICO → DASH; PERICIA/FALLO → Extenuado o Desarmado (estado real).
import * as Geo from '../ui/engine/geometry.js';
export const O50={n:0,V:{},ok:{},ex:{},cov:{}};
export const NO_VERIFICADO50=[
 'Silver Tongued: no se audita la elegibilidad del objetivo (Apoyo/Secundario a G3), ni que el DASH lo resuelva el jugador de la Veterana, ni la tirada por semilla.',
 'Covert Operations / Lie in Wait: «primer personaje puesto» se aproxima por existencia (algún personaje Primario); el orden exacto de colocación no se recalcula.',
 'Arnés KO: los equipos son 3 Unidades aleatorias con 0-3 Primarias; Lie in Wait se admite para el personaje :0 de cada Unidad Primaria (en un escuadrón real sólo hay una).',
 'Sleeper Agent: no se audita el Reposicionamiento (icono S) del personaje, sólo la reserva.',
 'Operator: sólo Jail Break Etapa I (única misión KO con la ventaja implementada); la elección de la ficha devuelta es decisión del jugador/IA y no se juzga.',
 'Deft: sólo las tiradas de Carta de Misión de Jail Break/Trigger/Extract anunciadas por el motor (n dados).',
 'Imperial Authority / Imposing (empate de control): lo audita el oráculo de control (oracle.mjs) por texto; aquí no se repite.',
 'Estructura de jugador (Veterana vs Secundaria) de ventajas de dos bandos con la misma Unidad (mismo nombre): se atribuyen por nombre.',
];
const bad=(k,m)=>{O50.V[k]=(O50.V[k]||0)+1;(O50.ex[k]=O50.ex[k]||[]).length<6&&O50.ex[k].push(String(typeof m==='function'?m():m).slice(0,1300));};
const good=k=>{O50.ok[k]=(O50.ok[k]||0)+1;};const cv=k=>{O50.cov[k]=(O50.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
const G1=25.4,G2=76.2,G3=152.4,F=Geo.CFG.field;
const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-(a.r||0)-(b.r||0));
const has=(g,p,n)=>{const V=g.adv&&g.adv[p];return V&&V.names.includes(n)?g.players[p].units[V.unit]:null;};
const placed=g=>Object.values(g.chars).filter(c=>!c.defeated&&c.x!=null&&c.placed!==false);
export function installO50(){
  let CURG=null,DEP=false,PRE=null;const SEEN={};
  const ps=globalThis.__O50STEP,p0=globalThis.__O50PRE,p1=globalThis.__O50AFT;
  globalThis.__O50STEP=(g,la)=>{if(ps)ps(g,la);try{if(!g.adv||!g.op||!g.meter||!g.meter.ko)return;
    if(CURG!==g){CURG=g;DEP=false;O50.n++;for(const k of Object.keys(SEEN))delete SEEN[k];}
    const all=Object.values(g.chars);if(DEP||!all.length||!all.every(c=>c.defeated||(c.x!=null&&c.placed!==false)))return;
    if(la.some(x=>/DEPLOY|PLACE/.test(x.type||'')))return;DEP=true;
    for(const p of [0,1]){const V=g.adv[p];if(!V)continue;const VU=g.players[p].units[V.unit];if(!VU)continue;
      const sq=u=>(u.squad??null)===(VU.squad??null);const units=Object.values(g.players[p].units).filter(u=>!u.defeated&&sq(u));
      const prim=units.filter(u=>u.role==='Primary'),prC=placed(g).filter(c=>c.owner===p&&prim.some(u=>u.id===c.unit));
      // reserva
      for(const n of ['Lie in Wait','Sleeper Agent'])if(V.names.includes(n)){const P=g.players[p];cv('res-'+n);
        chk(!!P.reserve&&P.reserve.unit===V.unit&&!P.deck.some(c=>c.kind==='unit'&&c.unit===V.unit),'res-orden',()=>`${n}: reserva ${JSON.stringify(P.reserve&&P.reserve.unit)} / unidad ${V.unit}, en mazo ${P.deck.some(c=>c.unit===V.unit)}`);}}
  }catch(e){console.log('O50ERR',e.stack||e);}};
  globalThis.__O50PRE=(g,a)=>{if(p0)p0(g,a);try{if(!g.adv||!g.op||!g.meter||!g.meter.ko||CURG!==g)return;
    if(a.type==='DEPLOY'&&g.pending&&g.pending.type==='DEPLOY'&&g.chars[a.char]){const pd=g.pending,c=g.chars[a.char];const p=c.owner,V=g.adv[p],VU=V&&g.players[p].units[V.unit];
      const U=g.players[p].units[c.unit];const sd=g.side||[0,1];const e=sd[p]===0?F:0;const eg=Math.abs(e-a.y)-c.r;
      const sq=u=>(u.squad??null)===(U.squad??null);const same=Object.values(g.players[p].units).filter(u=>sq(u));
      const hasDR=same.some(u=>(u.abilityImpl||[]).some(ab=>ab.impl&&JSON.stringify(ab.impl).includes('deploy_range')))||(U.abilityImpl||[]).some(ab=>ab.impl&&/deploy|start/i.test(JSON.stringify(ab.impl)));
      if(pd.phase==='primary'&&pd.edge===undefined){const lw=!!(V&&V.names.includes('Lie in Wait')&&VU&&sq(VU)&&U.role==='Primary'&&c.id.endsWith(':0'));cv('dep-borde');
        chk(eg<=(lw?G3:G2)+1e-6,'dep-liw-borde',()=>`${c.id} desplegado a ${eg.toFixed(1)} del borde (máx ${lw?'G3':'G2'}) Lie in Wait ${lw}`);}
      else if(pd.phase!=='primary'&&!hasDR){const prim=placed(g).filter(q=>q.owner===p&&g.players[p].units[q.unit].role==='Primary'&&sq(g.players[p].units[q.unit]));
        const cov=!!(V&&V.names.includes('Covert Operations')&&VU&&sq(VU)&&U.role!=='Primary');const k=cov?G3:G1;
        if(prim.length&&U.role!=='Primary'){cv('dep-covert');chk(prim.some(q=>gap({x:a.x,y:a.y,r:c.r},q)<=k+1e-6)||placed(g).some(q=>q.owner===p&&q.unit===c.unit&&gap({x:a.x,y:a.y,r:c.r},q)<=G1+1e-6),'dep-covert-rango',()=>`${c.id} (${cov?'Covert':'normal'}) a más de ${cov?'G3':'G1'} de todo personaje Primario`);}}}
    const op=g.op;PRE={a,turn:g.turn,pend:g.pending&&{type:g.pending.type,then:g.pending.then,opts:(g.pending.options||[]).length},log:g.log.length,
      pool:op.pool?[...op.pool]:null,noise:op.noise?[...op.noise]:null,susp:op.susp,stage:op.stage,
      st:Object.fromEntries([0,1].flatMap(p=>Object.values(g.players[p].units).map(u=>[p+':'+u.name,Object.keys(u.status||{})]))),
      cand:op.opCand?[...op.opCand]:null,agg:g.aggressor};
  }catch(e){console.log('O50ERR',e.stack||e);}};
  globalThis.__O50AFT=(g,a)=>{if(p1)p1(g,a);try{if(!PRE||!g.adv||!g.op||!g.meter||!g.meter.ko||CURG!==g)return;const S=PRE;PRE=null;const op=g.op;
    const L=g.log.slice(S.log).map(e=>e&&e.text).filter(Boolean);
    // Deft
    for(let i=0;i<L.length;i++){const m=L[i].match(/«Deft»: la Carta de Misión va a tirar (\d+) dados/);if(m){cv('deft-oferta');const p=g.pending&&g.pending.player;const H=has(g,p,'Deft');
        chk(!!H&&Object.values(g.objectives||[]).some(o=>o.active&&globalThis.__ENG_CONT&&(globalThis.__ENG_CONT(g,o)[p]||[]).some(x=>x.unit===H.id&&!x.defeated)),'deft-ilegal',()=>`Deft ofrecido a jugador ${p} sin Veterana disputando un objetivo Activo`);
        const n=+m[1];const opts=(g.pending&&g.pending.options||[]).map(o=>o.id);chk(opts.includes('d:+1')&&opts.includes('d:0')&&(n>1)===opts.includes('d:-1'),'deft-opciones',()=>`opciones ${opts} para n=${n}`);}
      const d=L[i].match(/«Deft»: (añade|quita) 1 dado a la tirada de la Carta de Misión \((\d+) → (\d+)\)/);if(d){cv('deft-aplica');const n=+d[2],mm=+d[3];
        chk(mm===Math.max(1,n+(d[1]==='añade'?1:-1)),'deft-valor',()=>`Deft ${d[1]}: ${n}→${mm}`);
        const roll=L.slice(i).find(x=>/\d+ dados de ataque \(/.test(x));const cnt=roll?+roll.match(/(\d+) dados de ataque/)[1]:null;
        if(cnt!=null)chk(cnt===mm,'deft-dados',()=>`Deft anuncia ${mm} dados y la tirada usa ${cnt}`);}}
    // Operator
    if(g.pending&&g.pending.type==='OPCHOICE'&&g.pending.then==='operator'&&!(S.pend&&S.pend.then==='operator')){cv('op-oferta');
      const sen=1-g.aggressor;const H=has(g,sen,'Operator');const exp=(op.opCand||[]).length;
      chk(!!H&&op.id==='jailbreak'&&op.stage===1&&g.pending.player===sen,'op-ilegal',()=>`Operator ofrecido sin Sentinel Veterano / fuera de Etapa I`);
      chk(g.pending.options.length===exp,'op-opciones',()=>`Operator: ${g.pending.options.length} opciones, esperado ${exp} (cand ${JSON.stringify(op.opCand)})`);
      {const ann=L.find(x=>/«Operator»: el Sentinel mira/.test(x))||'';chk(/adicional/.test(ann)||(op.pool||[]).length===0,'op-extra',()=>`Operator sin ficha adicional del Pool aunque el Pool tiene ${(op.pool||[]).length} fichas`);}
      chk((op.opCand||[]).length>=1,'op-cand-no-vacio',()=>'Operator sin candidatas');SEEN.op={all:[...(op.pool||[]),...(op.opCand||[])],susp:op.susp};}
    if(S.pend&&S.pend.then==='operator'&&!(g.pending&&g.pending.then==='operator')&&SEEN.op){const O=SEEN.op;SEEN.op=null;cv('op-resuelto');
      const before=[...O.all].sort().join(),after=[...(op.pool||[])].sort().join();
      chk(before===after,'op-conserva',()=>`Operator: fichas antes ${before} / después ${after}`);
      const rev=L.find(x=>/«Operator»: el Sentinel devuelve una ficha/.test(x));const sus={CRIT:2,HIT:1,XP:0,MISS:0,BLOCK:2},nm={Crítico:'CRIT',Impacto:'HIT',Pericia:'XP',Fallo:'MISS',Bloqueo:'BLOCK'};
      if(rev){const list=(rev.split('restantes: ')[1]||'').replace(/\.$/,'').split(', ').filter(x=>x&&x!=='ninguna').map(x=>nm[x.split(' (')[0]]);const tot=list.reduce((s,t)=>s+(sus[t]||0),0);
        chk(op.susp===Math.min(10,O.susp+tot),'op-suspicion',()=>`Operator: Suspicion ${O.susp}→${op.susp}, reveladas ${list} (+${tot})`);}}
    // Operator omitido: Noise revelado con Sentinel Veterano con Operator en Etapa I
    if(L.some(x=>/^Se revelan las fichas de Noise/.test(x))&&op.id==='jailbreak'&&op.stage===1){const sen=1-g.aggressor;const H=has(g,sen,'Operator');
      if(H&&!H.defeated){cv('op-omitido');chk(L.some(x=>/«Operator»/.test(x))||S.pend&&S.pend.then==='operator',' op-omitido'.trim(),()=>`Noise revelado sin pasar por Operator (Sentinel ${H.name})`);}}
    // Silver Tongued (la elección de condición llega en una acción posterior)
    for(let i=0;i<L.length;i++){const m=L[i].match(/«Silver Tongued»: tirada de 1 dado de ataque → (\w+)\./);if(m){cv('st-tirada');const f=m[1];
      if(f==='HIT'||f==='CRIT')chk(L.slice(i+1,i+4).some(x=>/hace DASH/.test(x)),'st-dash',()=>`Silver Tongued ${f} sin DASH`);
      else{SEEN.stw=f;}}}
    if(SEEN.stw){for(const x of L){const mm=x.match(/«Silver Tongued»: (.*) recibe (Extenuado|Desarmado)/);if(mm){const f=SEEN.stw;SEEN.stw=null;cv('st-estado');
      const U=[0,1].flatMap(p=>Object.values(g.players[p].units).filter(u=>u.name===mm[1]&&(u.status||{})[mm[2]==='Extenuado'?'STRAIN':'DISARM']));const imm=L.some(y=>/inmune|ya tiene/i.test(y));
      chk(U.length>0||imm,'st-estado-real',()=>`Silver Tongued ${f}: ${mm[1]} no tiene ${mm[2]}`);}}}
  }catch(e){console.log('O50ERR',e.stack||e);}};
}
export const installO50b=installO50;
