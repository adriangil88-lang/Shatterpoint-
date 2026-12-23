// ORÁCULO 20 (vigésima auditoría; independiente de oracle.mjs y oracle9..19.mjs). Domina el MEDIDOR DE CONFRONTACIÓN y la VICTORIA (p.19-20; reglas §2, §11, paso 9 del turno; spec 69-75).
// Fuente: medidor de 17 casillas (-8..+8; J1 lado +, J2 lado -); preparación: Confrontación en 0 y 1 Predominio de cada uno en su casilla 8; Predominio: «siguiente casilla vacía más alejada del centro de su lado»;
//  se reciben: (a) al quedar Herida una Unidad, el ADVERSARIO recibe 1; (b) tras mover la ficha al final de su turno, si sigue en la mitad del adversario, el jugador activo recibe 1; (c) salvo el primer turno,
//  si está en la casilla central, CADA jugador recibe 1. Paso 9: el jugador activo mueve la ficha 1 casilla hacia sus Predominio por cada objetivo ACTIVO que controle (se omite en el primer turno de la partida).
//  Se gana una confrontación cuando la ficha va a entrar en una casilla con Predominio propio, o cuando se va a colocar un Predominio propio en la casilla de la ficha. Gana la partida el primero con DOS confrontaciones.
//  Al ganar una confrontación (si no es la segunda): Predominio fuera, objetivos inactivos, fichas de Control fuera, medidor inicial, se roba la siguiente carta de Confrontación.
//  A) INVARIANTES tras cada paso: ficha en -8..8; Predominio de J1 en casillas 1..8 y de J2 en -8..-1 (nunca en 0), sin duplicar, contiguos desde el 8 (`medidor-*`); la ficha nunca está en una casilla con Predominio (si no, alguien habría ganado) (`medidor-ficha-sobre-predominio`).
//  B) TRANSICIONES: Predominio recibido = heridas del adversario + recepciones del fin de turno (`predominio-cuenta`); la ficha avanza tantas casillas como objetivos activos controlados (+1 con ficha prioritaria anunciada) y nada en el primer turno (`medidor-movimiento`).
//  C) VICTORIA: una confrontación sólo se reclama si el recorrido de la ficha o la casilla de Predominio lo justifica (`victoria-injustificada`); tras reclamar, medidor inicial, sin Control, objetivos de la nueva carta (`victoria-reinicio`); con 2 reclamadas gana la partida (`victoria-partida`); índice de confrontación = reclamadas (`confrontacion-indice`).
//  D) ESCENARIO: 6000 secuencias aleatorias de operaciones del medidor contra un modelo propio (`medidor-escenario-*`).
export const O20={n:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O20.V[k]=(O20.V[k]||0)+1;let x='';try{const g=globalThis.__O20G;if(g&&process.env.O20CTX&&(O20.ex[k]||[]).length<3)x=' || LOG: '+g.log.slice(-10).map(e=>e&&e.text).filter(Boolean).join(' // ');}catch(e){}
  (O20.ex[k]=O20.ex[k]||[]).length<6&&O20.ex[k].push(String(m).slice(0,900)+x);};
