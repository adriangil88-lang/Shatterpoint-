// ORÁCULO 51 (quincuagésimo primera auditoría; independiente). CONJUNTO DE OBJETIVOS ofrecidos por las habilidades «choose» / «damage_up_to»:
// el oráculo reconstruye el conjunto legal DESDE EL TEXTO EN INGLÉS del selector (what.raw: «an allied Galactic Republic Primary Unit or an allied Jedi Primary Unit»,
// «another allied Rebel Alliance character within RANGE 3», «an enemy Supporting character within RANGE 3», «any non-Wounded Scoundrel Unit within RANGE 4», …)
// y lo compara con las opciones que el motor presenta (TACTIC_CHOOSE) o con «no hay objetivo válido».
//  ch-sobra  : el motor ofrece un objetivo que el texto no permite.   ch-falta : el texto lo permite y el motor no lo ofrece.
//  ch-vacio  : el motor dice «no hay objetivo válido» y el texto permite alguno.
export const O51={n:0,V:{},ok:{},ex:{},cov:{},noparse:{}};
export const NO_VERIFICADO51=[
 'Selectores con LOS («in LOS», LOS en el texto): se ignora la línea de visión (sólo se exige que las opciones del motor sean un subconjunto del conjunto sin LOS y, sin LOS en el texto, igualdad).',
 'Selectores con cláusulas relativas («of two or more allied … characters», «of that allied character», «that is Engaged»): se omiten (se cuentan en noparse).',
 'Texto «x» o no interpretable por el analizador (se cuenta en noparse con la frase).',
 '«another allied … character» en Unidades de varios personajes: ambigüedad del texto (¿excluye todos los personajes de la Unidad o sólo el que actúa?): se aceptan ambas lecturas para los personajes de la propia Unidad.',
 'Objetivos auto-elegidos (una única opción, no hay TACTIC_CHOOSE) no se comprueban salvo «no hay objetivo válido».',
 'Filtro «non-Wounded»: sólo lo usa «How You Doin\' Ya Old Pirate?» (+ Disciplined / Strength in Numbers / Can\'t Stand the Heat sin raw); la mutación que lo quita no se detectó porque no sale en las partidas auditadas.',
 'El mensaje «no hay objetivo válido» lo emiten también choose_obj/choose_*: las habilidades que combinan choose con choose_* no se comprueban en el caso vacío.',
 'Se asume que las etiquetas (tags) de una Unidad son las de su ficha (U.tags); no se auditan los datos de etiquetas.',
];
const bad=(k,m)=>{O51.V[k]=(O51.V[k]||0)+1;(O51.ex[k]=O51.ex[k]||[]).length<8&&O51.ex[k].push(String(typeof m==='function'?m():m).slice(0,1500));};
const good=k=>{O51.ok[k]=(O51.ok[k]||0)+1;};const cv=k=>{O51.cov[k]=(O51.cov[k]||0)+1;};
const G={1:25.4,2:76.2,3:152.4,4:203.2,5:254};
const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-(a.r||0)-(b.r||0));
const ROLES=['Primary','Secondary','Supporting'];
let TAGS=null;
const tagList=g=>{if(TAGS)return TAGS;const s=new Set();for(const p of [0,1])for(const u of Object.values(g.players[p].units))for(const t of (u.tags||[]))s.add(t);TAGS=s;return TAGS;};
// analizador del texto del selector
export function parseSel(raw,allTags){
  if(!raw||raw.trim()==='x')return null;if(/ of (two|that|an? )|that is Engaged|\bin LOS\b|LOS/i.test(raw.replace(/within (\[?RANGE\]?\s*)\d/ig,'')))return {skip:/LOS/.test(raw)&&!/ of (two|that)|that is Engaged/i.test(raw)?'los':'clause',raw};
  const parts=raw.split(/ or (?=(?:an?|another|any|this|the)\b)/i);const alts=[];const tagsSorted=[...allTags].sort((a,b)=>b.length-a.length);
  for(let part of parts){part=part.trim();let alt={self:false,rel:null,another:false,unit:false,roles:[],tagsOr:[],nonWounded:false,range:null,charInThis:false};
    if(/^this Unit$/i.test(part)){alt.self=true;alt.unit=true;alts.push(alt);continue;}
    if(/^a character in this Unit$/i.test(part)){alt.self=true;alt.unit=false;alts.push(alt);continue;}
    const rm=part.match(/within (?:\[?RANGE\]?\s*|G)(\d)/i);if(rm)alt.range=+rm[1];
    let body=part.replace(/within (?:\[?RANGE\]?\s*)\d/ig,'').trim();
    if(/\bnon-Wounded\b/i.test(body)){alt.nonWounded=true;body=body.replace(/non-Wounded/ig,'');}
    if(/^another\b/i.test(body))alt.another=true;
    if(/\ballied\b/i.test(body))alt.rel='ally';else if(/\benemy\b/i.test(body))alt.rel='enemy';else if(/^any\b/i.test(body))alt.rel='any';else return {skip:'rel',raw};
    alt.unit=/\bUnit\b/.test(body);
    for(const r of ROLES)if(new RegExp('\\b'+r+'\\b').test(body))alt.roles.push(r);
    // etiquetas con "X or Y" interno: después de "allied/enemy/any" y antes de character/Unit
    let mid=body.replace(/^(?:another|an|a|any)\s+/i,'').replace(/^(allied|enemy)\s+/i,'').replace(/\b(character|Unit)s?\b.*$/i,'').replace(/\b(Primary|Secondary|Supporting)\b/g,'').trim();
    const found=[];for(const t of tagsSorted){if(mid.includes(t)){found.push(t);mid=mid.replace(t,'|');}}
    alt.tagsAnd=found;alt.leftover=mid.replace(/[|\s]|\bor\b/g,'');
    if(alt.leftover)return {skip:'tags',raw,leftover:alt.leftover};
    alts.push(alt);}
  // «A or B Unit»: las partes sin artículo ya quedaron dentro de una misma alternativa (tagsAnd con varias etiquetas unidas por «or»)
  return {alts,raw};}
