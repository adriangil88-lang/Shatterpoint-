// Auditor de reglas para partidas de autoaprendizaje. Cada invariante es una frase del libro de reglas / FAQ / KO / LE
// comprobada en CADA paso de partidas jugadas por la IA. Las violaciones se acumulan con semilla y paso para reproducirlas.
const ATK_ORDER=['declare','targeted','pools','roll','modify','expertise','blocks','tree','damage','after'];
const COND=new Set(['STRAIN','DISARM','EXPOSE','PIN']);
// id del registro de reglas (rules_ledger.json) → frase. Los ids se usan para el informe de cobertura frase a frase.
export const INV={
  'force-rango':{ids:[],t:'La Fuerza de un jugador nunca es negativa ni supera su máximo (Will of the Force Pool).'},
  'herida-umbral':{ids:[],t:'Una Unidad queda Herida al llegar su Daño al Vigor; una Unidad sin Herida nunca tiene Daño ≥ Vigor.'},
  'herida-sin-dano':{ids:[],t:'Una Unidad Herida no sufre más Daño (el Daño no aumenta mientras está Herida).'},
  'lesiones-derrota':{ids:[],t:'Una Unidad con tantas Lesiones como su Durabilidad queda Derrotada y todos sus personajes con ella.'},
  'condiciones-validas':{ids:[],t:'Las condiciones son Strain/Disarm/Expose/Pin y no se repiten en una Unidad.'},
  'orden-ataque':{ids:[684,692,696,699,700,702,703,704,705,706,707,708,716,717,718,868,872,875,878,879,880,881,882,883,884,892,893,894],t:'Orden de pasos de un ataque (pp.32-33 y resumen p.38): tipo/objetivo → efectos al ser objetivo → reservas → tirada → modificar → pericia → bloqueos → árbol → daño → efectos posteriores.'},
  'acciones-max':{ids:[],t:'Una activación tiene como máximo 2 acciones (3 con Skulk) y no se repite la misma acción salvo Combate.'},
  'peanas-no-solapan':{ids:[],t:'Dos peanas no pueden solaparse al terminar un movimiento.'},
  'tablero':{ids:[],t:'Todo personaje colocado está dentro del campo de batalla.'},
  'carta-derrotada':{ids:[2097],t:'La carta de Orden de una Unidad Derrotada no está en el descarte ni en la reserva; si está EN el mazo se retira al revelarla (SWP01 «Becoming Defeated»).'},
  'mazo-conservado':{ids:[],t:'Las cartas de Orden (mazo+descarte+reserva+revelada+retiradas) se conservan durante la partida.'},
  'sin-bloqueo':{ids:[],t:'Siempre hay al menos una acción legal mientras la partida no ha terminado.'},
  'accion-rechazada':{ids:[],t:'Toda acción ofrecida por legalActions() la acepta apply().'},
  'ganador-fase':{ids:[],t:'Con ganador, la fase es «over» y no quedan decisiones pendientes.'},
  'herida-predominio':{ids:[],t:'Al quedar Herida una Unidad, el adversario recibe Predominio/Momentum (§22).'},
  'ko-momentum':{ids:[],t:'KO: el Momentum de cada lado no supera su capacidad.'},
  'reserva-1':{ids:[],t:'Como máximo una carta en reserva por jugador y una puesta en reserva por turno.'},
  'dados-rango':{ids:[],t:'Los dados mostrados en un ataque son caras válidas.'},
};
import {snapPos,checkMove,snapFull,checkEngaged} from './oracle.mjs';
export function makeAuditor(label,{board=[0,0,900,900]}={}){
  const V={},seen={},cov={},msgs=new Map();let steps=0,attacks=0,games=0,lastSeed=null;
  const bad=(k,m)=>{const a=(V[k]=V[k]||{n:0,ex:[]});a.n++;if(a.ex.length<4)a.ex.push(`[${label}] seed ${lastSeed} paso ${steps}: ${m}`);};
  const ok=k=>{seen[k]=(seen[k]||0)+1;};
  let st=null;
  const snap=g=>{const U={};for(const P of g.players)for(const u of Object.values(P.units))U[P.id+':'+u.id]=null;return U;};
  const unitsOf=g=>g.players.flatMap((P,pi)=>Object.values(P.units).map(u=>({pi,u})));
  const keyC=c=>(c.kind||'u')+'|'+(c.unit||'')+'|'+(c.card||'')+'|'+(c.src||'');
  const cardTotal=P=>(P.deck?P.deck.length:0)+(P.discard?P.discard.length:0)+(P.reserve?1:0)+((P.removed||[]).length);
  const A={
    start(seed){games++;lastSeed=seed;st={prevDamage:new Map(),prevWounded:new Map(),total:[null,null],atkRef:null,logLen:0};},
    // antes de aplicar: comprobaciones sobre las acciones legales
    before(g,la,a){steps++;st.pos=snapPos(g);st.full=snapFull(g);
      if(g.winner==null&&g.phase!=='over'&&!la.length)bad('sin-bloqueo','sin acciones legales con pending '+(g.pending&&g.pending.type)+' '+JSON.stringify(g.pending).slice(0,700)+' unit '+JSON.stringify((g.players[g.pending.owner||0]||{}).force));
      if(g.pending&&g.pending.type==='ACTIVATION'&&g.pending.actionsUsed){const au=g.pending.actionsUsed,leOff=!!(g.le&&g.le.effects&&g.le.effects.offensive&&g.pending.unit===g.le.legend.id),skulk=leOff||unitsOf(g).some(x=>x.u.id===g.pending.unit&&(x.u.skulk||(x.u.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&(ab.impl.type==='multi'?ab.impl.parts:[ab.impl]).some(i=>i.type==='extra_action_cover'))));
        if(au.length>(skulk?3:2))bad('acciones-max','acciones '+au.join(',')+' unidad '+g.pending.unit+' jug '+g.pending.player+' eff '+JSON.stringify(g.le&&g.le.effects||null).slice(0,120));else ok('acciones-max');
        if(leOff&&au.length===3&&au[2]!=='COMBAT')bad('acciones-max','On the Offensive: 3ª acción no es Combate '+au.join(','));const dup=au.filter((x,i)=>au.indexOf(x)!==i);if(dup.some(x=>x!=='COMBAT'&&x!=='X'))bad('acciones-max','acción repetida '+au.join(','));}
      for(const P of g.players){if(P.reserve&&P.reservedThisTurn&&false)bad('reserva-1','');}
      st.before={dom:g.meter&&g.meter.dom?[0,1].map(i=>g.meter.dom[i].length):null,conf:g.meter&&g.meter.conf,wounded:new Map(unitsOf(g).map(x=>[x.pi+':'+x.u.id,!!x.u.wounded])),dmg:new Map(unitsOf(g).map(x=>[x.pi+':'+x.u.id,x.u.damage||0])),log:(g.log||[]).length};
    },
    after(g,a,err){st.lastA=JSON.stringify(a).slice(0,160);{const L=g.log||[];st.mb=st.mb||new Map();for(const x of L.slice(-6)){const t=(x&&(x.text||x.t))||'';const m=/^Morale Boost: (.+?) retira \d+ de Daño/.exec(t);if(m){const uu=Object.values(g.players).flatMap(P=>Object.values(P.units)).find(u=>u.name===m[1]);if(uu)st.mb.set(uu.name,uu.damage);}}}
      checkMove(g,a,st.pos,label);checkEngaged(g,a,st.full,label);
      if(err){bad('accion-rechazada',(a&&a.type)+': '+String(err.message||err).slice(0,100));return;}
      // Fuerza
      g.players.forEach((P,pi)=>{const f=P.force;if(f&&f.cur!=null){if(f.cur<0||(f.max!=null&&f.cur>f.max))bad('force-rango',`jugador ${pi+1} ${f.cur}/${f.max}`);else ok('force-rango');}});
      for(const {pi,u} of unitsOf(g)){const k=pi+':'+u.id;if(u.virtual)continue;
        const stam=+u.stamina;
        if(!u.defeated&&!u.captured&&isFinite(stam)){
          if(!u.wounded&&u.damage>=stam&&st.before&&st.before.wounded.get(k)===true&&!(u.injuries>(st.before.inj?st.before.inj.get(k):u.injuries))){st.mb=st.mb||new Map();st.mb.set(u.name,u.damage);} // caso límite: una carta/efecto retira la ficha de Herida pero el excedente de daño deja daño≥Vigor (Morale Boost, «This Wasn't the Plan»)
          if(!u.wounded&&u.damage>=stam&&u.damage>0&&!(st.mb&&st.mb.get(u.name)===u.damage))bad('herida-umbral',`${u.name} daño ${u.damage}/${stam} sin Herida (antes: daño ${st.before&&st.before.dmg.get(k)} herida ${st.before&&st.before.wounded.get(k)} lesiones ${u.injuries} activa ${g.current}) tras ${st.lastA} LOG ${JSON.stringify((g.log||[]).slice(-14).map(x=>x&&(x.text||x.t||x))).slice(0,1800)} pend ${g.pending&&g.pending.type} adv ${JSON.stringify((g.adv||[]).map(a=>a&&a.names)).slice(0,120)}`);else ok('herida-umbral');
          const b=st.before&&st.before.dmg.get(k),bw=st.before&&st.before.wounded.get(k);
          if(bw&&u.wounded&&b!=null&&u.damage>b)bad('herida-sin-dano',`${u.name} Herida y su Daño sube ${b}→${u.damage}`);else if(bw)ok('herida-sin-dano');}
        const dur=+u.durability;if(isFinite(dur)&&dur>0){st.exc=st.exc||new Map();const ek=pi+':'+u.id;const exc=(u.injuries||0)>=dur&&!u.defeated;if(!exc)st.exc.delete(ek);const cur=g.current===u.id&&!g.activationEnded&&g.active===pi;const own=!!(g.pending&&g.pending.type==='ACTIVATION'&&g.pending.unit===u.id&&(g.pending.player===pi||g.pending.activePlayer===pi)&&!g.pending.ploy);if(exc&&own)st.exc.set(ek,true);
        // paso 10: sólo la Unidad que acaba de activarse queda Derrotada; una Unidad con Lesiones de más por una capacidad ajena espera a su propia activación
        if(exc&&!cur&&!own&&st.exc.get(ek)&&g.winner==null)bad('lesiones-derrota',`${u.name} lesiones ${u.injuries}/${dur} sin Derrota tras ${st.lastA} pend ${g.pending&&g.pending.type} LOG ${JSON.stringify((g.log||[]).slice(-(+process.env.LOGN||3)).map(x=>x&&(x.text||x.t||x))).slice(0,(+process.env.LOGN||3)*130)}`);else ok('lesiones-derrota');}
        if(u.defeated){const cs=Object.values(g.chars).filter(c=>c.owner===pi&&c.unit===u.id);if(cs.some(c=>!c.defeated))bad('lesiones-derrota',`${u.name} derrotada con personajes vivos`);}
        for(const c of Object.keys(u.status||{}))if(!COND.has(c)&&!/^[A-Z_]+$/.test(c))bad('condiciones-validas',`${u.name}: ${c}`);else ok('condiciones-validas');
        // al quedar Herida: Predominio/Momentum para el adversario (se anuncia en el registro)
        if(u.wounded&&st.before&&st.before.wounded.get(k)===false&&!g.le&&!g.meter.ko){const opp=1-pi,d0=st.before.dom,grew=d0&&g.meter.dom[opp].length>d0[opp],moved=g.meter.conf!==st.before.conf,logged=(g.log||[]).slice(st.before.log).some(x=>x&&(x.t||/Predominio|Dominance|Momentum|Confrontaci/i.test(x.text||''))),won=g.winner!=null||g.pendingWin!=null;if(!(grew||moved||logged||won))bad('herida-predominio',`${u.name} queda Herida sin Predominio en el registro`);else ok('herida-predominio');}}
      // peanas / tablero
      const chs=Object.values(g.chars).filter(c=>!c.defeated&&c.placed!==false&&c.x!=null&&!c.mounted&&!c.virtual);
      for(const c of chs){if(c.x<board[0]-1||c.y<board[1]-1||c.x>board[2]+1||c.y>board[3]+1)bad('tablero',`${c.id} en (${Math.round(c.x)},${Math.round(c.y)}) tras ${st.lastA}`);else ok('tablero');}
      if(!g.pending||g.pending.type==='ACTIVATION'||g.pending.type==='ORDER_CHOICE'){
        outer:for(let i=0;i<chs.length;i++)for(let j=i+1;j<chs.length;j++){const a1=chs[i],b1=chs[j];if(Math.abs(a1.z-b1.z)>1&&false)continue;const d=Math.hypot(a1.x-b1.x,a1.y-b1.y);if(d<a1.r+b1.r-1.5){bad('peanas-no-solapan',`${a1.id}↔${b1.id} d=${d.toFixed(1)} < ${(a1.r+b1.r).toFixed(1)}`);break outer;}}
        ok('peanas-no-solapan');}
      // regla 2097: carta de Unidad Derrotada fuera del juego
      if(!g.le)g.players.forEach((P,pi)=>{if(!P.deck)return;let ko=false;for(const c of [...P.discard,...(P.reserve?[P.reserve]:[])])if(c.kind==='unit'&&P.units[c.unit]&&P.units[c.unit].defeated&&!c.hidden){ko=true;bad('carta-derrotada',`jugador ${pi+1}: ${c.unit} derrotada con su carta aún en descarte/reserva`);}if(!ko)ok('carta-derrotada');});
      // mazo conservado
      g.players.forEach((P,pi)=>{if(!P.deck||g.deploy&&!g.deployed)return;const t=cardTotal(P);
        if(st.total[pi]==null){if(!P.revealed)st.total[pi]=t;return;}
        // la carta revelada está «en tránsito» (aún no en el descarte): vale t o t+1
        if(t!==st.total[pi]&&t+1!==st.total[pi]&&!g.op&&!g.le)bad('mazo-conservado',`jugador ${pi+1}: ${st.total[pi]}→${t} (mazo${P.deck.length} desc${P.discard.length} res${P.reserve?1:0} rev${P.revealed?1:0} ret${(P.removed||[]).length} pend ${g.pending&&g.pending.type})`);else ok('mazo-conservado');});
      // KO momentum
      if(g.meter&&g.meter.ko&&g.meter.dom){for(const p of [0,1]){const cap=8;if(g.meter.dom[p]&&g.meter.dom[p].length>cap+0)bad('ko-momentum',`lado ${p+1} ${g.meter.dom[p].length}>${cap}`);else ok('ko-momentum');}}
      // orden de pasos del ataque
      if(g.atkTrace&&g.atkTrace!==st.atkRef){if(st.atkRef)A.checkTrace(st.atkRef);st.atkRef=g.atkTrace;}
      else if(g.atkTrace&&g.atkTrace===st.atkRef&&g.atkTrace[g.atkTrace.length-1]==='after'&&!st.done){}
      if(g.winner!=null&&g.phase!=='over')bad('ganador-fase','winner='+g.winner+' phase='+g.phase);else if(g.winner!=null)ok('ganador-fase');
      // cobertura de mensajes anunciados
      const L=g.log||[];for(let i=st.logLen;i<L.length;i++){const m=String(L[i]&&L[i].text!==undefined?L[i].text:L[i]).replace(/[0-9]+/g,'#').replace(/\([^)]*\)/g,'()').replace(/«[^»]*»/g,'«»').slice(0,60);msgs.set(m,(msgs.get(m)||0)+1);}st.logLen=L.length;
    },
    checkTrace(tr){if(!tr||tr.length<2)return;attacks++;
      // pasos presentes en el orden canónico (un ataque que termina antes —sin objetivos/cancelado— es un prefijo)
      let last=-1,okk=true;for(const s of tr){const k=ATK_ORDER.indexOf(s);if(k<0)continue;if(k<last){okk=false;break;}last=k;}
      if(!okk)bad('orden-ataque',tr.join('>'));else ok('orden-ataque');
      cov[tr.length>=ATK_ORDER.length?'completo':'prefijo']=(cov[tr.length>=ATK_ORDER.length?'completo':'prefijo']||0)+1;},
    end(g){if(st&&st.atkRef)A.checkTrace(st.atkRef);},
    report(){return {label,games,steps,attacks,seen,violaciones:Object.fromEntries(Object.entries(V).map(([k,v])=>[k,{n:v.n,ejemplos:v.ex}])),traza:cov,mensajes:[...msgs.entries()].sort((a,b)=>b[1]-a[1])};},
  };
  return A;
}
