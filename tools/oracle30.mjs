// ORÁCULO 30 (trigésima auditoría; independiente de oracle.mjs y oracle9..29). Domina las CAPACIDADES REACTIVAS (R) y su DISPARADOR (SWP01 CoreRules §Capacidades, 118-140).
// Fuente de verdad: el TEXTO de cada Reactiva. Cada vez que el motor OFRECE una reacción (petición REACTION) se calcula, SOLO desde el texto y el estado/registro, si el suceso
// presente cumple el disparador del texto:
//  A) CLASE/MOMENTO: «before dice are rolled», «Modify Dice Rolls», «after the effect is resolved», «is Wounded», «move action»… ↔ tipo de suceso (kind) ofrecido por el motor.
//  B) SUJETO: «a character in this Unit» / «another allied X Unit» / «an enemy Y character» ↔ quién hace el ataque/movimiento/recibe la herida (relación con la Unidad que reacciona), etiquetas y rol.
//  C) TIPO DE ATAQUE: [MELEE]/[RANGED] del texto ↔ tipo real del ataque (línea «X ataca a Y (cuerpo a cuerpo|a distancia)»); rol del objetivo («targeting an enemy Primary character»).
//  D) ALCANCE «within [RANGE]N» del sujeto respecto a la Unidad que reacciona (borde a borde).
//  E) PRECONDICIONES: «While/if this Unit is not Wounded», Unidad no Derrotada, coste en Fuerza asequible, límite de usos por Turno (133).
//  F) COMPLETITUD (ventana «antes de tirar dados»): toda Reactiva simple que cumple el disparador y sus precondiciones debe haberse ofrecido (salvo excusas documentadas).
export const O30={n:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O30.V[k]=(O30.V[k]||0)+1;(O30.ex[k]=O30.ex[k]||[]).length<6&&O30.ex[k].push(String(m).slice(0,1500));};
const good=k=>{O30.ok[k]=(O30.ok[k]||0)+1;};
const cv=k=>{O30.cov[k]=(O30.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
export const NO_VERIFICADO30=[
  'Efecto de las Reactivas (daño, condiciones, movimiento, dados añadidos): sólo se audita el DISPARADOR y las precondiciones del texto; los efectos los cubren oracle11/13/14/24 y el oráculo 29 (Tácticas).',
  'Condiciones del texto de EFECTO («If the targeted character is within [RANGE]5…», «if the defender is Engaged…»): el motor puede no ofrecer una Reactiva cuyo efecto no tendría resultado; no se exige su oferta (completitud sólo para sujetos y precondiciones del disparador).',
  'Reactivas con disparadores compuestos o alternativos («or an Allied Ewok Unit within…», Struggle Card, Order Card revelada, Momentum, Submerge): no se parsean (se cuentan como sin-clase).',
  'Precondición «if this Unit is not Engaged» y «Active Stance is X»: no se verifican (necesitan reconstruir Trabado/Postura).',
  'La etiqueta de suceso «modify» del motor se reutiliza también para Reactivas/Únicas que añaden dados ANTES de tirar (Aurra Sing 122, Vader 103, CT-9904 384): el oráculo la admite para disparadores «antes de tirar»/«tras elegir objetivo» y no distingue el instante exacto.',
  'Rango «within [RANGE]N» cuando el texto no dice de qué se mide: se asume la Unidad que reacciona.',
  'Identidades (I) y Únicas (U) con disparador: sólo se comprueba clase y sujeto, no el límite «Once per Turn».',
  'Dos Unidades con el mismo nombre en bandos contrarios (mirror): el sujeto del suceso sólo se resuelve cuando el nombre es único en el bando que corresponde.',
  'KO/LE: el arnés sólo conecta el modo estándar.',
];
const RG={1:25.4,2:76.2,3:152.4,4:203.2,5:254};
const gapC=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r);
const alive=c=>!c.defeated&&!c.mounted&&c.x!=null&&c.placed!==false;
const tagsOf=U=>(U.tags||[]).map(t=>String(t).toLowerCase());
const ROLES=['Primary','Secondary','Supporting'];
// ---- parser de disparador (propio) ----
function phraseInfo1(ph){ // «another allied Galactic Republic Unit» / «an allied Primary or Secondary character» / «an enemy Primary Unit»
  ph=String(ph||'').trim();const o={rel:null,tags:[],roles:[],unit:/Unit\b/.test(ph)&&!/character/.test(ph)};
  if(/^(a|one or more) characters? in this Unit$|^this Unit$/i.test(ph)){o.rel='this';return o;}
  let m=/^(?:a character in )?(another allied|an allied|an enemy|a enemy|another enemy) ?(.*?) ?(Unit|character)s?$/i.exec(ph);
  if(!m)return null;
  o.rel=/another allied/i.test(m[1])?'ally':/allied/i.test(m[1])?'anyAlly':'enemy';
  const mid=m[2].trim();if(mid){for(const alt of mid.split(/\s+or\s+/i)){let a=alt.trim();let r=null;for(const R of ROLES)if(new RegExp('\\b'+R+'\\b','i').test(a)){o.roles.push(R);a=a.replace(new RegExp('\\b'+R+'\\b','i'),'').trim();r=R;}
      if(a)o.tags.push(a.toLowerCase());}
    if(o.tags.length&&o.roles.length&&mid.split(/\s+or\s+/i).length>1&&!/Force User|Clone Trooper/.test(mid)){} }
  return o;}
function phraseInfo(ph){ph=String(ph||'').trim();const parts=ph.split(/ or (?=(?:an? allied|an? enemy|another allied) )/i);if(parts.length===1)return phraseInfo1(ph);const L=parts.map(phraseInfo1);if(L.some(x=>!x))return null;const o=L[0];o.alts=L;return o;}
export function parseTrig(text){
  let t=String(text||'').replace(/^\(cost (\d+) Force\)\s*/i,'').replace(/^Once per Turn,\s*/i,'');
  const cost=(/^\(cost (\d+) Force\)/i.exec(String(text||''))||[])[1];
  const spend=/may spend (\d)-(\d) \[FORCE\]/i.exec(t);
  const sp=t.search(/(?:this Unit|it) may (?:use this ability|spend)/i);let S=sp>0?t.slice(0,sp):t.split('.')[0];
  const out={S,forceMin:cost?+cost:(spend?+spend[1]:0),notWounded:false,cls:null};
  if(/(?:While|If|if|while) (?:this Unit|it) is not Wounded/.test(S)||/may use this ability if it is not Wounded/i.test(t))out.notWounded=true;
  if((t.match(/(?:^|\. )(?:Once per Turn, )?(?:While [^,]+, )?(?:When|After) /gi)||[]).length>1){out.cls='skip-compuesto';return out;}
  if(/ or (?:an?|another) allied /i.test(S.replace(/Primary or Secondary|Galactic Republic or Galactic Empire/g,''))&&/within \[RANGE\]/.test(S)){out.cls='skip-compuesto';return out;}
  const body=S.replace(/^(?:While[^,]*,|If[^,]*,)\s*/i,'');
  const tm=/\[(MELEE|RANGED)\]/.exec(body);const typ=tm?tm[1]:null;
  const rg=(/within \[RANGE\](\d)/.exec(body)||[])[1];
  const timing=/before dice are rolled|before it chooses a target|after choosing a target/i.test(body)?'pre':/Modify Dice Rolls/i.test(body)?'modify':/after the effect is resolved|after the attack is resolved|after all moves have been resolved|, after /i.test(body)||/^After /i.test(body)?'after':'when';
  let m;
  // 1) hace un ataque
  if((m=/^(?:When|After) (.+?) (?:makes? (?:an|a \[(?:MELEE|RANGED)\]) attack|is attacking or defending|makes an attack)/i.exec(body))){
    const ph=m[1].replace(/ within \[RANGE\]\d/,'');
    if(/ or another allied /i.test(ph)){const mm=/^(?:a character in this Unit) or another allied (.*?) character$/i.exec(ph);if(mm){out.subj=[{rel:'this'},{rel:'ally',tags:mm[1].toLowerCase().split(/ or /),roles:[]}];}}
    const pi=phraseInfo(ph);
    if(!out.subj&&pi)out.subj=pi.alts||[pi];
    if(out.subj){out.cls='attack';out.timing=/is attacking or defending/.test(body)?'modify':timing;out.atype=typ;out.range=rg?+rg:null;
      const tg=/targeting (an? )?(enemy |allied )?(Primary|Secondary|Supporting)? ?character/i.exec(body);if(/targeting an enemy (Primary|Secondary|Supporting) character/i.test(body))out.tgtRole=/targeting an enemy (\w+) character/i.exec(body)[1];
      if(/targeting an allied character/i.test(body))out.tgtSide='ally';
      return out;}}
  // 1b) defiende
  if((m=/^(?:When|After) (.+?) defends(?: against an attack)?\b/i.exec(body))){const pi=phraseInfo(m[1].replace(/ within \[RANGE\]\d/,''));
    if(pi){out.cls='defends';out.subj=pi.alts||[pi];out.timing=/Modify Dice Rolls/i.test(body)?'modify':timing;out.range=rg?+rg:null;return out;}}
  // 2) apunta con un ataque / es objetivo
  if((m=/^(?:When|After) (.+?) (?:targets?|is targeted)\b/i.exec(body))&&!/^(?:a|an) \[/.test(m[1])){
    const ph=m[1].replace(/ within \[RANGE\]\d/,'');const pi=phraseInfo(ph);
    if(pi){const isTargeted=/is targeted/.test(body);out.cls=isTargeted?'targeted':'targets';out.subj=pi.alts||[pi];out.timing=timing;out.atype=typ;out.range=rg?+rg:null;
      if(/targets an? enemy character/.test(body)||/targets an allied character/.test(body))out.tgtSide=/targets an allied/.test(body)?'ally':'enemy';
      if(/allied character is targeted by an enemy attack/.test(body))out.atkSide='enemy';
      return out;}}
  // 3) ataque que apunta a nosotros resuelto
  if((m=/^After (?:an? )?(?:\[(MELEE|RANGED)\] )?attack (?:made by (.+?)|targeting (.+?)) is resolved/i.exec(body))){
    out.cls=m[2]?'attack':'targeted';out.timing='after';out.atype=m[1]||null;
    const pi=phraseInfo((m[2]||m[3]).replace(/ within \[RANGE\]\d/,''));if(pi){out.subj=pi.alts||[pi];out.range=(/within \[RANGE\](\d)/.exec(m[3]||'')||[])[1]?+/within \[RANGE\](\d)/.exec(m[3])[1]:null;return out;}}
  // 4) herida
  if((m=/^(?:When|After) (.+?) (?:is|becomes|become) Wounded(?: by (?:an? )?(?:\[(MELEE|RANGED)\] |enemy )?(attack|effect))?/i.exec(body))||(m=/^(?:When|After) (.+?) Wounds (an enemy Unit|another allied Unit)/i.exec(body))){
    const wounds=/ Wounds /i.test(m[0])&&!/ is Wounded| becomes? Wounded/i.test(m[0]);const ph=m[1].replace(/ within \[RANGE\]\d/,'');const pi=phraseInfo(ph);
    if(pi){out.cls=wounds?'wounds':'wounded';out.subj=pi.alts||[pi];out.timing=timing;out.atype=wounds?null:(m[2]||null);out.by=wounds?null:(/by an enemy/.test(m[0])?'enemy':null);out.range=rg?+rg:null;out.viaEffect=/by an enemy effect/i.test(m[0]);return out;}}
  // 5) movimiento
  if((m=/^(?:When|After) (.+?) (?:makes a move action|end[s]? (?:a )?move action|ends an? \[|makes a move)/i.exec(body))||(m=/^After (an? allied .+?) makes a move action/i.exec(body))){
    const ph=m[1].replace(/ within \[RANGE\]\d/,'');const pi=phraseInfo(ph);if(pi){out.cls='move';out.subj=pi.alts||[pi];out.range=rg?+rg:null;return out;}}
  if(/^(?:When|After) .*? ends an? \[ADVANCE\]/i.test(body)){const mm=/^(?:When|After) (.+?) ends an?/i.exec(body);const pi=phraseInfo(mm[1].replace(/ within \[RANGE\]\d/,''));if(pi){out.cls='move';out.subj=pi.alts||[pi];out.range=rg?+rg:null;return out;}}
  if(/from reserve/.test(body)){out.cls='reserve';return out;}
  out.cls='sin-clase';return out;}
// clase → tipos de suceso (kind del motor) admitidos
const KINDS={
  'attack|pre':['pre','ally_pre','modify'],'attack|modify':['modify'],'attack|after':['after_own','ally_post','melee','ranged','ally_targeted','ally_wounded','ally_wounded_atk'],'attack|when':['pre','ally_pre','after_own','ally_post','modify'],
  'defends|modify':['modify'],'defends|after':['after_own','ally_post','melee','ranged','ally_targeted','targeted'],'defends|when':['modify'],
  'targeted|when':['targeted','ally_targeted','melee','ranged'],'targeted|pre':['targeted','ally_targeted'],'targeted|after':['melee','ranged','targeted','ally_targeted','after_own'],
  'targets|when':['pre','ally_pre','targeted','ally_targeted'],'targets|pre':['pre','ally_pre','targeted','ally_targeted'],
  'wounded|when':['wounded_by','self_wounded','ally_wounded','ally_wounded_atk'],'wounded|after':['wounded_by','self_wounded','ally_wounded','ally_wounded_atk'],
  'wounds|when':['ally_wounds','ally_wounded_atk','wounds'],'wounds|after':['ally_wounds','ally_wounded_atk','wounds'],
  'move|when':['enemy_move_end'],'move|after':['enemy_move_end'],'reserve|when':['reserve'],
};
const unitByName=(g,name)=>{const r=[];for(const p of [0,1])for(const U of Object.values(g.players[p].units))if(U.name===name)r.push({p,U});return r;};
const atkLine=g=>{for(let i=g.log.length-1;i>=Math.max(0,g.log.length-60);i--){const t=g.log[i]&&g.log[i].text;if(!t)continue;const m=/^(.+?) ataca a (.+?) \((cuerpo a cuerpo|a distancia)\)\.?$/.exec(t);if(m)return{att:m[1],tgt:m[2],type:m[3]==='a distancia'?'RANGED':'MELEE',idx:i};}return null;};
const woundLine=g=>{for(let i=g.log.length-1;i>=Math.max(0,g.log.length-40);i--){const t=g.log[i]&&g.log[i].text;if(!t)continue;const m=/^(.+?) queda Herida\.?$/.exec(t);if(m)return m[1];}return null;};
const ruleOf=U=>U&&U.role;
function relOf(R,Rp,X,Xp){return Xp===Rp&&X.id===R.id?'this':Xp===Rp?'ally':'enemy';}
function subjOK(sp,rel,X){ // sp: phraseInfo; rel: relación del sujeto con la Unidad que reacciona
  const okRel=sp.rel==='this'?rel==='this':sp.rel==='ally'?rel==='ally':sp.rel==='anyAlly'?(rel==='this'||rel==='ally'):sp.rel==='enemy'?rel==='enemy':true;
  if(!okRel)return 'relación '+rel+' ≠ '+sp.rel;
  if(sp.tags&&sp.tags.length&&sp.roles&&sp.roles.length){ // «Primary or Secondary» con etiqueta: rol Y etiqueta
    if(!sp.roles.includes(X.role))return 'rol '+X.role+' no está en '+sp.roles;if(!sp.tags.every(t=>tagsOf(X).includes(t)))return 'etiquetas '+tagsOf(X)+' no incluyen '+sp.tags;return null;}
  if(sp.roles&&sp.roles.length&&!sp.roles.includes(X.role))return 'rol '+X.role+' no está en '+sp.roles;
  if(sp.tags&&sp.tags.length&&!sp.tags.some(t=>tagsOf(X).includes(t)))return 'etiquetas '+tagsOf(X)+' no incluyen '+sp.tags;
  return null;}
const charsOf=(g,p,U)=>Object.values(g.chars).filter(c=>alive(c)&&c.owner===p&&c.unit===U.id);
const unitGap=(g,p1,U1,p2,U2)=>{let m=1e9;for(const a of charsOf(g,p1,U1))for(const b of charsOf(g,p2,U2))m=Math.min(m,gapC(a,b));return m;};

export function installO30(){
  const prs=globalThis.__O4STEP,pa=globalThis.__O4AFT;
  const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  const SEEN=new WeakSet();let LU=new Map(),LA=null,CUR=null,LED=new Map(),TURN=-1,LL=0,WIN=null,USE=null,DUP=null;
  const ledger=g=>{if(CUR!==g){CUR=g;LED=new Map();TURN=-1;LL=0;WIN=null;USE=null;LA=null;O30.n++;}if(g.turn!==TURN){LED=new Map();TURN=g.turn;}
    for(let i=LL;i<g.log.length;i++){const t=g.log[i]&&g.log[i].text;if(!t)continue;const m=/^(.+?) usa (?:la capacidad |la reactiva |la activa )?«(.+?)»/.exec(t);if(m){const k=m[1]+'|'+m[2];LED.set(k,(LED.get(k)||0)+1);}}LL=g.log.length;};
  // contexto del ataque en curso
  const lineCtx=(g,line,actorOwner)=>{const ua=unitByName(g,line.att),ut=unitByName(g,line.tgt);const cA=ua.length===1?ua[0]:null;const cT=cA&&ut.length===1?ut[0]:(cA?ut.filter(x=>x.p!==cA.p)[0]||null:null);if(cA&&cT&&cA.p===cT.p)return null;return cA&&cT?{A:cA,T:cT,type:line.type,src:'log'}:null;};
  const ctxList=(g,k,actorOwner)=>{if(!['pre','ally_pre','modify','after_own','ally_post','targeted','ally_targeted','melee','ranged'].includes(k))return[];
    const tk=k==='targeted'||k==='ally_targeted';const out=[];
    const lo=LA?LA.ll:Math.max(0,g.log.length-80);
    if(!tk){for(let i=g.log.length-1;i>=lo;i--){const t=g.log[i]&&g.log[i].text;if(!t)continue;const m=/^(.+?) ataca a (.+?) \((cuerpo a cuerpo|a distancia)\)\.?$/.exec(t);if(m){const c=lineCtx(g,{att:m[1],tgt:m[2],type:m[3]==='a distancia'?'RANGED':'MELEE'},actorOwner);if(c)out.push(c);}}}
    if(LA&&g.chars[LA.tgt]&&g.chars[LA.att]){const chA=g.chars[LA.att],chT=g.chars[LA.tgt];const al=atkLine(g);const fresh=al&&al.idx>=LA.ll;
      if(!(tk&&fresh)&&!(al&&al.idx>=LA.ll&&(unitByName(g,al.att).length>1||unitByName(g,al.tgt).length>1)))out.push({A:{p:chA.owner,U:g.players[chA.owner].units[chA.unit]},T:{p:chT.owner,U:g.players[chT.owner].units[chT.unit]},type:LA.type,src:'act'});}
    return out;};
  // evalúa si la Reactiva ab de la Unidad R (jugador RP) cumple su disparador en el suceso k con contexto CTX; devuelve lista de fallos
  const fails=(g,pd,RP,R,ab,tr,k,CTX,actorOwner,strict)=>{const F=[];const P=g.players[RP];
    if(R.defeated)F.push('Unidad Derrotada');
    if(tr.notWounded&&R.wounded)F.push('«'+ab.name+'» exige que la Unidad no esté Herida y lo está');
    {const sur=ab.kind==='R'||ab.kind==='A'?((R.wounded?1:0)+(R.injuries||0)):0;const need=(tr.forceMin||0)+(ab.kind==='R'||ab.kind==='A'?sur:0);if(need&&P.force.cur<need&&!R.exemptWoundCost)F.push(`Fuerza ${P.force.cur} < coste ${need} (base ${tr.forceMin||0} + ${sur} por Herida/Lesión)`);}
    const lim=/(two times|twice)/i.test(ab.text)?2:1;const used=LED.get(R.name+'|'+ab.name)||0;
    if(ab.kind==='R'&&unitByName(g,R.name).length===1&&used>=lim)F.push(`límite de usos por Turno agotado (${used}/${lim})`);
    const key=tr.cls+'|'+tr.timing;const allowed=KINDS[key]||KINDS[tr.cls+'|when'];
    if(k){if(allowed&&allowed.includes(k))good('clase-momento');else if(allowed)F.push(`suceso «${k}» no encaja con «${key}» (permitidos ${allowed})`);}
    if(CTX){const A=CTX.A.U,Ap=CTX.A.p,T=CTX.T.U,Tp=CTX.T.p;
      if(['melee','ranged'].includes(k))chk(CTX.type===(k==='melee'?'MELEE':'RANGED'),'tipo-suceso-vs-ataque',()=>`suceso ${k} pero el ataque ${A.name}→${T.name} fue ${CTX.type}`);
      if(tr.atype){if(CTX.type===tr.atype)good('tipo-ataque-texto');else F.push(`ataque ${CTX.type} ≠ [${tr.atype}] del texto (${A.name}→${T.name})`);}
      let X=null,Xp=null;
      const sj=(sps,U,p)=>{let w=null;for(const sp of sps||[]){const r=subjOK(sp,relOf(R,RP,U,p),U);if(!r)return null;w=r;}return w;};
      if(tr.cls==='attack'&&/attacking or defending/.test(tr.S)){const a1=sj(tr.subj,A,Ap),a2=sj(tr.subj,T,Tp);if(a1&&a2)F.push('ni atacante ni defensor cumplen «allied character»: '+a1+' / '+a2);else good('sujeto-ok');}
      else if(tr.cls==='defends'){const w=sj(tr.subj,T,Tp);if(w)F.push(`defensor ${T.name}: ${w}`);else good('sujeto-ok');X=T;Xp=Tp;}
      else if(tr.cls==='attack'||tr.cls==='targets'){X=A;Xp=Ap;const w=sj(tr.subj,A,Ap);if(w)F.push(`atacante ${A.name} (${Ap===RP?'aliado':'enemigo'}): ${w}`);else good('sujeto-ok');}
      else if(tr.cls==='targeted'){X=T;Xp=Tp;const w=sj(tr.subj,T,Tp);if(w)F.push(`objetivo ${T.name} (${Tp===RP?'aliado':'enemigo'}): ${w}`);else good('sujeto-ok');}
      if(tr.cls==='targeted'&&tr.atkSide==='enemy'&&Ap===RP)F.push('el ataque debe ser enemigo y es aliado');
      cv('sujeto-'+tr.cls);
      if(X&&!(Xp===RP&&X.id===R.id)&&tr.range!=null&&tr.range>0&&F.length===0){const d=unitGap(g,Xp,X,RP,R);if(d>RG[tr.range]+1e-6)F.push(`fuera de alcance ${tr.range}: ${d.toFixed(1)} > ${RG[tr.range]}`);else good('alcance-ok');}
      if(tr.tgtRole){if(T.role!==tr.tgtRole)F.push(`objetivo ${T.name} es ${T.role}, el texto exige ${tr.tgtRole}`);else good('rol-objetivo-ok');}
      if(tr.tgtSide==='ally'&&Tp!==RP)F.push('el ataque debe apuntar a un aliado de la Unidad que reacciona y no lo hace');if(tr.tgtSide==='enemy'&&Tp===RP)F.push('el ataque debe apuntar a un enemigo de la Unidad que reacciona y no lo hace');
    }else if(k==='enemy_move_end'){const A=g.players[actorOwner]&&g.players[actorOwner].units[pd.unit];
      if(A&&tr.subj){cv('sujeto-move');let w=null,okAny=false;for(const sp of tr.subj){const r=subjOK(sp,relOf(R,RP,A,actorOwner),A);if(!r){okAny=true;break;}w=r;}
        if(!okAny)F.push(`mueve ${A.name}: ${w}`);else good('sujeto-ok');
        if(okAny&&tr.range!=null&&tr.range>0&&A.id!==R.id){const d=unitGap(g,actorOwner,A,RP,R);if(d>RG[tr.range]+1e-6)F.push(`mover fuera de alcance ${tr.range}: ${d.toFixed(1)}`);else good('alcance-ok');}}}
    else if(['wounded_by','self_wounded','ally_wounded','ally_wounded_atk','ally_wounds'].includes(k)&&tr.cls==='wounded'){const wn=woundLine(g);const cw=wn?unitByName(g,wn):[];
      if(cw.length===1&&tr.subj){const W=cw[0];cv('sujeto-wounded');let w=null,okAny=false;for(const sp of tr.subj){const r=subjOK(sp,relOf(R,RP,W.U,W.p),W.U);if(!r){okAny=true;break;}w=r;}
        if(!okAny)F.push(`Herida ${W.U.name}: ${w}`);else good('sujeto-ok');
        if(okAny&&tr.range!=null&&tr.range>0&&!(W.p===RP&&W.U.id===R.id)){const d=unitGap(g,W.p,W.U,RP,R);if(d>RG[tr.range]+1e-6)F.push(`herido fuera de alcance ${tr.range}: ${d.toFixed(1)}`);else good('alcance-ok');}}}
    return F;};
  const simple=ab=>{const t=String(ab.text||'');const eff=t.slice(t.search(/may use this ability/i)+20);return ab.kind==='R'&&!/\bif\b|for each|within \[RANGE\]/i.test(eff.split('.').slice(0,2).join('.'))&&!/contesting|Engaged|Stance|Momentum|Order Card|Struggle/.test(t.split(/may use this ability/i)[0]);};
  const finishWin=(g)=>{const w=WIN;WIN=null;if(!w)return;
    for(const e of w.exp){if(w.usedBy.has(e.p))continue;const offered=w.offered.has(e.p+'|'+e.name+'|'+e.abName);cv('completitud-esperada');
      chk(offered,'completitud-pre',()=>`[LED ${LED.get(e.name+'|'+e.abName)} uso ${[...w.usedBy]} ofrecidas ${[...w.offered]}] «${e.abName}» de ${e.name} (jugador ${e.p+1}) cumple el disparador (ataque ${w.desc}) y no se ofreció antes de tirar dados`);}};
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{if(!std(g))return;ledger(g);
    if(WIN&&a&&!['REACT_USE','REACT_SKIP','ATTACK','TARGET_PICK'].includes(a.type))finishWin(g);
    if(a&&a.type==='ATTACK'&&g.pending&&g.pending.sub){const q=g.pending.sub.queue&&g.pending.sub.queue[0];if(WIN)finishWin(g);
      LA={att:q,tgt:a.target,type:a.kind==='ranged'?'RANGED':'MELEE',ll:g.log.length};
      // expectativa de completitud (ventana previa a los dados)
      try{const chA=g.chars[q],chT=g.chars[a.target];if(chA&&chT){const A={p:chA.owner,U:g.players[chA.owner].units[chA.unit]},T={p:chT.owner,U:g.players[chT.owner].units[chT.unit]};const CTX={A,T,type:LA.type,src:'act'};const exp=[];
        for(const RP of [0,1])for(const R of Object.values(g.players[RP].units)){if(R.defeated)continue;for(const ab of (R.abilityImpl||[])){if(!simple(ab)||ab.status==='todo')continue;const tr=parseTrig(ab.text);if(!['attack','targets'].includes(tr.cls)||tr.timing!=='pre'&&!/targets/.test(tr.cls))continue;if(tr.timing!=='pre')continue;
          const kk=RP===A.p?(R.id===A.U.id?'pre':'ally_pre'):null;if(!kk)continue;
          const F=fails(g,g.pending,RP,R,ab,tr,kk,CTX,A.p);if(F.length===0)exp.push({p:RP,name:R.name,abName:ab.name});}}
        WIN={exp,offered:new Set(),usedBy:new Set(),desc:`${A.U.name}→${T.U.name}`};}}catch(e){console.log('O30ERR-exp',e.stack||e);}}
    const pd=g.pending,rq=pd&&pd.sub&&pd.sub.request;
    if(a&&a.type==='REACT_USE'&&rq&&rq.type==='REACTION'){const ids=(rq.options||[]);let ab=null,R=null;for(const U of Object.values(g.players[rq.player].units))for(const x of (U.abilityImpl||[]))if(String(x.id)===String(a.id)){ab=x;R=U;}
      if(ab){const kk=rq.player+'|'+a.id;const cont=LU.has(kk)&&g.log.length-LU.get(kk)<120&&(LED.get(R.name+'|'+ab.name)||0)>=1;USE={name:R.name,ab:ab.name,p:rq.player,ll:g.log.length,kind:rq.kind,abk:ab.kind,cont};if(!cont)LU.set(kk,g.log.length);}if(WIN&&ab)WIN.usedBy.add(rq.player);}
    if(!(rq&&rq.type==='REACTION')||SEEN.has(rq))return;SEEN.add(rq);
    const RP=rq.player;const P=g.players[RP];const actorOwner=pd.activePlayer!=null?pd.activePlayer:pd.player;const k=rq.kind;
    if(rq.options.length===1){const kk=RP+'|'+rq.options[0];if(LU.has(kk)&&g.log.length-LU.get(kk)<120&&['ally_wounded_atk'].includes(k)){cv('continuacion');return;}}
    const CTXS=ctxList(g,k,actorOwner);if(CTXS.length)cv('ctx-'+CTXS[0].src+(CTXS.length>1?'-multi':''));
    for(const id of rq.options){
      const cands=[];for(const U of Object.values(P.units))for(const ab of (U.abilityImpl||[]))if(String(ab.id)===String(id))cands.push({U,ab});
      if(!cands.length){cv('opcion-sin-capacidad:'+String(id).slice(0,12));continue;}
      cv('oferta');if(WIN)for(const c of cands)WIN.offered.add(RP+'|'+c.U.name+'|'+c.ab.name);
      const fl=[];let passAny=false;
      for(const {U:R,ab} of cands){const tr=parseTrig(ab.text);
        if(tr.cls==='skip-compuesto'){cv('skip-compuesto');passAny=true;break;}
        if(tr.cls==='sin-clase'){cv('sin-clase:'+ab.name.slice(0,30));passAny=true;break;}
        cv('parseada');let F=null;const lst=CTXS.length?CTXS:[null];for(const CX of lst){const Fx=fails(g,pd,RP,R,ab,tr,k,CX,actorOwner);if(F===null||Fx.length<F.length)F=Fx;if(Fx.length===0)break;}
        if(F.length===0){passAny=true;break;}fl.push(`[${R.name} «${ab.name}»] `+F.join('; '));}
      chk(passAny,'oferta-valida',()=>`[ctx ${CTXS.map(CTX=>CTX.src+':'+CTX.A.U.name+'('+CTX.A.p+')→'+CTX.T.U.name+'('+CTX.T.p+') '+CTX.type).join(' | ')||'-'} LA=${LA?LA.att+'→'+LA.tgt+'@'+LA.ll:'-'} al=${JSON.stringify(atkLine(g))} L=${g.log.length}] oferta de «${cands.map(c=>c.ab.name).join('/')}» (kind ${k}, jugador ${RP+1}): ${fl.join(' || ')} // LOG: ${g.log.slice(-4).map(e=>e&&e.text).join(' // ')}`);
    }
  }catch(e){console.log('O30ERR',e.stack||e);}};
  globalThis.__O4AFT=(g,a)=>{if(pa)pa(g,a);try{if(!std(g)||!USE)return;const u=USE;USE=null;if(u.abk!=='R'||u.kind==='modify'||u.cont)return;
    const lines=g.log.slice(u.ll).map(e=>e&&e.text).filter(Boolean);cv('uso');
    chk(lines.some(t=>t.includes('«'+u.ab+'»')),'uso-anunciado',()=>`REACT_USE «${u.ab}» de ${u.name} sin ninguna línea de registro que la nombre: ${lines.slice(0,4).join(' // ')}`);
    const own=lines.filter(t=>new RegExp('^'+u.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?:\\b| |:)').test(t)&&t.includes('«'+u.ab+'»'));
    chk(own.length>0,'uso-unidad-correcta',()=>`«${u.ab}» se anuncia pero no por ${u.name}: ${lines.slice(0,4).join(' // ')}`);
  }catch(e){console.log('O30ERR-aft',e.stack||e);}};
}
