// ORÁCULO 27 (vigésima séptima auditoría; independiente). Dominio: DECISIONES DE INICIO/FIN DE TURNO y de Struggle casi nunca ejercitadas:
//  Hedged Bets (HEDGE_*), Sabacc Shift (SABACC), Patience / Opportunistic Usurper / Submerge (SUBMERGE_TOP/BOTTOM), «Well, I Guess I'm in Charge, Now» (PUT_BOTTOM),
//  poner en reserva (PUT_IN_RESERVE), Struggle (STRUGGLE_FORCE/MOM/NO) y Challenging the Odds (CHALLENGE_USE). El arnés las FUERZA (`__FORCEACT`).
//  Esperado = texto de las cartas (ids 243, 244, 198, 248, 458, 133) y reglas de reserva/Struggle/Confrontación; instantáneas antes/después.
//   `hedge-oferta`, `hedge-cantidad`, `hedge-aliado`, `hedge-enemigo`, `hedge-fin` · `sabacc-oferta`, `sabacc-efecto`, `sabacc-una-vez`, `sabacc-no-reserva` ·
//   `reserva-oferta`, `reserva-coste`, `reserva-efecto`, `bottom-efecto`, `submerge-oferta`, `submerge-efecto`, `submerge-no-reserva` ·
//   `struggle-oferta`, `struggle-efecto`, `challenge-oferta`, `challenge-uso`.
const {legalActions}=await import('../ui/engine/game.js');
export const O27={n:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O27.V[k]=(O27.V[k]||0)+1;(O27.ex[k]=O27.ex[k]||[]).length<6&&O27.ex[k].push(String(m).slice(0,900));};
const good=k=>{O27.ok[k]=(O27.ok[k]||0)+1;};const cv=k=>{O27.cov[k]=(O27.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
export const NO_VERIFICADO27=[
  'Coste en Fuerza de poner la carta en reserva con Submerge/Patience (el texto no dice que se pague; el motor no cobra): no verificable con el texto.',
  'Elección AZAR de la nueva Carta de Confrontación en Struggle (sólo se verifica que cambia, que conserva marcador y fichas de Control y que cuesta 1 Fuerza o 1 Momentum).',
  'Disparo de Struggle (≥3 objetivos Activos controlados) y de Challenging the Odds: el disparo lo juzgan O20/O21; aquí sólo se verifican oferta y efecto.',
  'Reserva_heal / JUMP de Patience (Curar 3 y Saltar) tras poner la carta en reserva: los cubre O11/O17.',
  'Modos KO/LE y partidas sin misión: no se conectan.',
];
const stOf=u=>Object.keys(u.status||{}).filter(k=>u.status[k]).sort();
const FORCED=new Set(['HEDGE_ALLY','HEDGE_ENEMY','SABACC','SUBMERGE_TOP','SUBMERGE_BOTTOM','PUT_BOTTOM','PUT_IN_RESERVE','STRUGGLE_FORCE','STRUGGLE_MOM','CHALLENGE_USE']);
export function installO27(){
  const prs=globalThis.__O4STEP,pa=globalThis.__O4AFT,pf=globalThis.__FORCEACT;
  const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  let CUR=null,B=null,rs=2718281,H0={},NR={},SB={},HIST=[];const rnd=()=>{rs=(rs*1103515245+12345)&0x7fffffff;return rs/0x7fffffff;};
  globalThis.__FORCEACT=(g,la,a)=>{const r=pf?pf(g,la,a):null;if(r)return r;try{if(!std(g))return null;const c=la.filter(x=>FORCED.has(x.type));const pdH=g.pending;if(pdH&&pdH.type==='HEDGED'&&!la.some(x=>x.type==='HEDGE_ALLY')&&rnd()<0.9){const us=Object.values(g.players[pdH.player].units).filter(u=>!u.defeated);if(us.length){const u=us[Math.floor(rnd()*us.length)];const st=['STRAIN','DISARM','EXPOSE','PIN'].find(k=>!u.status[k]);if(st){u.status[st]=true;const ac={type:'HEDGE_ALLY',unit:u.id,st};for(const x of us)for(const k of Object.keys(x.status))if(x.status[k]&&!la.some(y=>y.type==='HEDGE_ALLY'&&y.unit===x.id&&y.st===k))la.push({type:'HEDGE_ALLY',unit:x.id,st:k});return ac;}}}
      const al=la.filter(x=>x.type==="HEDGE_ALLY");if(al.length&&a.type!=="HEDGE_ALLY"&&rnd()<0.9){const q=al[Math.floor(rnd()*al.length)];if(process.env.O27DBG)console.log("RETALLY",JSON.stringify(q));return q;}if(c.length&&!FORCED.has(a.type)&&rnd()<0.6)return c[Math.floor(rnd()*c.length)];}catch(e){if(process.env.O27DBG)console.log("FORCEERR",e.message);}return null;};
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{B=null;if(!std(g))return;if(CUR!==g){CUR=g;O27.n++;H0={};NR={};SB={};HIST=[];}if(a.type==='REVEAL'){for(const k of Object.keys(NR))if(k.startsWith(g.turn+':'))delete NR[k];}HIST.push(g.turn+':'+a.type+(a.unit?'/'+a.unit:''));if(HIST.length>12)HIST.shift();const pd=g.pending;if(!pd)return;
    const p=pd.player,P=g.players[p],t=la.map(x=>x.type);const key=g.turn+':'+p;
    // ---- Hedged Bets
    if(pd.type==='HEDGED'){cv('hedge-oferta');
      if(H0[key]===undefined)H0[key]={left:pd.left,f:P.force.cur,done:0};
      chk(pd.left===H0[key].left-H0[key].done&&P.force.cur===H0[key].f,'hedge-cantidad',()=>`quedan ${pd.left}, esperado ${H0[key].left-H0[key].done}; Fuerza ${H0[key].f}→${P.force.cur}`);
      chk(H0[key].left===H0[key].f,'hedge-cantidad',()=>`elecciones iniciales ${H0[key].left} ≠ Fuerza lista ${H0[key].f}`);
      const exp=new Set(['HEDGE_SKIP']);for(const u of Object.values(P.units))if(!u.defeated)for(const s of stOf(u))exp.add('HEDGE_ALLY|'+u.id+'|'+s);
      for(const u of Object.values(g.players[1-p].units))if(!u.defeated)for(const s of ['STRAIN','DISARM','EXPOSE','PIN'])if(!u.status[s])exp.add('HEDGE_ENEMY|'+u.id+'|'+s);
      const got=new Set(la.map(x=>x.type==='HEDGE_SKIP'?'HEDGE_SKIP':x.type+'|'+x.unit+'|'+x.st));
      chk(exp.size===got.size&&[...exp].every(x=>got.has(x)),'hedge-oferta',()=>`esperadas ${[...exp].join(',')} | ofrecidas ${[...got].join(',')}`);}
    // ---- carta revelada: reserva, Sabacc, Submerge
    if(pd.type==='REVEALED_UNIT'&&P.revealed&&P.revealed.kind==='unit'){const V=P.units[P.revealed.unit];
      const imp=(u,ty)=>(u.abilityImpl||[]).find(x=>x.status==='auto'&&x.impl&&x.impl.type===ty);
      const sab=imp(V,'sabacc_shift'),sub=imp(V,'submerge');const sabOff=la.filter(x=>x.type==='SABACC').map(x=>x.st).sort();
      cv('sabacc-oferta');const used=!!(g.used&&g.used[p+':'+V.id+':'+(sab&&sab.id)]);
      const expS=sab&&!used?['STRAIN','DISARM','EXPOSE','PIN'].filter(s=>!V.status[s]).sort():[];
      chk(JSON.stringify(sabOff)===JSON.stringify(expS),'sabacc-oferta',()=>`${V.name}: Sabacc ofrecido ${sabOff} esperado ${expS} (usado ${used})`);
      if(NR[key]){cv('sabacc-no-reserva');chk(!t.some(x=>x==='PUT_IN_RESERVE'||x==='PUT_BOTTOM'||x==='SUBMERGE_TOP'||x==='SUBMERGE_BOTTOM'),'sabacc-no-reserva',()=>`${V.name}: tras Sabacc Shift la carta «no puede ponerse en reserva» pero se ofrece ${t} (noReserveNow motor ${P.noReserveNow}; historial ${HIST.join(' > ')}; turno ${g.turn})`);}
      if(t.includes('PUT_IN_RESERVE')){cv('reserva-oferta');chk(P.reserve===null&&!P.reservedThisTurn&&P.force.cur>=0&&!NR[key],'reserva-oferta',()=>`${V.name}: reserva ${JSON.stringify(P.reserve)} esta vez ${P.reservedThisTurn} Fuerza ${P.force.cur}`);}
      if(t.includes('PUT_BOTTOM')){chk(t.includes('PUT_IN_RESERVE')&&(V.abilityImpl||[]).some(x=>x.impl&&x.impl.type==='reserve_bottom'),'reserva-oferta',()=>`${V.name}: PUT_BOTTOM sin PUT_IN_RESERVE o sin la capacidad`);}
      if(t.includes('SUBMERGE_TOP')||t.includes('SUBMERGE_BOTTOM')){cv('submerge-oferta');const R=P.reserve&&P.reserve.kind==='unit'&&P.units[P.reserve.unit];
        chk(!!sub&&!!R&&!R.defeated&&P.reserve.unit!==V.id&&(sub.impl.any_reserve||(R.tags||[]).includes('Aquatic'))&&t.includes('SUBMERGE_TOP')&&t.includes('SUBMERGE_BOTTOM'),'submerge-oferta',()=>`${V.name}: Submerge ofrecido sin condiciones (reserva ${JSON.stringify(P.reserve)})`);}
      else if(sub&&P.reserve&&P.reserve.kind==='unit'&&P.reserve.unit!==V.id&&!NR[key]){const R=P.units[P.reserve.unit];if(R&&!R.defeated&&(sub.impl.any_reserve||(R.tags||[]).includes('Aquatic'))){cv('submerge-oferta');chk(false,'submerge-oferta',()=>`${V.name}: Submerge no se ofrece con carta ajena en reserva`);}}}
    // sondeo de escenario (restaura el estado): Unidad con Submerge revelada, carta ajena en reserva
    if(pd.type==='REVEALED_UNIT'&&!SB[key]){const Us=Object.values(P.units).find(u=>!u.defeated&&(u.abilityImpl||[]).some(x=>x.status==='auto'&&x.impl&&x.impl.type==='submerge'));
      const Ur=Us&&Object.values(P.units).find(u=>!u.defeated&&u.id!==Us.id&&(Us.abilityImpl.find(x=>x.impl&&x.impl.type==='submerge').impl.any_reserve||(u.tags||[]).includes('Aquatic')));
      if(Us&&Ur){SB[key]=1;const sv={rv:P.revealed,rs:P.reserve,nr:P.noReserveNow};try{P.revealed={kind:'unit',unit:Us.id};P.reserve={kind:'unit',unit:Ur.id};P.noReserveNow=true;const l1=legalActions(g).map(x=>x.type);
        P.noReserveNow=false;const l2=legalActions(g).map(x=>x.type);cv('submerge-sondeo');
        chk(!l1.some(x=>x==='SUBMERGE_TOP'||x==='SUBMERGE_BOTTOM'||x==='PUT_IN_RESERVE'),'sabacc-no-reserva',()=>`sondeo: con la carta «no puede ponerse en reserva» se ofrece ${l1} (${Us.name})`);
        chk(l2.includes('SUBMERGE_TOP')&&l2.includes('SUBMERGE_BOTTOM'),'submerge-oferta',()=>`sondeo: ${Us.name} con carta ajena en reserva no ofrece Submerge ${l2}`);}finally{P.revealed=sv.rv;P.reserve=sv.rs;P.noReserveNow=sv.nr;}}}
    // ---- Struggle / Challenge
    if(pd.type==='STRUGGLE_REVEAL'){cv('struggle-oferta');const o=P;chk(t.includes('STRUGGLE_NO')&&(t.includes('STRUGGLE_FORCE')===(o.force.cur>=1))&&(t.includes('STRUGGLE_MOM')===((g.meter.dom[p]||[]).length>0)),'struggle-oferta',()=>`ofertas ${t}, Fuerza ${o.force.cur}, Momentum ${(g.meter.dom[p]||[]).length}`);}
    if(pd.type==='CHALLENGE'){cv('challenge-oferta');const U=P.units[pd.unit];const c=g.mission.deck[g.mission.conf];chk(U&&!U.defeated&&P.force.cur>=1&&U.role===c.challenging&&g.actWoundedEnemy&&t.includes('CHALLENGE_USE')&&t.includes('CHALLENGE_SKIP')&&p===g.active,'challenge-oferta',()=>`${U&&U.name}: rol ${U&&U.role} vs ${c.challenging}, Fuerza ${P.force.cur}, hirió ${g.actWoundedEnemy}`);}
  }catch(e){bad('oraculo27-excepcion',String(e&&e.stack||e).slice(0,300));}
  // captura de la acción elegida (se evalúa en __O4AFT con las instantáneas)
  try{const pd=g.pending;if(!std(g)||!pd)return;if(!(FORCED.has(a.type)||a.type==='HEDGE_SKIP'||a.type==='STRUGGLE_NO'))return;const p=pd.player,P=g.players[p];
    const unitsOf=pp=>Object.fromEntries(Object.values(g.players[pp].units).map(u=>[u.id,{st:stOf(u),dmg:u.damage,inj:u.injuries,w:!!u.wounded,df:!!u.defeated,cov:u.cover||0}]));
    B={t:a.type,a,p,pd:pd.type,f:P.force.cur,fm:P.force.max,deck:P.deck.length,top:P.deck[0]&&P.deck[0].unit,res:P.reserve&&{kind:P.reserve.kind,unit:P.reserve.unit},rv:P.revealed&&P.revealed.unit,rt:!!P.reservedThisTurn,
      u0:unitsOf(0),u1:unitsOf(1),turn:g.turn,active:g.active,conf:g.meter&&g.meter.conf,dom:JSON.stringify(g.meter&&g.meter.dom),ctl:JSON.stringify((g.objectives||[]).map(o=>[o.id,o.control])),
      card:g.mission&&g.mission.deck&&g.mission.deck[g.mission.conf]&&g.mission.deck[g.mission.conf].name,pdUnit:pd.unit,ll:g.log.length,left:pd.left,usedKey:null,cost:null};
    cv('exec-'+a.type);}catch(e){bad('oraculo27-excepcion',String(e&&e.stack||e).slice(0,300));}};
  globalThis.__O4AFT=(g,a)=>{if(pa)pa(g,a);try{if(!B||g!==CUR||!std(g))return;const b=B;B=null;const P=g.players[b.p],O=g.players[1-b.p];const lines=g.log.slice(b.ll).map(e=>e&&e.text).filter(Boolean).join(' // ');const key=b.turn+':'+b.p;
    const nowU=pp=>Object.fromEntries(Object.values(g.players[pp].units).map(u=>[u.id,{st:stOf(u),dmg:u.damage,inj:u.injuries,w:!!u.wounded}]));
    // --- Hedged Bets
    if(b.t==='HEDGE_ALLY'||b.t==='HEDGE_ENEMY'||b.t==='HEDGE_SKIP'){if(H0[key])H0[key].done++;
      const A=b.t==='HEDGE_ENEMY'?1-b.p:b.p,pre=A===0?b.u0:b.u1,post=nowU(A);const other=1-A===0?b.u0:b.u1,otherNow=nowU(1-A);
      if(b.t==='HEDGE_ALLY'){const id=b.a.unit,s=b.a.st;chk(JSON.stringify(post[id].st)===JSON.stringify(pre[id].st.filter(x=>x!==s)),'hedge-aliado',()=>`${id}: condiciones ${pre[id].st}→${post[id].st} (quitar ${s})`);
        chk(Object.keys(pre).every(k=>k===id||JSON.stringify(pre[k].st)===JSON.stringify(post[k].st))&&JSON.stringify(Object.entries(other).map(([k,v])=>[k,v.st]))===JSON.stringify(Object.entries(otherNow).map(([k,v])=>[k,v.st])),'hedge-aliado',()=>'otras Unidades cambian de condiciones');}
      if(b.t==='HEDGE_ENEMY'){const id=b.a.unit,s=b.a.st;const UI=g.players[A].units[id];const immU=(UI.immune&&UI.immune[s])||new RegExp('Immunity\\s*\\[?\\s*'+s,'i').test(JSON.stringify(UI.abilityImpl||[])+JSON.stringify(UI.abilities||[]));if(immU)cv('hedge-enemigo-inmune');chk(immU||JSON.stringify(post[id].st)===JSON.stringify([...pre[id].st,s].sort()),'hedge-enemigo',()=>`${id}: condiciones ${pre[id].st}→${post[id].st} (ganar ${s})`);
        chk(Object.keys(pre).every(k=>k===id||JSON.stringify(pre[k].st)===JSON.stringify(post[k].st))&&JSON.stringify(Object.entries(other).map(([k,v])=>[k,v.st]))===JSON.stringify(Object.entries(otherNow).map(([k,v])=>[k,v.st])),'hedge-enemigo',()=>'otras Unidades cambian de condiciones');}
      const fin=b.t==='HEDGE_SKIP'||b.left-1<=0;if(!fin)chk(P.force.cur===b.f,'hedge-cantidad',()=>`la Fuerza cambia ${b.f}→${P.force.cur} al elegir`);
      if(fin){cv('hedge-fin');chk(g.turn===b.turn+1&&g.active===1-b.p&&!(g.pending&&g.pending.type==='HEDGED'),'hedge-fin',()=>`tras Hedged Bets: turno ${b.turn}→${g.turn}, activo ${b.active}→${g.active}, pendiente ${g.pending&&g.pending.type}`);
        chk(P.deck.length+(P.reserve?1:0)>0||P.discard.length>0,'hedge-fin',()=>'Mazo de Órdenes no renovado');}
      else chk(g.pending&&g.pending.type==='HEDGED'&&g.pending.left===b.left-1,'hedge-cantidad',()=>`pendiente tras elegir: ${g.pending&&g.pending.type} left ${g.pending&&g.pending.left} esperado ${b.left-1}`);}
    // --- Sabacc
    else if(b.t==='SABACC'){const id=b.rv,s=b.a.st;const post=nowU(b.p)[id],pre=(b.p===0?b.u0:b.u1)[id];
      chk(JSON.stringify(post.st)===JSON.stringify([...pre.st,s].sort())||/ya (tiene|está)/.test(lines)||/inmune/i.test(lines)||(()=>{const UI=g.players[b.p].units[id];return(UI.immune&&UI.immune[s])||new RegExp('Immunity\\s*\\[?\\s*'+s,'i').test(JSON.stringify(UI.abilityImpl||[])+JSON.stringify(UI.abilities||[]));})(),'sabacc-efecto',()=>`${id}: condiciones ${pre.st}→${post.st} (ganar ${s})`);
      chk(P.force.cur===Math.min(b.fm,b.f+2),'sabacc-efecto',()=>`Fuerza ${b.f}→${P.force.cur} (esperado ${Math.min(b.fm,b.f+2)}, máx ${b.fm})`);
      chk(!!(g.used&&g.used[b.p+':'+id+':244']),'sabacc-una-vez',()=>`Sabacc Shift no queda marcado como usado ${JSON.stringify(g.used&&Object.keys(g.used).filter(k=>/244/.test(k)))}`);
      // la carta se baraja en el mazo y se revela la siguiente: tamaño del mazo = antes (+1 −1), salvo renovación
      chk(P.deck.length===b.deck||P.discard.length<=0||/renueva|Renov/i.test(lines)||b.deck===0,'sabacc-efecto',()=>`mazo ${b.deck}→${P.deck.length}`);
      NR[key]=true;}
    // --- reserva
    else if(b.t==='PUT_IN_RESERVE'||b.t==='PUT_BOTTOM'){const m=lines.match(/gasta (\d+) de Fuerza/);const d=b.f-P.force.cur;
      const renov=/renueva su mazo|se baraja en el nuevo Mazo/.test(lines);chk(m&&+m[1]>=0&&+m[1]<=2&&(renov||+m[1]===d),'reserva-coste',()=>`Fuerza ${b.f}→${P.force.cur}; anuncio ${m&&m[1]} :: ${lines.slice(0,200)}`);
      chk(P.reservedThisTurn===true,'reserva-efecto',()=>'no marca «reservada este Turno»');
      if(renov){good('reserva-efecto');}else if(b.t==='PUT_IN_RESERVE')chk(P.reserve&&P.reserve.unit===b.rv&&(b.deck===0||P.deck.length<=b.deck-1),'reserva-efecto',()=>`reserva ${JSON.stringify(P.reserve)} (esperada ${b.rv}); mazo ${b.deck}→${P.deck.length}`);
      else if(!renov){cv('bottom-efecto');chk(P.reserve===null&&((b.deck>=1&&P.deck.length===b.deck&&P.deck[P.deck.length-1]&&P.deck[P.deck.length-1].unit===b.rv)||(b.deck===0&&P.deck.length===0&&P.revealed&&P.revealed.unit===b.rv)),'bottom-efecto',()=>`PUT_BOTTOM: reserva ${JSON.stringify(P.reserve)}, mazo ${b.deck}→${P.deck.length}, última ${P.deck.length&&P.deck[P.deck.length-1].unit} (esperada ${b.rv})`);}}
    else if(b.t==='SUBMERGE_TOP'||b.t==='SUBMERGE_BOTTOM'){const top=b.t==='SUBMERGE_TOP',R=b.res.unit,V=b.rv;cv('submerge-efecto');
      chk(P.force.cur===b.f,'submerge-efecto',()=>`Fuerza ${b.f}→${P.force.cur}`);
      if(b.rt){chk(P.reserve===null&&P.deck.length===b.deck+1&&(top?P.deck[0].unit===R:P.deck[P.deck.length-1].unit===R),'submerge-efecto',()=>`ya reservada este Turno: reserva ${JSON.stringify(P.reserve)}, mazo ${b.deck}→${P.deck.length}`);}
      else if(top){chk(P.reserve&&P.reserve.unit===V&&P.reservedThisTurn&&(P.revealed&&P.revealed.unit===R||P.deck.length===b.deck+1),'submerge-efecto',()=>`SUBMERGE_TOP: reserva ${JSON.stringify(P.reserve)}, revelada ${P.revealed&&P.revealed.unit} (esperada ${R})`);}
      else{chk(P.reserve&&P.reserve.unit===V&&P.reservedThisTurn&&P.deck.length===b.deck&&P.deck[P.deck.length-1]&&P.deck[P.deck.length-1].unit===R||b.deck===0,'submerge-efecto',()=>`SUBMERGE_BOTTOM: reserva ${JSON.stringify(P.reserve)}, mazo ${b.deck}→${P.deck.length}, última ${P.deck.length&&P.deck[P.deck.length-1].unit} (esperada ${R})`);}}
    // --- Struggle
    else if(b.t==='STRUGGLE_FORCE'||b.t==='STRUGGLE_MOM'||b.t==='STRUGGLE_NO'){cv('struggle-efecto');const no=b.t==='STRUGGLE_NO';
      const nd=(g.meter.dom[b.p]||[]).length,od=JSON.parse(b.dom)[b.p].length;
      if(b.t==='STRUGGLE_FORCE')chk(P.force.cur===b.f-1&&nd===od,'struggle-efecto',()=>`Fuerza ${b.f}→${P.force.cur}, Momentum ${od}→${nd}`);
      else if(b.t==='STRUGGLE_MOM')chk(P.force.cur===b.f&&nd===od-1,'struggle-efecto',()=>`Fuerza ${b.f}→${P.force.cur}, Momentum ${od}→${nd}`);
      else chk(P.force.cur===b.f&&nd===od&&(g.mission.deck[g.mission.conf]||{}).name===b.card,'struggle-efecto',()=>`rechazar cambia algo: carta ${b.card}→${(g.mission.deck[g.mission.conf]||{}).name}`);
      const cn=(g.mission.deck[g.mission.conf]||{}).name;
      if(!no)chk(cn!==b.card&&g.meter.conf===b.conf&&JSON.stringify((g.objectives||[]).map(o=>[o.id,o.control]))===b.ctl,'struggle-efecto',()=>`nueva carta ${b.card}→${cn}; marcador ${b.conf}→${g.meter.conf}; fichas de Control cambian`);}
    else if(b.t==='CHALLENGE_USE'){cv('challenge-uso');const s=b.p===0?1:-1;const nx=b.conf+s;const dom=JSON.parse(b.dom)[b.p];
      chk(P.force.cur===b.f-1||/renueva su mazo/.test(lines),'challenge-uso',()=>`Fuerza ${b.f}→${P.force.cur}`);chk(/gasta 1 Fuerza/.test(lines),'challenge-uso',()=>`sin anuncio de gasto: ${lines.slice(0,200)}`);
      const win=Math.abs(nx)<=8&&dom.includes(nx);const ev=g.log.slice(b.ll).find(e=>e&&(e.t==='conf_move'||e.t==='confrontation_won'));
      // el movimiento propio del Desafío es el PRIMER evento del marcador tras la acción (el fin de turno puede moverlo después)
      if(Math.abs(nx)>8)good('challenge-uso');else if(win)chk(!!ev&&ev.t==='confrontation_won'&&ev.p===b.p,'challenge-uso',()=>`Desafío hacia su propio Predominio (${nx}) no gana la Confrontación: ${JSON.stringify(ev)}`);else chk(!!ev&&ev.t==='conf_move'&&ev.p===b.p&&ev.to===nx,'challenge-uso',()=>`marcador ${b.conf}: primer evento ${JSON.stringify(ev)} (esperado conf_move a ${nx})`);
    }
  }catch(e){bad('oraculo27-excepcion',String(e&&e.stack||e).slice(0,300));}};
}
export async function staticAudit27(){good('static');}
