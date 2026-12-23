// ORÁCULO 15 (decimoquinta auditoría; independiente de oracle.mjs y oracle9..14.mjs). Domina los LÍMITES DE USO DE LAS CAPACIDADES.
// Fuente: SWP01 CoreRules p.9-10 (115-140): 118-121 Activas/Reactivas, 122 y 134 «cada jugador sólo puede usar UNA Reactiva por cada suceso desencadenante»,
//  126 las Identidades no impiden usar una Reactiva, 133 «una Unidad sólo puede usar cada una de sus Activas y Reactivas un máximo de UNA vez por Turno» (salvo que el texto de la carta
//  diga «dos veces durante su activación en lugar de la normal»), 124 las Tácticas se resuelven al INICIO de la activación (una vez por activación), 139-140 «en cualquier momento» = sin otra
//  capacidad o efecto resolviéndose (no en mitad de un ataque o movimiento).
//  A) LIBRO DE USOS POR TURNO: cada línea «X usa «N»» incrementa el contador (Turno, jugador, Unidad, capacidad); el límite sale del TEXTO de la carta («dos veces» = 2), no de impl.times.
//  B) TIPO: sólo Activas (A) y Reactivas (R) se «usan»; una Táctica se «resuelve» (T) como máximo una vez por activación de la Unidad.
//  C) REACTIVAS: un mismo jugador no usa dos Reactivas en un mismo paso (un único suceso desencadenante) salvo que el texto de la carta lo permita.
//  D) ACTIVAS: sólo en la activación de SU Unidad (118), y no en mitad de un movimiento o de un ataque (139).
//  E) OFERTA: la lista de acciones legales no ofrece una capacidad que ya agotó su límite en el Turno (escenario sintético con la cuenta forzada).
export const O15={n:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O15.V[k]=(O15.V[k]||0)+1;let x='';try{const g=globalThis.__O15G;if(g&&process.env.O15CTX&&(O15.ex[k]||[]).length<3)x=' || LOG: '+g.log.slice(-14).map(e=>e&&e.text).filter(Boolean).join(' // ');}catch(e){}
  (O15.ex[k]=O15.ex[k]||[]).length<6&&O15.ex[k].push(String(m).slice(0,900)+x);};
