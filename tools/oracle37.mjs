// ORÁCULO 37 (trigésima séptima auditoría; independiente). COTA SUPERIOR de los dados de ataque: con las fuentes de dados completamente enumeradas desde los datos (Ataque de la Postura + Concentración 1 + Sharpshooter/Impact estático y de Postura + aura_dice de Padmé), el ataque lanza EXACTAMENTE esos dados (`d-exacto`). Cubre la sobreaplicación no detectada en la auditoría 36 (M1/M3). Se omite si algún aliado/propio tiene otra fuente de dados (cond_dice, ally_attack_dice…).
import fs from 'fs';
export const O37={n:0,V:{},ok:{},ex:{},cov:{}};
export const NO_VERIFICADO37=[
 'Exactitud sólo cuando ningún aliado ni la propia Unidad tiene otras fuentes de dados (cond_dice, spend_force_dice, ally_attack_dice, dice_for_ally_damage, joint_engage_dice, dmg_for_dice, aura de Inspiring Leader, cond_keywords, aura_keywords): esas combinaciones no se auditan con exactitud.',
 'Cover/Steadfast condicionados, C-3PO trepar Trabado y Paz «I\'ll Cover the Rear»: siguen sin verificación dinámica.',
 'Aura de Padmé estando Herida (mutación M3): situación demasiado rara en las semillas (Padmé Herida + en Aggressive Negotiations + Supporting atacando); no demostrada dinámicamente.',
 'Ataques anidados, de Ataque fijo, Desarmado o con ventajas/temp_kw activos se omiten.',
];
const bad=(k,m)=>{O37.V[k]=(O37.V[k]||0)+1;(O37.ex[k]=O37.ex[k]||[]).length<6&&O37.ex[k].push(String(m).slice(0,1200));};
const good=k=>{O37.ok[k]=(O37.ok[k]||0)+1;};const cv=k=>{O37.cov[k]=(O37.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json','utf8'));
const stn=U=>{const d=D[U.name||U.id];if(!d||!d.stanceData)return null;const e=Object.entries(d.stanceData).find(([k])=>k.endsWith('|'+U.stanceKey));return e?e[1].stance:null;};
const role=n=>{const r=D[n]&&D[n].role;return r==='Support'?'Supporting':r;};
const parts=ab=>{const im=ab.impl;if(!im)return[];return im.type==='multi'?(im.parts||[]):[im];};
export function installO37(){
  const prs=globalThis.__O4STEP,p0=globalThis.__ORACLE0,p1=globalThis.__ORACLE;
  const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;let CUR=null,S=null,ATKS=null;const LK=new Map(),live=[];
  const snapC=g=>Object.fromEntries(Object.values(g.chars).map(c=>[c.id,{fo:!!c.focus}]));
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{if(!std(g)){S=null;return;}if(CUR!==g){CUR=g;S=null;ATKS=null;O37.n++;}S={C:snapC(g)};if(a&&a.type==='ATTACK')ATKS=S;}catch(e){console.log('O37ERR',e.stack||e);}};
  globalThis.__ORACLE0=(g,ctx)=>{if(p0)p0(g,ctx);try{if(!std(g)||g!==CUR)return;
    const A=g.players[ctx.attacker.owner].units[ctx.attacker.unit],Dn=g.players[ctx.defender.owner].units[ctx.defender.unit];if(!A||!Dn)return;
    const st=ctx.attacker.stance&&ctx.attacker.stance[ctx.kind];const SS=ATKS||S;const conoce=!!(SS&&SS.C&&SS.C[ctx.attacker.char]);
    const fo=conoce&&!!SS.C[ctx.attacker.char].fo&&!!ctx.attacker.combatAction;
    const BAD=/cond_dice|spend_force_dice|ally_attack_dice|dice_for_ally_damage|joint_engage_dice|dmg_for_dice|cond_keywords|aura_keywords|temp_kw|Inspiring Leader/;const gate=Object.values(g.players[ctx.attacker.owner].units).every(u=>!BAD.test(JSON.stringify((D[u.name]&&D[u.name].abilityImpl)||[]))&&!BAD.test(u.name)&&!((D[u.name]&&D[u.name].abilityImpl)||[]).some(ab=>parts(ab).some(pt=>/dice|boost/.test(pt.type||'')&&!(pt.type==='aura_dice'&&pt.src_stance))))&&!((A.tempKw||[]).length)&&!((A.advs||[]).length)&&!((Dn.advs||[]).length);
    const rec={gate,advs:false,li:g.log.length,an:A.name,dn:Dn.name,kind:ctx.kind,base:st?+st.atk:null,fo,conoce,nested:live.length>0,fixed:ctx.attacker.fixedAtk!=null,dis:!!(A.status&&A.status.DISARM),
      aSt:stn(A),ap:ctx.attacker.owner,au:A.id,
      pad:(()=>{const P=g.players[ctx.attacker.owner];for(const U of Object.values(P.units)){if(U.defeated||U.wounded)continue;if(!(D[U.name]&&D[U.name].abilityImpl||[]).some(ab=>parts(ab).some(x=>x.type==='aura_dice')))continue;
        for(const pt of (D[U.name].abilityImpl||[]).flatMap(parts))if(pt.type==='aura_dice'&&(pt.sides||[]).includes('atk')&&stn(U)===pt.src_stance&&(pt.tags||[]).every(t=>(D[A.name].tags||[]).includes(t))&&(!pt.role||role(A.name)===pt.role)&&pt.range>=99&&!(pt.src_not_wounded&&U.wounded))return {n:pt.dice,src:U.name};}return null;})()};
    if(process.env.O37DBG&&/Clone Troopers/.test(A.name)){const P=g.players[ctx.attacker.owner];const pu=P.units['Queen Padmé Amidala'];console.log('O37D',A.name,!!pu,pu&&stn(pu),pu&&pu.wounded,pu&&pu.defeated,rec.pad&&rec.pad.n);}
    for(const q of live)q.nested=true;live.push(rec);LK.set(ctx.attacker,rec);}catch(e){console.log('O37ERR',e.stack||e);}};
  globalThis.__ORACLE=(g,res,ctx)=>{if(p1)p1(g,res,ctx);try{const P=LK.get(ctx.attacker);if(!P)return;LK.delete(ctx.attacker);const i=live.indexOf(P);if(i>=0)live.splice(i,1);if(!std(g))return;
    const slice=g.log.slice(P.li),lines=slice.map(e=>e&&e.text).filter(Boolean);let roll=null;for(const e of slice)if(e&&e.t==='roll'&&e.att===P.an&&e.tgt===P.dn&&e.kind===P.kind){roll=e;break;}
    if(!roll||P.base==null||P.nested||P.fixed||P.dis||!P.conoce||lines.some(t=>/Desarmado/.test(t)&&t.includes(P.an)))return;
    // A) palabras clave condicionadas por Postura
    let X=0;for(const ab of (D[P.an]&&D[P.an].abilityImpl)||[])for(const pt of parts(ab))if(pt.type==='stance_keywords'&&pt.stance===P.aSt)for(const k of pt.keywords)if((k.k==='Sharpshooter'&&P.kind==='ranged')||(k.k==='Impact'&&P.kind==='melee'))X+=+k.arg||0;
    if(P.gate&&!P.advs&&!lines.some(t=>/añade \d+ dado|dados a la tirada|Coordinated|Supporting/.test(t))){
      let Xs=0;for(const ab of (D[P.an]&&D[P.an].abilityImpl)||[])for(const pt of parts(ab))if(pt.type==='static_keywords')for(const k of pt.keywords||[])if((k.k==='Sharpshooter'&&P.kind==='ranged')||(k.k==='Impact'&&P.kind==='melee'))Xs+=+k.arg||0;
      const esp=P.base+(P.fo?1+Xs+X:0)+(P.pad?P.pad.n:0);cv('exacto');if(P.pad)cv('exacto-con-aura');else if(role(P.an)==='Supporting'&&(D[P.an].tags||[]).includes('Galactic Republic'))cv('exacto-sin-aura-republica');
      chk(roll.atk.length===esp,'d-exacto',()=>`${P.an} (${P.kind}, ${P.aSt}${P.fo?', tras Concentración':''}): ${roll.atk.length} dados; esperado EXACTAMENTE ${esp} (Ataque ${P.base}${P.fo?` + 1 + ${Xs}+${X}`:''}${P.pad?` + aura ${P.pad.n}`:''}) LOG: ${lines.slice(0,6).join(' // ')}`);}
  }catch(e){console.log('O37ERR',e.stack||e);}};
}
export function staticAudit37(){}
