// ORÁCULO 29 (vigésima novena auditoría; independiente). Dominio: CAPACIDADES TÁCTICAS (T) de inicio de activación (69 capacidades de Unidad).
// Esperado = el TEXTO de cada capacidad (analizado con una gramática PROPIA, sin tocar el `impl` del motor): a quién puede elegir («choose another allied Galactic Republic Unit within [RANGE]4…»),
// qué personajes pueden moverse («each character in the chosen Unit» / «one character»), con qué movimiento (DASH/JUMP/ADVANCE/CLIMB/REPOSITION), y efectos de Fuerza/daño/condiciones.
//   `t-elegir-conjunto` (opciones ofrecidas = conjunto esperado), `t-sin-objetivo` (el motor dice «no hay objetivo válido» sólo si el conjunto esperado es vacío).
export const O29={n:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O29.V[k]=(O29.V[k]||0)+1;(O29.ex[k]=O29.ex[k]||[]).length<6&&O29.ex[k].push(String(m).slice(0,900));};
const good=k=>{O29.ok[k]=(O29.ok[k]||0)+1;};const cv=k=>{O29.cov[k]=(O29.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
export const NO_VERIFICADO29=[
  'Selecciones con condiciones adicionales (en LOS, Enzarzado, «contesting», «if its Unit Order Card is…», «Unit Delta Squad», objetivos): sólo se cuentan como «texto-no-parseado».',
  'Elección del jugador entre varios efectos («DASH or 5 dice attack», «may remove… then refresh»): la decisión es opcional; sólo se verifican sus opciones cuando están dentro de la gramática.',
  'Distancia de los DASH/JUMP/ADVANCE concedidos: la verifican oracle.mjs (`mov-distancia`) y oracle17 (posición final).',
  'Modos KO/LE y partidas sin misión: no se conectan.',
];
const RG={1:25.4,2:76.2,3:152.4,4:203.2,5:254};
const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r);
const ROLES=['Primary','Secondary','Supporting'];
// ---- gramática propia ----
export function parseChoose(text){const out=[];
  for(const sent of String(text).split(/(?<=\.)\s+/)){const m=/(?:^|[\s,])[Cc]hoose (.*)$/.exec(sent);if(!m)continue;
    let r=m[1].replace(/\.\s*$/,'');
    const cl={raw:r,skip:null,alts:[],range:null};
    if(/in LOS|Engaged|contesting|objective|Order Card|if able|Delta Squad|of that|and an allied/i.test(r)&&!/^any non-Wounded/.test(r)){cl.skip='condición no cubierta';out.push(cl);continue;}
    const rg=/ within \[RANGE\](\d)/.exec(r);if(rg){cl.range=+rg[1];r=r.replace(rg[0],'');}
    r=r.replace(/, .*$/,'');
    const alts=r.split(/ or (?=(?:an |another |a )?(?:allied|enemy) |this Unit|(?:an |another |a )(?:character|Character|[A-Z]))/);
    let okAll=true;
    for(let a of alts){a=a.trim();
      if(/^this Unit$/i.test(a)){cl.alts.push({self:true,noun:'unit'});continue;}
      let mm=/^(?:a|an) (character|Character) in this Unit$/.exec(a);if(mm){cl.alts.push({inThis:true,noun:'char'});continue;}
      mm=/^(?:(another|an|a|any) )?(non-Wounded )?(allied |enemy )?(.*?)\b(Unit|character|Character)$/.exec(a);
      if(!mm){okAll=false;break;}
      const words=mm[4].trim().split(/\s+/).filter(Boolean);const roles=words.filter(w=>ROLES.includes(w));const tagS=words.filter(w=>!ROLES.includes(w)).join(' ');const tags=tagS?tagS.split(/ or /):[];
      cl.alts.push({another:mm[1]==='another',nw:!!mm[2],ally:/allied/.test(mm[3]||''),enemy:/enemy/.test(mm[3]||''),roles,tags,noun:/Unit/.test(mm[5])?'unit':'char',any:mm[1]==='any'});}
    if(!okAll){cl.skip='no parseable';}
    out.push(cl);}
  return out;}

const KIND={DASH:'run',JUMP:'jump',ADVANCE:'advance',CLIMB:'climb',REPOSITION:'reposition'};
const EQ=k=>k==='reposition'?'advance':k;
export function parseMoves(text){const out=[];
  for(const sent of String(text).split(/(?<=\.)\s+/)){const re=/\[(DASH|JUMP|ADVANCE|CLIMB|REPOSITION)\]/g;if(!/may (?:instead )?(?:\[HEAL\] and )?\[(DASH|JUMP|ADVANCE|CLIMB|REPOSITION)\]/.test(sent)&&!/\[REPOSITION\]/.test(sent))continue;
    const mi=sent.search(/ may /);if(mi<0)continue;let S=sent.slice(0,mi);for(let k=0;k<4;k++)S=S.replace(/^\s*(?:Then,?\s*|[Ii]f [^,]*,\s*|After [^,]*,\s*)/,'');S=S.replace(/^.*?(?:activation|Activation), /,'');
    const toks=[...sent.slice(mi).matchAll(re)].map(m=>m[1]);const mv={comps:[],kinds:[...new Set(toks.map(t=>KIND[t]))],skip:null,toward:/Toward/.test(sent)};
    for(let c of S.split(/ and /)){c=c.trim();let m;
      if((m=/^(each|one|Each|One) character in this Unit$/.exec(c)))mv.comps.push({w:'this',all:/^e/i.test(m[1])});
      else if((m=/^(each|one|Each|One) character in that [Uu]nit$/.exec(c)))mv.comps.push({w:/^At the start of a Unit/.test(text)?'this':'chosenU',all:/^e/i.test(m[1])});
      else if((m=/^(each|one|Each|One) character in the chosen [Uu]nit$/.exec(c)))mv.comps.push({w:'chosenU',all:/^e/i.test(m[1])});
      else if(/^[Tt]he chosen character$/.test(c))mv.comps.push({w:'chosenC',all:false});
      else if(/^[Ee]ach character in this Unit$/.test(c))mv.comps.push({w:'this',all:true});
      else if(/^[Ee]ach Character in the chosen unit$/i.test(c))mv.comps.push({w:'chosenU',all:true});
      else {mv.skip='sujeto «'+c.slice(0,50)+'»';}}
    if(!mv.comps.length&&!mv.skip)mv.skip='sin sujeto';out.push(mv);}
  return out;}
// ---- esperado sobre el estado ----
const alive=c=>!c.defeated&&!c.mounted&&c.x!=null&&c.placed!==false;
const tagsOf=U=>(U.tags||[]).map(t=>String(t).toLowerCase());
export function expected(g,p,unitId,cl){const mine=Object.values(g.chars).filter(c=>alive(c)&&c.owner===p&&c.unit===unitId);const ids=new Set();let unitMode=false;
  for(const al of cl.alts){if(al.noun==='unit')unitMode=true;
    for(const c of Object.values(g.chars)){if(!alive(c))continue;const U=g.players[c.owner].units[c.unit];if(U.defeated)continue;const own=c.owner===p&&c.unit===unitId;
      if(al.self){if(own)ids.add(al.noun==='unit'?p+':'+unitId:c.id);continue;}
      if(al.inThis){if(own)ids.add(c.id);continue;}
      if(al.ally&&c.owner!==p)continue;if(al.enemy&&c.owner===p)continue;if(al.another&&own)continue;
      if(al.nw&&U.wounded)continue;
      if(al.roles.length&&!al.roles.includes(U.role))continue;
      if(al.tags&&al.tags.length&&!al.tags.some(t=>tagsOf(U).includes(t.toLowerCase())))continue;
      if(cl.range!=null&&!mine.some(m=>gap(m,c)<=RG[cl.range]+1e-9))continue;
      ids.add(al.noun==='unit'?c.owner+':'+c.unit:c.id);}}
  return ids;}

const snapAll=g=>{const o={};for(const p of [0,1])for(const U of Object.values(g.players[p].units))o[p+':'+U.id]={dmg:U.damage,w:!!U.wounded,d:!!U.defeated,st:Object.keys(U.status||{}).filter(k=>U.status[k]).sort(),cov:U.cover||0,name:U.name};return o;};
function endWin(g,w){const lines=g.log.slice(w.ll).map(e=>e&&e.text).filter(Boolean);const txt=(g.players[w.p].units[w.unit]&&(g.players[w.p].units[w.unit].abilityImpl||[]).find(x=>x.name===w.ab.name&&x.kind==='T')||w.ab).text||'';
  const now=snapAll(g);cv('t-ventana');
  if(/for each|If it does|if it does|Injured|suffer|Suffer|gains|gain|remove|Remove|removes|refresh|Refresh/.test('')){}
  const refresh=[...txt.matchAll(/refresh \[FORCE\](\d)/g)].reduce((t,m)=>t+ +m[1],0);
  const forceOn=/for each/.test(txt);
  const df=g.players[w.p].force.cur-w.f0[w.p];
  const spent=lines.some(l=>/gasta \d+ de Fuerza|usa la reactiva|usa la capacidad|pone en reserva|se gasta/.test(l));
  const rdChg=(w.rd!==undefined&&g.round!==w.rd)||lines.some(l=>/Ronda \d+|renueva su mazo de Orden|fin de la ronda|Fase de Mando|comienza la ronda/i.test(l));
  const otras=lines.reduce((t,l)=>{const m=/(?:recupera|refresca) (\d+) de Fuerza/.exec(l);return t+(m&&!l.includes('«'+w.ab.name+'»')?+m[1]:0);},0); // Fuerza recuperada por capacidades de OTRAS Unidades durante la ventana (p. ej. «There's Plenty of Suffering to Go Around»)
  if(!forceOn&&!spent&&!rdChg&&lines.length>0)chk(df<=refresh+otras,'t-fuerza-cota',()=>`«${w.ab.name}»: LOG[${lines.slice(0,10).join(' // ').slice(0,700)}] Fuerza ${w.f0[w.p]}→${g.players[w.p].force.cur} (+${df}) con refresh máximo ${refresh}: ${txt.slice(0,160)}`);
  const sufre=/suffer|Suffer|suffers/.test(txt);const dmgEvents=lines.filter(l=>/sufre \d+ de daño \(/.test(l));
  const explained=l=>/Extenuado|en lugar de correr|reposicionarse|empuj|Riposte|reactiva|trabado|ataca|ataque/.test(l);
  const hasAtk=lines.some(l=>/ataca a|reactiva|deja de estar Enzarzado tras mover y sufre|ya tiene .*sufre \d+ de daño en su lugar|sufre \d+ de daño para avanzar en lugar de correr|«[^»]+»\):/.test(l));
  if(!sufre&&!hasAtk){for(const k of Object.keys(w.U0)){const a0=w.U0[k],a1=now[k];if(!a1||a0.d||a0.w)continue;
      const extenuado=lines.some(l=>l.includes(a1.name+' (Extenuado)'));
      chk(a1.dmg<=a0.dmg||extenuado||a1.w||a1.d,'t-dano-inesperado',()=>`«${w.ab.name}»: ${k} daño ${a0.dmg}→${a1.dmg} sin que el texto lo cause: ${txt.slice(0,140)} // ${lines.slice(-6).join(' // ')}`);}}
}
export function installO29(){
  const prs=globalThis.__O4STEP,pa=globalThis.__O4AFT;
  const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  let W=null,CUR=null,L=null,SEEN=new WeakSet(),CNT=new WeakMap(),CH=new WeakMap();
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{L=null;if(!std(g))return;if(CUR!==g){CUR=g;O29.n++;SEEN=new WeakSet();CNT=new WeakMap();}L={ll:g.log.length,f0:[g.players[0].force.cur,g.players[1].force.cur],U0:snapAll(g)};const pq=g.pending;if(pq&&pq.tac&&pq.sub&&a.type==='TACTIC_CHOOSE'&&pq.sub.options){const o=pq.sub.options.find(x=>x.id===a.id);if(o)CH.set(pq.tac,o);}}catch(e){console.log('O29ERR',e.stack||e);}};
  globalThis.__O4AFT=(g,a)=>{if(pa)pa(g,a);try{if(!L||g!==CUR||!std(g))return;const l=L;L=null;
    // ---- ventana de efectos: desde que la T empieza hasta que termina (pd.tac cambia/desaparece)
    if(W&&(!g.pending||g.pending.tac!==W.tac)){const w=W;W=null;endWin(g,w);}
    const pd=g.pending;if(!pd||pd.type!=='ACTIVATION'||pd.bt||!pd.tac||!pd.tac.ab)return;const ab=pd.tac.ab;
    if(!W&&ab.kind==='T'&&g.log.slice(l.ll).some(e=>e&&e.text&&e.text.includes('capacidad táctica «'+ab.name+'»'))){W={tac:pd.tac,ab,p:pd.player,unit:pd.unit,ll:l.ll,f0:l.f0,U0:l.U0,rd:g.round};}
    const lines=g.log.slice(l.ll).map(e=>e&&e.text).filter(Boolean);
    const start=lines.some(x=>x.includes('capacidad táctica «'+ab.name+'»'));
    const UU=g.players[pd.player]&&g.players[pd.player].units[pd.unit];if(!UU)return;const U0=(UU.abilityImpl||[]).find(x=>x.name===ab.name&&x.kind==='T');if(!U0)return;
    if(pd.sub&&pd.sub.action==='MOVE'&&pd.sub.tactic&&!SEEN.has(pd.sub)){SEEN.add(pd.sub);const sb=pd.sub;
      const mvs=parseMoves(U0.text);cv('t-mover');
      const chs=CH.get(pd.tac)||pd.tac.chosen,chU=chs?(chs.kind==='unit'?{o:chs.owner,u:chs.unit}:(g.chars[chs.id]?{o:g.chars[chs.id].owner,u:g.chars[chs.id].unit}:null)):null;
      const ok=[];let anyParsed=false;
      for(const mv of mvs){if(mv.skip)continue;anyParsed=true;const ids=new Set();let all=true,one=false,mixed=mv.comps.length>1;
        for(const cp of mv.comps){if(cp.w==='this')for(const c of Object.values(g.chars))if(alive(c)&&c.owner===pd.player&&c.unit===pd.unit)ids.add(c.id);
          if(cp.w==='chosenU'&&chU)for(const c of Object.values(g.chars))if(alive(c)&&c.owner===chU.o&&c.unit===chU.u)ids.add(c.id);
          if(cp.w==='chosenC'&&chs&&chs.kind==='char')ids.add(chs.id);
          if(cp.w==='chosenC'&&chs&&chs.kind==='unit'&&chU)for(const c of Object.values(g.chars))if(alive(c)&&c.owner===chU.o&&c.unit===chU.u)ids.add(c.id);
          if(!cp.all)one=true;}
        ok.push({ids,one,mixed,kinds:mv.kinds});
        if(mixed)for(const cp of mv.comps){const pi=new Set();if(cp.w==='this')for(const c of Object.values(g.chars))if(alive(c)&&c.owner===pd.player&&c.unit===pd.unit)pi.add(c.id);
          if(cp.w==='chosenU'&&chU)for(const c of Object.values(g.chars))if(alive(c)&&c.owner===chU.o&&c.unit===chU.u)pi.add(c.id);
          if(cp.w==='chosenC'&&chs){if(chs.kind==='char')pi.add(chs.id);else if(chU)for(const c of Object.values(g.chars))if(alive(c)&&c.owner===chU.o&&c.unit===chU.u)pi.add(c.id);}
          ok.push({ids:pi,one:!cp.all,mixed:false,kinds:mv.kinds});}}
      const got=new Set(sb.queue);
      if(!anyParsed){cv('texto-no-parseado');cv('mp:'+ab.name.slice(0,30));}
      else{const allowedK=new Set(mvs.flatMap(m=>m.kinds));allowedK.add('run');allowedK.add('climb');allowedK.add('jump');allowedK.add('advance');
        const match=ok.some(o=>o.ids.size===got.size&&[...o.ids].every(x=>got.has(x)));
        chk(match,'t-mover-personajes',()=>`«${ab.name}» (${U0.text.slice(0,140)}) cola ${[...got].join('|')} ; esperadas ${ok.map(o=>[...o.ids].join('|')).join(' // ')} ; elegido ${JSON.stringify(chs)}`);
        const mm=ok.find(o=>o.ids.size===got.size&&[...o.ids].every(x=>got.has(x)));
        if(mm&&!mm.mixed)chk(!!sb.onePick===mm.one||got.size<=1,'t-mover-uno',()=>`«${ab.name}»: onePick=${sb.onePick} esperado ${mm.one} (${U0.text.slice(0,120)})`);
        const pk=mvs.flatMap(m=>m.kinds);const kk=(sb.kinds||[]);
        chk(pk.some(k=>kk.map(EQ).includes(EQ(k))),'t-mover-tipo',()=>`«${ab.name}»: tipos ${kk} no incluyen ninguno de ${[...new Set(pk)]}`);
        chk(kk.every(k=>pk.map(EQ).includes(EQ(k))||(k==='run'&&pk.includes('advance'))),'t-mover-tipo-extra',()=>`«${ab.name}»: tipos ofrecidos ${kk} ⊄ texto ${[...new Set(pk)]}`);
        chk(!sb.toward===!mvs.some(m=>m.toward)||!!sb.toward,'t-mover-hacia',()=>`«${ab.name}»: toward=${sb.toward} y el texto ${mvs.some(m=>m.toward)?'sí':'no'} dice Toward`);}
      return;}
    if(!pd.sub||pd.sub.action!=='TACTIC_CHOOSE'||!pd.sub.options||pd.sub.multi)return;
    if(SEEN.has(pd.sub))return;SEEN.add(pd.sub);
    const n=(CNT.get(pd.tac)||0);CNT.set(pd.tac,n+1);
    const cls=parseChoose(U0.text);cv('t-eleccion');
    const cl=cls[n];if(!cl||cl.skip){cv('texto-no-parseado');cv('np:'+ab.name.slice(0,30)+(cl?'':' [sin cláusula n='+n+']'));return;}
    const un=x=>String(x).replace(/^(\d+:.*?)(?::\d+)?$/,(m,a)=>a);const exp=new Set([...expected(g,pd.player,pd.unit,cl)].map(un));const got=new Set(pd.sub.options.map(o=>un(o.kind==='char'?o.id:o.id)));
    cv('t-parseada');
    chk(exp.size===got.size&&[...exp].every(x=>got.has(x)),'t-elegir-conjunto',()=>`«${ab.name}» (${U0.text.slice(0,120)}) esperadas ${[...exp].join(' | ')} ; ofrecidas ${[...got].join(' | ')}`);
  }catch(e){console.log('O29ERR',e.stack||e);}};
}
export async function staticAudit29(){
  // gramática: todas las capacidades T de game_data deben parsearse o declararse no cubiertas
  const fs=await import('fs');const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));const seen=new Set();
  for(const d of Object.values(D))for(const a of d.abilityImpl||[]){if(a.kind!=='T'||seen.has(a.name))continue;seen.add(a.name);const c=parseChoose(a.text);cv('static-T');for(const x of c)cv(x.skip?'static-skip':'static-ok');}
}
