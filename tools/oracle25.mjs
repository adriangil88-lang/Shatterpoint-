// ORÁCULO 25 (vigésima quinta auditoría; independiente). Dominio: VUELTA DE LA CARTA DE POSTURA (FLIP) — reglas §4 (p.11-14; spec 34-40), §15 (activación), §3 (Fuerza).
//  La IA nunca elegía FLIP (O22: 0 usos en 3661 ofertas), por eso el arnés lo FUERZA ahora (`globalThis.__FORCEACT`, sólo en partidas de auditoría sin aprendizaje, ~55 % de las ofertas) y este oráculo
//  juzga, con la carta como único esperado (ui/data/game_data.json, nunca el motor):
//   `flip-cara` (la Postura activa pasa a la cara pedida y su contenido = el de la carta), `flip-otra-cara` (no es la que ya estaba activa), `flip-no-accion-ni-fuerza` (no gasta acción, Fuerza ni cambia fichas/daño/posiciones/estados de nadie),
//   `flip-anuncio`, `flip-una-vez` (tras girar no se vuelve a ofrecer en la activación), `flip-oferta-completa` (en el menú de la activación se ofrece exactamente la otra cara si la unidad es de doble cara y aún no giró),
//   `flip-ataque-cara` / `flip-defensa-cara` (el ataque/defensa posterior usa árbol, puntuaciones y tablas de la cara nueva), `flip-persiste` (la cara girada sigue activa hasta otra causa anunciada, también en activaciones y turnos posteriores),
//   `flip-dados-ataque/defensa` (tirada ≥ puntuación de la cara nueva).
import fs from 'fs';
export const O25={n:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O25.V[k]=(O25.V[k]||0)+1;(O25.ex[k]=O25.ex[k]||[]).length<6&&O25.ex[k].push(String(m).slice(0,900));};
const good=k=>{O25.ok[k]=(O25.ok[k]||0)+1;};const cv=k=>{O25.cov[k]=(O25.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
export const NO_VERIFICADO25=[
  'Giro en MITAD de otro efecto («en cualquier momento de su activación»): el motor sólo lo ofrece en el menú de la activación y durante las Tácticas; no se exige más (el libro no define otros momentos concretos). Se verifica sólo lo que el motor ofrece.',
  'Palabras clave dependientes de la Postura (`stance_keywords`: Impact/Sharpshooter por cara) y descuentos «first_discount_stance»: su aplicación tras el giro la cubren O18/O15 con las reglas de cada carta; aquí sólo se comprueba que la cara es la de la carta.',
  'Capacidad de «Concentración al girar» (STANCE_FOCUS): se acepta cualquier decisión; el coste/efecto lo audita O13.',
  'Giro causado por capacidades de otra Unidad (CHANGE_STANCE): lo cubre `postura-cambio-sin-causa` de O22; aquí no se fuerza.',
  'Giro de la IA: el arnés lo fuerza al azar; QUÉ cara conviene girar y cuándo lo aprende la política (autoaprendizaje), no se audita.',
  'Unidades de una sola cara, Posturas `placeholder`, Key Operations y Limited Engagement (el arnés sólo conecta el modo estándar).',
];
const DATA=JSON.parse(fs.readFileSync(new URL('../ui/data/game_data.json',import.meta.url)));
const NORM=n=>String(n).toLowerCase().replace(/[^a-z0-9]/g,'');const BYN=Object.fromEntries(Object.entries(DATA).map(([k,v])=>[NORM(k),[k,v]]));
const dataOf=(name,key)=>{const e=BYN[NORM(name)];if(!e)return null;const d=e[1];const k=d.stances.find(x=>x.endsWith('|'+key))||e[0]+'|'+key;return d.stanceData?d.stanceData[k]:null;};
const expDef=(sd,kind)=>{if(!sd)return null;if(kind==='melee')return sd.melee?+sd.melee.def:null;if(kind==='ranged')return sd.ranged?+sd.ranged.def:(sd.ranged_def!=null?+sd.ranged_def:null);return null;};
const expAtk=(sd,kind)=>{if(!sd)return null;const t=sd[kind];return t?+t.atk:null;};
const SJ=x=>JSON.stringify(x||null);
export function installO25(){
  const prs=globalThis.__O4STEP,pa=globalThis.__O4AFT,p0=globalThis.__ORACLE0,p1=globalThis.__ORACLE;
  const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  let CUR=null,SN=null,PEND=null,FLP=null,KEY=null,seedR=12345;const rnd=()=>{seedR=(seedR*1103515245+12345)&0x7fffffff;return seedR/0x7fffffff;};
  const snap=g=>{const o={};for(const p of [0,1]){const P=g.players[p];o['f'+p]=P.force&&P.force.cur;for(const u of Object.values(P.units)){const c={};for(const k of Object.keys(u))if(!['stance','stanceKey','stances'].includes(k)&&typeof u[k]!=='function')c[k]=u[k];o[p+':'+u.id]=c;}}
    o.chars=g.chars;const pd=g.pending||{};o.pd={au:pd.actionsUsed,u:pd.unit,t:pd.type,p:pd.player};try{return JSON.stringify(o,(k,v)=>(k==='abilityImpl'||k==='stances'||k==='stance')?undefined:v);}catch(e){return null;}};
  const keys=g=>{const o={};for(const p of [0,1])for(const u of Object.values(g.players[p].units))if(u.stances&&!u.virtual)o[p+':'+u.id]=u.stanceKey;return o;};
  globalThis.__FORCEACT=(g,la,a)=>{try{if(process.env.NOFORCE)return null;if(!std(g)||!g.pending||g.pending.type!=='ACTIVATION')return null;const fl=la.filter(x=>x.type==='FLIP');if(!fl.length||a.type==='FLIP')return a.type==='FLIP'?null:null;if(rnd()<0.55)return fl[Math.floor(rnd()*fl.length)];}catch(e){}return null;};
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{SN=null;PEND=null;if(!std(g))return;
    if(CUR!==g){CUR=g;O25.n++;FLP={};KEY=keys(g);}
    const pd=g.pending;if(!pd)return;
    // cambios de cara respecto al último paso (persistencia)
    const K=keys(g);for(const id of Object.keys(K)){if(KEY[id]!==K[id]&&FLP.units&&FLP.units[id]!=null&&!(a&&0)){/* cambio posterior de una unidad ya girada: debe tener causa anunciada */const u=g.players[+id[0]].units[id.slice(2)];const ls=g.log.slice(-12).map(e=>e&&e.text).filter(Boolean);cv('flip-persiste-cambio');chk(ls.some(l=>l.includes(u.name)&&/Postura/.test(l)),'flip-persiste',`${u.name}: ${KEY[id]}→${K[id]} tras girar sin anuncio`);FLP.units[id]=K[id];}}
    if(FLP.units)for(const id of Object.keys(FLP.units))if(K[id]===FLP.units[id])good('flip-persiste');
    KEY=K;
    const flips=la.filter(x=>x.type==='FLIP');
    if(pd.type==='ACTIVATION'){const u=g.players[pd.player].units[pd.unit];
      if(u&&!pd.sub&&u.stances&&!(pd.tactics&&pd.tactics.length)&&!pd.freeActive){const dbl=Object.keys(u.stances).length>1,kk=g.turn+'|'+pd.player+'|'+pd.unit;cv('flip-menu');
        const want=(dbl&&!pd.flipped)?Object.keys(u.stances).filter(k=>k!==u.stanceKey).sort():[];
        if(la.length>1&&la.some(x=>x.type==="END_ACTIVATION"))chk(JSON.stringify(flips.map(x=>x.key).sort())===JSON.stringify(want),'flip-oferta-completa',`${u.name}: ofertas ${flips.map(x=>x.key)} esperadas ${want} (doble ${dbl}, girada ${pd.flipped}) pd=${Object.keys(pd).join(',')} la=${[...new Set(la.map(x=>x.type))].join(',')} stances=${Object.keys(u.stances)} act=${u.stanceKey}`);
        if(FLP[kk]&&la.some(x=>x.type==='END_ACTIVATION'))chk(flips.length===0,'flip-una-vez',`${u.name}: FLIP ofrecido tras girar en la activación (turno ${g.turn})`);}}
    else chk(flips.length===0,'flip-oferta-completa',`FLIP ofrecido con pending ${pd.type}`);
    if(a&&a.type==='FLIP'&&pd.type==='ACTIVATION'){const u=g.players[pd.player].units[pd.unit];cv('flip-ejecutado');
      PEND={p:pd.player,unit:pd.unit,key:a.key,from:u.stanceKey,name:u.name,n:Object.keys(u.stances).length,ll:g.log.length,fl:g.players[pd.player].force.cur,au:JSON.stringify(pd.actionsUsed)};SN=snap(g);}
  }catch(e){bad('oraculo25-excepcion',String(e&&e.stack||e).slice(0,300));}};
  globalThis.__O4AFT=(g,a)=>{if(pa)pa(g,a);try{if(!PEND||g!==CUR||!std(g))return;const P=PEND;PEND=null;const u=g.players[P.p].units[P.unit],sd=dataOf(P.name,P.key);
    chk(u.stanceKey===P.key&&P.key!==P.from&&P.n>1,'flip-otra-cara',`${P.name}: ${P.from}→${u.stanceKey} pedido ${P.key}`);
    chk(sd&&SJ(u.stance)===SJ(sd),'flip-cara',`${P.name}/${P.key}: la Postura activa no es la de la carta`);
    const s2=snap(g);const ok=!!(SN&&s2&&SN===s2);let det='';if(!ok)det=SN&&s2?(()=>{let i=0;while(i<SN.length&&i<s2.length&&SN[i]===s2[i])i++;return SN.slice(Math.max(0,i-60),i+80)+' ⇒ '+s2.slice(Math.max(0,i-60),i+80);})():'sin instantánea';
    chk(ok,'flip-no-accion-ni-fuerza',`${P.name}: el giro cambió estado/fuerza/acciones :: ${det}`);
    chk(g.players[P.p].force.cur===P.fl,'flip-no-accion-ni-fuerza',`${P.name}: Fuerza ${P.fl}→${g.players[P.p].force.cur}`);
    const lines=g.log.slice(P.ll).map(e=>e&&e.text).filter(Boolean);chk(lines.some(l=>l.includes(P.name)&&l.includes(P.key)&&/Postura/.test(l)),'flip-anuncio',`${P.name}: sin anuncio del giro a ${P.key}`);
    FLP[g.turn+'|'+P.p+'|'+P.unit]=1;(FLP.units=FLP.units||{})[P.p+':'+P.unit]=P.key;
  }catch(e){bad('oraculo25-excepcion',String(e&&e.stack||e).slice(0,300));}};
  // ataques y defensas con la cara girada
  const LK=new Map();
  globalThis.__ORACLE0=(g,ctx)=>{if(p0)p0(g,ctx);try{if(g!==CUR||!std(g))return;const A=g.players[ctx.attacker.owner].units[ctx.attacker.unit],D=g.players[ctx.defender.owner].units[ctx.defender.unit];if(!A||!D)return;
    const flipped=!!(FLP&&FLP.units&&(FLP.units[ctx.attacker.owner+':'+ctx.attacker.unit]!=null||FLP.units[ctx.defender.owner+':'+ctx.defender.unit]!=null));
    LK.set(ctx.attacker,{an:A.name,ak:A.stanceKey,dn:D.name,dk:D.stanceKey,li:g.log.length,fx:ctx.attacker.fixedAtk,fl:flipped,adis:!!(A.status&&A.status.DISARM),dexp:!!(D.status&&(D.status.EXPOSE||D.status.PIN)),ast:SJ(ctx.attacker.stance),dst:SJ(ctx.defender.stance),kind:ctx.kind||null});}catch(e){bad('oraculo25-excepcion',String(e&&e.stack||e).slice(0,300));}};
  globalThis.__ORACLE=(g,res,ctx)=>{if(p1)p1(g,res,ctx);try{const P=LK.get(ctx.attacker);if(!P)return;LK.delete(ctx.attacker);if(g!==CUR||!std(g)||!P.fl)return;
    const sl=g.log.slice(P.li),lines=sl.map(e=>e&&e.text).filter(Boolean);if(lines.some(l=>/Postura|Emplaz|emplaz/.test(l)))return;cv('flip-ataque-juzgado');
    const sa=dataOf(P.an,P.ak),sdf=dataOf(P.dn,P.dk);
    if(sa&&P.fx==null)chk(P.ast===SJ(sa),'flip-ataque-cara',`${P.an}/${P.ak}: el ataque usó una Postura ≠ la cara activa de la carta`);
    if(sdf)chk(P.dst===SJ(sdf),'flip-defensa-cara',`${P.dn}/${P.dk}: la defensa usó una Postura ≠ la cara activa de la carta`);
    let roll=null;for(const e of sl)if(e&&e.t==='roll'&&e.att===P.an&&e.tgt===P.dn){roll=e;break;}
    if(roll&&!/Desarmad|Expuest/.test(lines.join(' '))){const ea=expAtk(sa,roll.kind),ed=expDef(sdf,roll.kind);
      if(ea!=null&&P.fx==null&&roll.atk.length>0&&!P.adis)chk(roll.atk.length>=ea,'flip-dados-ataque',`${P.an}/${P.ak}: ${roll.atk.length} dados < ${ea}`);
      if(ed!=null&&!P.dexp)chk(roll.def.length>=ed,'flip-dados-defensa',`${P.dn}/${P.dk}: ${roll.def.length} dados < ${ed} :: ${P.an}/${P.ak} ${roll.kind} :: ${lines.slice(0,7).join(" // ").slice(0,600)}`);}
  }catch(e){bad('oraculo25-excepcion',String(e&&e.stack||e).slice(0,300));}};
}
export async function staticAudit25(){
  try{let dbl=0;for(const [name,d] of Object.entries(DATA)){const ks=(d.stances||[]).filter(k=>d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged));if(ks.length>1){dbl++;cv('flip-unidad-doble');chk(new Set(ks.map(k=>JSON.stringify(d.stanceData[k]))).size===ks.length,'flip-estatico-caras-distintas',`${name}: dos caras idénticas`);}}
    chk(dbl>0,'flip-estatico-hay-dobles','ninguna Unidad de doble cara en los datos');
  }catch(e){bad('oraculo25-excepcion-estatico',String(e&&e.stack||e).slice(0,300));}
}
