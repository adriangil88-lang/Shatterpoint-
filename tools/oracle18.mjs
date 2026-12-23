// ORÁCULO 18 (decimoctava auditoría; independiente de oracle.mjs y oracle9..17.mjs). Domina las PALABRAS CLAVE (Keywords, p.40: 940-947): Inmunidad, Impact X, Protección, Escalar (Scale), Tirador de primera X (Sharpshooter) y Tenaz (Steadfast).
// Fuente: SWP01 CoreRules «Keywords» (941-947): Inmunidad «no puede sufrir la condición y la pierde si ya la tenía»; Impact X / Sharpshooter X «al hacer una acción de concentración añade X dados
//  adicionales a su siguiente ataque cuerpo a cuerpo / a distancia, además del dado de la concentración»; Protección «al defender, antes de aplicar la reserva de daño, retira 1 de daño»; Escalar «cuando fuera a avanzar
//  o correr puede trepar en su lugar»; Tenaz «al defender no es movido por el PRIMER Empujón (P) de las Opciones del Árbol elegidas por el atacante».
//  Las palabras clave se leen de las capacidades Innatas «static_keywords» de los datos (25 capacidades, siempre activas; no se usa el código del motor).
//  A) INMUNIDAD: una Unidad con Immunity [X] estática no tiene NUNCA la condición X (invariante tras cada paso).
//  B) IMPACT/SHARPSHOOTER: el ataque tras una Concentración lleva ≥ Ataque + 1 + X dados (Impact sólo cuerpo a cuerpo, Sharpshooter sólo a distancia); sin otras fuentes de dados, EXACTAMENTE esa cantidad; sin Concentración, ni dados de Impact ni de Sharpshooter.
//  C) TENAZ: si el atacante eligió k Opciones con Empujón (P) en el Árbol, el defensor Tenaz anuncia que no es movido por el primero (una sola vez) y sufre como mucho k−1 empujones de Árbol; sin Opciones de Empujón en el Árbol no se anuncia Tenaz (los Empujones de la Tabla de pericia no cuentan).
//  D) ESCALAR: a un personaje con Escalar (no Trabado) al que se le ofrece avanzar o correr (acción de Movimiento de una capacidad o efecto personal ADVANCE/DASH) también se le ofrece trepar; escenario sintético con el motor real (flowOptions).
//  F) ESCENARIOS: las palabras clave de los datos llegan al estado (Impact/Sharpshooter/Protección/Tenaz/Escalar), `focusDice` = 1 + X y la Inmunidad bloquea la condición con el motor real.
//  E) ESCENARIO de datos: cada palabra clave del reglamento aparece con un argumento válido (Immunity con condición, Impact/Sharpshooter con número, Protección/Tenaz/Escalar sin argumento).
export const O18={n:0,ataques:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O18.V[k]=(O18.V[k]||0)+1;let x='';try{const g=globalThis.__O18G;if(g&&process.env.O18CTX&&(O18.ex[k]||[]).length<3)x=' || LOG: '+g.log.slice(-14).map(e=>e&&e.text).filter(Boolean).join(' // ');}catch(e){}
  (O18.ex[k]=O18.ex[k]||[]).length<6&&O18.ex[k].push(String(m).slice(0,800)+x);};
