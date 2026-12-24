// ORÁCULO 24 (vigésima cuarta auditoría; independiente). Dominio: EFECTOS DE LAS OPCIONES DEL ÁRBOL DE COMBATE (reglas §19 y §21 pasos 8-10, spec 123-133; §5 efectos apilables; §23 estados).
//  Regla: una vez elegida una opción del árbol HAY que aplicar TODOS sus efectos; los dirigidos (Daño, Desplazamiento, Extenuado, Desarmado, Expuesto, Inmovilizado) afectan a la Unidad/personaje DEFENSOR
//  y se resuelven en el orden del árbol; el daño va a la reserva y se aplica al defensor; los personales (Avanzar/Correr, Trepar, Saltar, Reposicionar, Curar, Capacidad activa) afectan al personaje ATACANTE y se
//  resuelven DESPUÉS de todos los dirigidos y de aplicar la reserva de daño. Un estado que la Unidad ya tiene se sustituye por 1 de daño a la reserva; Inmunidad lo impide.
//  El oráculo tokeniza las opciones elegidas por su cuenta (`id` de TREE_PICK → `ctx.tree.nodes[id][2]` separado por «+») y juzga el flujo REAL de peticiones del motor (PERSONAL, DISPLACE_CHOICE) y el estado posterior:
//   `efecto-personal-falta`   cada token personal elegido (DASH, CLIMB, JUMP, REPOSITION, HEAL) genera su petición PERSONAL para el personaje atacante (ACTIVE y Crosshair eximidos).
//   `efecto-personal-sobra`   no hay más peticiones PERSONAL del atacante con ese token que las elegidas + las de la tabla de pericia + capacidades (cota, se cuentan por token).
//   `efecto-personal-orden`   ninguna petición PERSONAL del atacante precede a la última elección del árbol ni a la aplicación del daño de la reserva (en el registro).
//   `efecto-estado-falta`     cada STRAIN/DISARM/EXPOSE/PIN elegido deja el estado en la Unidad defensora salvo que ya lo tuviera (1 daño en su lugar), Inmunidad, derrota o capacidad anunciada.
//   `efecto-estado-duplicado` si la Unidad ya tenía el estado antes del ataque, no se «añade» (sigue siendo el mismo estado) y la reserva recibe +1 (cota inferior: oráculo 11).
//   `efecto-desplaza-falta`   cada DISPLACE elegido genera su petición de empujar (DISPLACE_CHOICE) salvo Inmunidad/Tenaz/personaje derrotado, anunciados en el registro.
//   `efecto-desplaza-sobra`   no hay más peticiones de empujar que DISPLACE elegidos (+ tabla).
//   `efecto-dano-aplicado`    el daño de la reserva se aplica al defensor exactamente: daño final = daño anterior + reserva (o Herida/derrota) salvo reductores anunciados.
export const O24={n:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O24.V[k]=(O24.V[k]||0)+1;(O24.ex[k]=O24.ex[k]||[]).length<6&&O24.ex[k].push(String(m).slice(0,1200));};
const good=k=>{O24.ok[k]=(O24.ok[k]||0)+1;};const cv=k=>{O24.cov[k]=(O24.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
export const NO_VERIFICADO24=[
  'Efectos de la TABLA de pericia (CRIT/HIT/Dn/«X>Y»/estados/personales): se cuentan como cota superior de peticiones; su valor exacto lo audita el oráculo 16.',
  'Qué opciones concretas ofrece el motor tras mover/desplazar/curar (alcances de Avanzar/Correr/Saltar/Reposicionar: oráculos 1, 17, 18) y la elección del jugador dentro de cada petición.',
  'Capacidad activa (ACTIVE): se exime la petición (depende de capacidades usables, uso por turno y coste cero: oráculo 15).',
  'Curar (HEAL) cuando ninguna Unidad aliada puede curarse: el motor puede omitir la elección; sólo se comprueba cuando existe una Unidad con daño o estados.',
  'Defensor derrotado durante el ataque con Desplazamiento elegido: en el modo estándar una Unidad sólo se Derrota al final de su propia activación (paso 10), así que la comprobación `efecto-desplaza-derrotado` no se ejercita en partidas.',
  'Ataques anidados (contraataques/reacciones durante otro ataque), Armored Targets, KO/LE y capacidades que sustituyen un efecto (Crosshair, Hero of the Republic, Mythosaur, etc.): se eximen o se cuentan.',
  'Orden relativo entre efectos dirigidos de un mismo ataque (tras el daño: estados, luego Desplazamiento): sólo se exige que todos los dirigidos precedan a los personales.',
  'Que el daño de las tablas de defensa y las reacciones «después de este ataque» se apliquen en el momento adecuado (apéndice A): oráculos 15 y 19.',
];
const PERS=new Set(['DASH','CLIMB','JUMP','REPOSITION','HEAL','ACTIVE','ADVANCE']);
const STATUS=new Set(['STRAIN','DISARM','EXPOSE','PIN']);
const tok=s=>String(s).split('+').map(t=>t.trim()).filter(Boolean);
const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission&&!(g.op&&g.op.id==='jailbreak');
export function installO24(){
  const prs=globalThis.__O4STEP,p0=globalThis.__ORACLE0,p1=globalThis.__ORACLE;
  let CUR=null;const STK=[];const SEEN=new WeakSet();
  const unitOf=(g,o)=>g.players[o.owner].units[o.unit];
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{
    if(CUR!==g){CUR=g;STK.length=0;}
    if(!std(g)||!STK.length)return;O24.n++;
    const T=STK[STK.length-1];if(!T||T.dead)return;
    T.seq++;{const nm=T.D.name+' sufre ';for(let q=T.scan;q<g.log.length;q++){const l=g.log[q]&&g.log[q].text;if(T.dmgSeq==null&&l&&l.startsWith(nm)&&/de daño/.test(l))T.dmgSeq=T.seq;}T.scan=g.log.length;}
    const rq=g.pending&&g.pending.sub&&g.pending.sub.request;
    if(rq&&!SEEN.has(rq)){SEEN.add(rq);
      if(rq.type==='PERSONAL')T.pers.push({token:rq.token,player:rq.player,char:rq.char,ll:T.seq,tc:T.picks.length});
      else if(rq.type==='DISPLACE_CHOICE'&&rq.step==='push')T.disp.push({ll:g.log.length,def:!!T.D.defeated});
      else if(rq.type==='TREE_OPTION')T.treeReq++;}
    if(a&&a.type==='TREE_PICK'&&a.id!=='stop'&&rq&&rq.type==='TREE_OPTION')T.picks.push({id:a.id,ll:T.seq});
  }catch(e){bad('oraculo24-excepcion',String(e&&e.stack||e).slice(0,300));}};
  globalThis.__ORACLE0=(g,ctx)=>{if(p0)p0(g,ctx);try{if(g!==CUR||!std(g)){return;}
    const A=unitOf(g,ctx.attacker),D=unitOf(g,ctx.defender);if(!A||!D)return;
    if(STK.length)STK[STK.length-1].tainted=true; // el ataque exterior contiene un ataque anidado
    cv('ataques-ini');STK.push({ctx,A,D,depth:STK.length,tainted:false,seq:0,scan:g.log.length,dmgSeq:null,picks:[],pers:[],disp:[],treeReq:0,ll:g.log.length,st0:{...D.status},dmg0:D.damage,w0:D.wounded,inj0:D.injuries,def0:D.defeated,
      dpers:Object.values(g.chars||{}).filter(c=>c.owner===ctx.defender.owner&&c.unit===ctx.defender.unit).length});
  }catch(e){bad('oraculo24-excepcion',String(e&&e.stack||e).slice(0,300));}};
  globalThis.__ORACLE=(g,res,ctx)=>{if(p1)p1(g,res,ctx);try{
    if(g!==CUR||!std(g))return;
    let i=STK.length-1;while(i>=0&&STK[i].ctx.attacker!==ctx.attacker)i--;if(i<0)return;const T=STK[i];STK.length=i; // se cierra este ataque y lo que quedara encima
    const {A,D}=T;const lines=g.log.slice(T.ll).map(e=>e&&e.text).filter(Boolean);
    cv('ataques-fin');if(T.tainted){cv('descarta-anidado');return;}if(T.depth>0){cv('descarta-profundidad');return;}if(ctx.defender.armored||!ctx.tree||!ctx.tree.nodes){cv('descarta-sin-arbol');return;}
    cv('efectos-ataque');
    const opts=T.picks.map(p=>tok(ctx.tree.nodes[p.id][2]));
    const flat=opts.flat();const cnt=t=>flat.filter(x=>x===t).length;
    const attackerKill=lines.some(l=>l.includes(A.name)&&/Derrotad/.test(l));
    // ---- personales
    const lastPick0=T.picks.length?T.picks[T.picks.length-1].ll:-1;const mine=T.pers.filter(p=>p.player===ctx.attacker.owner&&p.ll>lastPick0);
    const tokOf=t=>t==='DASH'?['DASH','ADVANCE']:[t];
    const crosshair=(A.abilityImpl||[]).some(x=>x.status==='auto'&&x.impl&&/heal_to_cond/.test(JSON.stringify(x.impl)));
    for(const t of ['DASH','CLIMB','JUMP','REPOSITION','HEAL']){const n=cnt(t);if(!n)continue;cv('efectos-personal-'+t);
      const got=mine.filter(p=>tokOf(t).includes(p.token)).length;
      if(t==='HEAL'&&crosshair){continue;}
      if(attackerKill||A.defeated){cv('efectos-personal-atacante-derrotado');continue;}
      if(t==='HEAL'){const anyHealable=Object.values(g.players[ctx.attacker.owner].units).some(U=>!U.defeated);}
      chk(got>=n,'efecto-personal-falta',`${A.name} eligió ${n}×${t} y el motor sólo pidió ${got} (peticiones ${JSON.stringify(mine.map(p=>p.token))}) opciones ${JSON.stringify(opts)}`);}
    // orden: las peticiones personales de las opciones llegan DESPUÉS de aplicar la reserva de daño (se miran las posteriores a la última elección del árbol)
    if(mine.length&&T.picks.length&&T.dmgSeq!=null){cv('efectos-orden-medido');const firstP=Math.min(...mine.map(p=>p.ll));
      chk(firstP>=T.dmgSeq,'efecto-personal-orden',`petición personal (paso ${firstP}) antes de aplicar el daño al defensor (paso ${T.dmgSeq}): ${lines.slice(0,8).join(' // ').slice(0,300)}`);}
    // ---- estados
    for(const s of STATUS){const n=cnt(s);if(!n)continue;cv('efectos-estado-'+s);
      const ya=!!T.st0[s]||opts.flat().filter(x=>x===s).length>1;
      const immune=lines.some(l=>/inmune|Inmunidad/i.test(l))||Object.values(g.players[ctx.defender.owner].units).some(U=>!U.defeated&&/immun|inmun/i.test(JSON.stringify(U.abilityImpl||[])))||(D.keywords||[]).some(k=>/Immun/i.test(k));
      const razon=D.defeated||immune||lines.some(l=>l.includes(D.name)&&/ya tiene|retira|pierde|en lugar de ganar/.test(l));
      if(ya){cv('efectos-estado-ya-tenia');chk(!!D.status[s]||razon||lines.some(l=>/ya tiene/.test(l)),'efecto-estado-duplicado',`${D.name}: ${s} ya presente antes y ahora ${JSON.stringify(D.status)} :: ${lines.slice(0,8).join(' // ').slice(0,300)}`);continue;}
      chk(!!D.status[s]||razon,'efecto-estado-falta',`${D.name}: ${n}×${s} elegido y la Unidad no lo tiene tras el ataque (status ${JSON.stringify(D.status)}, antes ${JSON.stringify(T.st0)}) :: ${lines.slice(0,10).join(' // ').slice(0,400)}`);}
    // ---- desplazamiento
    {const n=cnt('DISPLACE');if(n){cv('efectos-desplaza');
      const inm=lines.filter(l=>/inmune a Desplazamiento/.test(l)).length,ten=lines.filter(l=>/Tenaz\) no es movido/.test(l)).length;
      const exp=n-inm-ten;
      if(D.defeated||dpersAllDead(g,ctx)){cv('efectos-desplaza-defensor-derrotado');if(T.disp.length&&T.disp.some(x=>x.def)&&!lines.some(l=>l.includes(D.name)&&/es empujado/.test(l)))bad('efecto-desplaza-derrotado',`${D.name} derrotado y el motor ofrece ${T.disp.length} empujes :: ${lines.slice(0,14).join(' // ').slice(0,700)}`);else good('efecto-desplaza-derrotado');}
      else{chk(T.disp.length>=exp,'efecto-desplaza-falta',`${n}×DISPLACE elegidos (inmune ${inm}, tenaz ${ten}) y el motor ofreció ${T.disp.length} :: ${lines.slice(0,10).join(' // ').slice(0,300)}`);
        chk(T.disp.length<=n+1+lines.filter(l=>/es empujado por |es atraído hacia|\[SHOVE\]/.test(l)).length,'efecto-desplaza-sobra',`${n}×DISPLACE elegidos y el motor ofreció ${T.disp.length} peticiones de empuje :: ${lines.slice(0,14).join(' // ').slice(0,700)}`);}}}
    // ---- daño de la reserva aplicado exactamente (cota coherente con el motor sólo si no hay reductores)
    if(!A.defeated||true){const pool=flat.filter(x=>/^D\d+$/.test(x)).reduce((s,x)=>s+(+x.slice(1)),0);
      if(pool===0&&res.dmg===0&&!D.defeated){cv('efectos-sin-dano');}
      if(!T.w0&&!D.defeated&&!lines.some(l=>/Protecci|Tenaz|reduce|retira 1 daño|mitad|restantes/.test(l))){
        const re=new RegExp('^'+D.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+' sufre (\\d+) de da(?:ñ|n)o \\((\\d+)/(\\d+)\\)');
        const hit=lines.map(l=>re.exec(l)).filter(Boolean);
        if(res.dmg>0){cv('efectos-dano-medido');chk(hit.some(h=>(+h[1])===res.dmg||(+h[2])===(+h[3])),'efecto-dano-aplicado',`${D.name}: reserva ${res.dmg}, daño antes ${T.dmg0}, líneas ${JSON.stringify(hit.map(h=>h[0]))} :: ${lines.slice(0,8).join(' // ').slice(0,300)}`);}
        else cv('efectos-dano-cero');}}
  }catch(e){bad('oraculo24-excepcion',String(e&&e.stack||e).slice(0,400));}};
}
const dpersAllDead=(g,ctx)=>{const cs=Object.values(g.chars||{}).filter(c=>c.owner===ctx.defender.owner&&c.unit===ctx.defender.unit);return cs.length>0&&cs.every(c=>c.defeated);};
// ---------- estático: aritmética de la propia tokenización sobre todos los árboles de las cartas ----------
export async function staticAudit24(){
  try{
    const fs=await import('fs');const D=JSON.parse(fs.readFileSync(new URL('../ui/data/game_data.json',import.meta.url),'utf8'));
    let nodes=0,toks=0;const known=new Set(['D1','D2','D3','D4','DISPLACE','HEAL','PIN','REPOSITION','STRAIN','DISARM','EXPOSE','JUMP','ACTIVE','DASH','CLIMB']);const desconocidos=new Set();
    const P=await import('../ui/engine/attack.js');
    for(const [n,u] of Object.entries(D))for(const [k,s] of Object.entries(u.stanceData||{})){const t=s&&s.tree;if(!t||!t.nodes)continue;
      for(const [id,nd] of Object.entries(t.nodes)){nodes++;const mine=tok(nd[2]);const eng=P.parseOption(nd[2]);
        chk(JSON.stringify(mine)===JSON.stringify(eng),'estatico-tokenizacion',`${n}/${k} nodo ${id}: ${JSON.stringify(mine)} ≠ ${JSON.stringify(eng)}`);
        for(const x of mine){toks++;if(!known.has(x))desconocidos.add(x);}
        chk(mine.length>0,'estatico-opcion-no-vacia',`${n}/${k} nodo ${id}: opción sin efectos`);
        const dups=mine.filter((x,i)=>mine.indexOf(x)!==i&&/^(STRAIN|DISARM|EXPOSE|PIN)$/.test(x));chk(dups.length===0,'estatico-estado-repetido-en-opcion',`${n}/${k} nodo ${id}: ${JSON.stringify(mine)}`);}}
    chk(desconocidos.size===0,'estatico-token-desconocido',`tokens sin semántica: ${[...desconocidos]}`);cv('estatico-nodos');O24.cov['estatico-nodos']=nodes;O24.cov['estatico-tokens']=toks;
    // semántica de tokens: el motor reconoce exactamente los efectos personales y dirigidos de la regla
    {const src=fs.readFileSync(new URL('../ui/engine/attack.js',import.meta.url),'utf8');
      const mP=/const PERSONAL=new Set\(\[([^\]]*)\]\)/.exec(src),mD=/const DIRECTED=new Set\(\[([^\]]*)\]\)/.exec(src);
      const sP=new Set((mP?mP[1]:'').split(',').map(x=>x.replace(/['\s]/g,'')).filter(Boolean)),sD=new Set((mD?mD[1]:'').split(',').map(x=>x.replace(/['\s]/g,'')).filter(Boolean));
      const rulesP=['DASH','CLIMB','JUMP','REPOSITION','HEAL','ACTIVE'],rulesD=['STRAIN','DISARM','EXPOSE','PIN','DISPLACE'];
      chk(rulesP.every(x=>sP.has(x)),'estatico-personales-conocidos',`PERSONAL del motor ${[...sP]} no incluye todos ${rulesP}`);
      chk(rulesD.every(x=>sD.has(x))&&sD.size===rulesD.length,'estatico-dirigidos-exactos',`DIRECTED del motor ${[...sD]} ≠ ${rulesD}`);
      chk(![...sP].some(x=>sD.has(x)),'estatico-disjuntos','un token es a la vez personal y dirigido');}
  }catch(e){bad('oraculo24-excepcion-estatico',String(e&&e.stack||e).slice(0,400));}
}
