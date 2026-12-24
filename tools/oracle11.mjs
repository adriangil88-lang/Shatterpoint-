// ORÁCULO 11 (undécima auditoría; independiente de oracle.mjs, oracle9.mjs y oracle10.mjs). Domina el DAÑO, la HERIDA, la LESIÓN, la DERROTA y las CONDICIONES del ataque.
// Fuente: SWP01 CoreRules «Making an Attack» pasos 6-10, «Dice», «Combat Tree», «The Damage Pool», «Damaging Units», «Becoming Wounded/Injured/Defeated», «Conditions» (pp.29-35).
// Las cifras de Aguante (Stamina) y Resistencia (Durability) se toman de data/api/sdb_units.json (fuente distinta de ui/data/game_data.json que usa el motor).
//  A) DATOS (estático): Aguante/Resistencia del motor = sdb; árboles de combate (aristas sólo a la derecha/arriba/abajo, inicios en la columna naranja, sin nodos huérfanos);
//     tablas de pericia (rangos contiguos sin solapes, fichas conocidas).
//  B) ATAQUE (ganchos __ORACLE0/__ORACLE): Desarmado/Expuesto quitan la pericia de la tirada y se pierden tras el ataque; Extenuado paga 3 de daño tras atacar y se pierde;
//     la Reserva de Daño ≥ suma de los daños del árbol elegido y de la tabla de pericia (D);  condición repetida = 1 de daño en su lugar; condiciones ganadas; el daño llega a la Unidad.
//  C) TRANSICIONES (gancho __O4STEP): Herida ⇔ Daño ≥ Aguante; Herida no sufre ni pierde Daño; Herida → el oponente gana 1 Momentum; la Herida de la Unidad activa termina su activación;
//     Derrota ⇔ Lesiones ≥ Resistencia tras la activación; los personajes derrotados salen del campo; su carta de Orden fuera del mazo se retira del juego.
//  D) DADOS: caras válidas y distribución 1/3/2/2 (ataque) y 2/2/2 (defensa) por contraste estadístico.
import fs from 'fs';
export const O11={n:0,ataques:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O11.V[k]=(O11.V[k]||0)+1;let x='';try{const g=globalThis.__O11G;if(g&&process.env.O11CTX&&(O11.ex[k]||[]).length<3)x=' || LOG: '+g.log.slice(-40).map(e=>e&&e.text).filter(Boolean).join(' // ');}catch(e){}(O11.ex[k]=O11.ex[k]||[]).length<6&&O11.ex[k].push(m+x);};
const good=k=>{O11.ok[k]=(O11.ok[k]||0)+1;};
const cv=k=>{O11.cov[k]=(O11.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
export const NO_VERIFICADO11=[
  'Derrota diferida (regla 776): sólo se comprueba la Unidad que acaba de activarse; una Unidad con Lesiones ≥ Resistencia fuera de su activación (p. ej. por una Táctica de curar) queda pendiente hasta su próxima activación y no se marca como violación.',
  'Curar con retirada de ficha de Herida (Clever Ploy «This Wasn\'t the Plan»): se admite que la Unidad vuelva a quedar Herida si tras quitar 3 de daño sigue con daño ≥ Aguante (regla 765 «inmediatamente»); no se verifica el Momentum entregado por esa segunda Herida.',
  'Fuentes de inmunidad a condiciones (auras de aliadas, estados dinámicos): el oráculo sólo comprueba que exista alguna fuente textual en el bando; no cuál.',
  'Pérdida silenciosa de condiciones entre el inicio del ataque y el árbol (p. ej. Desarmado que desaparece sin entrada de registro, visto en una partida con «Oppression»): sólo se contrasta el estado en el árbol aportado por el motor (result.stTree), no se audita su causa.',
  'Curas mezcladas con daño en el mismo paso de motor (el libro de cuentas de Curar se omite en esos pasos).',
 'Coste extra de Fuerza (+1 por ficha de Herida y de Lesión) al usar capacidades Activas/Reactivas: requiere un libro de cuentas de uso de capacidades; no se audita aquí.',
 'Daño causado por capacidades, curas (Heal), Protección, Tenaz, reparto de daño (Ahsoka/Plo Koon), Captured, «Fight to the Last»: la Reserva de Daño sólo se acota por debajo (suma del árbol elegido y de la tabla); no se verifica el valor exacto.',
 'Extenuado ganado durante el propio ataque (efecto de la tabla del defensor): el reglamento no dice si paga los 3 de daño tras ese mismo ataque; el motor lo paga; no se audita.',
 'Extenuado por mover, hacer una acción o usar una capacidad (sólo se audita tras ATACAR); Inmovilizado (no se mueve): no se audita (dominio de movimiento).',
 'Condiciones ganadas por la tabla de pericia del defensor sobre el atacante y por capacidades; inmunidades y la Ventaja «Stalwart»: el oráculo no las evalúa (se excluyen los ataques con defensor inmune).',
 'Curación (Heal): cuánto retira y de qué; sólo se acota que una Unidad Herida no pierde Daño.',
 'Orden de resolución de efectos de los pasos 6 y 10 entre atacante, defensor y no jugadores: no se audita.',
 'Distribución de los dados: contraste estadístico agregado de la tirada inicial; no se audita cada repetición ni cada cambio de cara por capacidades.',
 'Lesiones ganadas por capacidades y Derrota inmediata por ellas (se acepta si Lesiones ≥ Resistencia); el momento exacto «tras la activación» sólo se vigila en la frontera de Turno.',
 'Modos Key Operations y Limited Engagement: el arnés no llama al gancho con la acción elegida; el oráculo 11 sólo corre en el modo estándar.',
];
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'');
let SDB=null;
const sdbOf=name=>{if(!SDB){SDB={};try{const j=JSON.parse(fs.readFileSync(new URL('../data/api/sdb_units.json',import.meta.url),'utf8'));for(const [k,v] of Object.entries(j))SDB[norm(k)]=v;}catch(e){SDB={};}}return SDB[norm(name)]||null;};
const STATUSES=['STRAIN','DISARM','EXPOSE','PIN'];
const OPT_TOK=/^(D\d+|DISPLACE|REPOSITION|PIN|EXPOSE|STRAIN|DISARM|HEAL|JUMP|ADVANCE|DASH|CLIMB|ACTIVE)$/;
const TAB_TOK=/^(CRIT|HIT|BLOCK|D\d+|[A-Z]+>[A-Z]+|[A-Z0-9+]+)$/;
const dOf=s=>String(s||'').split('+').reduce((t,x)=>{const m=/^D(\d+)$/.exec(x.trim());return t+(m?+m[1]:0);},0);
const tabFor=(table,n)=>{if(!table||n<=0)return[];for(const [k,v] of table){let lo,hi;if(k.endsWith('+')){lo=+k.slice(0,-1);hi=1e9;}else if(k.includes('-')){[lo,hi]=k.split('-').map(Number);}else{lo=hi=+k;}if(n>=lo&&n<=hi)return String(v).split(',').map(s=>s.trim()).filter(Boolean);}return[];};
// ---- A) estático
export function staticAudit11(){
  const out={unidades:0,stances:0,arboles:0,tablas:0};
  let gd;try{gd=JSON.parse(fs.readFileSync(new URL('../ui/data/game_data.json',import.meta.url),'utf8'));}catch(e){bad('datos-lectura',String(e));return out;}
  for(const [name,u] of Object.entries(gd)){out.unidades++;
    const s=sdbOf(name);
    if(!s){cv('sdb-sin-unidad');}else{
      if(s.stamina==null)cv('sdb-sin-aguante');else chk(u.stamina===s.stamina,'datos-aguante',`${name}: motor ${u.stamina} sdb ${s.stamina}`);
      if(s.durability==null)cv('sdb-sin-resistencia');else chk(u.durability===s.durability,'datos-resistencia',`${name}: motor ${u.durability} sdb ${s.durability}`);}
    for(const [sk,sd] of Object.entries(u.stanceData||{})){out.stances++;
      const T=sd.tree;
      if(T&&T.nodes){out.arboles++;
        const ids=Object.keys(T.nodes);const maxc=Math.max(...ids.map(i=>T.nodes[i][0])),minc=Math.min(...ids.map(i=>T.nodes[i][0]));
        chk((T.start||[]).length>0&&T.start.every(i=>T.nodes[i]&&T.nodes[i][0]===minc),'datos-arbol-inicio',`${sk}: inicios ${JSON.stringify(T.start)} no están en la columna izquierda ${minc}`);
        let okE=true;
        for(const e of (T.edges||[])){const a=T.nodes[e[0]],b=T.nodes[e[1]];
          if(!a||!b){okE=false;bad('datos-arbol-arista-nodo',`${sk}: arista ${JSON.stringify(e)} a nodo inexistente`);continue;}
          const dc=b[0]-a[0],dr=b[1]-a[1];
          if(!(dc>0||(dc===0&&Math.abs(dr)===1))){okE=false;bad('datos-arbol-direccion',`${sk}: arista ${e[0]}→${e[1]} (${a}→${b}) no va a la derecha, arriba o abajo`);}}
        if(okE)good('datos-arbol-direccion');
        // alcanzable: todo nodo se alcanza desde un inicio
        if(T.edges&&T.edges.length){const seen=new Set(T.start);let ch=true;while(ch){ch=false;for(const e of T.edges)if(seen.has(e[0])&&!seen.has(e[1])){seen.add(e[1]);ch=true;}}
          chk(ids.every(i=>seen.has(i)),'datos-arbol-alcanzable',`${sk}: nodos inalcanzables ${ids.filter(i=>!seen.has(i))}`);}
        let okT=true;for(const i of ids){for(const t of String(T.nodes[i][2]).split('+'))if(!OPT_TOK.test(t.trim())){okT=false;bad('datos-arbol-ficha',`${sk}: opción ${i} ficha desconocida «${t}»`);}}
        if(okT)good('datos-arbol-fichas');}
      for(const kind of ['ranged','melee','defense']){const t=sd[kind]&&sd[kind].table;if(!t)continue;out.tablas++;
        // rangos contiguos desde 1, sin solapes, el último abierto («N+»)
        let exp=1,ok=true;
        for(const [k] of t){let lo,hi;if(k.endsWith('+')){lo=+k.slice(0,-1);hi=Infinity;}else if(k.includes('-')){[lo,hi]=k.split('-').map(Number);}else{lo=hi=+k;}
          if(lo!==exp){ok=false;}exp=hi+1;}
        if(t.length&&!String(t[t.length-1][0]).endsWith('+'))ok=false;
        chk(ok,'datos-tabla-rangos',`${sk} ${kind}: rangos ${JSON.stringify(t.map(x=>x[0]))}`);
        let okK=true;for(const [,v] of t)for(const tok of String(v).split(',').map(s=>s.trim()).filter(Boolean))if(!TAB_TOK.test(tok)){okK=false;bad('datos-tabla-ficha',`${sk} ${kind}: «${tok}»`);}
        if(okK)good('datos-tabla-fichas');
        if(kind!=='defense'){for(const [,v] of t)for(const tok of String(v).split(',').map(s=>s.trim()))if(/^D\d+\+/.test(tok)||/\+D\d+/.test(tok))bad('datos-tabla-daño-compuesto',`${sk} ${kind}: «${tok}» mezcla daño y otro efecto en una ficha de tabla`);}}
    }}
  return out;}
// ---- B/C/D) dinámico
const snapU=(g)=>g.players.map((p,pi)=>Object.fromEntries(Object.values(p.units).map(u=>[u.id,{n:u.name,w:!!u.wounded,i:u.injuries||0,d:u.damage||0,df:!!u.defeated,st:{...(u.status||{})},stam:u.stamina,dur:u.durability,virt:!!u.virtual||!!u.minionDef,cap:!!u.captured,
  alive:Object.values(g.chars).filter(c=>c.owner===pi&&c.unit===u.id&&!c.defeated).length}])));
const cardsOf=g=>g.players.map(p=>({deck:p.deck.map(c=>c&&c.kind==='unit'?c.unit:null).filter(Boolean),rem:(p.removed||[]).map(c=>c&&c.kind==='unit'?c.unit:null).filter(Boolean),disc:p.discard.map(c=>c&&c.kind==='unit'?c.unit:null).filter(Boolean),res:p.reserve&&p.reserve.kind==='unit'?p.reserve.unit:null,rv:p.revealed&&p.revealed.kind==='unit'?p.revealed.unit:null}));
const domL=g=>[g.meter.dom[0].length,g.meter.dom[1].length];
const AF=new Set(['CRIT','HIT','XP','MISS']),DF=new Set(['BLOCK','XP','MISS']);
const DIST={a:{CRIT:0,HIT:0,XP:0,MISS:0,n:0},d:{BLOCK:0,XP:0,MISS:0,n:0},chk:0};
export function installO11(){
  const prs=globalThis.__O4STEP,p0=globalThis.__ORACLE0,p1=globalThis.__ORACLE;
  let CUR=null,S=null,PA=null,ST=null,PENDW=null;
  const stack=new Map(),live=[];
  const stdOnly=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  // ----- ganchos de ataque
  globalThis.__ORACLE0=(g,ctx)=>{if(p0)p0(g,ctx);try{
    for(const q of live)q.nested=true;
    if(!stdOnly(g)||ctx.defender.armored)return;
    const A=g.players[ctx.attacker.owner].units[ctx.attacker.unit],D=g.players[ctx.defender.owner].units[ctx.defender.unit];
    if(process.env.O11TRACE){let v=D.damage||0;Object.defineProperty(D,'damage',{configurable:true,enumerable:true,get(){return v;},set(x){if(x<v)console.log('O11TRACE baja',D.name,v,'→',x,JSON.stringify({pt:g.pending&&g.pending.type,req:g.pending&&g.pending.sub&&g.pending.sub.request&&{t:g.pending.sub.request.type,tok:g.pending.sub.request.token,tokens:g.pending.sub.request.tokens,char:g.pending.sub.request.char},att:ctx.attacker.unit,def:ctx.defender.unit,last:g.log.slice(-2).map(e=>e&&(e.text||e.t))}));v=x;}});}
    const rec={logIdx:g.log.length,A:{d:A.damage||0,w:!!A.wounded,i:A.injuries||0,df:!!A.defeated,st:{...A.status}},D:{d:D.damage||0,w:!!D.wounded,i:D.injuries||0,df:!!D.defeated,st:{...D.status},cap:!!D.captured},
      an:A.name,dn:D.name,nested:false,Dref:D};stack.set(ctx.attacker,rec);live.push(rec);}catch(e){bad('oraculo11-excepcion',String(e&&e.stack||e).slice(0,220));}};
  globalThis.__ORACLE=(g,res,ctx)=>{if(p1)p1(g,res,ctx);try{
    const P=stack.get(ctx.attacker);if(!P)return;if(process.env.O11TRACE){for(const U of [g.players[ctx.defender.owner].units[ctx.defender.unit]]){const v=U.damage;Object.defineProperty(U,'damage',{value:v,writable:true,configurable:true,enumerable:true});}}stack.delete(ctx.attacker);const li=live.indexOf(P);if(li>=0)live.splice(li,1);O11.ataques++;
    const A=g.players[ctx.attacker.owner].units[ctx.attacker.unit],D=g.players[ctx.defender.owner].units[ctx.defender.unit];
    const kind=ctx.kind,as=ctx.attacker.stance&&ctx.attacker.stance[kind],tree=ctx.tree,ch=res.chosen||[];
    // la tirada inicial (entrada de registro 'roll' de ESTE ataque)
    let roll=null;for(let k=P.logIdx;k<g.log.length;k++){const e=g.log[k];if(e&&e.t==='roll'&&e.att===P.an&&e.tgt===P.dn&&e.kind===kind){roll=e;break;}}
    if(roll){cv('tirada');
      chk(roll.atk.every(f=>AF.has(f))&&roll.def.every(f=>DF.has(f)),'dados-caras','caras ilegales atk '+roll.atk+' def '+roll.def);
      if(P.A.st.DISARM)chk(!roll.atk.includes('XP'),'desarmado-sin-pericia','Desarmado pero la tirada de ataque trae pericia: '+roll.atk);
      if(P.D.st.EXPOSE&&process.env.O11DBG&&roll.def.includes('XP'))console.log('O11DBG expsp',JSON.stringify({a:P.an,d:P.dn,pre:P.D.st,log:g.log.slice(P.logIdx).map(e=>e&&(e.text||e.t)).slice(0,8)}));if(P.D.st.EXPOSE&&!/retira Expuesto de/.test(g.log.slice(P.logIdx).map(e=>e&&e.text||'').join(' ')))chk(!roll.def.includes('XP'),'expuesto-sin-pericia','Expuesto pero la tirada de defensa trae pericia: '+roll.def);
      if(!P.A.st.DISARM&&!P.D.st.EXPOSE){for(const f of roll.atk)DIST.a[f]++;DIST.a.n+=roll.atk.length;for(const f of roll.def)DIST.d[f]++;DIST.d.n+=roll.def.length;
        if(DIST.a.n+DIST.d.n>=DIST.chk+6000){DIST.chk=DIST.a.n+DIST.d.n;distCheck();}}}
    // el estado se pierde tras el ataque (si no lo vuelve a ganar durante él: texto del registro)
    const logTxt=g.log.slice(P.logIdx).map(e=>e&&e.text||'').join(' | ');
    if(P.A.st.DISARM){chk(!A.status.DISARM||/Desarmado/.test(logTxt.replace(/ya tiene Desarmado/g,'')),'desarmado-se-pierde','la Unidad sigue Desarmada tras el ataque');}
    if(P.D.st.EXPOSE){chk(!D.status.EXPOSE||/Expuesto/.test(logTxt),'expuesto-se-pierde','el defensor sigue Expuesto tras el ataque');}
    // Extenuado: tras atacar sufre 3 de daño y pierde la condición
    const healTok=ch.some(id=>/HEAL/.test(String(tree&&tree.nodes&&tree.nodes[id]&&tree.nodes[id][2])));
    if(P.A.st.STRAIN&&!P.A.w&&!P.A.df&&!healTok&&!P.nested){cv('extenuado');
      chk(!A.status.STRAIN||/Extenuado/.test(logTxt.replace(/ya tiene Extenuado/g,'')),'extenuado-se-pierde','sigue Extenuada tras atacar');
      if(!/puede curar|se cura|retira todo su daño|retira \d+ de daño|retira la condición STRAIN|pierde (?:el estado )?Extenuado/.test(logTxt))chk(A.wounded||A.defeated||A.damage>=P.A.d+3,'extenuado-3-dano',`Extenuada: daño ${P.A.d}→${A.damage} (<+3)`);}
    // Reserva de Daño: cota inferior = suma D del árbol elegido + D de la tabla de pericia + 1 por condición repetida
    if(tree&&tree.nodes&&!ctx.defender.armored){
      let lb=0;for(const id of ch)lb+=dOf(tree.nodes[id]&&tree.nodes[id][2]);
      const atkXP=(res.atk||[]).filter(f=>f==='XP').length;
      const swapT=kind==='melee'&&String(logTxt).includes('usa la Tabla de Pericia CaC de '+D.name);const tabA=swapT&&D.stance&&D.stance.melee?D.stance.melee.table:as&&as.table;
      for(const t of tabFor(tabA,atkXP))lb+=/^D\d+$/.test(t)?+t.slice(1):0;
      const immune=/immun/i.test(JSON.stringify(D.abilityImpl||[]))||Object.keys(D.immune||{}).length>0||Object.values(g.players[ctx.defender.owner].units).some(U2=>!U2.defeated&&/immun/i.test(JSON.stringify(U2.abilityImpl||[])));
      let dups=0;if(!(res.stTree?res.wTree:P.D.w)&&!immune&&!D.wounded&&!/queda Herida/.test(logTxt)){const seen={...(res.stTree||P.D.st)};for(const id of ch)for(const t of String(tree.nodes[id][2]).split('+')){const tk=t.trim();if(STATUSES.includes(tk)){if(seen[tk])dups++;else seen[tk]=true;}}}
      const lbAll=lb+dups;
      const claimProt=logTxt.includes(D.name+' (Protección) retira 1 daño de la reserva');
      const protSrc=(D.keywords||[]).includes('Protection')||JSON.stringify(D.tempKw||[]).includes('Protection')||Object.values(g.players[ctx.defender.owner].units).some(U2=>!U2.defeated&&/Protection|Protecci/.test(JSON.stringify(U2.abilityImpl||[])+JSON.stringify(U2.abilities||[])+JSON.stringify(U2.stance||{})+JSON.stringify(U2.stances||{})+JSON.stringify(U2.stanceData||{})))||/Protection/.test(JSON.stringify((globalThis.__GD&&globalThis.__GD.stanceData&&globalThis.__GD.stanceData[D.name])||{}));
      if(claimProt)chk(protSrc,'proteccion-fuente','el motor aplica Protección a '+P.dn+' pero ninguna carta de su bando la concede kw='+JSON.stringify(D.keywords||[])+' tmp='+JSON.stringify(D.tempKw||[])+' stance='+JSON.stringify(D.stance||null).slice(0,160));
      const ignoreProt=kind==='melee'&&/ignore_protection/.test(JSON.stringify(A.abilityImpl||[]));
      if((D.keywords||[]).includes('Protection')&&!ignoreProt&&lbAll>0&&!P.nested)chk(claimProt,'proteccion-aplicada','Protección estática de '+P.dn+' con Reserva de Daño ≥ '+lbAll+' y el motor no la aplica');
      const reducers=/split_damage|ignore_damage|prevent/i.test(JSON.stringify(D.abilityImpl||[]));
      if(reducers){cv('dano-con-reductores');}
      else{if(process.env.O11DBG&&res.dmg<lbAll-(claimProt?1:0))console.log('O11DBG cota',JSON.stringify({a:P.an,d:P.dn,kind,ch,opts:ch.map(i=>tree.nodes[i][2]),dmg:res.dmg,lb,dups,atkXP,kw:D.keywords,log:g.log.slice(P.logIdx).map(e=>e&&e.text).filter(Boolean).slice(-12)}));chk(res.dmg>=lbAll-(claimProt?1:0),'dano-reserva-cota',`Reserva de Daño ${res.dmg} < ${lbAll-(claimProt?1:0)} (árbol ${lb-tabLB(as,atkXP)}, tabla ${tabLB(as,atkXP)}, condiciones repetidas ${dups}) elegidas ${JSON.stringify(ch)} opts=${JSON.stringify(ch.map(i=>tree.nodes[i][2]))} stTree=${JSON.stringify(res.stTree||null)} preSt=${JSON.stringify(P.D.st)} postSt=${JSON.stringify(D.status)} inm=${immune} w=${P.D.w}/${D.wounded} prot=${claimProt}`);}
      // el daño llega a la Unidad
      const curas=/se cura|puede curar|retira todo su daño|retira \d+ de daño|Heal|HEAL/.test(logTxt.replace(/retira 1 daño de la reserva/g,''));
      if(!P.D.w&&!P.D.df&&!P.D.cap&&res.dmg>0&&!reducers&&!P.nested&&!curas){cv('dano-aplicado');
        const defHeals=/Tabla de Experiencia de defensa de/.test(logTxt)||/HEAL/.test(JSON.stringify((ctx.defender.stance&&ctx.defender.stance.defense&&ctx.defender.stance.defense.table)||[]));
        const eff=D.defeated||D.wounded?true:(defHeals?true:D.damage>=P.D.d+res.dmg);
        if(process.env.O11DBG&&!eff)console.log('O11DBG aplic',JSON.stringify({a:P.an,d:P.dn,kind,pre:P.D,post:{d:D.damage,w:D.wounded},dmg:res.dmg,log:g.log.slice(P.logIdx).map(e=>e&&e.text).filter(Boolean).slice(-10)}));chk(eff,'dano-aplicado-ok',`defensor daño ${P.D.d}→${D.damage} (herido ${D.wounded}) con Reserva de Daño ${res.dmg}`);}
      // condiciones ganadas (las distintas a las ya tenidas; defensor no inmune)
      if(!P.nested&&!immune&&!D.defeated&&!/Stalwart/i.test(JSON.stringify(D.abilityImpl||[]))&&!/HEAL/.test(JSON.stringify((ctx.defender.stance&&ctx.defender.stance.defense&&ctx.defender.stance.defense.table)||[]))){
        for(const id of ch)for(const t of String(tree.nodes[id][2]).split('+')){const tk=t.trim();
          const ES={STRAIN:'Extenuado',DISARM:'Desarmado',EXPOSE:'Expuesto',PIN:'Inmovilizado'}[tk];const veces=(logTxt.match(new RegExp('recibe '+ES,'g'))||[]).length;
          if(STATUSES.includes(tk)&&!P.D.st[tk]&&veces<2&&!/en lugar de ganar|ya tiene '+ES+'/.test(logTxt)&&!/es empujado|se mueve|avanza|DASH|JUMP|salta|cura|es inmune a|retira (Extenuado|Expuesto|Desarmado|Inmovilizado)/i.test(logTxt)){cv('condicion-ganada');if(process.env.O11DBG&&!D.status[tk])console.log('O11DBG cond',JSON.stringify({a:P.an,d:P.dn,tk,pre:P.D.st,post:D.status,log:g.log.slice(P.logIdx).map(e=>e&&e.text).filter(Boolean).slice(-10)}));chk(!!D.status[tk],'condicion-ganada-ok',`${tk} elegida en el árbol pero el defensor no la tiene tras el ataque`);}}}}
  }catch(e){bad('oraculo11-excepcion',String(e&&e.stack||e).slice(0,260));}};
  const tabLB=(as,n)=>{let s=0;for(const t of tabFor(as&&as.table,n))if(/^D\d+$/.test(t))s+=+t.slice(1);return s;};
  const distCheck=()=>{
    const ex={a:{CRIT:1/8,HIT:3/8,XP:2/8,MISS:2/8},d:{BLOCK:2/6,XP:2/6,MISS:2/6}};
    for(const [side,E] of [['a',ex.a],['d',ex.d]]){const n=DIST[side].n;for(const [f,p] of Object.entries(E)){const q=DIST[side][f]/n,sg=Math.sqrt(p*(1-p)/n);
      chk(Math.abs(q-p)<=6*sg+0.004,'dados-distribucion',`${side==='a'?'ataque':'defensa'} ${f}: ${(q*100).toFixed(2)}% (esperado ${(p*100).toFixed(2)}%) n=${n}`);}}};
  // ----- transiciones
  const proc=(g,la,a)=>{try{
    if(!stdOnly(g)){S=null;return;}
    if(CUR!==g||(S&&g.turn<S.turn)){CUR=g;S=null;PA=null;ST=null;PENDW=null;}
    O11.n++;globalThis.__O11G=g;
    try{if((la||[]).some(x=>x&&x.type==='TREE_PICK')&&live.length){const r0=live[live.length-1];if(r0&&!r0.stTree&&r0.Dref){r0.stTree={...r0.Dref.status};r0.wTree=!!r0.Dref.wounded;}}}catch(e){}
    const rq0=g.pending&&g.pending.sub&&g.pending.sub.request;
    const N={logLen:g.log.length,req:rq0?{type:rq0.type,token:rq0.token,tokens:rq0.tokens||[],char:rq0.char,chars:rq0.chars,healRange:rq0.healRange}:null,turn:g.turn,active:g.active,pt:g.pending&&g.pending.type,pu:g.pending&&g.pending.unit,U:snapU(g),dom:domL(g),cards:cardsOf(g),cur:g.current};
    for(const p of [0,1])for(const [id,u] of Object.entries(N.U[p])){if(u.virt)continue;
      // invariantes de estado
      if(u.df){chk(u.alive===0,'derrota-personajes',`${u.n} Derrotada con ${u.alive} personajes en el campo`);}
      else{
        chk(u.d>=0&&u.i>=0,'dano-no-negativo',`${u.n}: daño ${u.d} lesiones ${u.i}`);
        if(u.stam!=null&&u.stam<99){const s=sdbOf(u.n);const st=s&&s.stamina!=null?s.stamina:u.stam;
          if(u.w)chk(u.d>=st,'herida-umbral',`${u.n} Herida con daño ${u.d} < Aguante ${st}`);
          else chk(u.d<st,'herida-umbral',`${u.n} con daño ${u.d} ≥ Aguante ${st} y sin Herida`);}}}
    if(S){
      const sdOf=u=>{const s=sdbOf(u.n);return s&&s.stamina!=null?s.stamina:u.stam;},duOf=u=>{const s=sdbOf(u.n);return s&&s.durability!=null?s.durability:u.dur;};
      const newW=[0,0],newDef=[];
      for(const p of [0,1])for(const [id,u] of Object.entries(N.U[p])){const b=S.U[p][id];if(!b||u.virt)continue;
        if(b.w&&u.w){if(process.env.O11DBG&&u.d!==b.d)console.log('O11DBG hsd',JSON.stringify({PA,req:S.req,u:u.n,b:b.d,n:u.d,log:g.log.slice(-6).map(e=>e&&(e.text||e.t))}));chk(u.d===b.d||g.log.slice(-8).some(e=>/retira su ficha de Herida/.test(String(e&&(e.text||e.t||e)))),'herida-sin-dano',`${u.n} Herida: daño ${b.d}→${u.d} (no puede sufrirlo ni perderlo)`);}
        if(!b.w&&u.w){newW[p]++;cv('herida');chk(u.d>=sdOf(u),'herida-aguante',`${u.n} Herida con daño ${u.d} < Aguante ${sdOf(u)}`);}
        if(b.d>0&&u.d===0&&!b.w&&!u.df){cv('dano-a-cero');}   // cura total: legítima por Heal
        if(!b.df&&u.df){newDef.push([p,id]);cv('derrota');if(S.cards&&S.cards[p]&&S.cards[p].deck.includes(id))chk(N.cards[p].deck.includes(id),'derrota-carta-mazo',`${u.n} Derrotada: su carta salió del mazo antes de revelarse (SWP01: se retira al revelarla)`);
          chk(u.i>=duOf(u),'derrota-lesiones',`${u.n} Derrotada con Lesiones ${u.i} < Resistencia ${duOf(u)}`);}
        if(b.df&&!u.df)bad('derrota-revive',`${u.n} deja de estar Derrotada`);
        if(u.i<b.i){cv('lesion-baja:'+(PA&&PA.type));}
        if(u.i>b.i+1||(u.i===b.i+1&&!(b.w&&!u.w)&&!(PA&&/PLOY|TACTIC|ADV|JAIL|EFFECT|REACTION|ACTION|PICK|TARGET|CHOICE|ACTIVATE|TAKE|END/.test(PA.type||'')))){cv('lesion-sube-otro:'+(PA&&PA.type));}
      }
      // CURACIÓN (SWP01 «Personal Effect Icons»: Heal): sólo con el efecto Curar; quita 1 de Daño o 1 condición de su Unidad o de otra aliada a Alcance 2 (3 con efectos que lo amplían)
      if(PA&&PA.type==='PERSONAL_HEAL'){cv('cura');const rq=S.req;
        const tok=rq&&(rq.token==='HEAL'||(rq.tokens||[]).includes('HEAL'));
        chk(!!tok,'cura-solo-con-efecto-curar',`PERSONAL_HEAL con la petición ${rq?rq.type+'/'+rq.token:'ninguna'}`);
        const hc=rq&&g.chars[rq.char||(rq.chars||[])[0]],tc=g.chars[PA.char];
        if(hc&&tc){const same=hc.owner===tc.owner&&hc.unit===tc.unit;const R={2:76.2,3:152.4,4:203.2,5:254}[rq.healRange||2]||76.2;
          const gap=Math.hypot(hc.x-tc.x,hc.y-tc.y)-hc.r-tc.r;
          chk(hc.owner===tc.owner&&(same||(((rq.chars||[]).some(x=>g.chars[x]&&g.chars[x].unit===tc.unit))||gap<=R+1e-6)),'cura-aliado-alcance',`cura de ${hc.id} a ${tc.id}: dueños ${hc.owner}/${tc.owner} separación ${gap.toFixed(1)} mm (máx ${R})`);
          const b=S.U[tc.owner][tc.unit],n=N.U[tc.owner][tc.unit];
          const lgS=g.log.slice(S.logLen||0).map(e=>e&&e.text).filter(Boolean).join(' // ');
          if(PA.what==='damage'){if(!/sufre \d+ de daño|en su lugar/.test(lgS))chk(!b.w&&n.d===Math.max(0,b.d-1),'cura-quita-1-dano',`${n.n}: daño ${b.d}→${n.d} (herida ${b.w})`);}
          else chk(b.st[PA.what]&&(!n.st[PA.what]||/ recibe |ya tiene /.test(lgS)),'cura-quita-condicion',`${n.n}: ${PA.what} ${JSON.stringify(b.st)}→${JSON.stringify(n.st)}`);}}
      // Momentum por Herida
      const gano=g.log.slice(S.logLen).some(e=>e&&e.t==='confrontation_won')||g.pendingWin!=null;
      for(const p of [0,1])if(newW[p]>0&&N.dom[1-p]>=S.dom[1-p]&&!gano){const o=1-p;const full=Math.max(0,8-S.dom[o]),inc=N.dom[o]-S.dom[o];
        if(process.env.O11DBG&&!(inc>=Math.min(newW[p],full)))console.log('O11DBG mom',JSON.stringify({p,S:S.dom,N:N.dom,PA:PA&&PA.type,log:g.log.slice(-8).map(e=>e&&(e.text||JSON.stringify(e)))}));chk(inc>=Math.min(newW[p],full),'herida-momentum',`${newW[p]} Unidad(es) del J${p+1} Heridas: Momentum de J${o+1} ${S.dom[o]}→${N.dom[o]}`);}
      // la Herida de la Unidad activa termina su activación
      if(g.current!=null&&S.cur===g.current&&S.U[N.active]&&S.U[N.active][g.current]&&!S.U[N.active][g.current].w&&N.U[N.active][g.current]&&N.U[N.active][g.current].w&&N.turn===S.turn){PENDW={turn:N.turn,unit:g.current,p:N.active};cv('herida-activa');}
      if(PENDW&&N.turn===PENDW.turn&&N.pt==='ACTIVATION'&&N.pu===PENDW.unit&&N.active===PENDW.p&&N.U[PENDW.p][PENDW.unit]&&N.U[PENDW.p][PENDW.unit].w&&!g.pending.sub){
        const tipos=[...new Set((la||[]).map(x=>x&&x.type))];
        chk(tipos.every(t=>t==='END_ACTIVATION'),'herida-termina-activacion',`${N.U[PENDW.p][PENDW.unit].n} quedó Herida durante su activación y aún puede: ${tipos.join(',')}`);PENDW=null;}
      if(PENDW&&N.turn!==PENDW.turn)PENDW=null;
      // frontera de Turno: Derrota y cartas de Orden
      if(N.pt==='ORDER_CHOICE'){cv('frontera-turno');
        for(const p of [0,1])for(const [id,u] of Object.entries(N.U[p])){if(u.virt||u.df)continue;
          if(id!==(S&&S.cur)&&id!==N.cur){if(u.i>=duOf(u)&&duOf(u)<99)cv('derrota-diferida-no-activa');continue;}  // SWP01 «Becoming Defeated»: «After a Unit's activation, if the Unit has Injured tokens ≥ Durability, it is Defeated» — sólo la Unidad que acaba de activarse
          chk(!(u.i>=duOf(u)&&duOf(u)<99),'derrota-pendiente',`${u.n}: Lesiones ${u.i} ≥ Resistencia ${duOf(u)} y no está Derrotada al empezar el Turno`);}
        for(const p of [0,1])for(const [id,u] of Object.entries(N.U[p])){if(!u.df||u.virt)continue;const c=N.cards[p];
          if(process.env.O11DBG&&!(!c.disc.includes(id)&&c.res!==id&&c.rv!==id))console.log('O11DBG carta',JSON.stringify({id,c,pt:N.pt,PA:PA&&PA.type,log:g.log.slice(-6).map(e=>e&&(e.text||e.t))}));chk(!c.disc.includes(id)&&c.res!==id&&(c.deck.includes(id)||c.rem.includes(id)),'derrota-carta',`${u.n} Derrotada con su carta de Orden en descarte/reserva o perdida`);}}
    }
    S=N;PA=a;
  }catch(e){bad('oraculo11-excepcion',String(e&&e.stack||e).slice(0,260));}};
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);proc(g,la,a);};
}
