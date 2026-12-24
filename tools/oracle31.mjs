// ORÁCULO 31 (trigésima primera auditoría; independiente). Dominio: CAPACIDADES ACTIVAS (A) de la Unidad que se activa (147 capacidades, 108 textos distintos): OFERTA y EFECTO.
// Esperado = TEXTO de cada Activa + estado/registro, nunca el `impl` del motor.
//  A) OFERTA (menú principal de la activación): una Activa se ofrece ⇔ la Unidad activa la tiene, no la usó ya en el Turno (límite del texto: «two times» = 2), si empieza por «Action:» le queda una acción,
//     y hay Fuerza (coste de la carta menos los descuentos admitidos). `a-oferta-sobra` / `a-oferta-falta` / `a-oferta-tipo`.
//  B) ELECCIÓN («Choose an enemy Unit within [RANGE]3…»): conjunto de opciones ofrecidas = conjunto esperado (gramática de oracle29 reutilizada sólo como parser de texto).
//  C) MOVIMIENTO concedido («Each/One character in this Unit may [DASH]…»): personajes de la cola, uno/todos, tipo de movimiento, «Toward».
//  D) EFECTO CONDICIONADO AL MOVIMIENTO («If any characters [DASH], this Unit gains Resguardo / immediately makes a focus action», «Then this Unit immediately makes a focus action»): se produce ⇔ se movió algún personaje (posiciones antes/después).
export const O31={n:0,V:{},ok:{},ex:{},cov:{}};
import {parseChoose,parseMoves,expected as _x} from './oracle29.mjs';
const bad=(k,m)=>{O31.V[k]=(O31.V[k]||0)+1;(O31.ex[k]=O31.ex[k]||[]).length<6&&O31.ex[k].push(String(m).slice(0,1200));};
const good=k=>{O31.ok[k]=(O31.ok[k]||0)+1;};const cv=k=>{O31.cov[k]=(O31.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
export const NO_VERIFICADO31=[
  'Usar una Activa sin objetivo válido («no hay objetivo válido»): el reglamento no lo prohíbe (la Fuerza se gasta igualmente); se acepta y se cuenta (a-sin-objetivo). Que la IA lo haga es decisión del autoaprendizaje.',
  'Descuentos/recargos exactos del coste de Fuerza (Herido, Lesiones, Ventajas, Cover/Strain/Rage/Momentum): sólo se acota con holgura; el cálculo exacto lo verifican oracle13/oracle15.',
  'Efectos no condicionados al movimiento (daño por «roll N dice», estados, empujes, curas, control de objetivo, tiradas): los cubren oracle11/12/14/24; aquí no se recalculan.',
  'Selecciones con condiciones adicionales (LOS, Enzarzado, contesting, Order Card, objetivos): «texto-no-parseado».',
  'Equivalencia [FOCUS]/[HUNKER] = ficha de Resguardo (textos antiguos de la carta): se asume que el motor las unifica.',
  'Habilidades otorgadas temporalmente (le:*, ssAbility de Misión, Ventajas de tipo A): se tratan como Activas de la Unidad sólo si figuran en su abilityImpl.',
  'Prueba de mutación M4 (Activa ofrecida sin Fuerza) no detectada: la cota de Fuerza de una oferta simple es holgada (coste de carta −1 por descuentos); el cálculo exacto lo verifican oracle13/oracle15.',
  'Textos de Activas con elecciones compuestas («Choose X and Y», modos «one of the following», Postura activa, objetivos): sin conjunto esperado; sólo se cuentan como texto-no-parseado.',
  'Efecto condicionado al movimiento cuando la Unidad queda Herida durante la ventana (su activación termina): se acepta que el resto del efecto no se resuelva.',
  'Modos KO/LE y partidas sin misión: no se conectan.',
];
const RG={1:25.4,2:76.2,3:152.4,4:203.2,5:254};
const alive=c=>!c.defeated&&!c.mounted&&c.x!=null&&c.placed!==false;
const KIND={DASH:'run',JUMP:'jump',ADVANCE:'advance',CLIMB:'climb',REPOSITION:'reposition'};const EQ=k=>k==='reposition'?'advance':k;
const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r);
const tagsOf=U=>(U.tags||[]).map(t=>String(t).toLowerCase());
function expectedSet(g,p,unitId,cl){const mine=Object.values(g.chars).filter(c=>alive(c)&&c.owner===p&&c.unit===unitId);const ids=new Set();
  for(const al of cl.alts){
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
const limitOf=t=>/two times|twice/i.test(t)?2:1;
const isAction=t=>/^\s*(?:\(cost \d+ Force\)\s*)?Action:/i.test(t);
export function parseEffects(text){ // efectos condicionados al movimiento o incondicionales de «gana/foco» tras mover
  const out={cond:[],uncond:[]};
  for(const sent of String(text).split(/(?<=\.)\s+/)){
    let m=/^If any characters \[(DASH|JUMP|CLIMB|ADVANCE|REPOSITION)\], this Unit (gains Resguardo|gains \[HUNKER\]|gains \[FOCUS\]|immediately makes a focus action)\.?$/.exec(sent.trim());
    if(m){out.cond.push(/focus action/.test(m[2])?'focusAction':'resguardo');continue;}
    m=/^Then,? this Unit immediately makes a focus action\.?$/.exec(sent.trim());if(m){out.uncond.push('focusAction');continue;}}
  return out;}
const posKey=(g,p,u)=>Object.values(g.chars).filter(c=>c.owner===p&&c.unit===u).map(c=>c.id+':'+(c.x||0).toFixed(3)+','+(c.y||0).toFixed(3)).sort().join('|');
export function installO31(){
  const prs=globalThis.__O4STEP,pa=globalThis.__O4AFT;
  const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  let CUR=null,LED=new Map(),TURN=-1,LL=0,L=null,W=null,SEEN=new WeakSet(),CNT=new WeakMap(),CH=new WeakMap();
  const ledger=g=>{if(CUR!==g){CUR=g;LED=new Map();TURN=-1;LL=0;W=null;SEEN=new WeakSet();CNT=new WeakMap();O31.n++;}
    if(g.turn!==TURN){LED=new Map();TURN=g.turn;LL=g.log.length;return;}
    for(let i=LL;i<g.log.length;i++){const t=g.log[i]&&g.log[i].text;if(!t)continue;const m=/^(.*?) usa la capacidad «(.+?)» \(coste/.exec(t);if(m){const k=m[1]+'|'+m[2];LED.set(k,(LED.get(k)||0)+1);}}LL=g.log.length;};
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{L=null;if(!std(g))return;ledger(g);
    const pd=g.pending;if(pd&&pd.type==='ACTIVATION'&&!pd.bt&&!pd.sub&&!pd.tac&&!g.activationEnded&&pd.unit!=null&&la.some(x=>x.type==='END_ACTIVATION')&&pd.activePlayer===undefined){
      const p=pd.player,U=g.players[p].units[pd.unit];if(U&&!U.defeated&&!pd.freeActive){cv('a-menu');
        const offered=new Set(la.filter(x=>x.type==='USE_ABILITY'&&!x.free).map(x=>x.id));
        for(const id of offered){const ab=(U.abilityImpl||[]).find(x=>x.id===id);chk(!!ab&&ab.kind==='A','a-oferta-tipo',()=>`USE_ABILITY ${id} no es una Activa de ${U.name}: ${ab?ab.kind+' '+ab.name:'inexistente'}`);}
        for(const ab of (U.abilityImpl||[])){if(ab.kind!=='A'||ab.status==='todo'||!ab.impl)continue;
          const used=LED.get(U.name+'|'+ab.name)||0,lim=limitOf(ab.text||''),act=isAction(ab.text||'');
          const actOk=!act||(pd.actionsUsed.length<2&&!pd.actionsUsed.includes('ABILITY'));
          const fo=g.players[p].force.cur,base=ab.force||0,sur=(U.wounded?1:0)+(U.injuries||0);
          const off=offered.has(ab.id);
          if(off){chk(used<lim,'a-oferta-sobra',()=>`«${ab.name}» ofrecida con ${used}/${lim} usos en el Turno (${U.name})`);chk(actOk,'a-oferta-accion',()=>`«${ab.name}» (Action:) ofrecida con acciones ${pd.actionsUsed}`);
            const cheap=la.filter(x=>x.type==='USE_ABILITY'&&x.id===ab.id&&!x.pay&&!x.cov).length>0;
            if(cheap)chk(fo>=base-1,'a-oferta-fuerza',()=>`«${ab.name}» ofrecida con Fuerza ${fo} y coste de carta ${base}`);}
          else if(used<lim&&actOk&&fo>=base+sur+3){chk(false,'a-oferta-falta',()=>`«${ab.name}» NO ofrecida (${U.name}) con usos ${used}/${lim}, Fuerza ${fo}, coste ${base}, recargos ${sur}, acciones ${pd.actionsUsed}`);}
          else if(used>=lim)good('a-falta-excusa-usos');else if(!actOk)good('a-falta-excusa-accion');else good('a-falta-excusa-fuerza');
          if(off)good('a-oferta-ok');}}}
    L={ll:g.log.length,U0:null,pos0:null};const pq=g.pending;
    if(pq&&pq.tac&&pq.sub&&a.type==='TACTIC_CHOOSE'&&pq.sub.options){const o=pq.sub.options.find(x=>x.id===a.id);if(o)CH.set(pq.tac,o);}
    if(pq&&pq.type==='ACTIVATION'&&pq.unit!=null){const p=pq.activePlayer??pq.player;L.p=p;L.unit=pq.unit;L.pos0=posKey(g,p,pq.unit);L.cov0=(g.players[p].units[pq.unit]||{}).cover||0;}
  }catch(e){console.log('O31ERR',e.stack||e);}};
  globalThis.__O4AFT=(g,a)=>{if(pa)pa(g,a);try{if(!L||g!==CUR||!std(g))return;const l=L;L=null;
    const lines=g.log.slice(l.ll).map(e=>e&&e.text).filter(Boolean);const pd=g.pending;
    // inicio de ventana
    const st=lines.map(x=>/^(.*?) usa la capacidad «(.+?)» \(coste/.exec(x)).find(Boolean);
    if(st&&l.p!==undefined&&a.type==='USE_ABILITY'){const U=g.players[l.p].units[l.unit];const ab=U&&(U.abilityImpl||[]).find(x=>x.id===a.id);
      if(ab&&ab.kind==='A'&&!a.free){W={p:l.p,unit:l.unit,ab,pos0:l.pos0,ll:l.ll,text:ab.text||'',moved:false,focus:0,cover0:l.cov0};cv('a-uso');
        if(lines.some(x=>/no hay objetivo válido/.test(x)))cv('a-sin-objetivo');}}
    if(W){
      for(const x of lines){if(/acción de concentración|acción de Concentración/i.test(x)&&!/puede sufrir/.test(x))W.focus++;if(/gana una ficha de Resguardo/.test(x))W.res=(W.res||0)+1;}
      const sb=pd&&pd.sub;
      // C) movimiento de move_all (sub.ability) o por operaciones (sub.tactic)
      const abM=pd&&pd.tac&&pd.tac.ab&&pd.tac.ab.kind==='A'?pd.tac.ab:(sb&&sb.ability&&sb.ability.kind==='A'?sb.ability:null);
      if(abM&&sb&&sb.action==='MOVE'&&!SEEN.has(sb)&&W&&abM.id===W.ab.id){SEEN.add(sb);
        const mvs=parseMoves(W.text);cv('a-mover');const chs=CH.get(pd.tac)||(pd.tac&&pd.tac.chosen);
        const chU=chs?(chs.kind==='unit'?{o:chs.owner,u:chs.unit}:(g.chars[chs.id]?{o:g.chars[chs.id].owner,u:g.chars[chs.id].unit}:null)):null;
        const ok=[];let any=false;const needCh=mvs.some(m=>m.comps.some(c=>c.w==='chosenU'||c.w==='chosenC'));
        const unsure=mvs.some(m=>m.skip)||/Active Stance/.test(W.text)||(needCh&&!chU&&!(chs&&chs.kind==='char'));
        for(const mv of mvs){if(mv.skip||unsure)continue;any=true;const ids=new Set();let one=false;const mixed=mv.comps.length>1;
          for(const cp of mv.comps){const add=f=>{for(const c of Object.values(g.chars))if(alive(c)&&f(c))ids.add(c.id);};
            if(cp.w==='this')add(c=>c.owner===W.p&&c.unit===W.unit);
            if(cp.w==='chosenU'&&chU)add(c=>c.owner===chU.o&&c.unit===chU.u);
            if(cp.w==='chosenC'&&chs){if(chs.kind==='char')ids.add(chs.id);else if(chU)add(c=>c.owner===chU.o&&c.unit===chU.u);}
            if(!cp.all)one=true;}
          ok.push({ids,one,mixed,kinds:mv.kinds});
          if(mixed)for(const cp of mv.comps){const pi=new Set();const add=f=>{for(const c of Object.values(g.chars))if(alive(c)&&f(c))pi.add(c.id);};
            if(cp.w==='this')add(c=>c.owner===W.p&&c.unit===W.unit);if(cp.w==='chosenU'&&chU)add(c=>c.owner===chU.o&&c.unit===chU.u);
            if(cp.w==='chosenC'&&chs){if(chs.kind==='char')pi.add(chs.id);else if(chU)add(c=>c.owner===chU.o&&c.unit===chU.u);}
            ok.push({ids:pi,one:!cp.all,mixed:false,kinds:mv.kinds});}}
        const got=new Set(sb.queue);
        if(!any){cv('texto-no-parseado');cv('mp:'+W.ab.name.slice(0,30)+(unsure?' [incierto]':''));}
        else{const match=ok.some(o=>o.ids.size===got.size&&[...o.ids].every(x=>got.has(x)));
          chk(match,'a-mover-personajes',()=>`«${W.ab.name}» (${W.text.slice(0,140)}) cola ${[...got].join('|')} ; esperadas ${ok.map(o=>[...o.ids].join('|')).join(' // ')}`);
          const mm=ok.find(o=>o.ids.size===got.size&&[...o.ids].every(x=>got.has(x)));
          if(mm&&!mm.mixed)chk(!!sb.onePick===mm.one||got.size<=1,'a-mover-uno',()=>`«${W.ab.name}»: onePick=${sb.onePick} esperado ${mm.one}`);
          const pk=mvs.flatMap(m=>m.kinds),kk=(sb.kinds||[]);
          chk(pk.some(k=>kk.map(EQ).includes(EQ(k))),'a-mover-tipo',()=>`«${W.ab.name}»: tipos ${kk} sin ninguno de ${[...new Set(pk)]}`);
          chk(kk.every(k=>pk.map(EQ).includes(EQ(k))||(k==='run'&&pk.includes('advance'))),'a-mover-tipo-extra',()=>`«${W.ab.name}»: tipos ofrecidos ${kk} ⊄ texto ${[...new Set(pk)]}`);}}
      // B) elección
      else if(pd&&pd.tac&&pd.tac.ab&&pd.tac.ab.kind==='A'&&sb&&sb.action==='TACTIC_CHOOSE'&&sb.options&&!sb.multi&&!SEEN.has(sb)&&pd.tac.ab.id===W.ab.id){SEEN.add(sb);let pairDone=false;
        const n=(CNT.get(pd.tac)||0);CNT.set(pd.tac,n+1);cv('a-eleccion');
        const pm=/^\s*(?:\(cost \d+ Force\)\s*)?Choose a character in this Unit and an enemy character within \[RANGE\](\d) of that character\./.exec(W.text);
        if(pm&&n<=1){cv('a-par');const gotP=new Set(sb.options.map(o=>String(o.id)));
          if(n===0){const ex0=new Set(Object.values(g.chars).filter(c=>alive(c)&&c.owner===W.p&&c.unit===W.unit).map(c=>c.id));
            chk(ex0.size===gotP.size&&[...ex0].every(x=>gotP.has(x)),'a-par-propio',()=>`«${W.ab.name}» propios esperados ${[...ex0].join('|')} ofrecidos ${[...gotP].join('|')}`);}
          else{const chs2=CH.get(pd.tac)||pd.tac.chosen;const c0=chs2&&g.chars[chs2.id];if(c0){const ex1=new Set(Object.values(g.chars).filter(c=>alive(c)&&c.owner!==W.p&&!g.players[c.owner].units[c.unit].defeated&&gap(c0,c)<=RG[+pm[1]]+1e-9).map(c=>c.id));
            chk(ex1.size===gotP.size&&[...ex1].every(x=>gotP.has(x)),'a-par-enemigo',()=>`«${W.ab.name}» enemigos a ${pm[1]} de ${chs2.id}: esperados ${[...ex1].join('|')} ofrecidos ${[...gotP].join('|')}`);}else cv('a-par-sin-elegido');}
          pairDone=true;}
        let cl=null;if(!pairDone){const cls=parseChoose(W.text);cl=cls[n];}
        if(pairDone){}
        else if(!cl||cl.skip||/one of the following|Choose one of/i.test(W.text)||/ and /.test(cl.raw)){cv('texto-no-parseado');cv('np:'+W.ab.name.slice(0,30)+(cl?'':' [sin cláusula n='+n+']'));}
        else{const un=x=>String(x).replace(/^(\d+:.*?)(?::\d+)?$/,(m,a)=>a);const exp=new Set([...expectedSet(g,W.p,W.unit,cl)].map(un));const got=new Set(sb.options.map(o=>un(o.id)));cv('a-parseada');
          chk(exp.size===got.size&&[...exp].every(x=>got.has(x)),'a-elegir-conjunto',()=>`«${W.ab.name}» (${W.text.slice(0,120)}) esperadas ${[...exp].join(' | ')} ; ofrecidas ${[...got].join(' | ')}`);}}
      // fin de ventana
      const still=pd&&(pd.tac&&pd.tac.ab&&pd.tac.ab.id===W.ab.id||(pd.sub&&pd.sub.ability&&pd.sub.ability.id===W.ab.id)||(pd.sub&&pd.sub.tactic&&pd.tac));
      if(!pd||pd.type!=='ACTIVATION'||(!pd.sub&&!pd.tac)||!still){const w=W;W=null;
        const moved=posKey(g,w.p,w.unit)!==w.pos0;const ef=parseEffects(w.text);const wl=g.log.slice(w.ll).map(e=>e&&e.text).filter(Boolean);
        const focusN=wl.filter(x=>/inmediatamente una acción de Concentración|acción de concentración inmediata|realiza inmediatamente una acción de Concentración/i.test(x)).length;
        const resN=wl.filter(x=>/gana una ficha de Resguardo/.test(x)&&x.includes(g.players[w.p].units[w.unit].name)).length;
        const woundedEnd=wl.some(x=>new RegExp(g.players[w.p].units[w.unit].name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+' queda Herida').test(x)); // la activación termina al quedar Herida: el resto del efecto no se resuelve
        const focusBlocked=wl.some(x=>/no puede hacerla de nuevo|ya ha realizado la acción de Concentración/.test(x));
        const optional=/\bmay\b[^.]*\b(?:gain|make)\b|then this Unit may/i.test(w.text);
        if(ef.cond.length&&!optional&&/^(?:Each|One) character/.test(w.text.replace(/^\(cost \d+ Force\)\s*/,''))){
          for(const e of ef.cond){cv('a-efecto-cond-'+e);
            if(e==='resguardo')chk((resN>0)===moved||(moved&&wl.some(x=>/no puede recibir Resguardo/.test(x)))||woundedEnd,'a-efecto-resguardo',()=>`«${w.ab.name}»: movió=${moved} resguardo=${resN} // ${wl.slice(0,8).join(' // ').slice(0,500)}`);
            else chk((focusN>0)===moved||(moved&&focusBlocked)||woundedEnd,'a-efecto-foco',()=>`«${w.ab.name}»: movió=${moved} focus=${focusN} // ${wl.slice(0,8).join(' // ').slice(0,500)}`);}}
        for(const e of ef.uncond)if(!optional&&!/^\s*If/.test(w.text)){cv('a-efecto-incond');chk(focusN>0||focusBlocked||woundedEnd,'a-efecto-foco-incond',()=>`«${w.ab.name}»: sin acción de concentración inmediata // ${wl.slice(0,8).join(' // ').slice(0,500)}`);}
      }}
  }catch(e){console.log('O31ERR',e.stack||e);}};
}
export async function staticAudit31(){
  const fs=await import('fs');const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));const seen=new Set();
  for(const d of Object.values(D))for(const a of d.abilityImpl||[]){if(a.kind!=='A'||seen.has(a.name+a.text))continue;seen.add(a.name+a.text);cv('static-A');
    const c=parseChoose(a.text),m=parseMoves(a.text);for(const x of c)cv(x.skip?'static-choose-skip':'static-choose-ok');for(const x of m)cv(x.skip?'static-move-skip':'static-move-ok');
    const e=parseEffects(a.text);cv('static-efecto-cond:'+e.cond.length);}
}
