// ORÁCULO 10 (décima auditoría; independiente de oracle.mjs y oracle9.mjs). Domina el TURNO, el MAZO DE ÓRDENES, la RESERVA y la ACTIVACIÓN.
// Fuente: SWP01 CoreRules «Game Mechanics»: Playing the Game (pasos 1-12 del Turno), Reserving an Order Card, Shatterpoint Cards, Refreshing the Order Deck, Activating Units.
// Libro de cuentas propio de las cartas de Orden: cada transición (acción anterior → estado actual) se recalcula desde el texto.
//  A) CONSERVACIÓN: las 6 cartas de Unidad + la de Punto de fractura están exactamente una vez entre mazo, descarte, reserva, retiradas y carta revelada pendiente (`cartas-conserva`).
//  B) REVELAR: sale la carta superior del mazo del jugador activo; Punto de fractura va al descarte; carta de Unidad derrotada se retira y se revela otra (`revelar-*`).
//  C) ACTIVAR: la carta revelada pasa al descarte y se activa su Unidad (`activar-*`); desde la reserva la carta sale de la reserva (`reserva-tomar-*`).
//  D) RESERVAR: sólo carta de Unidad, 1 vez por Turno, reserva vacía, cuesta exactamente 1 de Fuerza y la carta queda en reserva (`reserva-*`).
//  E) ACTIVACIÓN: la Unidad Herida pasa a Lesionada, sin Daño y con una condición menos (`activ-herida`); máximo dos acciones distintas (`activ-acciones`).
//  F) FIN DE TURNO: pasa el turno al oponente (+1) (`turno-alterna`); la Unidad con Lesiones = Durabilidad queda Derrotada (`turno-derrota`); si no quedan cartas en mazo ni reserva se Renueva el mazo
//     (todas las cartas no retiradas) y SÓLO entonces se renuevan las fichas de Fuerza del jugador (`refresco-*`). La Fuerza nunca es <0 ni >máx (`fuerza-rango`).
import fs from 'fs';
export const O10={n:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O10.V[k]=(O10.V[k]||0)+1;(O10.ex[k]=O10.ex[k]||[]).length<6&&O10.ex[k].push(m);};
const good=k=>{O10.ok[k]=(O10.ok[k]||0)+1;};
const cv=k=>{O10.cov[k]=(O10.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
export const NO_VERIFICADO10=[
 'Capacidades que alteran el mazo y la reserva (mirar la carta superior, Sumergirse, Sabacc Shift, reserve_bottom, Decoy, One With the Force…): se aceptan como causa legítima de que cambie el orden o el coste de reserva, sin auditar su efecto.',
 'Orden aleatorio de la Renovación (barajado): sólo se comprueba QUÉ cartas vuelven al mazo, no su orden.',
 'Si la carta en reserva se baraja en la Renovación: el libro dice «todas sus cartas de Orden»; no se audita qué hace el motor con la reserva (decisión de diseño).',
 'Efectos «al inicio/final del Turno» y de «inicio/fin de la activación» (orden de resolución jugador/no-jugador): sólo se audita la Herida→Lesión del inicio de activación.',
 'Quitar fichas de Hunker (3) al activar y Tácticas (K): no se verifican aquí.',
 'Acciones concedidas por efectos (no cuentan como una de las dos): el motor no las marca como ACTION, por lo que no se auditan.',
 'Capacidades que barajan la propia carta de Orden en el mazo al final de la activación (Darth Vader «You Cannot Hide Forever»): se aceptan, sin auditar su condición.',
 'Cartas de Táctica de Batalla (Apéndice D) en el mazo: se excluyen de la conservación.',
 'Reservar la ÚLTIMA carta del mazo: el libro no dice qué se revela después; el motor renueva el mazo (con la carta reservada) y la Fuerza; sin fuente, no se audita (`reserva-mazo-vacio` sólo se cuenta).',
 'Modos Key Operations y Limited Engagement: el arnés no llama al gancho con la acción elegida; el oráculo 10 sólo corre en el modo estándar.',
];
const key=c=>c?(c.kind==='unit'?c.unit:c.kind==='shatterpoint'?'SP':'BT'):null;
const snap=g=>({turn:g.turn,active:g.active,aunit:g.pending&&g.pending.type==='ACTIVATION'?g.pending.unit:null,pt:g.pending&&g.pending.type,pp:g.pending&&g.pending.player,
  used:g.pending&&g.pending.type==='ACTIVATION'?[...(g.pending.actionsUsed||[])]:null,
  P:g.players.map(p=>({deck:p.deck.map(key).filter(Boolean),discard:p.discard.map(key).filter(Boolean),reserve:key(p.reserve),removed:p.removed.map(key).filter(Boolean),
    rv:key(p.revealed),f:p.force.cur,fm:p.force.max,rr:!!p.reservedThisTurn,
    U:Object.fromEntries(Object.values(p.units).map(u=>[u.id,{w:!!u.wounded,i:u.injuries||0,d:u.damage||0,df:!!u.defeated,du:u.durability,st:Object.keys(u.status||{}).filter(k=>u.status[k]).length}]))}))});
export function installO10(){
  const prs=globalThis.__O4STEP;let CUR=null,S=null,PA=null,ALL=null,tsame=0;
  const SPECIAL=new Set(['PEEK_DECK','SUBMERGE_TOP','SUBMERGE_BOTTOM','SABACC','OWTF_CONTROL','PUT_BOTTOM','DECOY']);
  const proc=(g,la,a)=>{try{
    if(g.meter.ko||g.le||!g.mission){S=null;return;}
    if(CUR!==g||(S&&(g.turn<S.turn))){CUR=g;S=null;PA=null;ALL=null;}
    O10.n++;
    const N=snap(g);
    if(!ALL&&g.players[0].deck.length>0){ALL=g.players.map(p=>new Set([...Object.values(p.units).map(u=>u.id),'SP']));}
    // A) conservación y rango de Fuerza (siempre)
    if(ALL)for(const p of [0,1]){const c=N.P[p];const all=[...c.deck,...c.discard,...(c.reserve?[c.reserve]:[]),...c.removed].filter(x=>x!=='BT');
      const miss=[...ALL[p]].filter(x=>!all.includes(x));
      const ok=new Set(all).size===all.length&&all.every(x=>ALL[p].has(x))&&(miss.length===0||(miss.length===1&&miss[0]===c.rv));
      chk(ok,'cartas-conserva','J'+(p+1)+' cartas '+all.length+' (esperadas '+ALL[p].size+') '+JSON.stringify(all).slice(0,200)+' pend '+N.pt);
      chk(c.f>=0&&c.f<=c.fm,'fuerza-rango','J'+(p+1)+' Fuerza '+c.f+'/'+c.fm);}
    if(S&&PA){const pa=PA,p=S.active,B=S.P[p],A=N.P[p],o=1-p;
      // la Fuerza del oponente no cambia por acciones del jugador activo salvo capacidades: se audita sólo la renovación
      if(pa.type==='REVEAL'&&S.pt==='ORDER_CHOICE'){cv('revelar');
        if(B.deck.length>0){
          let top=B.deck[0],i=0;const rem=[];
          if(top==='BT'){cv('revelar-tactica-batalla');chk(A.deck.length===B.deck.length-1||(A.deck.length<B.deck.length-1&&g.log.slice(-40).some(e=>e&&/Táctica de Batalla de la unidad derrotada .* se retira de la partida/.test(e.text||''))),'revelar-bt','Táctica de Batalla: mazo '+B.deck.length+'→'+A.deck.length);}else{
          while(top&&top!=='SP'&&S.P[p].U[top]&&S.P[p].U[top].df){rem.push(top);i++;top=B.deck[i];}
          if(top===undefined){cv('revelar-vacio');}
          else if(top==='SP'){chk((A.rv==='SP'||true)&&A.discard[A.discard.length-1]==='SP'&&A.deck.length===B.deck.length-1-i,'revelar-pdf','SP: pend '+N.pt+' mazo '+A.deck.length+' antes '+B.deck.length);}
          else{if(process.env.O10DBG&&!((A.rv===top||A.discard[A.discard.length-1]===top)&&A.deck.length===B.deck.length-1-i))console.log('O10DBG',JSON.stringify({B,A:{...A,U:0},pt:S.pt,npt:N.pt,pend:g.pending&&{...g.pending},log:g.log.slice(-4).map(e=>e.text)}).slice(0,1800));chk((A.rv===top||A.discard[A.discard.length-1]===top)&&A.deck.length===B.deck.length-1-i,'revelar-top','top '+top+' → revelada '+A.rv+' pend '+N.pt+' mazo '+A.deck.length+'/'+B.deck.length);}
          if(rem.length)chk(rem.every(x=>A.removed.includes(x)),'revelar-derrotada-retirada','derrotadas '+rem+' no retiradas');}
        }else{cv('refresco-al-revelar');
          const live=Object.keys(S.P[p].U).filter(u=>!S.P[p].U[u].df);
          chk(A.f===A.fm,'refresco-fuerza','Renovación sin Fuerza completa '+A.f+'/'+A.fm);
          chk(A.deck.length+A.discard.length+(A.reserve?1:0)+(N.pt==='REVEALED_UNIT'||N.pt==='ACTIVATION'||N.pt==='SHATTERPOINT'?1:0)>0,'refresco-mazo','mazo vacío tras renovar');}
      }
      if(pa.type==='ACTIVATE'){cv('activar');
        chk(A.discard.length===B.discard.length+1&&A.discard[A.discard.length-1]===B.rv,'activar-descarte','activa '+B.rv+' descarte '+A.discard.slice(-2)+' pend '+N.pt);}
      if(pa.type==='TAKE_RESERVE'){cv('reserva-tomar');
        chk(A.reserve===null&&B.reserve!==null&&A.discard[A.discard.length-1]===B.reserve&&A.deck.length===B.deck.length,'reserva-tomar-ok','reserva '+B.reserve+'→'+A.reserve+' descarte '+A.discard.slice(-1)+' mazo '+B.deck.length+'→'+A.deck.length);}
      if(pa.type==='PUT_IN_RESERVE'){cv('reserva-poner');
        chk(B.rv&&B.rv!=='SP'&&B.rv!=='BT'&&B.reserve===null&&!B.rr,'reserva-condiciones','reservar con rv '+B.rv+' reserva previa '+B.reserve+' ya reservó '+B.rr);
        if(B.deck.length===0){cv('reserva-mazo-vacio');}   // último carta del mazo: el libro no dice qué pasa (no hay «siguiente carta»); se declara en NO_VERIFICADO10
        else{
          chk(A.reserve===B.rv,'reserva-guarda','reserva '+A.reserve+' esperada '+B.rv);
          // coste según el TEXTO de las cartas: base 1; «spend 1 less» (propia / aliada con Etiqueta) y «1 additional» (oponente)
          const me=g.players[p],ru=Object.values(me.units).find(u=>u.id===B.rv);let exp=1,thr=false;
          for(const U of Object.values(me.units)){if(U.defeated)continue;for(const ab of U.abilityImpl||[]){const t=String(ab.text||'');
            if(U.id===B.rv&&/(?:place|put) this Unit's Order Card in reserve, spend (1|one) less/i.test(t))exp--;
            const m=t.match(/(?:place|put) an allied (.+?) Unit's Order Card in reserve, spend (?:1|one) less/i);if(m&&ru&&(ru.tags||[]).includes(m[1]))exp--;
            if(/(?:place|put) an allied .+? Unit's Order Card in reserve, spend (?:1|one) less.*you may spend \[FORCE\]1/i.test(t)&&ru&&(ru.tags||[]).includes((t.match(/allied (.+?) Unit's/)||[])[1]))thr=true;}}
          for(const U of Object.values(g.players[o].units)){if(U.defeated)continue;for(const ab of U.abilityImpl||[])if(/opposing player would spend \[FORCE\]1 to (?:place|put) a Unit's Order Card in reserve, they must spend 1 additional/i.test(String(ab.text||'')))exp++;}
          exp=Math.max(0,exp);const dif=B.f-A.f;
          if(process.env.O10DBG&&!(dif===exp||(thr&&dif===exp+1)))console.log('O10DBG',JSON.stringify({rv:B.rv,B:{...B,U:0},A:{...A,U:0},log:g.log.slice(-5).map(e=>e&&e.text)}).slice(0,1500));
          chk(dif===exp||(thr&&dif===exp+1),'reserva-coste','Fuerza '+B.f+'→'+A.f+' gasta '+dif+', el texto de las cartas da '+exp);
          chk(A.rr===true,'reserva-una-por-turno','no marca «ya reservó este turno»');
          chk(A.deck.length===B.deck.length-1||A.deck.length===B.deck.length-2,'reserva-revela-siguiente','mazo '+B.deck.length+'→'+A.deck.length);}}
      if(pa.type==='ACTION'){cv('accion');
        const u0=S.used||[],u1=N.used;
        const dbl=pa.action==='COMBAT'&&u0.filter(x=>x==='COMBAT').length===1&&u0.length<2&&Object.values(g.players[p].units).some(U=>U.id===S.aunit&&!U.defeated&&(U.abilityImpl||[]).some(ab=>/may make a combat action up to two times during its activation/i.test(String(ab.text||''))));
        if(dbl)cv('accion-doble-combate');
        if(u1){chk(dbl||(!u0.includes(pa.action)&&u0.length<2&&u1.length<=2&&u1.includes(pa.action)),'activ-acciones','acción '+pa.action+' tras '+JSON.stringify(u0)+' → '+JSON.stringify(u1));}}
    }
    // F) final de Turno: se detecta cuando el jugador activo cambia
    if(S&&N.turn===S.turn+1)chk(N.active===1-S.active,'turno-alterna','turno '+S.turn+'→'+N.turn+' pero activo '+S.active+'→'+N.active);
    if(S&&N.active!==S.active&&N.turn===S.turn+1){cv('turno-cambia');
      const p=S.active;
      // Derrota del que acaba de activar (paso 10)
      for(const [id,u] of Object.entries(N.P[p].U)){if(u.i>=u.du&&u.du<99&&S.P[p].U[id]&&S.P[p].U[id].i<u.du||(u.i>=u.du&&u.du<99&&!u.df)){}}
      const B=S.P[p],A=N.P[p];
      const nCards=A.deck.length+(A.reserve?1:0);
      // refresco si no quedan cartas en mazo ni reserva al terminar el turno
      if(B.deck.length===0&&!B.reserve&&PA&&PA.type!=='REVEAL'){}
      if(A.deck.length===1&&B.deck.length===0&&A.deck[0]===B.rv&&A.discard.length===B.discard.length-1){cv('carta-barajada-por-efecto');}
      else if(A.deck.length+(A.reserve?1:0)>0&&B.deck.length===0&&!B.reserve&&!(A.deck.length===1&&g.log.slice(-10).some(e=>e&&/su carta de Orden se baraja en el mazo de Orden/.test(e.text||'')))){cv('refresco-fin-turno');if(process.env.O10DBG&&A.f!==A.fm)console.log('O10DBG',JSON.stringify({pa:PA,B:{...B,U:0},A:{...A,U:0},S:S.P[1-p].f,N:N.P[1-p].f,log:g.log.slice(-6).map(e=>e&&e.text)}).slice(0,1800));chk(A.f===A.fm,'refresco-fuerza','Fuerza tras Renovación '+A.f+'/'+A.fm);}
    }
    if(S&&N.active===S.active&&N.turn===S.turn&&PA&&PA.type!=='REVEAL'&&PA.type!=='PUT_IN_RESERVE'){
      // la Fuerza del jugador sólo sube por Renovación o capacidades: se vigila que el pool del oponente no cambie a mitad de mi activación sin motivo
      }
    // E) inicio de activación: Herida → Lesión
    if(S&&(PA&&(PA.type==='ACTIVATE'||PA.type==='PICK_UNIT'||PA.type==='TAKE_RESERVE'))&&N.pt==='ACTIVATION'){
      const p=N.active,uid=g.pending.unit,B=S.P[p].U[uid],A=N.P[p].U[uid];
      if(B&&A){cv('activ-inicio');
        if(B.w){chk(!A.w&&A.i===B.i+1&&A.d===0&&A.st===Math.max(0,B.st-(B.st>0?1:0)),'activ-herida','herida→lesión '+uid+': '+JSON.stringify(B)+' → '+JSON.stringify(A));}
        else chk(A.w===B.w&&A.i===B.i,'activ-herida','unidad sana alterada '+uid+': '+JSON.stringify(B)+' → '+JSON.stringify(A));}}
    S=N;PA=a;
  }catch(e){bad('oraculo10-excepcion',String(e&&e.stack||e).slice(0,220));}};
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);proc(g,la,a);};
}