const good=k=>{O20.ok[k]=(O20.ok[k]||0)+1;};const cv=k=>{O20.cov[k]=(O20.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
export const NO_VERIFICADO20=[
  'Quién controla cada objetivo y cuántos están activos: se toma del estado del motor tras el paso (el control lo audita el oráculo base `oracle.mjs`); aquí sólo se audita lo que el medidor hace con ese número.',
  'Fichas de Objetivo prioritario (Prioridades cambiantes): el +1 de movimiento se acepta sólo si el motor lo anuncia («Controlas un objetivo activo con ficha de Objetivo prioritario»); qué objetivo lleva la ficha lo decide el dado de defensa y no se re-verifica.',
  'Efectos de cartas que mueven la ficha o dan Predominio fuera de las heridas y del fin de turno («Challenging the Odds», Momentum de capacidades): se exime la comprobación EXACTA del paso (queda el invariante).',
  'Regla 75 (medidor lleno, Predominio sobre la ficha: nadie gana): no se audita; el invariante `medidor-ficha-sobre-predominio` se exime con los 8 Predominios de un lado.',
  'Daño por «struggle_blast» (Cassian, 445) al reclamar la confrontación y elección de mapa de la siguiente carta (quien perdió): el oráculo 9/10 y las pruebas de flujo.',
  'Modos Key Operations y Limited Engagement (medidor de Momentum/Countdown): el arnés sólo conecta el modo estándar.',
];
// modelo propio del medidor (no usa meter.js)
const mkModel=()=>({conf:0,d:[new Set([8]),new Set([8])]}); // d[p]: distancias 1..8 al centro del lado de p
const sq=(p,k)=>p===0?k:-k;
function addDom(M,p){let k=8;while(k>=1&&M.d[p].has(k))k--;if(k<1)return null;if(sq(p,k)===M.conf)return 'win';M.d[p].add(k);return null;}
function moveConf(M,p,n){for(let i=0;i<n;i++){const nx=M.conf+(p===0?1:-1);if(Math.abs(nx)>8)break;if(M.d[p].has(p===0?nx:-nx))return 'win';M.conf=nx;}return null;}
export function installO20(){
  const prs=globalThis.__O4STEP,pa=globalThis.__O4AFT;
  globalThis.__O4AFT=(g,a)=>{if(pa)pa(g,a);try{if(g.meter&&!g.meter.ko&&!g.le&&g.mission&&g.winner!=null){const m=g.meter;chk(m.claimed[g.winner]>=2&&m.claimed[1-g.winner]<2,'victoria-partida',`partida ganada por J${g.winner+1} con reclamadas ${m.claimed}`);cv('victoria-final');}}catch(e){bad('oraculo20-excepcion',String(e).slice(0,200));}};
  const stdOnly=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  let CUR=null,P=null;
  const snap=g=>({turn:g.turn,active:g.active,conf:g.meter.conf,d:[0,1].map(p=>[...g.meter.dom[p]].map(x=>Math.abs(x)).sort((a,b)=>b-a)),claimed:[g.meter.claimed[0],g.meter.claimed[1]],winner:g.winner,logLen:g.log.length,
    W:Object.fromEntries([0,1].flatMap(p=>Object.values(g.players[p].units).map(u=>[p+':'+u.id,!!u.wounded]))),mconf:g.mission?g.mission.conf:null,
    obj:(g.objectives||[]).map(o=>({id:o.id,a:!!o.active,c:o.control==null?null:o.control}))});
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{
    if(!stdOnly(g)){P=null;return;}if(CUR!==g){CUR=g;P=null;}globalThis.__O20G=g;O20.n++;const N=snap(g);const m=g.meter;
    // A) invariantes
    chk(Math.abs(m.conf)<=8,'medidor-ficha-rango',`ficha en ${m.conf}`);
    for(const p of [0,1]){const v=[...m.dom[p]];
      chk(v.every(x=>Number.isInteger(x)&&Math.abs(x)>=1&&Math.abs(x)<=8&&(p===0?x>0:x<0)),'medidor-casillas',`Predominio de J${p+1} en ${v}`);
      chk(new Set(v).size===v.length,'medidor-duplicado',`Predominio duplicado ${v}`);
      const ds=N.d[p];chk(ds.every((x,i)=>x===8-i),'medidor-contiguo',`Predominio de J${p+1} no contiguo desde el 8: ${ds}`);
      if(g.winner==null&&ds.length<8)chk(!m.dom[p].includes(m.conf),'medidor-ficha-sobre-predominio',`la ficha (${m.conf}) está sobre un Predominio de J${p+1}`);}
    chk(m.claimed[0]<=2&&m.claimed[1]<=2&&!(m.claimed[0]===2&&m.claimed[1]===2),'victoria-cuenta',`reclamadas ${m.claimed}`);
    chk((g.winner!=null)===(m.claimed[0]>=2||m.claimed[1]>=2),'victoria-partida',`ganador ${g.winner} con reclamadas ${m.claimed}`);
    if(g.mission&&g.mission.conf!=null)chk(g.mission.conf===m.claimed[0]+m.claimed[1],'confrontacion-indice',`carta ${g.mission.conf} con reclamadas ${m.claimed}`);
    N.wacc=[0,0];if(P){N.wacc=(P.turn!==N.turn&&false)?[0,0]:[...(P.wacc||[0,0])];const nm=new Map();for(const p of [0,1])for(const u of Object.values(g.players[p].units))nm.set(p+':'+u.id,u.name);
      const cnt={};for(const e of g.log.slice(P.logLen)){const l=e&&e.text;const m=l&&/^(?:.*?:\s)?([^:]+?) queda Herida\b/.exec(l);if(m)cnt[m[1].trim()]=(cnt[m[1].trim()]||0)+1;}
      for(const k of Object.keys(N.W))if(N.W[k]&&!P.W[k]){N.wacc[+k[0]]++;const n=nm.get(k);if(cnt[n])cnt[n]--;}
      for(const [n,c] of Object.entries(cnt))if(c>0){const ks=Object.keys(N.W).filter(k=>nm.get(k)===n&&N.W[k]&&P.W[k]);if(ks.length>=1){N.wacc[+ks[0][0]]+=c;cv('herida-repetida');}else cv('herida-sin-propietario');}}
    // B) transiciones por VENTANA DE TURNO (el movimiento del medidor y el cambio de turno pueden caer en pasos distintos)
    if(!P||P.turn!==N.turn){
      if(P){const W0=P.win||P; // ventana: desde el último cambio de turno hasta ahora
        const lines=g.log.slice(W0.logLen).map(e=>e&&e.text).filter(Boolean),txt=lines.join('\n');
        const dC=[N.claimed[0]-W0.claimed[0],N.claimed[1]-W0.claimed[1]];const reclam=dC[0]+dC[1];
        const wnd=[N.wacc[0]-W0.wacc[0],N.wacc[1]-W0.wacc[1]];
        const extra=/Challenging|Momentum|ficha de Confrontación se mueve una casilla hacia/.test(txt.replace(/Controlas un objetivo activo con ficha de Objetivo prioritario[^\n]*/,'')) ;
        if(reclam>0){cv('victoria');chk(reclam===1,'victoria-uno',`reclamadas ${W0.claimed}→${N.claimed}`);
          const w=dC[0]>0?0:1,s=w===0?1:-1;const have=new Set(W0.d[w]);const cand=new Set(have);for(const k of have)cand.add(k);cand.clear();for(const k of have)cand.add(sq(w,k));
          let k=8;const h2=new Set(have);for(let i=0;i<10;i++){while(k>=1&&h2.has(k))k--;if(k<1)break;cand.add(sq(w,k));h2.add(k);}
          const nAct=Math.max(W0.obj.filter(o=>o.a).length,N.obj.filter(o=>o.a).length)+1;let ok=false;for(let i=0;i<=nAct;i++){const c=W0.conf+s*i;if(Math.abs(c)<=8&&cand.has(c))ok=true;}
          chk(ok||extra,'victoria-injustificada',`J${w+1} reclama con la ficha en ${W0.conf}, Predominio ${W0.d[w].map(x=>sq(w,x))}, objetivos ${nAct-1}`);
          chk((g.winner!=null)===(N.claimed[w]>=2),'victoria-partida',`J${w+1} reclama su confrontación nº ${N.claimed[w]} y ganador=${g.winner}`);
          if(g.winner==null){cv('victoria-reinicio');chk(N.conf===0&&N.d[0].join()==='8'&&N.d[1].join()==='8','victoria-reinicio',`tras reclamar, ficha ${N.conf}, Predominio ${N.d}`);
            chk(N.obj.every(o=>o.c===null),'victoria-reinicio',`tras reclamar quedan fichas de Control: ${JSON.stringify(N.obj.filter(o=>o.c!==null))}`);}}
        else if(!extra&&g.winner==null&&P.turn+1===N.turn){
          const first=W0.turn===0,pa=W0.active,s=pa===0?1:-1;let expC=W0.conf,recv=[0,0];
          const cnt=N.obj.filter(o=>o.a&&o.c===pa).length+(/Controlas un objetivo activo con ficha de Objetivo prioritario/.test(txt)&&!first?1:0);
          if(!first){let c=W0.conf;for(let i=0;i<cnt;i++){const nx=c+s;if(Math.abs(nx)>8)break;c=nx;}expC=c;
            if(expC===0){recv[0]++;recv[1]++;}else if(Math.sign(expC)===(pa===0?-1:1))recv[pa]++;cv('medidor-movimiento');}
          else cv('medidor-primer-turno');
          chk(N.conf===expC,'medidor-movimiento',`turno ${W0.turn} J${pa+1} controla ${cnt} objetivos activos: ficha ${W0.conf}→${N.conf}, esperado ${expC}`);
          const expD=[0,1].map(p=>Math.min(8,W0.d[p].length+wnd[1-p]+recv[p]));
          if(wnd[0]+wnd[1]+recv[0]+recv[1]>0)cv('predominio-recibido');
          chk(N.d[0].length===expD[0]&&N.d[1].length===expD[1],'predominio-cuenta',`Predominio ${W0.d.map(x=>x.length)}→${N.d.map(x=>x.length)}, esperado ${expD} (heridas J1/J2 ${wnd}, recepción ${recv}, turno ${W0.turn}) :: ${lines.filter(l=>/Momentum|Predominio|Herida|herida|Dominance/.test(l)).map(l=>l.slice(0,160)).join(' // ')}`);}}
      N.win=N; // nueva ventana
    } else N.win=P.win||P;
    P=N;
  }catch(e){bad('oraculo20-excepcion',String(e&&e.stack||e).slice(0,300));}};
}
export async function staticAudit20(){
  try{const M=await import('../ui/engine/meter.js');let seed=12345;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed%n;};
    for(let t=0;t<6000;t++){
      const m=M.newMeter(),mod=mkModel();let won=false;
      for(let i=0;i<30&&!won;i++){const p=rnd(2),op=rnd(3);let r1,r2;
        if(op===0){r1=M.addDominance(m,p,[]);r2=addDom(mod,p);}
        else if(op===1){const n=rnd(4);r1=M.moveConf(m,p,n,[]);r2=moveConf(mod,p,n);}
        else{const n=rnd(3),first=rnd(5)===0;r1=M.endOfTurnMeter(m,p,n,first,[]);
          r2=null;if(!first){r2=moveConf(mod,p,n);if(!r2){if(mod.conf===0){r2=addDom(mod,p)||addDom(mod,1-p);}else if(Math.sign(mod.conf)===(p===0?-1:1)){r2=addDom(mod,p);}}}}
        cv('medidor-escenario-op');
        chk(!!r1===!!r2,'medidor-escenario-victoria',`op ${op} p${p}: motor ${JSON.stringify(r1)} modelo ${r2}`);
        if(r1||r2){won=true;break;}
        chk(m.conf===mod.conf,'medidor-escenario-ficha',`ficha motor ${m.conf} modelo ${mod.conf}`);
        for(const q of [0,1])chk([...m.dom[q]].map(Math.abs).sort((a,b)=>b-a).join()===[...mod.d[q]].sort((a,b)=>b-a).join(),'medidor-escenario-predominio',`J${q+1}: motor ${[...m.dom[q]]} modelo ${[...mod.d[q]]}`);}}
    // reset
    const m=M.newMeter();M.addDominance(m,0,[]);M.moveConf(m,1,3,[]);M.resetMeter(m);chk(m.conf===0&&m.dom[0].join()==='8'&&m.dom[1].join()==='-8','medidor-escenario-reset','resetMeter no deja el medidor inicial');
    const m2=M.newMeter();chk(m2.conf===0&&m2.dom[0].join()==='8'&&m2.dom[1].join()==='-8','medidor-escenario-inicial','newMeter no es 0 / J1 en 8 / J2 en -8');
  }catch(e){bad('oraculo20-excepcion-escenario',String(e&&e.stack||e).slice(0,300));}
}
