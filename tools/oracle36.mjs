// ORÁCULO 36 (trigésima sexta auditoría; independiente). Dominio: auras y palabras clave CONDICIONADAS POR LA POSTURA ACTIVA que modifican los dados de ataque.
//  A) Baze y Chirrut «Guardians of the Whills»: I Am One With the Force → Sharpshooter 1 (ataque a distancia tras Concentración: ≥ Ataque + 1 + 1); The Force Is With Me → Impact 1 (cuerpo a cuerpo tras Concentración: ≥ Ataque + 1 + 1). (`k-condicionada-dados`)
//  B) Padmé «Servant of the People»: con Padmé viva, sin Herida y en Aggressive Negotiations, los personajes aliados Supporting Galactic Republic lanzan ≥ Ataque + 1 dado (`p-aura-dados`). (+ Concentración: oracle18)
//  C) ESTÁTICO: todo nombre de Postura citado por un impl (stance/src_stance/stance_name/if_stance) existe en la Unidad y aparece en su texto (`s-postura-existe`, `s-postura-texto`); impl de postura ↔ texto «Active Stance is» (`s-texto-impl`).
import fs from 'fs';
export const O36={n:0,V:{},ok:{},ex:{},cov:{}};
export const NO_VERIFICADO36=[
 'Cover [1] de Guardians (I Am One With the Force) y Steadfast (Force Is With Me; Paz Fearless; C-3PO Angry Trilling a Ewoks): efecto sobre dados de defensa/desplazamientos no verificado (sólo estático de nombres de Postura).',
 'Aura de dados de Padmé: sólo cota inferior; la ausencia del bonus fuera de la Postura no se afirma (otras fuentes de dados pueden coincidir).',
 'C-3PO&R2-D2 «Against My Programming»: trepar Trabado (Ewoks a 5 de alcance): no verificado dinámicamente.',
 'Ataques anidados, de Ataque fijo o con Desarmado se omiten (como oracle18).',
 'SOBREAPLICACIÓN del aura de Padmé (aplicar sin Postura de la fuente, o estando Herida) y de las palabras clave condicionadas fuera de su Postura: el oráculo sólo comprueba cota INFERIOR (mutaciones M1/M3 no detectadas).',
 'Padmé con alcance finito de aura (sólo existe range 99 en los datos).',
];
const bad=(k,m)=>{O36.V[k]=(O36.V[k]||0)+1;(O36.ex[k]=O36.ex[k]||[]).length<6&&O36.ex[k].push(String(m).slice(0,1200));};
const good=k=>{O36.ok[k]=(O36.ok[k]||0)+1;};const cv=k=>{O36.cov[k]=(O36.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json','utf8'));
const stn=U=>{const d=D[U.name||U.id];if(!d||!d.stanceData)return null;const e=Object.entries(d.stanceData).find(([k])=>k.endsWith('|'+U.stanceKey));return e?e[1].stance:null;};
const role=n=>{const r=D[n]&&D[n].role;return r==='Support'?'Supporting':r;};
const parts=ab=>{const im=ab.impl;if(!im)return[];return im.type==='multi'?(im.parts||[]):[im];};
export function installO36(){
  const prs=globalThis.__O4STEP,p0=globalThis.__ORACLE0,p1=globalThis.__ORACLE;
  const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;let CUR=null,S=null,ATKS=null;const LK=new Map(),live=[];
  const snapC=g=>Object.fromEntries(Object.values(g.chars).map(c=>[c.id,{fo:!!c.focus}]));
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{if(!std(g)){S=null;return;}if(CUR!==g){CUR=g;S=null;ATKS=null;O36.n++;}S={C:snapC(g)};if(a&&a.type==='ATTACK')ATKS=S;}catch(e){console.log('O36ERR',e.stack||e);}};
  globalThis.__ORACLE0=(g,ctx)=>{if(p0)p0(g,ctx);try{if(!std(g)||g!==CUR)return;
    const A=g.players[ctx.attacker.owner].units[ctx.attacker.unit],Dn=g.players[ctx.defender.owner].units[ctx.defender.unit];if(!A||!Dn)return;
    const st=ctx.attacker.stance&&ctx.attacker.stance[ctx.kind];const SS=ATKS||S;const conoce=!!(SS&&SS.C&&SS.C[ctx.attacker.char]);
    const fo=conoce&&!!SS.C[ctx.attacker.char].fo&&!!ctx.attacker.combatAction;
    const rec={li:g.log.length,an:A.name,dn:Dn.name,kind:ctx.kind,base:st?+st.atk:null,fo,conoce,nested:live.length>0,fixed:ctx.attacker.fixedAtk!=null,dis:!!(A.status&&A.status.DISARM),
      aSt:stn(A),ap:ctx.attacker.owner,au:A.id,
      pad:(()=>{const P=g.players[ctx.attacker.owner];for(const U of Object.values(P.units)){if(U.defeated||U.wounded)continue;if(!(D[U.name]&&D[U.name].abilityImpl||[]).some(ab=>parts(ab).some(x=>x.type==='aura_dice')))continue;
        for(const pt of (D[U.name].abilityImpl||[]).flatMap(parts))if(pt.type==='aura_dice'&&(pt.sides||[]).includes('atk')&&stn(U)===pt.src_stance&&(pt.tags||[]).every(t=>(D[A.name].tags||[]).includes(t))&&(!pt.role||role(A.name)===pt.role)&&pt.range>=99&&!(pt.src_not_wounded&&U.wounded))return {n:pt.dice,src:U.name};}return null;})()};
    if(process.env.O36DBG&&/Clone Troopers/.test(A.name)){const P=g.players[ctx.attacker.owner];const pu=P.units['Queen Padmé Amidala'];console.log('O36D',A.name,!!pu,pu&&stn(pu),pu&&pu.wounded,pu&&pu.defeated,rec.pad&&rec.pad.n);}
    for(const q of live)q.nested=true;live.push(rec);LK.set(ctx.attacker,rec);}catch(e){console.log('O36ERR',e.stack||e);}};
  globalThis.__ORACLE=(g,res,ctx)=>{if(p1)p1(g,res,ctx);try{const P=LK.get(ctx.attacker);if(!P)return;LK.delete(ctx.attacker);const i=live.indexOf(P);if(i>=0)live.splice(i,1);if(!std(g))return;
    const slice=g.log.slice(P.li),lines=slice.map(e=>e&&e.text).filter(Boolean);let roll=null;for(const e of slice)if(e&&e.t==='roll'&&e.att===P.an&&e.tgt===P.dn&&e.kind===P.kind){roll=e;break;}
    if(!roll||P.base==null||P.nested||P.fixed||P.dis||!P.conoce||lines.some(t=>/Desarmado/.test(t)&&t.includes(P.an)))return;
    // A) palabras clave condicionadas por Postura
    let X=0;for(const ab of (D[P.an]&&D[P.an].abilityImpl)||[])for(const pt of parts(ab))if(pt.type==='stance_keywords'&&pt.stance===P.aSt)for(const k of pt.keywords)if((k.k==='Sharpshooter'&&P.kind==='ranged')||(k.k==='Impact'&&P.kind==='melee'))X+=+k.arg||0;
    if(X>0&&P.fo){cv('k-condicionada');chk(roll.atk.length>=P.base+1+X,'k-condicionada-dados',()=>`${P.an} (${P.kind}, Postura ${P.aSt}) tras Concentración: ${roll.atk.length} dados; esperado ≥ ${P.base}+1+${X}`);}
    // B) aura de dados de Padmé
    if(P.pad){cv('p-aura');chk(roll.atk.length>=P.base+(P.fo?1:0)+P.pad.n,'p-aura-dados',()=>`${P.an} (${P.kind}) con ${P.pad.src} en la Postura del aura: ${roll.atk.length} dados; esperado ≥ ${P.base}${P.fo?'+1':''}+${P.pad.n}`);}
  }catch(e){console.log('O36ERR',e.stack||e);}};
}
export function staticAudit36(){
  const rx=/Active Stance is (?:«|")?([^,«»".]+)/g;
  for(const [u,v] of Object.entries(D)){const names=Object.values(v.stanceData||{}).map(s=>s.stance);
    for(const ab of v.abilityImpl||[]){const j=JSON.stringify(ab.impl||{});const tx=ab.text||'';
      const refs=[];for(const pt of parts(ab))for(const k of ['stance','src_stance','stance_name','if_stance'])if(typeof pt[k]==='string')refs.push(pt[k]);
      for(const op of (ab.impl&&ab.impl.ops)||[])if(typeof op.if_stance==='string')refs.push(op.if_stance);
      for(const r of refs){cv('s-ref');chk(names.includes(r),'s-postura-existe',()=>`${u} «${ab.name}»: la Postura «${r}» del impl no existe en la carta (${names})`);
        chk(tx.toLowerCase().includes(r.toLowerCase()),'s-postura-texto',()=>`${u} «${ab.name}»: la Postura «${r}» no aparece en el texto «${tx.slice(0,100)}»`);}
      let m;while((m=rx.exec(tx))){const nm=m[1].trim();cv('s-texto');chk(names.some(n=>n.toLowerCase()===nm.toLowerCase())||/[a-z]\s+(?:or|and)\s/.test(nm),'s-texto-nombre',()=>`${u} «${ab.name}»: el texto cita la Postura «${nm}» que no existe (${names})`);
        if(ab.status==='auto')chk(refs.length>0||/stance/i.test(j),'s-texto-impl',()=>`${u} «${ab.name}»: el texto condiciona por Postura «${nm}» pero el impl no la referencia: ${j.slice(0,120)}`);}}}
}
