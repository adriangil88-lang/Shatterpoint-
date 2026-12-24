// ORÁCULO 13 (decimotercera auditoría; independiente de oracle.mjs y oracle9..12.mjs). Domina la RESERVA DE FUERZA y las ACCIONES DE LA ACTIVACIÓN.
// Fuente: SWP01 CoreRules p.16 (Force Pool: 260-266), p.22 (Order Deck/Force: 440-441; acciones: 446-463), p.23 (466-493: una vez por acción, acciones concedidas, 2 acciones,
//  pasos de la activación), p.34 (Wounded/Injured: +1 Fuerza por ficha a las capacidades Activas y Reactivas: 773, 776), p.37 (Hunker/Take Cover: 461-462).
//  A) FUERZA (transiciones, libro de cuentas propio desde el REGISTRO): todo cambio de la reserva debe quedar anunciado y coincidir exactamente con la suma simulada
//     (gastar = voltear a Gastada; Refrescar = voltear a Lista sin pasar de la reserva; renovar el mazo la refresca ENTERA; la del rival no cambia: 440-441; no se puede gastar más de lo Listo: 265).
//  B) COSTE de cada capacidad usada = Fuerza de la carta + 1 por cada ficha de Herida/Lesión si es Activa/Reactiva (773/776); menos el descuento de las capacidades de Resguardo.
//  C) ACCIONES: como máximo 2 acciones por activación (Ventajas: +1), cada una una sola vez (466), la acción «Habilidad» una vez; Concentración deja a cada personaje con +1 dado en SU PRÓXIMO ataque
//     de esa activación (455) y no persiste después; Ponerse a Cubierto: cada personaje se empuja Alcance 1 como máximo y la Unidad gana UNA ficha de Resguardo (461).
import fs from 'fs';
export const O13={n:0,ataques:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O13.V[k]=(O13.V[k]||0)+1;let x='';try{const g=globalThis.__O13G;if(g&&process.env.O13CTX&&(O13.ex[k]||[]).length<3)x=' || LOG: '+g.log.slice(-14).map(e=>e&&e.text).filter(Boolean).join(' // ');}catch(e){}(O13.ex[k]=O13.ex[k]||[]).length<6&&O13.ex[k].push(m+x);};
const good=k=>{O13.ok[k]=(O13.ok[k]||0)+1;};
const cv=k=>{O13.cov[k]=(O13.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
export const NO_VERIFICADO13=[
  'Fuerza gastada por la reroll de una Carta de Shatterpoint/«SPEND_FORCE_REROLL» y otros pagos sin línea propia en el registro: se admiten como 1 de Fuerza sólo si el paso es de ese tipo; la regla 443 fija el coste (1), pero no el texto.',
  'Fuerza en Key Operations/Limited Engagement (Momentum puede sustituir a la Fuerza, 396): el arnés sólo conecta el modo estándar.',
  'Descuentos de coste por Resguardo («Impatience», DOC24): se admite cualquier descuento entre 0 y min(fichas, coste); no se verifica qué cantidad eligió el jugador.',
  'Exención de coste por Herida/Lesión de los Mandalorianos (308): el oráculo sólo comprueba que alguna Unidad aliada tiene la capacidad «no_wound_cost»; el texto de la carta que la concede no se re-lee.',
  'Acciones concedidas por efectos (469: no cuentan como una de las dos): el oráculo no las ve pasar por la lista ACTION; sólo vigila que la lista de acciones ELEGIDAS cumpla el límite.',
  'Recuperar (Recover): el efecto de curar lo audita el oráculo 11 (libro de cuentas de Curar); aquí sólo se registra que sólo hay una acción Recuperar por activación.',
  'Movimiento (Move) de la activación: distancias y trabado los audita el oráculo 1; aquí sólo cuenta como una acción.',
  'Límite de acciones con Ventajas (Skulk +1 Take Cover; double_combat) se lee de los datos de las capacidades de la Unidad, no del texto de la carta.',
  'El empuje de Take Cover se comprueba sólo como distancia ≤ Alcance 1 y dentro del campo; la dirección es libre (el jugador elige la plantilla).',
  'Concentración y ataques ajenos a la acción de combate (reacciones, ataques concedidos con dados fijos): no se exige el dado de Concentración.',
];
const RANGE1=25.4,FIELD=900;
const unitName=(g,id,p)=>g.players[p].units[id]&&g.players[p].units[id].name;
export function installO13(){
  const prs=globalThis.__O4STEP,p0=globalThis.__ORACLE0,p1=globalThis.__ORACLE;
  const stdOnly=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  // ---------- D) Concentración en el ataque
  const LK=new Map();
  globalThis.__ORACLE0=(g,ctx)=>{if(p0)p0(g,ctx);try{
    if(!stdOnly(g))return;
    const ch=g.chars[ctx.attacker.char];const A=g.players[ctx.attacker.owner].units[ctx.attacker.unit];
    const st=ctx.attacker.stance&&(ctx.attacker.stance[ctx.kind]);
    LK.set(ctx.attacker,{dis:!!(A.status&&A.status.DISARM),focus:!!(S&&S.C&&S.C[ctx.attacker.char]&&S.C[ctx.attacker.char].fo)&&!!ctx.attacker.combatAction&&!(S&&S.a&&S.a.type==='END_ACTIVATION'),comb:!!ctx.attacker.combatAction,fixed:ctx.attacker.fixedAtk!=null,base:st?st.atk:null,logIdx:g.log.length,an:A.name,
      dn:g.players[ctx.defender.owner].units[ctx.defender.unit].name,kind:ctx.kind,ch:ctx.attacker.char});
  }catch(e){bad('oraculo13-excepcion',String(e&&e.stack||e).slice(0,260));}};
  globalThis.__ORACLE=(g,res,ctx)=>{if(p1)p1(g,res,ctx);try{
    const P=LK.get(ctx.attacker);if(!P)return;LK.delete(ctx.attacker);if(!stdOnly(g))return;O13.ataques++;globalThis.__O13G=g;
    let roll=null;for(let k=P.logIdx;k<g.log.length;k++){const e=g.log[k];if(e&&e.t==='roll'&&e.att===P.an&&e.tgt===P.dn&&e.kind===P.kind){roll=e;break;}}
    if(!roll||P.base==null||P.fixed||P.dis)return;
    if(g.log.slice(P.logIdx).some(e=>e&&e.text&&e.text.startsWith(P.an+' recibe Desarmado')))return;
    if(roll.atk.length<P.base+(P.focus?1:0)&&process.env.O13DBG)console.log('O13DBG',JSON.stringify({an:P.an,dn:P.dn,k:P.kind,base:P.base,focus:P.focus,n:roll.atk.length,comb:P.comb,ex:ctx.attacker.extraDice,st:ctx.attacker.stance&&ctx.attacker.stance[P.kind],st2:ctx.attacker.stance&&Object.keys(ctx.attacker.stance)}));
    cv('ataque-dados');
    chk(roll.atk.length>=P.base+(P.focus?1:0),'concentracion-dado',`${P.an} ataca con ${roll.atk.length} dados; Ataque ${P.base}${P.focus?' + 1 por Concentración':''}`);
    if(P.focus){cv('concentracion-ataque');}
  }catch(e){bad('oraculo13-excepcion',String(e&&e.stack||e).slice(0,260));}};
  // ---------- A,B,C) transiciones
  let CUR=null,S=null,ACT=null,M0=null,E=[null,null],LAG=[0,0],DC=[0,0];
  const snap=(g,a)=>{const pd=g.pending;return{turn:g.turn,active:g.active,pt:pd&&pd.type,pu:pd&&pd.unit,bt:!!(pd&&pd.bt),sub:!!(pd&&pd.sub),aused:pd&&pd.actionsUsed?pd.actionsUsed.slice():null,logLen:g.log.length,a:a?{type:a.type,action:a.action,id:a.id}:null,
    f:g.players.map(P=>P.force.cur),m:g.players.map(P=>P.force.max),
    U:g.players.map(P=>Object.fromEntries(Object.values(P.units).map(u=>[u.id,{n:u.name,w:!!u.wounded,inj:u.injuries||0,cov:u.cover||0,df:!!u.defeated,ex:!!u.exemptWoundCost}]))),
    O:(g.objectives||[]).map(o=>({a:!!o.active,c:o.control==null?null:o.control})),
    C:Object.fromEntries(Object.values(g.chars).map(c=>[c.id,{x:c.x,y:c.y,z:c.z,o:c.owner,u:c.unit,df:!!c.defeated,fo:!!c.focus,r:c.r}]))};};
  const parseLine=(t,names,gA)=>{ // devuelve {k:'spend'|'gain'|'renew',n,p|null}
    const ev=[];let m;
    if(/^Clever Ploy «[^»]+» \(jugador \d\):/.test(t))return ev; // descripción del texto de la carta, no un efecto
    const pl=/(?:^|\s|:)[Jj]ugador (\d)/.exec(t);
    const own=()=>{if(pl)return +pl[1]-1;const pre=/^(.+?)(?: usa |: | \(|\s«)/.exec(t);if(pre&&names.has(pre[1]))return names.get(pre[1]);for(const [n,p] of names)if(t.startsWith(n+' ')||t.startsWith(n+':')||t.startsWith(n+' ('))return p;return null;};
    if((m=/renueva su mazo de Orden y su reserva de Fuerza/.exec(t))&&pl){ev.push({k:'renew',p:+pl[1]-1});return ev;}
    if((m=/el coste de .+ se reduce en (\d+) de Fuerza/.exec(t))){const bm=/capacidad de (.+?) se reduce/.exec(t);const pb=bm&&names.has(bm[1])?names.get(bm[1]):own();ev.push({k:'disc',n:+m[1],p:pb});return ev;}
    if((m=/\(coste (\d+) de Fuerza\)/.exec(t))){ev.push({k:'spend',n:+m[1],p:own(),cost:true});return ev;}
    if((m=/gastas? (\d+) (?:de )?Fuerza/i.exec(t))){ev.push({k:'spend',n:+m[1],p:own()});return ev;}
    if((m=/(?:recupera|recuperas|refresca) (\d+) de Fuerza/i.exec(t))){let p=own();if(p==null){const q=/(?:;|\.)\s*([^;.]+?) termina su activaci/.exec(t);}ev.push({k:'gain',n:+m[1],p});return ev;}
    if((m=/refresca (\d+) Fuerza/i.exec(t))){ev.push({k:'gain',n:+m[1],p:own()});return ev;}
    return ev;};
  const proc=(g,la,a)=>{try{
    if(!stdOnly(g)){S=null;return;}
    if(CUR!==g||(S&&g.turn<S.turn)){CUR=g;S=null;ACT=null;M0=null;E=[null,null];LAG=[0,0];DC=[0,0];}
    O13.n++;globalThis.__O13G=g;
    const N=snap(g,a);const pd=g.pending;
    if(!M0)M0=[N.m[0],N.m[1]];
    // ---- A) Fuerza
    chk(N.f[0]>=0&&N.f[1]>=0&&N.f[0]<=N.m[0]&&N.f[1]<=N.m[1],'fuerza-rango',`Fuerza ${N.f[0]}/${N.m[0]} y ${N.f[1]}/${N.m[1]}`);
    chk(N.m[0]===M0[0]&&N.m[1]===M0[1],'fuerza-reserva-constante',`el tamaño de la reserva cambió ${M0}→${N.m}`);
    if(S){
      const lines=g.log.slice(S.logLen).map(e=>e&&e.text).filter(Boolean);
      const names=new Map(),dup=new Set();for(const p of [0,1])for(const u of Object.values(g.players[p].units)){if(names.has(u.name)&&names.get(u.name)!==p)dup.add(u.name);names.set(u.name,p);}for(const n of dup)names.delete(n);
      const evs=[];for(const t of lines)for(const e of parseLine(t,names,g))evs.push({...e,t});
      // pagos de capacidades sin línea «(coste N de Fuerza)» en el registro (reactivas, tras-ataque…): se leen de la acción aplicada (id de la capacidad) y se verifican contra la carta
      if(S.a&&S.a.id!=null&&typeof S.a.id==='number'&&S.a.type!=='TACTIC'&&!S.a.free){
        const owners=[];for(const p of [0,1])for(const U of Object.values(g.players[p].units)){const ab=(U.abilityImpl||[]).find(x=>x.id===S.a.id&&x.name&&(x.kind==='A'||x.kind==='R'));if(ab)owners.push({p,U,ab});}
        const dd=owners.filter(o=>N.f[o.p]<S.f[o.p]);
        const named=lines.some(t=>/(\(coste \d+ de Fuerza\)|gasta \d+ (?:de )?Fuerza)/.test(t)&&owners.some(o=>t.includes('«'+o.ab.name+'»')));
        if(dd.length&&!named){const o=dd[0];const b=S.U[o.p][o.U.id];const drop=S.f[o.p]-N.f[o.p];
          if(b&&!/Reckless|momentum/i.test(JSON.stringify(S.a))){const exempt=b.ex||o.U.legendUnit;const extra=!exempt?(b.w?1:0)+b.inj:0;const vr=/spend (\d)-(\d) \[FORCE\]/.exec(o.ab.text||'');const full=vr?(+vr[2]+extra):((+o.ab.force||0)+extra);
            const hasDisc=(o.U.abilityImpl||[]).some(x=>/cover_discount/.test(JSON.stringify(x.impl||{})));const min=vr?+vr[1]:full-(hasDisc?Math.min(b.cov,full):0);
            cv('coste-capacidad-sin-anuncio');chk(drop<=full&&drop>=min,'coste-capacidad',`${o.U.name} «${o.ab.name}» (${o.ab.kind}) sin línea de coste: baja ${drop}; esperado ${full} (= ${o.ab.force} + ${extra})`);
            evs.push({k:'spend',n:drop,p:o.p,cost:false,net:true,t:'(pago sin anunciar)'});}}}
      {let k=lines.filter(t=>/se gasta 1 Momentum en su lugar|en lugar de gastar \d+ de Fuerza/.test(t)).length;for(let i=0;i<evs.length&&k>0;i++)if(evs[i].k==='spend'&&evs[i].cost){evs.splice(i,1);i--;k--;}} // «The Time to Fight Is Now» (Jyn Erso, 396) / Reckless: se paga con Momentum, no con Fuerza
      // reparto de eventos sin propietario: gastos → jugador cuya Fuerza bajó; ganancias → el que subió
      const ng=[0,0];for(const e of evs)if(e.p!=null&&e.k==='gain')ng[e.p]+=e.n;
            for(const e of evs)if(e.p==null&&e.k!=='disc'){const d0=N.f[0]-S.f[0],d1=N.f[1]-S.f[1];const r0=d0-ng[0],r1=d1-ng[1];e.p=(e.k==='spend'||e.k==='disc')?(d0<0?0:(d1<0?1:S.active)):(r0>0&&r1<=0?0:(r1>0&&r0<=0?1:(d0>0?0:(d1>0?1:S.active))));if(e.k==='gain')ng[e.p]+=e.n;}
      for(const e of evs)if(e.p==null&&e.k==='disc'){const sp=evs.find(x=>x.k==='spend'&&x.p!=null);const d0=N.f[0]-S.f[0],d1=N.f[1]-S.f[1];e.p=sp?sp.p:(d0<0?0:(d1<0?1:S.active));} // FP audit 28: el descuento (Ki-Adi) lo cobra el dueño de la capacidad pagada aunque no sea el jugador activo
      for(const e of evs)if(e.k==='disc'){const bm=/capacidad de (.+?) se reduce/.exec(e.t||'');const sp=bm&&evs.find(x=>x.k==='spend'&&x.p!=null&&(x.t||'').startsWith(bm[1]));if(sp&&sp.p!==e.p){const ok=q=>S.f[q]>=sp.n;if(ok(e.p)&&!ok(sp.p))sp.p=e.p;else e.p=sp.p;}} // FP audit 28: unidades espejo (mismo nombre en ambos bandos): el descuento se atribuye al pago de esa misma Unidad
      for(const p of [0,1]){
        if(E[p]==null)E[p]=S.f[p];
        let cur=E[p],insuf=null;const M=N.m[p];
        for(const e of evs){if(e.p!==p)continue;
          if(e.k==='disc'){DC[p]+=e.n;continue;}
          if(e.k==='spend'){let n=e.n;if(!e.net&&DC[p]>0){const u=Math.min(n,DC[p]);n-=u;DC[p]-=u;}if(cur<n&&S.f[p]<n&&N.f[p]<n)insuf=`${n} > ${cur} Listas`;cur=Math.max(0,cur-n);}
          else if(e.k==='gain')cur=Math.min(M,cur+e.n);
          else if(e.k==='renew')cur=M;}
        E[p]=cur;DC[p]=0; // el descuento y el pago se anuncian en el mismo paso
        if(insuf)bad('fuerza-insuficiente',`jugador ${p+1} gasta ${insuf}; log: ${lines.slice(0,3).join(' // ').slice(0,200)}`);
        const unlogged=S.a&&/^SPEND_FORCE_REROLL$/.test(S.a.type);
        if(unlogged&&E[p]-1===N.f[p])E[p]=N.f[p];
        if(N.f[p]!==S.f[p]||evs.some(e=>e.p===p))cv('fuerza-cambio');
        if(process.env.O13DBG2&&E[p]!==N.f[p])console.log('O13DBG2',JSON.stringify({p,E:E[p],real:N.f[p],Sf:S.f[p],Sa:S.a,lines:lines.map(x=>x.slice(0,110))}));
        if(E[p]===N.f[p]){LAG[p]=0;good('fuerza-libro-cuentas');}
        else{LAG[p]=(LAG[p]||0)+1;if(LAG[p]>=4){bad('fuerza-libro-cuentas',`jugador ${p+1}: Fuerza real ${N.f[p]} y el registro explica ${E[p]} (acción ${S.a&&S.a.type}) :: ${lines.join(' // ').slice(0,260)}`);E[p]=N.f[p];LAG[p]=0;}}
        if(evs.some(e=>e.k==='renew'&&e.p===p))cv('fuerza-renueva');
      }
      // ---- B) coste de cada capacidad usada
      for(const e of evs){if(!e.cost)continue;
        const m=/^(.+?) usa (?:la capacidad |la reactiva |la activa )?«(.+?)» \(coste (\d+) de Fuerza\)/.exec(e.t);if(!m)continue;
        const cand=dup.has(m[1])?[0,1].filter(q=>N.f[q]<S.f[q]):[names.get(m[1])];if(!cand.length||cand[0]==null)continue;const p=cand[0];const U=Object.values(g.players[p].units).find(u=>u.name===m[1]);if(!U)continue;
        const ab=(U.abilityImpl||[]).find(x=>x.name===m[2]);if(!ab||ab.force===false||ab.force==null)continue;cv('coste-capacidad');
        const b=S.U[p][U.id];if(!b)continue;
        const exempt=b.ex||U.legendUnit;
        const extra=(ab.kind==='A'||ab.kind==='R')&&!exempt?(b.w?1:0)+b.inj:0;
        const full=(+ab.force||0)+extra;const cost=+m[3];const cost0=cost===0;
        const free=cost0&&g.log.slice(-60).some(e=>e&&e.text&&/sin pagar su Fuerza/.test(e.text));
        const hasDisc=(U.abilityImpl||[]).some(x=>/cover_discount/.test(JSON.stringify(x.impl||{})));
        const min=full-(hasDisc?Math.min(b.cov,full):0);
        chk((cost<=full&&cost>=min)||free,'coste-capacidad',`${m[1]} «${m[2]}» (${ab.kind}): coste ${cost}; esperado ${full} (= ${ab.force} + ${extra} por Herida/Lesión)${hasDisc?' con descuento ≤'+Math.min(b.cov,full):''}`);}
    }
    // ---- B2) capacidades de coste variable («gasta N de Fuerza»): pago total ≥ N + 1 por ficha de Herida/Lesión (773/776)
    if(S){const lines2=g.log.slice(S.logLen).map(e=>e&&e.text).filter(Boolean);
      for(const t of lines2){const m=/^(.+?) \(«(.+?)»\): gasta (\d+) de Fuerza/.exec(t);if(!m)continue;
        const cands=[0,1].filter(q=>Object.values(g.players[q].units).some(u=>u.name===m[1]));const p=cands.length===1?cands[0]:([0,1].find(q=>N.f[q]<S.f[q]));if(p==null)continue;
        const U=Object.values(g.players[p].units).find(u=>u.name===m[1]);const ab=(U.abilityImpl||[]).find(x=>x.name===m[2]);if(!ab||!(ab.kind==='A'||ab.kind==='R'))continue;
        const b=S.U[p][U.id];if(!b)continue;const extra=(b.ex||U.legendUnit)?0:(b.w?1:0)+b.inj;
        const drop=S.f[p]-N.f[p];cv('coste-variable');
        const hasDisc=(U.abilityImpl||[]).some(x=>/cover_discount/.test(JSON.stringify(x.impl||{})));
        chk(drop>=+m[3]+extra-(hasDisc?b.cov:0)-lines2.filter(x=>/se reduce en \d+ de Fuerza/.test(x)).length,'coste-variable-extra',`${m[1]} «${m[2]}» (${ab.kind}) gasta ${m[3]} con ${extra} ficha(s) de Herida/Lesión: la reserva baja ${drop} (esperado ≥ ${+m[3]+extra})`);}}
    // ---- B3) «refresca 1 por cada objetivo Activo controlado por otro jugador» (Hondo): recuento propio desde el estado de los objetivos
    if(S){for(const t of g.log.slice(S.logLen).map(e=>e&&e.text).filter(Boolean)){const m=/^(.+?): recupera (\d+) de Fuerza \((\d+) calculados; objetivos activos controlados por el rival\)/.exec(t);if(!m)continue;
      const p=Object.values(g.players[S.active].units).some(u=>u.name===m[1])?S.active:[0,1].find(q=>Object.values(g.players[q].units).some(u=>u.name===m[1]));if(p==null)continue; // espejo: ambos jugadores pueden tener la misma Unidad; la táctica es de la activación del jugador activo
      const n=S.O.filter(o=>o.a&&o.c!=null&&o.c!==p).length;cv('refresca-por-objetivos');
      const nNow=(g.objectives||[]).filter(o=>o.active&&o.control!=null&&o.control!==p).length;chk(+m[3]===n||+m[3]===nNow,'refresca-recuento-objetivos',`${m[1]}: «${m[3]} calculados» pero el rival controla ${n} objetivo(s) Activo(s)`);
      chk(+m[2]===Math.min(+m[3],S.m[p]-S.f[p])||g.log.slice(S.logLen).some(e=>e&&e.text&&/renueva su mazo de Orden y su reserva de Fuerza/.test(e.text)),'refresca-recortado',`${m[1]}: recupera ${m[2]} con ${m[3]} calculados y ${S.m[p]-S.f[p]} Gastadas`);}}
    // ---- C) acciones de la activación
    const inAct=N.pt==='ACTIVATION'&&!N.bt&&pd&&pd.unit!=null;
    const key=inAct?`${N.turn}|${N.active}|${N.pu}`:null;
    if(S&&ACT&&(!inAct||ACT.key!==key)){ // fin de la activación
      const A0=ACT;ACT=null;
      for(const c of Object.values(N.C))if(c.u===A0.u&&c.o===A0.p&&!c.df){cv('concentracion-fin');
        chk(!c.fo||A0.focusGranted,'concentracion-no-persiste',`un personaje de ${A0.n} conserva Concentración tras acabar su activación`);}
    }
    if(inAct){
      if(!ACT||ACT.key!==key){const U=g.players[N.active].units[N.pu];
        ACT={key,p:N.active,u:N.pu,n:U&&U.name,list:[],abil:0,cover0:U?U.cover||0:0,coverActs:0,skulk:/extra_action_cover/.test(JSON.stringify(U&&U.abilityImpl||[])),dbl:/double_combat/.test(JSON.stringify(U&&U.abilityImpl||[])),focusGranted:false,pos:{}};}
      // consistencia con la lista de acciones del motor
      if(N.aused)chk(N.aused.length===ACT.list.length+ACT.abil+(ACT.extraEng||0),'acciones-ledger-motor',`el motor lleva ${N.aused.length} acciones (${N.aused}) y el oráculo ${ACT.list.length}+${ACT.abil}`);
      // efectos del paso anterior
      if(S&&S.a&&S.pt==='ACTIVATION'&&S.pu===N.pu&&S.active===N.active){
        if(S.a.type==='ACTION'&&S.a.action==='FOCUS'){cv('concentracion-accion');
          const bad1=Object.values(N.C).filter(c=>c.u===N.pu&&c.o===N.active&&!c.df&&!c.fo);
          chk(bad1.length===0,'concentracion-fichas',`tras la acción Concentración ${bad1.length} personaje(s) de ${ACT.n} sin Concentración`);}
        if(S.a.type==='ACTION'&&S.a.action==='COVER'){ACT.coverBase=S.U[N.active][N.pu].cov;ACT.coverPos={};for(const [id,c] of Object.entries(S.C))if(c.u===N.pu&&c.o===N.active)ACT.coverPos[id]={x:c.x,y:c.y};ACT.coverOpen=true;}
        if(S.a.type==='COVER_CHAR'&&ACT.coverPos){cv('cover-empuje');
          for(const [id,q] of Object.entries(ACT.coverPos)){const c=N.C[id];if(!c)continue;const d=Math.hypot(c.x-q.x,c.y-q.y);
            chk(d<=RANGE1+1e-6,'cover-empuje-alcance1',`${id} se movió ${d.toFixed(2)} mm al Ponerse a Cubierto (máx ${RANGE1})`);
            chk(c.x-c.r>=-1e-6&&c.y-c.r>=-1e-6&&c.x+c.r<=FIELD+1e-6&&c.y+c.r<=FIELD+1e-6,'cover-empuje-campo',`${id} termina fuera del campo`);}
        }
        if(ACT.coverOpen&&!N.sub){ // la acción terminó: la Unidad gana UNA ficha (461)
          ACT.coverOpen=false;const now=N.U[N.active][N.pu].cov;const lg=g.log.slice(ACT.logFrom||0).map(e=>e&&e.text).join(' ');
          const eng=/Enzarzada y no puede recibir Resguardo|se traba con un enemigo|pierde sus fichas|va a retirar/.test(g.log.slice(-30).map(e=>e&&e.text).join(' '));
          cv('cover-ficha');
          if(process.env.O13DBG&&!eng&&now<ACT.coverBase+1)console.log('O13DBG-COVER',JSON.stringify({Sa:S.a,a,sub:g.pending&&g.pending.sub&&g.pending.sub.action,N_sub:N.sub,pt:N.pt,ch:Object.values(g.chars).filter(c=>c.owner===N.active&&c.unit===N.pu).length}),JSON.stringify(g.log.slice(ACT.logFrom-2).map(e=>e&&e.text).filter(Boolean)).slice(0,1500));
          if(!eng)chk(now>=ACT.coverBase+1&&now<=ACT.coverBase+1+(/Resguardo/.test(lg)?9:0)||now>=ACT.coverBase+1,'cover-una-ficha',`${ACT.n}: Resguardo ${ACT.coverBase}→${now} tras Ponerse a Cubierto (esperado ≥ +1)`);
        }
      }
      // la acción elegida AHORA (a) se anota para el siguiente paso
      if(a&&a.type==='ACTION'){const first=ACT.list.length===0&&ACT.abil===0;ACT.list.push(a.action);ACT.logFrom=g.log.length;
        const nTot=ACT.list.length+ACT.abil,lim=ACT.skulk?3:2;cv('acciones-elegidas');
        chk(nTot<=lim,'acciones-max',`${ACT.n}: ${nTot} acciones en una activación (límite ${lim}): ${ACT.list.join(',')}`);
        const rep=ACT.list.filter(x=>x===a.action).length>1&&!(a.action==='COMBAT'&&ACT.dbl);
        chk(!rep,'accion-repetida',`${ACT.n} repite la acción ${a.action} (466: sólo una vez por activación)`);
        chk(a.action!=='ABILITY','accion-habilidad-ledger',`la acción ABILITY no se elige por la lista ACTION`);
        if(a.action==='COVER')ACT.coverActs++;}
      if(a&&a.type==='USE_ABILITY'&&!a.free){const U=g.players[N.active].units[N.pu];const ab=(U.abilityImpl||[]).find(x=>x.id===a.id);
        if(ab&&ab.impl&&ab.impl.action){ACT.abil++;cv('habilidad-accion');chk(ACT.abil<=1,'habilidad-accion-una',`${ACT.n}: ${ACT.abil} acciones de Habilidad`);
          chk(ACT.list.length+ACT.abil<=(ACT.skulk?3:2),'acciones-max',`${ACT.n}: ${ACT.list.length+ACT.abil} acciones con la Habilidad`);}}
      if(S&&S.a&&S.a.type==='ACTION'&&S.a.action==='FOCUS'&&/inmediatamente una acción de Concentración/.test(g.log.slice(S.logLen).map(e=>e&&e.text).join(' ')))ACT.focusGranted=true;
    }
    S=N;
  }catch(e){bad('oraculo13-excepcion',String(e&&e.stack||e).slice(0,260));}};
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);proc(g,la,a);};
}
// ---- estático: coste de las capacidades en los datos vs texto de la carta, y tipos de capacidad
export async function staticAudit13(){
  const D=JSON.parse(fs.readFileSync(new URL('../ui/data/game_data.json',import.meta.url),'utf8'));
  let n=0;
  for(const [name,u] of Object.entries(D)){
    for(const ab of u.abilityImpl||[]){n++;
      const m=/\(cost (\d+) Force\)/i.exec(ab.text||'');
      if(m)chk(+m[1]===+ab.force,'datos-coste-texto',`${name} «${ab.name}»: el texto dice coste ${m[1]} y los datos ${ab.force}`);
      chk(['A','I','R','T','U'].includes(ab.kind),'datos-tipo-capacidad',`${name} «${ab.name}»: tipo «${ab.kind}»`);
      if(ab.kind==='T'||ab.kind==='I')chk(ab.force===false||ab.force==null||ab.force===0,'datos-innata-sin-coste',`${name} «${ab.name}» (${ab.kind}) con coste de Fuerza ${ab.force}`);
      if(ab.kind==='A'||ab.kind==='R')chk(ab.force===false||(Number.isInteger(ab.force)&&ab.force>=0&&ab.force<=5),'datos-coste-rango',`${name} «${ab.name}»: coste ${ab.force}`);
    }
    chk(Number.isInteger(u.stamina)||u.stamina==null,'datos-aguante-entero',`${name}: Aguante ${u.stamina}`);
  }
  O13.cov['datos-capacidades']=n;
  // --- Escenario sintético (valores a mano): un descuento de coste NO devuelve Fuerza que no se gastó (capacidad usada «sin pagar»)
  try{
    const {newGame,startGame}=await import('../ui/engine/game.js');const AC=await import('../ui/engine/actions.js');
    const nm=Object.keys(D).find(n=>(D[n].abilityImpl||[]).some(a=>a.impl&&a.impl.first_discount_stance));
    const other=Object.keys(D).find(n=>n!==nm&&D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
    const mk=n=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:JSON.parse(JSON.stringify(d.abilityImpl))};};
    if(nm){
      const g=startGame(newGame({mode:'standard',seed:5,players:[{units:[mk(nm),mk(other)],force:4},{units:[mk(other),mk(other)],force:4}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']],terrain:[]}));
      const U=Object.values(g.players[0].units).find(u=>u.name===nm);const hab=U.abilityImpl.find(a=>a.impl&&a.impl.first_discount_stance);
      const ab=U.abilityImpl.find(a=>(a.kind==='A'||a.kind==='R')&&a.force>=1);
      if(ab){U.wounded=false;U.stance={...U.stance,stance:hab.impl.first_discount_stance};
        const P=g.players[0];P.force.max=6;P.force.cur=3;g.used={};AC.markT(g,0,U.id,ab,true);
        chk(P.force.cur===3,'descuento-sin-pago-no-devuelve','un descuento de coste devolvió Fuerza cuando la capacidad no costó nada: '+P.force.cur);
        g.used={};P.force.cur=3;AC.markT(g,0,U.id,ab,false);
        chk(P.force.cur===4,'descuento-con-pago-devuelve-1',`el descuento de 1 Fuerza (Postura ${hab.impl.first_discount_stance}) no devolvió exactamente 1: ${P.force.cur}`);}
    }
  }catch(e){bad('oraculo13-excepcion-escenario',String(e&&e.stack||e).slice(0,260));}
}