const hasOrInTags=(raw)=>/\b(?:allied|enemy|any)\s+[A-Z][\w' -]+ or [A-Z][\w' -]+ (?:character|Unit)/.test(raw);
export function expectedSet(g,p,unitId,sel,chars){
  const me=chars.filter(c=>c.owner===p&&c.unit===unitId);const out=new Set();const outU=new Set();
  const orTags=hasOrInTags(sel.raw);
  for(const c of chars){const U=g.players[c.owner].units[c.unit];if(U.defeated)continue;
    for(const a of sel.alts){let ok=true;
      if(a.self){ok=c.owner===p&&c.unit===unitId;}
      else{if(a.rel==='ally'&&c.owner!==p)ok=false;if(a.rel==='enemy'&&c.owner===p)ok=false;
        if(ok&&a.another&&c.owner===p&&c.unit===unitId&&(a.unit||me.length===1))ok=false;
        if(ok&&a.nonWounded&&U.wounded)ok=false;
        if(ok&&a.roles.length&&!a.roles.includes(U.role))ok=false;
        if(ok&&a.tagsAnd.length){const T=U.tags||[];ok=orTags?a.tagsAnd.some(t=>T.includes(t)):a.tagsAnd.every(t=>T.includes(t));}
        if(ok&&a.range!=null&&!me.some(m=>gap(m,c)<=G[a.range]+1e-6))ok=false;}
      if(ok){out.add(c.id);outU.add(c.owner+':'+c.unit);break;}}}
  return {chars:out,units:outU};}