const good=k=>{O18.ok[k]=(O18.ok[k]||0)+1;};
const cv=k=>{O18.cov[k]=(O18.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
export const NO_VERIFICADO18=[
  'Palabras clave temporales (Battle Tactics «tempKw»), de postura (stanceKw), de aura (cond_keywords/aura_keywords) o concedidas por otras Unidades: sólo se auditan las Innatas estáticas de la propia Unidad; con otras fuentes se omite la comprobación EXACTA de dados.',
  'Protección (944): su efecto sobre el daño lo acota el oráculo 11 (`proteccion-aplicada`); aquí sólo se exige que exista con argumento nulo en los datos.',
  'Dados añadidos por capacidades, Battle Tactics o Ventajas en el ataque: se detectan por texto del registro («añade», «dados») y se exime la comprobación EXACTA (queda la cota inferior).',
  'Qué Empujones del Árbol vienen de Opciones ya elegidas: se leen del texto de las Opciones del Árbol de los datos (ctx.tree) y de `res.chosen`; los Empujones de Tabla de pericia, de capacidades y de Ventajas no cuentan como Árbol.',
  'Inmunidad condicional (de una postura o con «mientras»): sólo se auditan las Inmunidades de capacidades Innatas sin condición.',
  'Escalar concedido por aura (Plo Koon…): sólo se audita Escalar estático.',
  'Tenaz (947) y empujones de la TABLA de pericia: el motor ya no ignora un Empujón de la Tabla (corregido en la auditoría 18), pero la prueba de mutación M7 (volver a ignorarlo) NO se detecta: exige un defensor Tenaz con un Empujón sólo de Tabla y ninguno en el Árbol, caso que no ocurre en las partidas de autojuego ni hay escenario sintético del flujo de ataque; el oráculo sólo comprueba el anuncio de Tenaz cuando hay Opciones de Árbol con Empujón.',
  'Tenaz con 2 o más Empujones de Árbol: lo detecta la mutación M6 sólo con algunas semillas (93 sí; 91 y 92 no) por lo infrecuente del caso.',
  'Escalar concedido por Escuadra con efecto temporal (Grievous «Scuttle»): se audita por la lista de palabras clave del estado (U.keywords); el escenario sintético sólo cubre Escalar estático.',
  'KO/LE: el arnés sólo conecta el modo estándar.',
];
const KWS=new Map();
const kwOf=U=>{if(KWS.has(U.id+'|'+U.name))return KWS.get(U.id+'|'+U.name);const r={imm:new Set(),impact:0,sharp:0,prot:false,steady:false,scale:false,otras:false};
  for(const ab of (U.abilityImpl||[])){const i=ab.impl;if(i&&i.type==='static_keywords'){for(const k of i.keywords||[]){
      if(k.k==='Immunity')r.imm.add(String(k.arg).toUpperCase());else if(k.k==='Impact')r.impact+=+k.arg||0;else if(k.k==='Sharpshooter')r.sharp+=+k.arg||0;
      else if(k.k==='Protection')r.prot=true;else if(k.k==='Steadfast')r.steady=true;else if(k.k==='Scale')r.scale=true;}}
    else if(/cond_keywords|aura_keywords|keywords/.test(JSON.stringify(i||{})))r.otras=true;}
  KWS.set(U.id+'|'+U.name,r);return r;};
const COND=['STRAIN','DISARM','EXPOSE','PIN'];
const NORM={PINNED:'PIN',PIN:'PIN',DISARMED:'DISARM',DISARM:'DISARM',EXPOSED:'EXPOSE',EXPOSE:'EXPOSE',STRAINED:'STRAIN',STRAIN:'STRAIN'};
export function installO18(){
  const prs=globalThis.__O4STEP,p0=globalThis.__ORACLE0,p1=globalThis.__ORACLE;
  const stdOnly=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  let CUR=null,S=null,ATKS=null;const LK=new Map(),live=[];
  const snapC=g=>Object.fromEntries(Object.values(g.chars).map(c=>[c.id,{fo:!!c.focus,o:c.owner,u:c.unit,df:!!c.defeated}]));
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{
    if(!stdOnly(g)){S=null;return;}
    if(CUR!==g){CUR=g;S=null;ATKS=null;}
    O18.n++;globalThis.__O18G=g;
    // A) Inmunidad
    for(const p of [0,1])for(const U of Object.values(g.players[p].units)){const k=kwOf(U);if(!k.imm.size||U.defeated)continue;cv('inmunidad-unidad');
      for(const c of k.imm){if(!COND.includes(NORM[c]||c))continue;const cc=NORM[c]||c;chk(!(U.status&&U.status[cc]),'inmunidad-condicion',`${U.name} tiene Inmunidad [${cc}] y sin embargo tiene la condición (942)`);}}
    // D) Escalar (945): al ir a avanzar o correr (movimientos de capacidades), también se ofrece trepar
    if(Array.isArray(la)){const rq=g.pending;const porChar=new Map();
      const tokOk=rq&&(rq.token==='ADVANCE'||rq.token==='DASH'||(rq.tokens||[]).some(t=>t==='ADVANCE'||t==='DASH'));
      for(const x of la){if(!x)continue;let cid0=null;
        if(x.type==='PERSONAL_MOVE'){if(!tokOk)continue;cid0=x.char;}
        else if(x.type==='MOVE_CHAR'){cid0=rq&&rq.sub&&rq.sub.action==='MOVE'&&rq.sub.queue&&rq.sub.queue[0];}
        if(!cid0)continue;if(!porChar.has(cid0))porChar.set(cid0,new Set());porChar.get(cid0).add(x.kind);}
      for(const [cid,ks] of porChar){const ch=g.chars[cid];if(!ch)continue;const U=g.players[ch.owner].units[ch.unit];if(!U||!(U.keywords||[]).includes('Scale'))continue;
        if(!(ks.has('advance')||ks.has('run')))continue;
        const dm=Math.min(...Object.values(g.chars).filter(o=>o.owner!==ch.owner&&!o.defeated&&o.placed!==false&&o.x!=null).map(o=>Math.hypot(o.x-ch.x,o.y-ch.y)-(o.r||0)-(ch.r||0)));
        if(dm<80){cv('escalar-omitido-trabado');continue;}
        cv('escalar-oferta');chk(ks.has('climb'),'escalar-trepar-ofrecido',`${U.name} tiene Escalar y el efecto le deja avanzar/correr sin ofrecerle trepar (945): ${[...ks]} DMIN:${dm.toFixed(1)}`);}}
    S={C:snapC(g)};if(a&&a.type==='ATTACK')ATKS=S;
  }catch(e){bad('oraculo18-excepcion',String(e&&e.stack||e).slice(0,260));}};
  globalThis.__ORACLE0=(g,ctx)=>{if(p0)p0(g,ctx);try{
    if(!stdOnly(g)||g!==CUR)return;
    const A=g.players[ctx.attacker.owner].units[ctx.attacker.unit],D=g.players[ctx.defender.owner].units[ctx.defender.unit];
    const st=ctx.attacker.stance&&ctx.attacker.stance[ctx.kind];
    const SS=ATKS||S;const conoce=!!(SS&&SS.C&&SS.C[ctx.attacker.char]);const fo=conoce&&!!SS.C[ctx.attacker.char].fo&&!!ctx.attacker.combatAction;const disarmed=!!(A.status&&A.status.DISARM);
    const rec={logIdx:g.log.length,an:A.name,dn:D.name,kind:ctx.kind,base:st?st.atk:null,fo,A,D,nested:live.length>0,fixed:ctx.attacker.fixedAtk!=null,disarmed,conoce,
      defDef:ctx.defender.stance&&(ctx.defender.stance[ctx.kind]||(ctx.kind==='ranged'&&ctx.defender.stance.ranged_def!=null?{def:+ctx.defender.stance.ranged_def}:ctx.defender.stance.melee))};
    for(const q of live)q.nested=true;live.push(rec);LK.set(ctx.attacker,rec);
  }catch(e){bad('oraculo18-excepcion',String(e&&e.stack||e).slice(0,260));}};
  globalThis.__ORACLE=(g,res,ctx)=>{if(p1)p1(g,res,ctx);try{
    const P=LK.get(ctx.attacker);if(!P)return;LK.delete(ctx.attacker);const i=live.indexOf(P);if(i>=0)live.splice(i,1);if(!stdOnly(g))return;
    O18.ataques++;
    const slice=g.log.slice(P.logIdx);const lines=slice.map(e=>e&&e.text).filter(Boolean);
    let roll=null;for(const e of slice){if(e&&e.t==='roll'&&e.att===P.an&&e.tgt===P.dn&&e.kind===P.kind){roll=e;break;}}
    const kA=kwOf(P.A),kD=kwOf(P.D);
    // B) Impact / Sharpshooter
    if(roll&&P.base!=null&&!P.nested&&!P.fixed&&!P.disarmed&&P.conoce&&!lines.some(t=>/Desarmado/.test(t)&&t.includes(P.an))){
      const X=P.kind==='melee'?kA.impact:kA.sharp,Y=P.kind==='melee'?kA.sharp:kA.impact;
      const esp=P.base+(P.fo?1+X:0);cv('dados-ataque');
      chk(roll.atk.length>=esp,'dados-ataque-minimo',`${P.an} (${P.kind}${P.fo?', tras Concentración':''}): ${roll.atk.length} dados; Ataque ${P.base}${P.fo?` + 1 + ${P.kind==='melee'?'Impact':'Sharpshooter'} ${X}`:''} = ${esp}`);
      if(P.fo&&X>0)cv(P.kind==='melee'?'impact-aplicado':'sharpshooter-aplicado');
      const hint=lines.some(t=>/añade \d+ dado|añade 1 dado|dados a la tirada|añade [0-9]+ dados|Coordinated|Supporting/.test(t))||Object.values(g.players[ctx.attacker.owner].units).some(u=>/"(type|kind)":"[a-z_]*(dice|boost)[a-z_]*"|bonus_dice|extra_dice|add_die|dice_bonus/.test(JSON.stringify(u.abilityImpl||[])))||(P.A.advs||[]).length>0||(P.D.advs||[]).length>0;
      if(!hint&&!kA.otras&&!P.A.tempKw?.length){chk(roll.atk.length===esp,'dados-ataque-exacto',`${P.an} (${P.kind}${P.fo?', tras Concentración':''}): ${roll.atk.length} dados; esperado exactamente ${esp} (Ataque ${P.base}${P.fo?` + 1 + ${X}`:''}) LOGATK: ${lines.slice(0,8).join(' // ')} ADVS:${JSON.stringify(P.A.advs||[])} EXTRA:${ctx.attacker.extraDice} HF:${ctx.attacker.hadFocus} FO:${P.fo} ST:${JSON.stringify(P.A.status)} TKW:${JSON.stringify(P.A.tempKw)}${JSON.stringify(P.A.kwArg)}`);}
      if(!P.fo&&Y>0&&P.kind!=='x')cv('clave-otro-tipo');}
    // C) Tenaz
    if(!P.nested&&res&&Array.isArray(res.chosen)&&ctx.tree&&ctx.tree.nodes){
      let k=0;for(const id of res.chosen){const n=ctx.tree.nodes[id];const t=Array.isArray(n)?n[2]:(n&&n.text)||'';if(/(^|\+)DISPLACE(\+|$)/.test(String(t)))k++;}
      const tenaz=lines.filter(t=>t===`${P.dn} (Tenaz) no es movido por el primer desplazamiento.`).length;
      const inmune=lines.some(t=>t===`${P.dn} es inmune a Desplazamiento.`);
      const empujes=lines.filter(t=>t===`${P.dn} es empujado.`).length;
      const dTabla=(res.post||[]).filter(x=>x.side==='atk'&&/(^|\+)DISPLACE(\+|$)/.test(x.token)).length;
      if(k>0)cv('empujon-arbol');
      if(kD.steady&&!kD.otras&&!inmune){cv('tenaz-defensor');
        chk(tenaz===(k>0?1:0),'tenaz-anuncio',`${P.dn} (Tenaz): ${k} Opciones de Árbol con Empujón y ${tenaz} anuncios de Tenaz (esperado ${k>0?1:0}) (947)`);
        chk(empujes<=Math.max(0,k-1)+dTabla,'tenaz-empujes',`${P.dn} (Tenaz): ${empujes} empujones con ${k} del Árbol (+${dTabla} de Tabla); máximo ${Math.max(0,k-1)+dTabla}`);}
      else if(!kD.steady&&!(P.D.advs||[]).length&&!Object.values(g.players[ctx.defender.owner].units).some(u=>JSON.stringify([u.keywords,u.stance,u.stanceData,u.abilityImpl,u.tempKw]).includes('Steadfast'))){chk(tenaz===0,'tenaz-sin-clave',`${P.dn} anuncia Tenaz sin tener la palabra clave`);}
    }
  }catch(e){bad('oraculo18-excepcion',String(e&&e.stack||e).slice(0,260));}};
}
export async function staticAudit18(){
  try{
    const fs=await import('fs');const D=JSON.parse(fs.readFileSync(new URL('../ui/data/game_data.json',import.meta.url),'utf8'));
    const cnt={};
    for(const [n,u] of Object.entries(D))for(const ab of (u.abilityImpl||[])){const i=ab.impl;if(!i||i.type!=='static_keywords')continue;
      for(const k of i.keywords||[]){cnt[k.k]=(cnt[k.k]||0)+1;cv('datos-clave');
        const okArg=k.k==='Immunity'?['PIN','DISARM','EXPOSE','STRAIN'].includes(String(k.arg).toUpperCase()):(k.k==='Impact'||k.k==='Sharpshooter')?/^[1-9]\d*$/.test(String(k.arg)):(['Protection','Steadfast','Scale'].includes(k.k)&&(k.arg==null));
        chk(okArg,'datos-clave-argumento',`${n} «${ab.name}»: ${k.k} con argumento ${JSON.stringify(k.arg)} no válido`);
        // el texto de la carta debe nombrar la palabra clave
        chk(new RegExp(k.k,'i').test(ab.text),'datos-clave-texto',`${n} «${ab.name}»: la capacidad dice «${ab.text.slice(0,80)}» pero lleva ${k.k}`);}}
    chk(['Protection','Sharpshooter','Impact','Immunity','Steadfast','Scale'].every(k=>cnt[k]>0),'datos-seis-claves',`faltan palabras clave en los datos: ${JSON.stringify(cnt)}`);
    // al revés: toda capacidad cuyo texto dice «have Protection/Steadfast/Scale/Impact/Sharpshooter/Immunity» sin condición de «while/when» debería ser static_keywords
    for(const [n,u] of Object.entries(D))for(const ab of (u.abilityImpl||[])){if(ab.kind!=='I')continue;const t=ab.text||'';
      if(/^Characters in this Unit have (Protection|Steadfast|Scale|Impact \[\d\]|Sharpshooter \[\d\]|Immunity \[[A-Z]+\])/.test(t)&&!/(while|when|if)\b/i.test(t)){cv('datos-texto-clave');chk(ab.impl&&ab.impl.type==='static_keywords','datos-texto-implementado',`${n} «${ab.name}»: «${t.slice(0,90)}» no está implementada como static_keywords (${ab.impl&&ab.impl.type})`);}}
    // F) ESCENARIOS con el motor real: las palabras clave estáticas de los datos llegan al estado de la Unidad y la Inmunidad bloquea la condición
    {const {newGame,startGame}=await import('../ui/engine/game.js');const EF=await import('../ui/engine/effects.js');
      const mk=n=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:d.abilityImpl||[]};};
      const base=Object.keys(D).find(n=>D[n].stances&&D[n].stances.length&&!(D[n].abilityImpl||[]).some(a=>/static_keywords|immun/i.test(JSON.stringify(a.impl||{}))));
      for(const [n,u] of Object.entries(D)){
        const kws=[];for(const ab of (u.abilityImpl||[])){const i=ab.impl;if(!i||ab.status!=='auto')continue;const parts=i.type==='multi'?i.parts:[i];for(const q of parts)if(q.type==='static_keywords')kws.push(...q.keywords);}
        if(!kws.length||!u.stances||!u.stances.length||!u.stanceData[u.stances[0]])continue;
        const g=startGame(newGame({mode:'standard',seed:7,players:[{units:[mk(n),mk(base)],force:4},{units:[mk(base),mk(n)],force:4}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']],terrain:[],access:[]}));
        const U=g.players[0].units[n];if(!U)continue;cv('escenario-clave');
        const esperaImp=kws.filter(k=>k.k==='Impact').reduce((a,k)=>a+(+k.arg||0),0),esperaSh=kws.filter(k=>k.k==='Sharpshooter').reduce((a,k)=>a+(+k.arg||0),0);
        chk((U.kwArg.Impact||0)===esperaImp,'escenario-impact-valor',`${n}: Impact en el estado ${(U.kwArg.Impact||0)}, los datos dan ${esperaImp}`);
        chk((U.kwArg.Sharpshooter||0)===esperaSh,'escenario-sharpshooter-valor',`${n}: Sharpshooter en el estado ${(U.kwArg.Sharpshooter||0)}, los datos dan ${esperaSh}`);
        {const AB=await import('../ui/engine/abilities.js');const sk=(u.abilityImpl||[]).some(a=>/stance_keywords/.test(JSON.stringify(a.impl||{})));
         if(!sk){chk(AB.focusDice(U,'melee')===1+esperaImp,'escenario-concentracion-melee',`${n}: la concentración da ${AB.focusDice(U,'melee')} dados cuerpo a cuerpo; Concentración (1) + Impact ${esperaImp} = ${1+esperaImp} (941)`);
           chk(AB.focusDice(U,'ranged')===1+esperaSh,'escenario-concentracion-distancia',`${n}: la concentración da ${AB.focusDice(U,'ranged')} dados a distancia; 1 + Sharpshooter ${esperaSh} = ${1+esperaSh} (946)`);}}
        for(const k of kws.filter(k=>['Protection','Steadfast','Scale'].includes(k.k)))chk((U.keywords||[]).includes(k.k),'escenario-clave-presente',`${n}: falta ${k.k} en el estado de la Unidad`);
        if(kws.some(k=>k.k==='Scale')){const AC2=await import('../ui/engine/actions.js');
          for(const [tok,kind] of [['ADVANCE','advance'],['DASH','run']]){
            const g3=startGame(newGame({mode:'standard',seed:7,players:[{units:[mk(n),mk(base)],force:4},{units:[mk(base),mk(n)],force:4}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']],terrain:[],access:[]}));
            let i=0;for(const c of Object.values(g3.chars)){c.placed=true;c.z=0;c.defeated=false;if(c.owner===0&&c.unit===n&&i===0){c.x=300;c.y=300;i++;}else{c.x=1000+((i++)*70);c.y=1000;}}
            const ch=Object.values(g3.chars).find(c=>c.owner===0&&c.unit===n);
            let ks=new Set();try{const opts=AC2.flowOptions(g3,{request:{type:'PERSONAL',player:0,token:tok,char:ch.id}});for(const o of opts)if(o.type==='PERSONAL_MOVE')ks.add(o.kind);}catch(e){bad('escenario-escalar-excepcion',n+': '+String(e).slice(0,160));}
            cv('escenario-escalar');chk(ks.has(kind)&&ks.has('climb'),'escenario-escalar-trepar',`${n} (Escalar): con el efecto ${tok} se ofrecen ${[...ks]} y no «${kind}» más «climb» (945)`);}}
        const inm=new Set(kws.filter(k=>k.k==='Immunity').map(k=>String(k.arg).toUpperCase()));
        for(const c of COND){if(!inm.has(c)&&inm.size===0)continue;
          const g2=startGame(newGame({mode:'standard',seed:7,players:[{units:[mk(n),mk(base)],force:4},{units:[mk(base),mk(n)],force:4}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']],terrain:[],access:[]}));
          const V=g2.players[0].units[n];V.status={};EF.giveStatus(g2,0,n,c);
          if(inm.has(c)){cv('escenario-inmune');chk(!V.status[c],'escenario-inmunidad-bloquea',`${n} tiene Inmunidad [${c}] y recibió la condición (942)`);}
          else{cv('escenario-no-inmune');chk(!!V.status[c],'escenario-sin-inmunidad-recibe',`${n} no es inmune a ${c} y no la recibió`);}}}
    }
  }catch(e){bad('oraculo18-excepcion-escenario',String(e&&e.stack||e).slice(0,300));}
}
