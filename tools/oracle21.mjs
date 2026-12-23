// ORÁCULO 21 (vigésima primera auditoría; independiente). Dominio: reglas de MISIÓN — Clever Ploy de «First Contact» (carta de Punto de fractura), revelado de Carta de Confrontación apartada
//  (gastar 1 Fuerza o 1 Predominio con el adversario controlando ≥3 objetivos activos), fichas de Objetivo prioritario (Prioridades cambiantes / Posiciones estratégicas) y coherencia de los datos de las cartas de Misión.
//  Fuente: texto de cada carta (ploy.text, spec líneas 13-14, 70-73, 93). Cada paso se compara antes/después con un modelo propio (no usa game.js).
//  `ploy-opciones` opciones legales = conjunto esperado; `ploy-<tipo>` efecto exacto; `ploy-orden` jugador activo primero, uno por jugador; `ploy-bloqueo` la Unidad no se activa este turno;
//  `ploy-obj-control` fichas de Control retiradas de los objetivos elegidos; `reveal-*` condición, opciones, coste, nueva carta de la misma fase; `prioridad-*` fichas de Objetivo prioritario según el mapa y los dados; `mision-*` datos estáticos.
export const O21={n:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O21.V[k]=(O21.V[k]||0)+1;(O21.ex[k]=O21.ex[k]||[]).length<6&&O21.ex[k].push(String(m).slice(0,900));};
const good=k=>{O21.ok[k]=(O21.ok[k]||0)+1;};const cv=k=>{O21.cov[k]=(O21.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
export const NO_VERIFICADO21=[
  'Strategic Positions fase 1: dos cartas llevan el mismo nombre («Establish a Perimeter») con mapas distintos; sólo existe la imagen de la carta de Misión, no las de Confrontación (no verificable; se registra en la cobertura `mision-nombre-duplicado`).',
  'Strategic Positions / Shifting Priorities: las posiciones de los objetivos de stp/ntmto no son simétricas en la carta; no se audita la simetría para ellas.',
  'Resultado del dado de defensa de Prioridades (BLOQUEO/PERICIA/FALLO): sólo se comprueba que la ficha va al objetivo que el mapa asocia a la cara anunciada, no la equiprobabilidad del dado.',
  'Elección del jugador inactivo del segundo objetivo prioritario con resultados iguales (PRIO_PICK): sólo se comprueba que es un objetivo activo sin ficha.',
  'Movimiento concreto de los personajes en DASH/MOVE del Clever Ploy (distancias, terreno): lo verifican los oráculos de movimiento; aquí sólo qué Unidad actúa y que no se activa este turno.',
  'Orden de las cartas del Mazo tras «buscar y barajar» (PLOY_SEARCH): sólo se comprueba el contenido del mazo (multiconjunto) y la reserva, no la permutación.',
  'Elección del mapa de la nueva Carta de Confrontación revelada (MAP_CHOICE tras STRUGGLE_FORCE/MOM): lo cubre el oráculo 20/10 (flujo de mapa).',
  'Misiones NTMTO y Sabotage Showdown (sin Clever Ploy ni revelado): sólo datos estáticos (`mision-*`).',
];
const uk=(p,id)=>p+':'+id;
const snap=g=>{const S={turn:g.turn,active:g.active,ptype:g.pending&&g.pending.type,mc:g.mission?g.mission.conf:null,card:g.mission?g.mission.deck[g.mission.conf].name:null,
  obj:(g.objectives||[]).map(o=>({id:o.id,a:!!o.active,c:o.control==null?null:o.control,pr:!!o.priority})),dom:[0,1].map(p=>g.meter.dom[p].length),conf:g.meter.conf,P:[]};
  for(const p of [0,1]){const P=g.players[p];S.P.push({fc:P.force.cur,fm:P.force.max,res:P.reserve?JSON.stringify(P.reserve):null,deck:P.deck.map(c=>c.kind==='unit'?'u'+c.unit:c.kind).sort().join('|'),dl:P.deck.length,
    U:Object.fromEntries(Object.values(P.units).map(u=>[u.id,{d:u.damage||0,w:!!u.wounded,i:u.injuries||0,s:Object.keys(u.status||{}).sort().join(','),def:!!u.defeated,st:u.stamina,role:u.role}]))});}
  S.noact=[...(g.ployNoAct||[])];S.logLen=g.log.length;S.pp=g.pending?g.pending.player:null;S.pact=g.pending?g.pending.active:null;S.pk=g.pending?g.pending.kind:null;S.pu=g.pending?g.pending.unit:null;S.map=g.mission?g.mission.map:null;return S;};
export function installO21(){
  const prs=globalThis.__O4STEP,pa=globalThis.__O4AFT;let CUR=null,B=null,Ba=null,Bla=null,W=null;
  const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{B=null;if(!std(g))return;if(CUR!==g){CUR=g;W=null;}O21.n++;B=snap(g);Ba=a;Bla=la;
    const pd=g.pending,card=g.mission.deck[g.mission.conf],P=pd&&pd.player;
    if(pd&&pd.type==='PLOY'){const k=pd.kind;let exp=null;const me=g.players[P],alive=Object.values(me.units).filter(u=>!u.defeated),placed=u=>Object.values(g.chars).some(c=>c.owner===P&&c.unit===u.id&&!c.defeated&&c.placed!==false);
      if(pd.stage==='cond')exp=[...Object.keys(me.units[pd.unit].status).map(st=>({type:'PLOY_COND',st})),{type:'PLOY_COND',st:null}];
      else if(k==='c3'){exp=[{type:'PLOY_REFRESH'}];for(const u of alive)if(placed(u))exp.push({type:'PLOY_DASH',unit:u.id});if(me.reserve==null)for(const u of alive)if(me.deck.some(d=>d.kind==='unit'&&d.unit===u.id))exp.push({type:'PLOY_SEARCH',unit:u.id});}
      else if(k==='move')exp=alive.filter(u=>u.role===card.ploy.role&&placed(u)).map(u=>({type:'PLOY_MOVE',unit:u.id}));
      else if(k==='heal3')exp=alive.map(u=>({type:'PLOY_HEAL',unit:u.id}));
      else if(k==='inj')exp=alive.filter(u=>(u.injuries||0)>0).map(u=>({type:'PLOY_INJ',unit:u.id}));
      else if(k==='obj')exp=[{type:'PLOY_SKIP'},...(g.objectives||[]).filter(o=>o.active).map(o=>({type:'PLOY_OBJ',id:o.id}))];
      if(exp){const A=new Set(exp.map(x=>JSON.stringify(x))),L=new Set(la.map(x=>JSON.stringify(x)));cv('ploy-opciones-'+k);
        chk(A.size===L.size&&[...A].every(x=>L.has(x)),'ploy-opciones',`${card.name} (${k}${pd.stage==='cond'?'/cond':''}) J${P+1}: esperado ${[...A]} / motor ${[...L]}`);}
      // orden: activo primero, uno por jugador
      if(pd.stage!=='cond'){if(!W)W={seen:[]};chk(!W.seen.includes(P),'ploy-orden',`J${P+1} resuelve dos veces el Clever Ploy en la misma ventana`);W.seen.push(P);
        chk(W.seen.length<2||W.seen[0]===g.active,'ploy-orden',`orden ${W.seen} con jugador activo ${g.active+1}`);}}
    if(Ba&&Ba.type==='PLOY_GO'){}
    if(pd&&pd.type==='STRUGGLE_REVEAL'){const po=g.players[P];cv('reveal-oferta');const M=g.mission;
      const ctl=(g.objectives||[]).filter(o=>o.active&&o.control===pd.active).length;
      chk(M.id==='fc'&&M.conf>=1&&ctl>=3&&P===1-pd.active,'reveal-condicion',`oferta con misión ${M.id}, confrontación ${M.conf}, objetivos controlados ${ctl} por J${pd.active+1}, decide J${P+1}`);
      const exp=[{type:'STRUGGLE_NO'}];if(po.force.cur>=1)exp.push({type:'STRUGGLE_FORCE'});if(g.meter.dom[P].length>0)exp.push({type:'STRUGGLE_MOM'});
      chk(JSON.stringify(exp.map(x=>x.type).sort())===JSON.stringify(la.map(x=>x.type).sort()),'reveal-opciones',`esperado ${exp.map(x=>x.type)} / motor ${la.map(x=>x.type)}`);}
  }catch(e){bad('oraculo21-excepcion',String(e&&e.stack||e).slice(0,300));}};
  globalThis.__O4AFT=(g,a)=>{if(pa)pa(g,a);try{if(!B||!std(g)||g!==CUR)return;const A=snap(g),b=B;B=null;const t=a&&a.type;
    const M=g.mission,pl=b.pp,two=M.id==='stp';
    const unitsSame=(skipP,skipU)=>{for(const q of [0,1])for(const id of Object.keys(b.P[q].U)){if(q===skipP&&id===skipU)continue;const x=b.P[q].U[id],y=A.P[q].U[id];if(!y)continue;
      if(x.d!==y.d||x.i!==y.i||x.s!==y.s||x.w!==y.w)return false;}return true;};
    const dropOne=(str,tok)=>{const l=str?str.split('|'):[];const k=l.indexOf(tok);if(k<0)return null;l.splice(k,1);return l.join('|');};
    if(t==='PLOY_GO'){cv('ploy-go');chk(b.ptype==='SHATTERPOINT','ploy-legal',`PLOY_GO con pending ${b.ptype}`);chk(!!M.deck[b.mc].ploy,'ploy-legal',`PLOY_GO sin Clever Ploy en «${b.card}»`);
      W={start:b,seen:[],objs:[],kind:M.deck[b.mc].ploy&&M.deck[b.mc].ploy.kind,card:b.card};}
    else if(t&&t.startsWith('PLOY_')){const kind=b.pk,card=M.deck[b.mc].ploy;cv(t.toLowerCase());
      if(t==='PLOY_REFRESH'){const e=Math.min(2,b.P[pl].fm-b.P[pl].fc);chk(A.P[pl].fc-b.P[pl].fc===e,'ploy-refresh',`J${pl+1} refresca ${A.P[pl].fc-b.P[pl].fc}, esperado ${e}`);chk(unitsSame(-1,''),'ploy-colateral',`REFRESH cambia unidades`);}
      else if(t==='PLOY_DASH'||t==='PLOY_MOVE'){if(t==='PLOY_MOVE')chk(b.P[pl].U[a.unit].role===card.role,'ploy-rol',`${a.unit} rol ${b.P[pl].U[a.unit].role}, la carta exige ${card.role}`);
        if(pl===b.active)chk(A.noact.includes(a.unit),'ploy-bloqueo',`${a.unit} puede activarse este turno tras ${t}`);}
      else if(t==='PLOY_SEARCH'){const r=dropOne(b.P[pl].deck,'u'+a.unit);chk(b.P[pl].res==null&&A.P[pl].res&&JSON.parse(A.P[pl].res).unit===a.unit,'ploy-search',`reserva ${A.P[pl].res}`);
        chk(r!==null&&A.P[pl].deck===r&&A.P[pl].dl===b.P[pl].dl-1,'ploy-search',`mazo ${b.P[pl].deck} → ${A.P[pl].deck} (carta ${a.unit})`);if(pl===b.active)chk(A.noact.includes(a.unit),'ploy-bloqueo',`${a.unit} puede activarse tras buscar`);}
      else if(t==='PLOY_HEAL'){const x=b.P[pl].U[a.unit],y=A.P[pl].U[a.unit];const d2=x.d-Math.min(3,x.d);chk(y.d===d2,'ploy-heal',`daño ${x.d}→${y.d}, esperado ${d2}`);chk(y.w===(d2>=x.st),'ploy-heal',`Herida ${x.w}→${y.w} con daño ${d2}/${x.st}`);
        chk(y.i===x.i&&y.s===x.s,'ploy-heal',`HEAL cambia Lesiones/condiciones antes de elegir`);chk(unitsSame(pl,a.unit),'ploy-colateral',`HEAL cambia otras unidades`);
        chk((x.s!==''&&A.ptype==='PLOY')||x.s==='','ploy-heal',`condiciones ${x.s} y pending ${A.ptype}`);}
      else if(t==='PLOY_COND'){const x=b.P[pl].U[b.pu],y=A.P[pl].U[b.pu];if(b.pu==null){}else{const exp=a.st?b.P[pl].U[b.pu].s.split(',').filter(z=>z&&z!==a.st).join(','):x.s;chk(y.s===exp&&(!a.st||x.s.split(',').includes(a.st)),'ploy-cond',`condiciones ${x.s}→${y.s} quitando ${a.st}`);}}
      else if(t==='PLOY_INJ'){const x=b.P[pl].U[a.unit],y=A.P[pl].U[a.unit];chk(x.i>0&&y.i===x.i-1,'ploy-inj',`Lesiones ${x.i}→${y.i}`);chk(y.d===x.d&&y.s===x.s&&unitsSame(pl,a.unit),'ploy-colateral',`INJ cambia más cosas`);}
      else if(t==='PLOY_OBJ'){chk(b.obj.some(o=>o.id===a.id&&o.a),'ploy-obj',`elige ${a.id} no activo`);W&&W.objs.push(a.id);}
      // fin de ventana
      if(W&&A.ptype==='SHATTERPOINT'){const k=W.kind;
        if(k==='obj')for(const id of W.objs)chk(A.obj.find(o=>o.id===id).c===null,'ploy-obj-control',`objetivo ${id} conserva Control ${A.obj.find(o=>o.id===id).c}`);
        if(k==='inj')for(const q of [0,1]){const hadInj=Object.values(W.start.P[q].U).some(u=>u.i>0&&!u.def);const e=hadInj?0:Math.min(2,W.start.P[q].fm-W.start.P[q].fc);
          chk(A.P[q].fc-W.start.P[q].fc===e,'ploy-inj-refresco',`J${q+1} (${hadInj?'con':'sin'} Lesionadas) refresca ${A.P[q].fc-W.start.P[q].fc}, esperado ${e}`);}
        W=null;}}
    if(t==='PLOY_GO'&&W&&A.ptype==='SHATTERPOINT'){ // ventana vacía: nadie tenía nada que elegir
      const k=W.kind;if(k==='inj')for(const q of [0,1]){const hadInj=Object.values(W.start.P[q].U).some(u=>u.i>0&&!u.def);const e=hadInj?0:Math.min(2,W.start.P[q].fm-W.start.P[q].fc);chk(A.P[q].fc-W.start.P[q].fc===e,'ploy-inj-refresco',`J${q+1} refresca ${A.P[q].fc-W.start.P[q].fc}, esperado ${e}`);}W=null;}
    // revelado de Carta de Confrontación apartada
    if(t==='STRUGGLE_NO'||t==='STRUGGLE_FORCE'||t==='STRUGGLE_MOM'){cv('reveal-'+t.toLowerCase());
      chk(A.obj.every((o,i)=>o.c===b.obj[i].c),'reveal-control',`cambian las fichas de Control al revelar`);chk(A.conf===b.conf&&A.mc===b.mc,'reveal-ficha',`cambia la ficha de Confrontación o la fase`);
      if(t==='STRUGGLE_NO')chk(A.card===b.card&&A.P[pl].fc===b.P[pl].fc&&A.dom[pl]===b.dom[pl],'reveal-no',`NO cambia carta/Fuerza/Predominio`);
      else{chk(A.card!==b.card,'reveal-carta',`la carta no cambia («${b.card}»)`);
        chk(t==='STRUGGLE_FORCE'?A.P[pl].fc===b.P[pl].fc-1&&A.dom[pl]===b.dom[pl]:A.dom[pl]===b.dom[pl]-1&&A.P[pl].fc===b.P[pl].fc,'reveal-coste',`${t}: Fuerza ${b.P[pl].fc}→${A.P[pl].fc}, Predominio ${b.dom[pl]}→${A.dom[pl]}`);
        const pool=(globalThis.__MISSIONS_FC||[]);chk(pool.length===0||pool[b.mc].includes(A.card),'reveal-fase',`«${A.card}» no es de la fase ${b.mc+1}`);}}
    // fichas de Objetivo prioritario
    const turnChg=A.turn!==b.turn,pr=s=>s.obj.filter(o=>o.pr).map(o=>o.id).sort().join(','),pb=pr(b),pa2=pr(A);
    if(M.id==='sp'||M.id==='stp'){cv('prioridad-paso');
      chk(A.obj.filter(o=>o.pr).every(o=>o.a)||A.ptype==='MAP_CHOICE','prioridad-activo',`ficha prioritaria en objetivo inactivo: ${A.obj.filter(o=>o.pr&&!o.a).map(o=>o.id)} :: ${g.log.slice(-8).map(e=>e&&e.text).filter(Boolean).join(' // ').slice(0,700)} | ptype ${A.ptype} conf ${A.mc}`);
      if(M.conf===0&&A.mc===0)chk(pa2==='','prioridad-fase1',`fichas prioritarias en la 1ª confrontación: ${pa2}`);
      const lines=g.log.slice(b.logLen).map(e=>e&&e.text).filter(Boolean);const pl1=lines.filter(l=>/^Prioridades: dado de defensa/.test(l)),pl2=lines.filter(l=>/^Prioridades: 2 dados/.test(l));
      for(const l of pl1){const m=/dado de defensa (\w+); el objetivo (\w) recibe/.exec(l);if(m){const face={Bloqueo:'BLOCK',Pericia:'XP',Fallo:'MISS'}[m[1]],mp=M.deck[A.mc].maps[A.map];cv('prioridad-dado');chk(mp.icons&&mp.icons[face]===m[2],'prioridad-mapa',`cara ${m[1]} → ${m[2]}, el mapa indica ${mp.icons&&mp.icons[face]}`);chk(A.obj.find(o=>o.id===m[2]).pr,'prioridad-ficha',`${m[2]} sin ficha`);}}
      if(!two){chk(pa2.split(',').filter(Boolean).length<=1,'prioridad-una-sp',`varias fichas en Prioridades cambiantes: ${pa2}`);
        {const nuevas=pa2.split(',').filter(x=>x&&!pb.split(',').includes(x));if(nuevas.length)chk(lines.some(l=>/Prioridades|recibe la ficha de Objetivo prioritario/.test(l)),'prioridad-alta-sin-tirada',`aparecen fichas ${nuevas} sin tirada`);}
        if(turnChg&&A.mc>=1&&A.ptype!=='MAP_CHOICE')chk(pl1.length>=1||pa2===''&&false,'prioridad-tirada',`inicio de turno sin tirada de dado`);}
      else{{const nuevas=pa2.split(',').filter(x=>x&&!pb.split(',').includes(x));if(nuevas.length)chk(lines.some(l=>/Prioridades|recibe la ficha de Objetivo prioritario|recibe la segunda ficha/.test(l)),'prioridad-alta-sin-tirada',`aparecen fichas ${nuevas} sin tirada`);}
        if(pl2.length&&A.ptype!=='PRIO_PICK'){const act=A.obj.filter(o=>o.a).length;cv('prioridad-2dados');chk(pa2.split(',').filter(Boolean).length===Math.min(2,act),'prioridad-dos',`2 dados dejan ${pa2} con ${act} objetivos activos`);}
        if(turnChg&&A.mc===b.mc&&b.mc>=1){const bp=b.obj.filter(o=>o.pr&&o.a),both=bp.length>=2&&bp.every(o=>A.obj.find(x=>x.id===o.id).c===b.active);
          if(both){cv('prioridad-stp-retira');chk(pl2.length>0||pa2===''||pa2!==pb,'prioridad-stp-retira',`controla ambas marcadas y siguen las mismas fichas ${pb}`);}
          else if(bp.length){cv('prioridad-stp-persiste');chk(bp.every(o=>pa2.split(',').includes(o.id)),'prioridad-stp-persiste',`las fichas ${pb} desaparecen sin controlar ambas`);}}}}
  }catch(e){bad('oraculo21-excepcion',String(e&&e.stack||e).slice(0,300));}};
}
export async function staticAudit21(){
  try{const MM=await import('../ui/engine/missions.js');globalThis.__MISSIONS_FC=MM.FIRST_CONTACT.phases.map(ph=>ph.map(c=>c.name));
    const ids=['ntmto','ss','fc','sp','stp'];
    for(const id of ids){const M=MM.MISSIONS[id];cv('mision');chk(!!M&&M.phases.length===3,'mision-fases',`${id}: fases ${M&&M.phases.length}`);if(!M)continue;
      const keys=Object.keys(M.pos);
      // simetría puntual del campo (las posiciones son simétricas)
      const pts=keys.map(k=>M.pos[k]);const sym=pts.every(([x,y])=>pts.some(([u,v])=>Math.abs(u-(1-x))<1e-3&&Math.abs(v-(1-y))<1e-3));if(id==='fc'||id==='sp')chk(sym,'mision-simetria',`${id}: posiciones no simétricas`);
      for(const ph of M.phases){const nm=new Set();chk(ph.length===3,'mision-cartas-fase',`${id}: ${ph.length} cartas en una fase`);for(const c of ph){if(nm.has(c.name))cv('mision-nombre-duplicado:'+id+'/'+c.name);nm.add(c.name);
        for(const mp of c.maps){chk(mp.active.every(x=>keys.includes(x))&&new Set(mp.active).size===mp.active.length,'mision-ids',`${id}/${c.name}: objetivos ${mp.active}`);if(id!=='ss')chk(mp.active.length>=3&&mp.active.length<=5,'mision-tamano',`${id}/${c.name}: ${mp.active.length} objetivos activos`);
          if(mp.icons){const v=Object.values(mp.icons);chk(Object.keys(mp.icons).sort().join()==='BLOCK,MISS,XP'&&new Set(v).size===3&&v.every(x=>mp.active.includes(x)),'mision-iconos',`${id}/${c.name}: iconos ${JSON.stringify(mp.icons)} activos ${mp.active}`);}}
        if(c.ploy){const T=c.ploy.text,K=c.ploy.kind;const exp=/Unidad (Primary|Secondary|Supporting)/.exec(T);
          if(K==='move')chk(exp&&exp[1]===c.ploy.role&&/MOVE/.test(T),'mision-ploy-texto',`${c.name}: rol ${c.ploy.role} / «${T}»`);
          else if(K==='heal3')chk(/3 de daño/.test(T)&&/Herida/.test(T)&&/condición/.test(T),'mision-ploy-texto',`${c.name}: «${T}»`);
          else if(K==='inj')chk(/Lesión/.test(T)&&/2 Fuerza/.test(T),'mision-ploy-texto',`${c.name}: «${T}»`);
          else if(K==='obj')chk(/objetivo Activo/.test(T)&&/Control/.test(T),'mision-ploy-texto',`${c.name}: «${T}»`);
          else if(K==='c3')chk(/2 Fuerza/.test(T)&&/DASH/.test(T)&&/reserva/.test(T),'mision-ploy-texto',`${c.name}: «${T}»`);
          else bad('mision-ploy-texto',`${c.name}: tipo desconocido ${K}`);}}}
      if(id==='fc'){chk(M.phases.slice(1).every(ph=>ph.every(c=>c.ploy))&&M.phases[0].every(c=>c.ploy),'mision-ploy-texto','First Contact: toda carta lleva Clever Ploy');}
      if(id==='sp'||id==='stp')chk(M.phases.slice(1).every(ph=>ph.every(c=>c.maps.every(m=>m.icons))),'mision-iconos',`${id}: fases 2-3 sin iconos de prioridad`);}
  }catch(e){bad('oraculo21-excepcion-escenario',String(e&&e.stack||e).slice(0,300));}
}