export function installO51(){
  let PRE=null,CUR=null;const prev4=globalThis.__O4AFT;const SEEN=new WeakSet();
  const run=(g,a)=>{try{if(!g||!g.chars||!g.players)return;if(CUR!==g){CUR=g;O51.n++;}
    const pd=g.pending;
    const checkOne=(ab,op,p,unitId,opts,emptyMsg)=>{const w=op.what;if(!w||w.raw==null)return;let rawT=w.raw;{const tx=String(ab.text||'');if(!/within/i.test(w.raw)){const parts=w.raw.split(/ or (?=(?:an?|another|this)\b)/i);let ch=false;const np=parts.map(pt=>{const i=tx.indexOf(pt);if(i<0)return pt;const m=tx.slice(i+pt.length).match(/^\s+within\s+(\[?RANGE\]?\s*\d)/i);if(m){ch=true;return pt+' within '+m[1];}return pt;});if(ch)rawT=np.join(' or ');}}
      const sel=parseSel(rawT,tagList(g));
      if(!sel){O51.noparse[w.raw]=(O51.noparse[w.raw]||0)+1;return;}if(sel.skip){O51.noparse[sel.skip+':'+w.raw]=(O51.noparse[sel.skip+':'+w.raw]||0)+1;if(sel.skip!=='los')return;}
      const allCh=Object.values(g.chars).filter(c=>!c.defeated&&c.x!=null&&c.placed!==false);
      const ref=op.what.of_prev?null:null;
      const exp=expectedSet(g,p,unitId,sel.alts?sel:{alts:[],raw:w.raw},allCh);const me=allCh.filter(c=>c.owner===p&&c.unit===unitId);
      if(sel.skip==='los'){const s2=parseSel(w.raw.replace(/\s*in LOS\b/i,'').replace(/LOS/ig,''),tagList(g));if(!s2||!s2.alts)return;const e2=expectedSet(g,p,unitId,s2,allCh);
        const got=new Set(opts.map(o=>o.kind==='unit'?o.owner+':'+o.unit:o.id));cv('ch-los');
        const isU=opts.some(o=>o.kind==='unit');const sup=isU?e2.units:e2.chars;
        const extra=[...got].filter(x=>!sup.has(x));if(extra.length)bad('ch-sobra',()=>`«${ab.name}» «${w.raw}»: ofrece ${extra} fuera del conjunto sin LOS`);else good('ch-los');return;}
      const isUnit=opts.length?opts.some(o=>o.kind==='unit'):!!w.unit;
      const got=new Set(opts.map(o=>o.kind==='unit'?o.owner+':'+o.unit:o.id));
      // equivalencia de lecturas para «another … character» en Unidades propias de varios personajes
      const amb=new Set();if(sel.alts.some(a=>a.another&&!a.unit&&!a.self)&&me.length>1)for(const m of me)amb.add(isUnit?p+':'+m.unit:m.id);
      const want=isUnit?exp.units:exp.chars;cv('ch-comprobado');
      const extra=[...got].filter(x=>!want.has(x)&&!amb.has(x)),miss=[...want].filter(x=>!got.has(x)&&!amb.has(x));
      const nm=x=>{const c=g.chars[x];if(c)return c.id;return x;};
      if(emptyMsg){chk(want.size===0||[...want].every(x=>amb.has(x)),'ch-vacio',()=>`«${ab.name}» «${w.raw}»: el motor dice que no hay objetivo y el texto permite ${[...want].map(nm)} (jugador ${p}, unidad ${unitId})`);return;}
      chk(!extra.length,'ch-sobra',()=>`«${ab.name}» «${w.raw}»: ofrece ${extra.map(nm)} que el texto no permite (jugador ${p}, unidad ${unitId})`);
      chk(!miss.length,'ch-falta',()=>`«${ab.name}» «${w.raw}»: no ofrece ${miss.map(nm)} que el texto permite (jugador ${p}, unidad ${unitId}; ofrecidos ${[...got].map(nm)})`);};
    const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
    // 1) TACTIC_CHOOSE recién creado
    if(pd&&pd.tac&&pd.sub&&pd.sub.action==='TACTIC_CHOOSE'&&!SEEN.has(pd.sub)){SEEN.add(pd.sub);const t=pd.tac,op=t.ab.impl.ops[t.i-1];
      if(op&&(op.op==='choose'||op.op==='damage_up_to')&&op.what&&pd.sub.options&&!(op.what.of_prev)){checkOne(t.ab,op,pd.player,pd.unit,pd.sub.options,false);}}
    // 2) «no hay objetivo válido»
    if(PRE){const L=g.log.slice(PRE.log).map(e=>e&&e.text).filter(Boolean);
      for(const x of L){const m=x.match(/^«(.+?)»: no hay objetivo válido\.$/);if(m&&PRE.tacOps){const cand=PRE.tacOps.filter(o=>o.ab.name===m[1]);if(cand.length===1&&cand[0].op.what&&!cand[0].op.what.of_prev&&!cand[0].ab.impl.ops.some(o=>/^choose_/.test(o.op)))checkOne(cand[0].ab,cand[0].op,cand[0].p,cand[0].unit,[],true);}}}
  }catch(e){console.log('O51ERR',e.stack||e);}};
  const pre=(g)=>{try{const pd=g.pending;const tacOps=[];if(pd&&pd.tac&&pd.tac.ab&&pd.tac.ab.impl)for(const op of pd.tac.ab.impl.ops.slice(pd.tac.i))if(op.op==='choose'||op.op==='damage_up_to')tacOps.push({ab:pd.tac.ab,op,p:pd.player,unit:pd.unit});
    // inicio de una Táctica en esta misma acción: todas las habilidades de la Unidad que se activa con ops choose
    const P=pd&&pd.player!=null?g.players[pd.player]:null;const U=P&&pd&&P.units[pd.unit];if(U)for(const ab of (U.abilityImpl||[]))if(ab.impl&&ab.impl.ops)for(const op of ab.impl.ops)if((op.op==='choose'||op.op==='damage_up_to')&&!tacOps.some(x=>x.ab===ab&&x.op===op))tacOps.push({ab,op,p:pd.player,unit:pd.unit});
    PRE={log:g.log.length,tacOps};}catch(e){console.log('O51ERR',e.stack||e);}};
  const p0=globalThis.__O51PRE,p1=globalThis.__O51AFT;
  globalThis.__O51PRE=(g,a)=>{if(p0)p0(g,a);pre(g);};
  globalThis.__O51AFT=(g,a)=>{if(p1)p1(g,a);run(g,a);};
}
