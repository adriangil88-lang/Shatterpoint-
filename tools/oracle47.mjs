// ORÁCULO 47 (cuadragésima séptima auditoría; independiente). VENTAJAS DE CAMPAÑA en Key Operations (DOC18/DOC23), desde el TEXTO transcrito de las cartas:
//  a-dados-atq / d-dados-def : nº EXACTO de dados de ataque / defensa = base de la Postura (+ Concentración, Sharpshooter/Impact) + dados de Ventajas (Unexpected Attack +2 si la Carta de Orden del defensor está en Mazo o reserva; Vendetta +3 contra Unidad Veterana; Driven +1 al atacar a quien disputa / +1 al defender si el atacante disputa; Bulwark +1 si el propio personaje disputa; Imposing +1 en cuerpo a cuerpo; Down But Not Out +2 por ficha de Herida/Lesión; Hidden Cache +1 a G2 de la Cache; Nothing to Lose/Ruthless +3 si se anuncian) y la cara extra de Superior Equipment (+1 resultado).
//  v-sin-condicion  : «Vendetta» cambia PERICIA→FALLO sólo si el defensor NO es Veterano y alguna Unidad Veterana enemiga no está Herida.
//  c-cover-sobra    : con Convincing Cover y su Carta de Orden en Mazo o reserva no se ofrece ningún ataque a distancia contra esa Unidad.
//  f-fuerza-max     : Strong with the Force: Fuerza máxima inicial = 3 + 1.
import fs from 'fs';
export const O47={n:0,V:{},ok:{},ex:{},cov:{}};
export const NO_VERIFICADO47=[
 'Disputar un objetivo (Driven, Bulwark, Down But Not Out) se toma de objectives.contesting del motor (se audita de forma independiente en los oráculos 20/21, sólo modo estándar).',
 'Exactitud sólo si el equipo no tiene otras fuentes de dados (cond_dice, aura_dice, ally_attack_dice, reactivas que añaden dados) y sin ataques anidados, de Ataque fijo, Desarmados o reactivas; Inspiring Leader no se audita.',
 'Defensor Expuesto (Expose): se descartan sus resultados de PERICIA de la tirada de defensa y la longitud ya no es verificable: se omite d-dados-def.',
 'Vendetta PERICIA→FALLO: sólo se comprueba que NO se aplique sin condición (no se conoce la tirada previa).',
 'Capacidades de Ventajas que no cambian dados (Skulk, Stalwart, Scrappy, Fortified Position, Silver Tongued, Special Surprise, Operator, Escape Lines, etc.) siguen sin auditoría dinámica.',
 'Convincing Cover: se toma «a distancia» de la traducción de la carta; el OCR original perdió el icono.',
];
const bad=(k,m)=>{O47.V[k]=(O47.V[k]||0)+1;(O47.ex[k]=O47.ex[k]||[]).length<6&&O47.ex[k].push(String(m).slice(0,1200));};
const good=k=>{O47.ok[k]=(O47.ok[k]||0)+1;};const cv=k=>{O47.cov[k]=(O47.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json','utf8'));
const stn=U=>{const d=D[U.name||U.id];if(!d||!d.stanceData)return null;const e=Object.entries(d.stanceData).find(([k])=>k.endsWith('|'+U.stanceKey));return e?e[1].stance:null;};
const parts=ab=>{const im=ab.impl;if(!im)return[];return im.type==='multi'?(im.parts||[]):[im];};
const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-(a.r||0)-(b.r||0));
const isKO=g=>!!(g.adv&&g.meter&&g.meter.ko!==undefined||g.mode==='keyops'||g.op);
const names=(g,p)=>(g.adv&&g.adv[p]&&g.adv[p].names)||[];
const holds=(g,p,uid,n)=>!!(g.adv&&g.adv[p]&&g.adv[p].unit===uid&&g.adv[p].names.includes(n));
const isVet=(g,p,uid)=>!!(g.adv&&g.adv[p]&&g.adv[p].unit===uid&&g.adv[p].names.length>0);
const inDeckOrRes=(g,p,uid)=>{const P=g.players[p];return P.deck.some(c=>c&&c.unit===uid)||!!(P.reserve&&P.reserve.unit===uid);};
export function installO47(){
  const p0=globalThis.__ORACLE0,p1=globalThis.__ORACLE,ps=globalThis.__O47STEP;let CUR=null,SNAP=null,ATKS=null;const LK=new Map(),live=[];
  globalThis.__O47STEP=(g,la,a)=>{if(ps)ps(g,la,a);try{if(!g.adv||!g.op)return;if(CUR!==g){CUR=g;O47.n++;
      for(const p of [0,1])if(names(g,p).includes('Strong with the Force')){cv('f-fuerza');chk(g.players[p].force.max===4,'f-fuerza-max',()=>`Strong with the Force: Fuerza máxima ${g.players[p].force.max}, esperado 4`);}}
    SNAP=Object.fromEntries(Object.values(g.chars).map(c=>[c.id,!!c.focus]));if(a&&a.type==='ATTACK')ATKS=SNAP;
    for(const x of la||[]){if(x.type!=='ATTACK'||x.kind!=='ranged')continue;const T=g.chars[x.target];if(!T)continue;if(holds(g,T.owner,T.unit,'Convincing Cover')&&inDeckOrRes(g,T.owner,T.unit)){cv('c-cover');chk(false,'c-cover-sobra',()=>`ataque a distancia ofrecido contra ${T.id} con Convincing Cover y Carta de Orden en Mazo/reserva`);}else if(holds(g,T.owner,T.unit,'Convincing Cover'))cv('c-cover-libre');}
  }catch(e){console.log('O47ERR',e.stack||e);}};
  globalThis.__ORACLE0=(g,ctx)=>{if(p0)p0(g,ctx);try{if(!g.adv||!g.op||g!==CUR)return;
    const ao=ctx.attacker.owner,A=g.players[ao].units[ctx.attacker.unit],do_=ctx.defender.owner,Dn=g.players[do_].units[ctx.defender.unit];if(!A||!Dn)return;
    const AC=g.chars[ctx.attacker.char],DC=g.chars[ctx.defender.char];if(!AC||!DC)return;
    const kind=ctx.kind,st=ctx.attacker.stance&&ctx.attacker.stance[kind];const SS=ATKS||SNAP;const conoce=!!(SS&&ctx.attacker.char in SS);
    const fo=conoce&&!!SS[ctx.attacker.char]&&!!ctx.attacker.combatAction;
    const CONT=(c)=>(g.objectives||[]).some(o=>o.active&&globalThis.__ENG_CONT(g,o)[c.owner].some(x=>x.id===c.id));
    const BADA=/cond_dice|spend_force_dice|ally_attack_dice|dice_for_ally_damage|joint_engage_dice|dmg_for_dice|cond_keywords|aura_keywords|temp_kw|Inspiring Leader|aura_dice|add_defense_dice|boost|extra_dice|_face/;
    const teamOK=o=>Object.values(g.players[o].units).every(u=>!BADA.test(JSON.stringify((D[u.name]&&D[u.name].abilityImpl)||[])));
    // dados de Ventajas del atacante (texto)
    let ba=0,bd=0,dbA=false;const nm=[];
    const ownA=g.adv[ao]&&g.adv[ao].unit===A.id?g.adv[ao].names:[],ownD=g.adv[do_]&&g.adv[do_].unit===Dn.id?g.adv[do_].names:[];
    const tok=u=>(u.injuries||0)+(u.wounded?1:0);
    const cache=(c,o)=>(g.advTokens||[]).some(t=>t.kind==='cache'&&t.owner===o&&gap(c,{x:t.x,y:t.y,r:0})<=76.2+1e-6);
    for(const n of ownA){if(n==='Unexpected Attack'&&inDeckOrRes(g,do_,Dn.id))ba+=2;if(n==='Vendetta'&&isVet(g,do_,Dn.id))ba+=3;if(n==='Driven'&&CONT(DC))ba+=1;if(n==='Bulwark'&&CONT(AC))ba+=1;if(n==='Imposing'&&kind==='melee')ba+=1;if(n==='Down But Not Out')dbA=true;if(n==='Hidden Cache'&&cache(AC,ao))ba+=1;nm.push(n);}
    for(const n of ownD){if(n==='Driven'&&CONT(AC))bd+=1;if(n==='Bulwark'&&CONT(DC))bd+=1;if(n==='Down But Not Out')bd+=2*tok(Dn);if(n==='Hidden Cache'&&cache(DC,do_))bd+=1;}
    const se=ownA.includes('Superior Equipment')?1:0,sd=ownD.includes('Superior Equipment')?1:0;
    const dsOf=s=>s[kind]||(kind==='ranged'&&s.ranged_def!=null?{...s.melee,def:+s.ranged_def}:s.melee);const dst=ctx.defender.stance&&dsOf(ctx.defender.stance);
    const vend=ownA.includes('Vendetta')&&!isVet(g,do_,Dn.id)&&Object.values(g.players[do_].units).some(V=>isVet(g,do_,V.id)&&!V.defeated&&!V.wounded);
    const rec={li:g.log.length,an:A.name,dn:Dn.name,kind,base:st?+st.atk:null,bdef:dst?+dst.def:null,fo,conoce,nested:live.length>0,fixed:ctx.attacker.fixedAtk!=null,dis:!!(A.status&&A.status.DISARM),aSt:stn(A),ba,bd,se,sd,vend,okA:teamOK(ao)&&!((A.tempKw||[]).length),okD:teamOK(do_),nm,vetD:isVet(g,do_,Dn.id),expD:!!(Dn.status&&Dn.status.EXPOSE),dbA,tokA:tok(A),wA:!!A.wounded,anyV:Object.values(g.players[do_].units).some(V=>isVet(g,do_,V.id)&&!V.defeated&&!V.wounded)};
    if(process.env.O47DBG)console.log('O47DBG',A.name,Object.values(g.players[ao].units).map(u=>u.name+':'+(BADA.exec(JSON.stringify((D[u.name]&&D[u.name].abilityImpl)||[]))||[''])[0]+':'+JSON.stringify(A.tempKw)));
    for(const x of live)x.nested=true;live.push(rec);LK.set(ctx.attacker,rec);
  }catch(e){console.log('O47ERR',e.stack||e);}};
  globalThis.__ORACLE=(g,res,ctx)=>{if(p1)p1(g,res,ctx);try{const P=LK.get(ctx.attacker);if(!P)return;LK.delete(ctx.attacker);const i=live.indexOf(P);if(i>=0)live.splice(i,1);if(!g.adv||!g.op)return;
    const slice=g.log.slice(P.li),lines=slice.map(e=>e&&e.text).filter(Boolean);let roll=null;for(const e of slice)if(e&&e.t==='roll'&&e.att===P.an&&e.tgt===P.dn&&e.kind===P.kind){roll=e;break;}
    if(!roll)return;
    const nvend=lines.some(t=>t.includes('«Vendetta»')&&/PERICIA/.test(t));if(nvend)chk(P.vend,'v-sin-condicion',()=>`${P.an}: «Vendetta» cambia PERICIA→FALLO sin condición (defensor veterano ${P.vetD}, veteranos enemigos sanos ${P.anyV})`);
    if(P.nested||P.fixed||P.dis||P.base==null||!P.conoce||lines.some(t=>/Desarmado/.test(t)&&t.includes(P.an))||lines.some(t=>/usa la reactiva|añade \d+ dado|dados a la tirada|Coordinated|Supporting/.test(t)&&!/«Nothing to Lose»|«Ruthless»/.test(t)))return;
    let adv3=0;for(const t of lines)if(/«(Nothing to Lose|Ruthless)»/.test(t)&&/añade 3 dados/.test(t))adv3+=3;
    let X=0,Xs=0;for(const ab of (D[P.an]&&D[P.an].abilityImpl)||[])for(const pt of parts(ab)){if(pt.type==='stance_keywords'&&pt.stance===P.aSt)for(const k of pt.keywords)if((k.k==='Sharpshooter'&&P.kind==='ranged')||(k.k==='Impact'&&P.kind==='melee'))X+=+k.arg||0;if(pt.type==='static_keywords')for(const k of pt.keywords||[])if((k.k==='Sharpshooter'&&P.kind==='ranged')||(k.k==='Impact'&&P.kind==='melee'))Xs+=+k.arg||0;}
    cv('atq-total');if(P.nm.length)cv('atq-con-ventaja');if(P.nm.length&&!P.okA)cv('gate-A-falla');if(P.nm.length&&P.okA){const dbn=P.dbA?2*(P.tokA+(!P.wA&&lines.some(t=>t===`${P.an} queda Herida.`)?1:0)):0;const esp=P.base+(P.fo?1+Xs+X:0)+P.ba+dbn+adv3+P.se;cv('a-dados');chk(roll.atk.length===esp,'a-dados-atq',()=>`${P.an} (${P.kind}, ${P.nm.join('+')}): ${roll.atk.length} dados de ataque; esperado ${esp} (Ataque ${P.base}${P.fo?` + 1 + ${Xs}+${X}`:''} + Ventajas ${P.ba}${adv3?` + ${adv3}`:''}${P.se?' + cara SE':''}) LOG: ${lines.slice(0,5).join(' // ')}`);}
    if(P.okD&&!P.expD&&P.bdef!=null&&!lines.some(t=>/defensa/.test(t)&&/añade/.test(t))&&(P.bd||P.sd)){const esp=P.bdef+P.bd+P.sd;cv('d-dados');chk(roll.def.length===esp,'d-dados-def',()=>`${P.dn}: ${roll.def.length} dados de defensa; esperado ${esp} (Defensa ${P.bdef} + Ventajas ${P.bd}${P.sd?' + cara SE':''}) atacante ${P.an} ${P.kind} dado-def=${JSON.stringify(roll.def)} atq=${JSON.stringify(roll.atk)} LOG: ${lines.slice(0,8).join(' // ')}`);}
  }catch(e){console.log('O47ERR',e.stack||e);}};
}
export function staticAudit47(){
  const s=fs.readFileSync('/home/claude/work/ui/engine/advantage.js','utf8');
  // cada ventaja que el texto transcrito dice que «añade N dados» debe tener un cond_dice con N dados en el DSL del motor
  const T={};for(const m of s.matchAll(/ '([^']+)':'([^']*)'/g))T[m[1]]=m[2];const exp={'Unexpected Attack':[2],'Vendetta':[3],'Driven':[1,1],'Bulwark':[1],'Imposing':[1],'Down But Not Out':[2],'Hidden Cache':[1]};
  for(const [n,ds] of Object.entries(exp)){const tx=T[n]||'';const found=[...tx.matchAll(/añad(?:e|en) (\d) dados?/g)].map(x=>+x[1]);cv('s-texto-'+n);chk(ds.every(d=>found.includes(d)),'s-dados-texto',()=>`${n}: texto transcrito ${JSON.stringify(found)} no contiene ${JSON.stringify(ds)}`);
    const dm=s.match(new RegExp("'"+n+"':\\[([^\\n]*)\\]"));const dsl=dm?[...dm[1].matchAll(/dice:(\d)/g)].map(x=>+x[1]):[];chk(ds.every(d=>dsl.includes(d)),'s-dados-dsl',()=>`${n}: DSL ${JSON.stringify(dsl)} no contiene ${JSON.stringify(ds)}`);}
}