const good=k=>{O15.ok[k]=(O15.ok[k]||0)+1;};
const cv=k=>{O15.cov[k]=(O15.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
export const NO_VERIFICADO15=[
  'Qué es «un suceso desencadenante» (122/134): el oráculo lo aproxima por «un paso del motor»; dos sucesos distintos resueltos en un mismo paso (p. ej. dos ataques de una cadena) no se distinguen y se exime si el registro muestra dos ataques.',
  'Usos de capacidades que el motor no anuncia con «X usa «N»» (Reactivas de efectos de fin de ataque, Identidades, Ventajas): no entran en el libro de usos; sólo se auditan los usos anunciados.',
  'Capacidades que se conceden a otra Unidad (p. ej. «esta Unidad puede usar la capacidad de otra»): el contador se lleva por la Unidad que lo anuncia; las concesiones no se re-derivan.',
  'Identidades (M) e Innatas (L): se resuelven siempre; no tienen límite de uso (126) y no se auditan.',
  '«Dos veces durante su activación» (Ahsoka, Ventress, Baylan, Jyn Erso): el límite 2 se toma del texto; que sean DURANTE la misma activación se supone, no se re-verifica.',
  'Mirror-match (dos Unidades con el mismo nombre): las líneas con nombre duplicado se omiten del libro de usos.',
  'Coste de Fuerza y descuentos: los audita el oráculo 13; aquí sólo cuántas veces.',
  'Capacidades de fin de activación (END_USE, endfx.js): su contador no se rompe de forma visible en partidas IA porque el flujo sólo las ofrece una vez por activación; la mutación M7 (contador a 0) sólo la detecta el oráculo 13 (coste-variable-extra).',
  'Identidades con «Once per Turn» (p. ej. Dooku, Kit Fisto, Luminara, Mother Talzin): el motor no anuncia su uso con «usa «N»»; su límite no entra en el libro de usos.',
  'Reactivas de otros sucesos (modify, cond_replace, refresh_deck): no se agrupan en un suceso; sólo se vigilan los sucesos herido/objetivo/previo/post-efecto.',
  'KO/LE: el arnés sólo conecta el modo estándar.',
];
const TIMES=t=>{t=String(t||'').toLowerCase();if(/(three|3) times/.test(t))return 3;if(/(two times|twice|dos veces)/.test(t))return 2;return 1;};
export function installO15(){
  const prs=globalThis.__O4STEP,p1=globalThis.__ORACLE;
  const stdOnly=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  const LASTR=[null,null];let RX=null,CUR=null,S=null,LED=null,TAC=null,TURN=-1,ATT=0;
  globalThis.__ORACLE=(g,res,ctx)=>{if(p1)p1(g,res,ctx);ATT++;};
  const snap=(g,a)=>{const pd=g.pending;const sub=pd&&pd.sub;
    return{turn:g.turn,active:g.active,pt:pd&&pd.type,pu:pd&&pd.unit,sub:!!sub,logLen:g.log.length,att:ATT,
      req:!!(pd&&pd.sub&&pd.sub.request),a:a?{type:a.type,id:a.id}:null};};
  const proc=(g,la,a)=>{try{
    if(!stdOnly(g)){S=null;return;}
    if(CUR!==g||(S&&g.turn<S.turn)){CUR=g;S=null;LED=new Map();TAC=new Map();TURN=-1;}
    O15.n++;globalThis.__O15G=g;
    const N=snap(g,a);
    if(S){
      if(g.turn!==TURN){LED=new Map();TAC=new Map();TURN=g.turn;}
      const names=new Map(),dup=new Set(),unitBy=new Map();
      for(const p of [0,1])for(const u of Object.values(g.players[p].units)){if(names.has(u.name))dup.add(u.name);names.set(u.name,p);unitBy.set(u.name+'|'+p,u);}
      const lines=g.log.slice(S.logLen).map(e=>e&&e.text).filter(Boolean);
      const usedNow=[];
      if(process.env.O15ID){globalThis.__IDS=globalThis.__IDS||{s:new Set(),n:new Map()};if(!globalThis.__IDN){globalThis.__IDN=new Set();for(const p of [0,1])for(const u of Object.values(g.players[p].units))for(const ab of (u.abilityImpl||[]))if(ab.kind==='U'&&/once per turn/i.test(ab.text))globalThis.__IDN.add(ab.name);}
        for(const t of lines)for(const nm of globalThis.__IDN)if(t.includes('«'+nm+'»')){const k=t.replace(/\d+/g,'N').slice(0,120);if(!globalThis.__IDS.s.has(k)){globalThis.__IDS.s.add(k);console.log('IDLINE|T'+g.turn+'|'+t.slice(0,200));}}}
      for(const t of lines){
        let m=/^(.+?) usa (?:la capacidad |la reactiva |la activa )?«(.+?)»/.exec(t);
        if(m){const nm=m[1],an=m[2];if(dup.has(nm)||!names.has(nm))continue;const p=names.get(nm);const U=unitBy.get(nm+'|'+p);
          const ab=(U.abilityImpl||[]).find(x=>x.name===an);if(!ab){continue;}
          cv('uso-linea');
          chk(ab.kind==='A'||ab.kind==='R'||ab.kind==='U'||ab.kind==='I','uso-tipo',`${nm} «${an}» es de tipo ${ab.kind}: sólo Activas y Reactivas se «usan»`);
          if(ab.kind!=='A'&&ab.kind!=='R')continue;
          const k=TURN+'|'+p+'|'+U.id+'|'+ab.id;const c=(LED.get(k)||0)+1;LED.set(k,c);const lim=TIMES(ab.text);
          chk(c<=lim,'uso-limite-turno',`${nm} «${an}» (${ab.kind}) usada ${c} veces en el Turno ${g.turn}; límite ${lim} (133)`);
          usedNow.push({p,U,ab,t});if(ab.kind==='R')LASTR[p]=O15.n;}
        m=/^(.+?) resuelve su capacidad táctica «(.+?)»/.exec(t);
        if(m){const nm=m[1];if(dup.has(nm)||!names.has(nm))continue;const p=names.get(nm);const U=unitBy.get(nm+'|'+p);cv('tactica-linea');
          const ab=(U.abilityImpl||[]).find(x=>x.name===m[2]);
          if(ab){chk(ab.kind==='T'||ab.kind==='U','tactica-tipo',`${nm} «${m[2]}» se resuelve como Táctica pero es de tipo ${ab.kind}`);}
          const k=TURN+'|'+p+'|'+U.id+'|'+m[2];const c=(TAC.get(k)||0)+1;TAC.set(k,c);
          chk(c<=1,'tactica-una-vez',`${nm} resuelve «${m[2]}» ${c} veces en el Turno ${g.turn} (una vez por activación, 124)`);}
      }
      for(const t of lines){const m=/^Jugador (\d): ya usó una Reactiva en respuesta a este evento/.exec(t);if(!m)continue;cv('reactiva-bloqueo');
        const p=+m[1]-1;const hecho=(RX&&RX.g===g&&[...RX.m.keys()].some(k=>k.startsWith(p+'|')))||(LASTR[p]!=null&&O15.n-LASTR[p]<=4);
        chk(hecho,'reactiva-bloqueo-indebido',`el motor bloquea una Reactiva del jugador ${p+1} («ya usó una Reactiva») sin que haya usado una Reactiva (R) en este ataque: las Identidades no cuentan (126)`);}
      // C) una sola Reactiva por jugador y suceso (≈ paso)
      for(const p of [0,1]){const rs=usedNow.filter(u=>u.p===p&&u.ab.kind==='R');
        if(rs.length>=1)cv('reactiva-paso');
        if(rs.length>=2){const attacks=N.att-S.att;
          if(attacks>=2)cv('reactiva-paso-varios-ataques');
          else chk(false,'reactiva-una-por-suceso',`jugador ${p+1} usó ${rs.length} Reactivas en un solo paso: ${rs.map(r=>r.U.name+' «'+r.ab.name+'»').join(' + ')}`);}
        else if(rs.length===1)good('reactiva-una-por-suceso');}
      // D) Activas sólo en la activación de su Unidad y fuera de movimientos/ataques
      for(const u of usedNow){if(u.ab.kind!=='A')continue;cv('activa-uso');
        const own=S.active===u.p&&S.pu===u.U.id;
        chk(own,'activa-fuera-de-activacion',`${u.U.name} «${u.ab.name}» (Activa) usada fuera de su activación (activa: jugador ${S.active+1}, Unidad ${S.pu})`);
        if(own)chk(!S.sub,'activa-en-medio',`${u.U.name} «${u.ab.name}» (Activa) en mitad de una resolución`);}
    }
    {const rq=g.pending&&g.pending.sub&&g.pending.sub.request;
      if(a&&a.type==='REACT_USE'&&rq&&rq.type==='REACTION'){const kd=String(rq.kind||'');const grp=/wound/.test(kd)?'wounded':/targeted/.test(kd)?'targeted':/^(ally_)?pre/.test(kd)?'pre':/(after_own|ally_post)/.test(kd)?'post':/move_end/.test(kd)?'move_end':/^reserve/.test(kd)?'reserve':null;
        const ms=[];for(const U of Object.values(g.players[rq.player].units))for(const ab of (U.abilityImpl||[]))if(String(ab.id)===String(a.id))ms.push(ab);
        const esR=ms.length>0&&ms.every(x=>x.kind==='R');if(grp&&!esR)cv('reactiva-evento-no-reactiva');
        if(grp&&esR){if(!RX||RX.g!==g||RX.att!==ATT)RX={g,att:ATT,m:new Map()};const k=rq.player+'|'+grp;const c=(RX.m.get(k)||0)+1;RX.m.set(k,c);cv('reactiva-evento');
          if(grp==='wounded'||grp==='targeted'||grp==='pre'||grp==='post')chk(c<=1,'reactiva-una-por-evento',`jugador ${rq.player+1} usa ${c} Reactivas ante el mismo suceso «${grp}» (tipo ${kd}) en el mismo ataque (122/134)`);}}}
    if(S){
      // E) OFERTA: lo ofrecido no está agotado en el Turno (libro de usos propio) y el estado de contadores del motor respeta el límite
      if(Array.isArray(la)&&N.pu!=null){const p=g.active;const U=g.players[p]&&g.players[p].units[N.pu];
        if(U)for(const x of la){if(!x||x.type!=='USE_ABILITY')continue;const ab=(U.abilityImpl||[]).find(q=>String(q.id)===String(x.id));if(!ab)continue;cv('oferta-activa');
          const c=LED.get(TURN+'|'+p+'|'+U.id+'|'+ab.id)||0;
          chk(c<TIMES(ab.text),'oferta-agotada',`se ofrece ${U.name} «${ab.name}» con ${c} usos ya anunciados en el Turno ${g.turn} (límite ${TIMES(ab.text)})`);
          chk(ab.kind==='A','oferta-tipo',`se ofrece como Activa ${U.name} «${ab.name}» de tipo ${ab.kind}`);}}
      if(process.env.O15KEYS&&g.used&&!globalThis.__K15){const ks=Object.keys(g.used);if(ks.length){globalThis.__K15=1;console.log('KEYS15',JSON.stringify(ks.slice(0,6)),JSON.stringify(Object.values(g.used).slice(0,6)));}}
      if(g.turn!==S.turn&&g.used){for(const [k,v] of Object.entries(g.used)){const m=/^(\d):(.+?):(.+)$/.exec(k);if(!m||typeof v!=='number')continue;const U=g.players[+m[1]]&&g.players[+m[1]].units[m[2]];if(!U)continue;
          const ab=(U.abilityImpl||[]).find(q=>String(q.id)===m[3]);if(!ab||(ab.kind!=='A'&&ab.kind!=='R'))continue;cv('contador-reinicio');
          chk(false,'contador-reinicio',`${U.name} «${ab.name}»: el contador sigue en ${v} al empezar el Turno ${g.turn} (133: una vez POR TURNO)`);}
        cv('contador-reinicio-turno');good('contador-reinicio-turno');}
      if(g.used){for(const [k,v] of Object.entries(g.used)){const m=/^(\d):(.+?):(.+)$/.exec(k);if(!m||typeof v!=='number')continue;const U=g.players[+m[1]]&&g.players[+m[1]].units[m[2]];if(!U)continue;
          const ab=(U.abilityImpl||[]).find(q=>String(q.id)===m[3]);if(!ab||(ab.kind!=='A'&&ab.kind!=='R'))continue;cv('contador-motor');
          chk(v<=TIMES(ab.text),'contador-motor-limite',`${U.name} «${ab.name}»: el contador del motor vale ${v}; límite ${TIMES(ab.text)}`);}}
    }
    S=N;
  }catch(e){bad('oraculo15-excepcion',String(e&&e.stack||e).slice(0,260));}};
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);proc(g,la,a);};
}
export async function staticAudit15(){
  try{
    const {newGame,startGame,legalActions}=await import('../ui/engine/game.js');
    const fs=await import('fs');const D=JSON.parse(fs.readFileSync(new URL('../ui/data/game_data.json',import.meta.url),'utf8'));
    // E0) TIMES: el límite sale del texto de la carta; las que dicen «two times» son 6 exactas
    const dos=[];let tot=0;for(const [n,u] of Object.entries(D))for(const a of (u.abilityImpl||[])){if(TIMES(a.text)>1)dos.push(n+'|'+a.name);if(a.kind==='A'||a.kind==='R')tot++;
      cv('datos-activa-reactiva');}
    chk(dos.length===6,'datos-dos-veces',`capacidades con «dos veces» en el texto: ${dos.length} (esperado 6): ${dos.join('; ')}`);
    chk(tot>=100,'datos-activas-reactivas',`pocas capacidades A/R en los datos: ${tot}`);
    // las capacidades con times=2 en los datos coinciden con el texto
    for(const [n,u] of Object.entries(D))for(const a of (u.abilityImpl||[])){if(a.kind!=='A'&&a.kind!=='R')continue;const it=(a.impl&&a.impl.times)||1;
      chk(it===TIMES(a.text)||(a.impl&&a.impl.times==null&&TIMES(a.text)===1),'datos-times-coincide',`${n} «${a.name}»: impl.times=${it}; el texto implica ${TIMES(a.text)}`);}
  }catch(e){bad('oraculo15-excepcion-escenario',String(e&&e.stack||e).slice(0,300));}
}
