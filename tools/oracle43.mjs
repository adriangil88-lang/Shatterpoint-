// ORÁCULO 43 (cuadragésima tercera auditoría; independiente). TENAZ (Steadfast) con TODAS las fuentes condicionales que el oráculo 39 omitía:
//  fuentes: static_keywords, stance_keywords, cond_keywords {stance_name | unit_has_cover | unit_has_focus (= Resguardo) | char_contesting | engaged_enemy_role | vacía}, aura_keywords {tags, range, src_stance, src_engaged, src_not_wounded, cond char_contesting}.
//  Regla (Tenaz): el primer desplazamiento (Shove) del Árbol contra el personaje se ignora. Comprobación `t-tenaz-total`: anuncios de Tenaz == (hay fuente ∧ ≥1 DISPLACE de Árbol ? 1 : 0), con las condiciones recalculadas AQUÍ desde el estado previo al ataque (posiciones, fichas de Resguardo, Herida, objetivos Activos, Trabado por geometría de oracle40).
//  Disputa de objetivo (reglas de Objetivos): personaje vivo, no montado, su Unidad no Herida, a ≤ Alcance 2 (76,2 mm) del borde del objetivo ACTIVO.
import fs from 'fs';
import {engaged} from './oracle40.mjs';
export const O43={n:0,V:{},ok:{},ex:{},cov:{}};
export const NO_VERIFICADO43=[
 'Palabras clave temporales (tempKw/advs: Scrappy, Ventajas) y cualquier combinación con Unidades Heridas que disputen por «Down But Not Out»/Padmé: el caso se omite.',
 'Contenido exacto del Árbol de ataque: el número de DISPLACE sale del texto de los nodos elegidos (como oracle39); no se recalcula la tabla de Pericia (fromTable).',
 'Inmunidad a Desplazamiento (se omite el ataque) y estados cambiados DURANTE el ataque (fichas de Resguardo ganadas/perdidas entre la tirada y el desplazamiento): sólo se comparan los casos en que el estado previo y el posterior coinciden.',
 'Condiciones de fuente con claves no enumeradas (other, minion, in_reserve, role…) hacen que el caso se omita.',
];
const bad=(k,m)=>{O43.V[k]=(O43.V[k]||0)+1;(O43.ex[k]=O43.ex[k]||[]).length<6&&O43.ex[k].push(String(m).slice(0,1200));};
const good=k=>{O43.ok[k]=(O43.ok[k]||0)+1;};const cv=k=>{O43.cov[k]=(O43.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json','utf8'));
const R2=76.2,RNG={1:25.4,2:76.2,3:152.4,4:203.2,5:254};
const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-(b.r||0));
const parts=ab=>{const im=ab.impl;if(!im)return[];return im.type==='multi'?(im.parts||[]):[im];};
const stn=U=>{const d=D[U.name];if(!d||!d.stanceData)return null;const e=Object.entries(d.stanceData).find(([k])=>k.endsWith('|'+U.stanceKey));return e?e[1].stance:null;};
const vis=e=>!e.defeated&&e.placed!==false&&!e.mounted&&!e.hidden;
const KNOWN_COND=new Set(['stance_name','unit_has_cover','unit_has_focus','char_contesting','engaged_enemy_role']);
const KNOWN_AURA=new Set(['type','keywords','tags','range','src_stance','src_engaged','src_not_wounded','cond']);
export function installO43(){
  const p0=globalThis.__ORACLE0,p1=globalThis.__ORACLE;const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  let CUR=null;const LK=new Map(),stack=[];
  // estado previo al ataque
  const snapState=(g)=>{const ch={};for(const c of Object.values(g.chars))ch[c.id]={id:c.id,x:c.x,y:c.y,z:c.z||0,r:c.r,owner:c.owner,unit:c.unit,vis:vis(c),def:!!c.defeated,mounted:!!c.mounted,contestObj:(c.contestObj&&c.contestObj.length)?1:0};
    const U={};for(const P of g.players)for(const u of Object.values(P.units))U[P.units===undefined?'':g.players.indexOf(P)+':'+u.id]={wounded:!!u.wounded,cover:u.cover||0,stance:stn(u),role:u.role,tags:u.tags||[],defeated:!!u.defeated,name:u.name};
    return {ch,U,obj:(g.objectives||[]).map(o=>({x:o.x,y:o.y,r:o.r||0,active:!!o.active,id:o.id})),T:(g.terrain||[]).slice()};};
  globalThis.__ORACLE0=(g,ctx)=>{if(p0)p0(g,ctx);try{if(!std(g))return;if(CUR!==g){CUR=g;O43.n++;stack.length=0;}
    const nested=stack.length>0;for(const r of stack)r.hadNested=true;const rec={li:g.log.length,an:g.players[ctx.attacker.owner].units[ctx.attacker.unit]&&g.players[ctx.attacker.owner].units[ctx.attacker.unit].name,
      doo:ctx.defender.owner,du:ctx.defender.unit,dc:ctx.defender.char,ao:ctx.attacker.owner,kind:ctx.kind,nested,S:snapState(g)};
    const Dn=g.players[ctx.defender.owner].units[ctx.defender.unit];rec.dn=Dn&&Dn.name;rec.dtemp=Dn&&(((Dn.tempKw||[]).length>0)||((Dn.advs||[]).length>0));
    LK.set(ctx.attacker,rec);stack.push(rec);}catch(e){console.log('O43ERR',e.stack||e);}};
  globalThis.__ORACLE=(g,res,ctx)=>{if(p1)p1(g,res,ctx);try{const P=LK.get(ctx.attacker);if(!P)return;LK.delete(ctx.attacker);const i=stack.indexOf(P);if(i>=0)stack.splice(i,1);if(!std(g)||g!==CUR)return;
    if(P.nested||!res||!Array.isArray(res.chosen)||!ctx.tree||!ctx.tree.nodes)return;
    const Du=g.players[P.doo].units[P.du];if(!Du||P.dtemp)return;const S=P.S;const dch=S.ch[P.dc];if(!dch||!dch.vis)return;
    let k=0;for(const id of res.chosen){const n=ctx.tree.nodes[id];const t=Array.isArray(n)?n[2]:(n&&n.text)||'';if(/(^|\+)DISPLACE(\+|$)/.test(String(t)))k++;}
    const kE=(res.effects||[]).filter(e=>e&&e.token==='DISPLACE'&&!e.fromTable).length;if(kE!==k)cv('t-k-distinto');k=kE;if(process.env.O43DBG&&kE!==k)console.log('O43DBG',k,kE,JSON.stringify((res.effects||[]).map(e=>[e.token,e.fromTable,e.directed,e.dup])));
    let lines=g.log.slice(P.li).map(e=>e&&e.text).filter(Boolean);if(P.hadNested){const c=lines.findIndex((t,ix)=>ix>0&&/ ataca a .* \((a distancia|cuerpo a cuerpo)\)\.$/.test(t));if(c>=0){lines=lines.slice(0,c);cv('t-recorte-reactiva');}} // un ataque reactivo anidado escribe sus propios anuncios de Tenaz tras el principal
    if(lines.some(t=>t===`${P.dn} es inmune a Desplazamiento.`))return;
    const tenaz=lines.filter(t=>t===`${P.dn} (Tenaz) no es movido por el primer desplazamiento.`).length;
    // ¿el defensor no pudo ser desplazado por haber caído?
    if(Du.defeated||(g.chars[P.dc]&&g.chars[P.dc].defeated))return;
    const U0=S.U[P.doo+':'+P.du];if(!U0)return;if(!!U0.wounded!==!!Du.wounded){cv('t-herida-en-ataque');U0.wounded=!!Du.wounded;} // el daño se aplica ANTES del desplazamiento: la Unidad puede quedar Herida (pierde auras src_not_wounded y disputa)
    for(const u of Object.values(g.players[P.doo].units)){const x=S.U[P.doo+':'+u.id];if(x&&!!x.wounded!==!!u.wounded)x.wounded=!!u.wounded;}
    if((U0.cover||0)!==(Du.cover||0)){cv('t-estado-cambia');return;}
    const mineUnits=Object.values(g.players[P.doo].units).filter(u=>!u.defeated);
    const evalHas=(CH)=>{let known=true,has=false,why='';
    const contesting=(c)=>{if(!c.vis||c.mounted||c.contestObj)return null;const u=S.U[c.owner+':'+c.unit];if(!u||u.wounded||u.defeated)return u&&u.wounded?'herida':null;return S.obj.some(o=>o.active&&gap(c,o)<=R2+1e-9);};
    const condOkD=(cond,srcU,ch,CH)=>{for(const key of Object.keys(cond||{}))if(!KNOWN_COND.has(key))return undefined;
      let ok=true;
      if(cond.stance_name&&S.U[P.doo+':'+srcU.id].stance!==cond.stance_name)ok=false;
      if(cond.unit_has_cover&&!((S.U[P.doo+':'+srcU.id].cover||0)>0))ok=false;
      if(cond.unit_has_focus&&!((S.U[P.doo+':'+srcU.id].cover||0)>0))ok=false;
      if(cond.char_contesting){const r=contesting(ch);if(r===null&&ch.contestObj)return undefined;if(r==='herida')return undefined;if(!r)ok=false;}
      if(cond.engaged_enemy_role){const e=Object.values(CH).some(o=>o.owner!==ch.owner&&o.vis&&!S.U[o.owner+':'+o.unit].wounded&&S.U[o.owner+':'+o.unit].role===cond.engaged_enemy_role&&engaged(ch,o,S.T));if(!e)ok=false;}
      return ok;};
    for(const V of mineUnits){for(const ab of (D[V.name]&&D[V.name].abilityImpl)||[]){if(!JSON.stringify(ab.impl||{}).includes('Steadfast'))continue;
      for(const pt of parts(ab)){const j=JSON.stringify(pt);if(!j.includes('Steadfast'))continue;
        if(pt.type==='static_keywords'){if(V.id===Du.id&&(pt.keywords||[]).some(x=>x.k==='Steadfast'))has=true;}
        else if(pt.type==='stance_keywords'){if(V.id===Du.id&&pt.stance===S.U[P.doo+':'+V.id].stance&&pt.keywords.some(x=>x.k==='Steadfast'))has=true;}
        else if(pt.type==='cond_keywords'){if(!(pt.keywords||[]).includes('Steadfast'))continue;if(V.id!==Du.id)continue;const r=condOkD(pt.cond||{},V,CH[P.dc],CH);if(r===undefined)known=false;else if(r){has=true;why+=ab.name+';';}}
        else if(pt.type==='aura_keywords'){if(!(pt.keywords||[]).includes('Steadfast'))continue;if(Object.keys(pt).some(x=>!KNOWN_AURA.has(x))){known=false;continue;}
          const su=S.U[P.doo+':'+V.id];if(pt.src_not_wounded&&su.wounded)continue;if(pt.src_stance&&su.stance!==pt.src_stance)continue;
          if(pt.src_engaged){const eng=Object.values(CH).some(x=>x.owner===P.doo&&x.unit===V.id&&x.vis&&Object.values(CH).some(o=>o.owner!==P.doo&&o.vis&&!S.U[o.owner+':'+o.unit].wounded&&engaged(x,o,S.T)));if(!eng)continue;}
          if(!(pt.tags||[]).every(t=>(Du.tags||[]).includes(t)))continue;
          if(pt.cond){const r=condOkD(pt.cond,V,CH[P.dc],CH);if(r===undefined){known=false;continue;}if(!r)continue;}
          const inr=pt.range==null||Object.values(CH).some(x=>x.owner===P.doo&&x.unit===V.id&&x.vis&&gap(x,CH[P.dc])<=(RNG[pt.range]||1e9)+1e-6);
          if(inr){has=true;why+=ab.name+';';}}
        else known=false;}}}
    return {known,has,why};};
    const post=Object.fromEntries(Object.values(g.chars).map(c=>[c.id,{...S.ch[c.id],x:c.x,y:c.y,z:c.z||0,vis:vis(c)}]));
    const moved=Object.values(S.ch).some(c=>post[c.id]&&Math.hypot(post[c.id].x-c.x,post[c.id].y-c.y)>1e-6);
    const E1=evalHas(S.ch),E2=moved?evalHas(post):E1;if(!E1.known||!E2.known)return;
    const opts=new Set([E1.has,E2.has]);const has=opts.size===1?E1.has:(tenaz>0&&k>0);const why=E1.why+E2.why; // posiciones distintas antes/después (empujes de tabla previos): se acepta cualquiera de las dos expectativas
    if(opts.size>1)cv('t-ambiguo-posicion');
    if(k>0)cv(has?'t-tenaz-con':'t-tenaz-sin');
    if(process.env.O43DBG&&tenaz!==(has&&k>0?1:0))console.log('O43DBG3',JSON.stringify(Object.values(S.ch).filter(x=>x.owner===P.doo&&S.U[x.owner+':'+x.unit].name==='Wrecker and Omega').map(x=>[x.id,x.vis,gap(x,dch).toFixed(0),(g.chars[x.id]&&gap(g.chars[x.id],g.chars[P.dc])).toFixed(0)])),'dch',JSON.stringify(dch));console.log('O43DBG2',P.dn,JSON.stringify(Object.values(g.players[P.doo].units).map(u=>[u.name,u.wounded,u.cover,stn(u),u.tempKw,(u.advs||[]).length,u.tags])),JSON.stringify(S.U));
    if(process.env.O43DBG&&tenaz>1)console.log('O43DBG4',JSON.stringify(g.log.slice(P.li).map(e=>e&&(e.t==='roll'?'ROLL '+e.att+'>'+e.tgt+' '+e.kind:e.text)).filter(Boolean).slice(0,40)));
    chk(tenaz===(has&&k>0?1:0),'t-tenaz-total',()=>`${P.dn}: Tenaz esperado ${has} (${why}) con ${k} desplazamientos de Árbol, anuncios ${tenaz} | atacante ${P.an}`);
    if(has&&k>0&&why)cv('t-fuente-cond');
  }catch(e){console.log('O43ERR',e.stack||e);}};
}
export function staticAudit43(){}
