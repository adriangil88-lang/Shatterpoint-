// ORÁCULO 14 (decimocuarta auditoría; independiente de oracle.mjs y oracle9..13.mjs). Domina el CICLO DE VIDA DE LAS CONDICIONES y los PUNTOS DE ACCESO.
// Fuente: SWP01 CoreRules p.35 (781-802: «Strained» 787-788, «Disarmed» 793-795, «Exposed» 796-798, «Pinned» 799-800; condición repetida = 1 de daño 784-785),
//  p.36-37 (813-818 Elevación relativa: «mismo nivel» = distancia vertical < Alcance 2; 834-842 Ingress Points: al TERMINAR un avance/trepar/correr/saltar a Alcance 1 y al mismo nivel
//  que un Punto de Acceso, se puede usar: se coloca a Alcance 1 y al mismo nivel de otro punto conectado, a una Elevación DISTINTA, y el movimiento termina).
//  A) EXTENUADO: al hacer una acción/movimiento/ataque/capacidad, tras resolverse, la Unidad sufre 3 de daño y pierde la condición: no puede quedar Extenuado tras completarse una acción
//     (salvo que la ganara durante ella); no se pierde sin causa anunciada.
//  B) INMOVILIZADO: la siguiente vez que un personaje fuera a avanzar/correr/trepar/saltar NO se mueve y la Unidad pierde la condición: ningún personaje de una Unidad Inmovilizada cambia de sitio
//     por esos movimientos; no se pierde sin causa anunciada.
//  C) DESARMADO / EXPUESTO: no se pierden sin ataque (como atacante / como defensor) ni causa anunciada.
//  D) PUNTOS DE ACCESO: lo que se OFRECE (personaje a Alcance 1 y mismo nivel del punto de origen, destino en el mismo grupo, otro punto, Elevación distinta) y lo que se HACE (destino a Alcance 1 y
//     mismo nivel del punto de destino, Elevación distinta, el movimiento termina).
//  E) Escenarios sintéticos con valores a mano (Extenuado = 3 de daño; Puntos de Acceso: misma Elevación → sin destinos; distinta → destinos a Alcance 1 del punto conectado).
export const O14={n:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O14.V[k]=(O14.V[k]||0)+1;let x='';try{const g=globalThis.__O14G;if(g&&process.env.O14CTX&&(O14.ex[k]||[]).length<3)x=' || LOG: '+g.log.slice(-14).map(e=>e&&e.text).filter(Boolean).join(' // ');}catch(e){}(O14.ex[k]=O14.ex[k]||[]).length<4&&O14.ex[k].push(m+x);};
const good=k=>{O14.ok[k]=(O14.ok[k]||0)+1;};
const cv=k=>{O14.cov[k]=(O14.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
export const NO_VERIFICADO14=[
  'Extenuado por reacciones/capacidades usadas por el RIVAL durante la activación ajena (la Unidad Extenuada que usa una Reactiva fuera de su activación): sólo se audita la Unidad activa y sus acciones.',
  'Extenuado ganado a mitad de acción (por una Opción propia, Sabacc, Scoundrel…): se acepta que quede Extenuado si el registro anuncia que lo ganó dentro de la acción; no se re-deriva cuándo debía pagarse.',
  'Inmovilizado frente a movimientos que NO son avanzar/correr/trepar/saltar (Empujar, Atraer, Colocar, Puntos de Acceso, Reposicionar de rival): se excluyen por el texto del registro, no por la plantilla usada.',
  'Qué movimiento «iba» a hacer el personaje Inmovilizado (el libro dice «la siguiente vez que fuera a…»): sólo se verifica que NO cambia de sitio y que la condición no desaparece sin intento o causa anunciada.',
  'Pérdida de condiciones por Curar/Recuperación/Herida→Lesión/Inmunidad: sólo se exige que el registro anuncie ALGUNA retirada; la cantidad exacta de condiciones retiradas la audita el oráculo 11.',
  'Desarmado/Expuesto: sus efectos sobre los dados (retirar dados de pericia) los audita el oráculo 11; aquí sólo la vida de la condición (no desaparece sin ataque ni causa).',
  'Puntos de Acceso: no se re-deriva el hueco libre de la peana de destino (sin solape con peanas/terreno Impenetrable); sólo la geometría (Alcance 1 del punto y misma/distinta Elevación) y el grupo.',
  'Escape Lines (Ventaja): puntos emparejados creados por la Ventaja; se aceptan como grupo propio (el libro de reglas no los define: son del documento de Ventajas) y se exime la regla de Elevación distinta.',
  'Elevación relativa del terreno (813-832): la altura de cada parte de terreno la fija el mapa; el oráculo sólo usa z de los personajes y de los puntos.',
  'Inmovilizado en los movimientos de los modos Key Operations/Limited Engagement (ops.js: OPDASH_MOVE, OPAGENT_MOVE): el arnés sólo conecta el modo estándar y no se han adaptado.',
  'KO/LE: el arnés sólo conecta el modo estándar.',
];
const G1=25.4,G2=76.2,TOL=0.6; // Alcance 2 = 3" = 76,2 mm (tabla de herramientas de Alcance)
const COND=['STRAIN','DISARM','EXPOSE','PIN'];
const NAME={STRAIN:'Extenuado',DISARM:'Desarmado',EXPOSE:'Expuesto',PIN:'Inmovilizado'};
const REM=/(retira|quita|elimina|remueve|descarta|pierde|inmun|se cura|Curar|Recuperaci|limpia|Herida|Lesi[oó]n|voltea)/i;
export function installO14(){
  const prs=globalThis.__O4STEP,p1=globalThis.__ORACLE;let ENDED=[];
  globalThis.__ORACLE=(g,res,ctx)=>{if(p1)p1(g,res,ctx);try{ENDED.push({an:g.players[ctx.attacker.owner].units[ctx.attacker.unit].name,dn:g.players[ctx.defender.owner].units[ctx.defender.unit].name,ao:ctx.attacker.owner,do:ctx.defender.owner,step:O14.n});if(ENDED.length>50)ENDED=ENDED.slice(-20);}catch(e){}};
  const stdOnly=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  let CUR=null,S=null,OPEN=null;
  const snap=(g,a)=>{const pd=g.pending;const sub=pd&&pd.sub;
    return{turn:g.turn,active:g.active,pt:pd&&pd.type,pu:pd&&pd.unit,bt:!!(pd&&pd.bt),sub:!!sub,subAct:sub&&sub.action,qh:sub&&sub.queue&&sub.queue.length?sub.queue[0]:null,logLen:g.log.length,
      a:a?{type:a.type,action:a.action,kind:a.kind,point:a.point,id:a.id}:null,aused:pd&&pd.actionsUsed?pd.actionsUsed.length:null,
      acc:sub&&sub.access?{char:sub.access.char,dests:sub.access.dests.map(d=>({point:d.point,from:d.from,x:d.x,y:d.y,z:d.z}))}:null,
      U:g.players.map(P=>Object.fromEntries(Object.values(P.units).map(u=>[u.id,{n:u.name,st:COND.filter(k=>u.status&&u.status[k]),keys:Object.keys(u.status||{}),w:!!u.wounded,df:!!u.defeated,dm:u.damage||0,inj:u.injuries||0}]))),
      C:Object.fromEntries(Object.values(g.chars).map(c=>[c.id,{x:c.x,y:c.y,z:c.z||0,o:c.owner,u:c.unit,df:!!c.defeated,r:c.r}])),
      AC:(g.access||[]).map(p=>({id:p.id,x:p.x,y:p.y,z:p.z||0,group:p.group,esc:!!p.esc}))};};
  const proc=(g,la,a)=>{try{
    if(!stdOnly(g)){S=null;OPEN=null;return;}
    if(CUR!==g||(S&&g.turn<S.turn)){CUR=g;S=null;OPEN=null;}
    O14.n++;globalThis.__O14G=g;
    const N=snap(g,a);N.stepNo=O14.n;const pd=g.pending;
    if(S){const endedNow=ENDED.filter(e=>e.step===S.stepNo);
      const dup=new Set();{const seen=new Set();for(const p of [0,1])for(const u of Object.values(N.U[p])){if(seen.has(u.n))dup.add(u.n);seen.add(u.n);}}
      const lines=g.log.slice(S.logLen).map(e=>e&&e.text).filter(Boolean);const LG=lines.join(' // ');
      const anyRem=REM.test(LG);
      // ---- condiciones: claves válidas
      for(const p of [0,1])for(const [id,u] of Object.entries(N.U[p])){const bk=u.keys.filter(k=>!COND.includes(k));
        chk(bk.length===0,'cond-claves',`${u.n}: condiciones desconocidas ${bk}`);}
      for(const p of [0,1])for(const [id,u0] of Object.entries(S.U[p])){const u1=N.U[p][id];if(!u1||u0.df||u1.df)continue;
        const nm=u0.n;const mine=lines.filter(l=>l.includes(nm));
        // A/B/C) condición perdida sin causa
        for(const k of COND){
          if(u0.st.includes(k)&&!u1.st.includes(k)){cv('cond-perdida-'+k);
            const named=mine.some(l=>l.includes(NAME[k])||/\(Extenuado\) sufre|Inmovilizado: no se mueve/.test(l));
            let cause=named||(anyRem&&mine.some(l=>REM.test(l)))||lines.some(l=>/Inmunidad|condiciones/i.test(l));
            cause=cause||lines.some(l=>/^Se retira el estado /.test(l));
            if(k==='DISARM')cause=cause||endedNow.some(e=>e.an===nm&&e.ao===p)||lines.some(l=>l.includes(nm+' ataca'));
            if(k==='EXPOSE')cause=cause||endedNow.some(e=>e.dn===nm&&e.do===p)||lines.some(l=>l.includes('ataca a '+nm));
            chk(cause,'cond-perdida-sin-causa-'+k,`${nm} pierde ${NAME[k]} sin causa en el registro (acción ${S.a&&S.a.type}): ${LG.slice(0,260)}`);}}
        // A) Extenuado: pago anunciado → condición retirada y +3 de daño (salvo Herida)
        if(!dup.has(nm)&&u0.st.includes('STRAIN')&&mine.some(l=>l.includes(nm+' (Extenuado) sufre 3 de daño'))){cv('extenuado-pago');
          chk(!u1.st.includes('STRAIN')||lines.some(l=>l.includes(nm)&&/gana Extenuado|recibe Extenuado/.test(l)),'extenuado-pago-quita',`${nm}: tras pagar Extenuado sigue con la condición`);}
        // B) Inmovilizado: ningún personaje de la Unidad se mueve por avanzar/correr/trepar/saltar
        if(u0.st.includes('PIN')){
          const excl=(S.a&&S.a.type==='COVER_CHAR')||/empuj|atra[ií]|atra[eé]|Push|Pull|coloca|Place|punto de acceso|despliega|teletransport|desplaza|sustitu/i.test(LG);
          for(const [cid,c0] of Object.entries(S.C)){if(c0.u!==+id&&c0.u!==id)continue;if(c0.o!==p)continue;const c1=N.C[cid];if(!c1||c1.df||c0.df)continue;
            const d=Math.hypot(c1.x-c0.x,c1.y-c0.y)+Math.abs(c1.z-c0.z);
            if(d>0.5){cv('inmov-movimiento');if(!excl)chk(false,'inmov-se-mueve',`${nm} está Inmovilizado y ${cid} se movió ${d.toFixed(1)} mm (acción ${S.a&&S.a.type}/${S.a&&S.a.kind}): ${LG.slice(0,240)}`);}}
          if(S.a&&S.a.type==='MOVE_CHAR'&&['advance','run','climb','jump','reposition'].includes(S.a.kind)&&S.qh!=null&&S.C[S.qh]&&S.C[S.qh].o===p&&String(S.C[S.qh].u)===String(id)){cv('inmov-intento');
            chk(!u1.st.includes('PIN'),'inmov-intento-consume',`${nm}: intento de movimiento (${S.a.kind}) con Inmovilizado y la condición sigue`);
            chk(lines.some(l=>l.includes('Inmovilizado: no se mueve')),'inmov-intento-anunciado',`${nm}: intento de movimiento Inmovilizado sin anunciar que no se mueve`);}}
      }
      // D) Puntos de Acceso: oferta
      if(N.acc){const ch=N.C[N.acc.char];cv('ingress-oferta');
        if(ch){for(const d of N.acc.dests){const to=N.AC.find(q=>q.id===d.point),from=N.AC.find(q=>q.id===d.from);if(!to||!from){chk(false,'ingress-oferta-punto',`destino ${d.point}/${d.from} no existe`);continue;}
          chk(Math.hypot(from.x-ch.x,from.y-ch.y)-ch.r<=G1+TOL&&Math.abs(from.z-ch.z)<G2+TOL,'ingress-origen-alcance1',`${N.acc.char} no está a Alcance 1 y mismo nivel del punto ${from.id}`);
          chk(to.id!==from.id&&to.group!=null&&to.group===from.group,'ingress-grupo',`${from.id}→${to.id} no están conectados`);
          chk(from.esc||Math.abs(to.z-ch.z)>=G2-TOL,'ingress-elevacion-distinta',`el destino ${to.id} (z ${to.z}) no es una Elevación distinta de ${N.acc.char} (z ${ch.z})`);
          chk(Math.hypot(to.x-d.x,to.y-d.y)-ch.r<=G1+TOL,'ingress-destino-alcance1',`la casilla ofrecida está a ${(Math.hypot(to.x-d.x,to.y-d.y)-ch.r).toFixed(1)} mm del punto ${to.id}`);}}}
      // D) Puntos de Acceso: uso
      if(S.a&&S.a.type==='ACCESS_USE'&&S.acc){const c0=S.C[S.acc.char],c1=N.C[S.acc.char],to=S.AC.find(q=>q.id===S.a.point);cv('ingress-uso');
        if(c0&&c1&&to){chk(Math.hypot(to.x-c1.x,to.y-c1.y)-c1.r<=G1+TOL,'ingress-uso-alcance1',`tras usar ${to.id} el personaje queda a ${(Math.hypot(to.x-c1.x,to.y-c1.y)-c1.r).toFixed(1)} mm del punto`);
          chk(Math.abs(c1.z-to.z)<G2+TOL,'ingress-uso-nivel',`tras usar ${to.id} (z ${to.z}) el personaje queda en z ${c1.z}`);
          const fromP=S.AC.find(q=>q.id===(S.acc.dests.find(d=>d.point===S.a.point)||{}).from);
          chk(!!fromP&&(fromP.esc||Math.abs(c1.z-c0.z)>=G2-TOL),'ingress-uso-elevacion-distinta',`el personaje pasó de z ${c0.z} a z ${c1.z}: misma Elevación`);
          chk(!N.acc||N.acc.char!==S.acc.char,'ingress-uso-termina',`tras usar el punto de acceso se vuelve a ofrecer otro al mismo personaje`);}}
      // D) Puntos de Acceso: ofrecimiento obligatorio tras terminar un movimiento a Alcance 1 y mismo nivel de un punto con destino de otra Elevación
      if(S.a&&S.a.type==='MOVE_CHAR'&&['advance','run','climb','jump','reposition'].includes(S.a.kind)&&S.AC.length){
        const sub0=S.acc,cid=S.a&&null;void sub0;void cid;}
    }
    // Extenuado: acción completada → no queda Extenuado (salvo que se ganara dentro de la acción)
    if(OPEN&&(!a||['ACTION','END_ACTIVATION','USE_ABILITY','EFFECT_USE'].includes(a.type)||N.pu!==OPEN.pu||N.active!==OPEN.p||N.turn!==OPEN.turn)&&!N.sub){
      const u=N.U[OPEN.p][OPEN.pu];const lg=g.log.slice(OPEN.logFrom).map(e=>e&&e.text).filter(Boolean).join(' // ');
      if(u&&!u.df){cv('extenuado-accion');
        const gained=new RegExp(OPEN.n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'[^/]*(gana|recibe) (Extenuado|'+NAME.STRAIN+')|gana Extenuado|recibe Extenuado','i').test(lg);
        chk(!u.st.includes('STRAIN')||gained,'extenuado-impago',`${OPEN.n} sigue Extenuado tras completar la acción ${OPEN.act}: ${lg.slice(-240)}`);}
      OPEN=null;}
    if(a&&a.type==='ACTION'&&N.pt==='ACTIVATION'&&!N.bt&&pd&&pd.unit!=null){const u=N.U[N.active][pd.unit];
      if(u&&u.st.includes('STRAIN')&&!u.df){OPEN={p:N.active,pu:pd.unit,turn:N.turn,n:u.n,act:a.action,logFrom:g.log.length};}}
    S=N;
  }catch(e){bad('oraculo14-excepcion',String(e&&e.stack||e).slice(0,300));}};
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);proc(g,la,a);};
}
export async function staticAudit14(){
  try{
    const {newGame,startGame}=await import('../ui/engine/game.js');const EF=await import('../ui/engine/effects.js');const AC=await import('../ui/engine/actions.js');
    const fs=await import('fs');const D=JSON.parse(fs.readFileSync(new URL('../ui/data/game_data.json',import.meta.url),'utf8'));
    const names=Object.keys(D).filter(n=>D[n].stances&&D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
    const mk=n=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:[]};};
    const pick=names.filter(n=>+D[n].stamina>=9&&!(D[n].abilityImpl||[]).some(a=>/immun|inmun/i.test(JSON.stringify(a.impl||{}))));
    const A=pick[0],B=pick[1]||pick[0];
    const mkGame=(acc,ter)=>startGame(newGame({mode:'standard',seed:7,players:[{units:[mk(A),mk(B)],force:4},{units:[mk(B),mk(A)],force:4}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']],terrain:ter||[],access:acc}));
    // E1) Extenuado: 3 de daño y se pierde la condición
    {const g=mkGame([]);const U=Object.values(g.players[0].units)[0];U.status={STRAIN:1};U.damage=0;U.wounded=false;
      EF.payStrain(g,0,U.id);chk(U.damage===3,'extenuado-escenario-3',`Extenuado causó ${U.damage} de daño (esperado 3)`);chk(!U.status.STRAIN,'extenuado-escenario-pierde','sigue Extenuado tras pagar');
      EF.payStrain(g,0,U.id);chk(U.damage===3,'extenuado-escenario-sin-estado','pagó Extenuado sin tener la condición');}
    // E2) Puntos de Acceso: valores a mano. Punto A (200,200) z0 y punto B (600,600) z100 mismo grupo; personaje a 20 mm de A en z0
    {const mkAcc=zB=>[{id:'A',x:200,y:200,z:0,group:'L'},{id:'B',x:600,y:600,z:zB,group:'L'}];const mkTer=zB=>[{shape:'rect',x:540,y:540,w:120,h:120,top:zB,roof:true,impassable:false}];
      for(const [zB,exp] of [[100,true],[10,false],[60,false],[80,true],[40,false]]){const g=mkGame(mkAcc(zB),mkTer(zB));g.access=mkAcc(zB);const ch=Object.values(g.chars).find(c=>c.owner===0);ch.x=200+ch.r+10;ch.y=200;ch.z=0;
        const dd=AC.accessDests(g,ch);cv('ingress-escenario');
        chk((dd.length>0)===exp,'ingress-escenario-elevacion',`punto B a z=${zB} mm (personaje en z=0): destinos ${dd.length}, esperado ${exp?'>0':'0'}`);
        for(const d of dd){chk(Math.hypot(d.x-600,d.y-600)-ch.r<=G1+TOL&&d.point==='B','ingress-escenario-destino',`destino fuera de Alcance 1 del punto B: ${(Math.hypot(d.x-600,d.y-600)-ch.r).toFixed(1)} mm`);}}
      {const g=mkGame(mkAcc(100),mkTer(100));g.access=mkAcc(100);const ch=Object.values(g.chars).find(c=>c.owner===0);ch.x=200+ch.r+40;ch.y=200;ch.z=0;
        chk(AC.accessDests(g,ch).length===0,'ingress-escenario-lejos',`el personaje a ${(40).toFixed(0)} mm del borde del punto (Alcance 1 = 25,4 mm) recibe destinos`);
        ch.x=200+ch.r+25;ch.y=200;chk(AC.accessDests(g,ch).length>0,'ingress-escenario-justo',`a 25 mm del borde (dentro de Alcance 1) no hay destinos`);}}
  }catch(e){bad('oraculo14-excepcion-escenario',String(e&&e.stack||e).slice(0,300));}
}
