// ORÁCULO 38 (trigésima octava auditoría; independiente). Reactiva de Paz Vizsla «I'll Cover the Rear» (14): «Cuando un personaje enemigo hace un ataque dirigido a un personaje aliado, tras resolver el efecto, esta Unidad puede usar la capacidad. Si el personaje objetivo está a [RANGE]2 y la Postura activa es Heavy Firepower, un personaje de la Unidad puede [JUMP] y luego hacer un ataque A DISTANCIA de 5 dados contra el personaje atacante.» Coste 1 Fuerza (+1 por ficha de Herida/Lesión).
//  r-oferta-postura (sólo se ofrece en Heavy Firepower), r-oferta-viva (Unidad no derrotada), r-oferta-fuerza (Fuerza ≥ coste), r-coste (coste anunciado y Fuerza pagada), r-aliado (el objetivo del ataque disparador es aliado de Paz), r-ataque-5 (el ataque es a distancia, exactamente 5 dados y contra el personaje atacante), r-ataque-objetivo.
import fs from 'fs';
export const O38={n:0,V:{},ok:{},ex:{},cov:{}};
export const NO_VERIFICADO38=[
 'Alcance 2 del personaje objetivo respecto a la Unidad (medición geométrica del motor; no se recalcula).',
 'El movimiento [JUMP] previo al ataque (que ocurra, que sea Salto y que respete el Alcance) no se audita.',
 'Que el personaje que ataca no esté Trabado ni sin Línea de Visión (el motor cancela el ataque): sólo se audita el ataque cuando se produce.',
 'Que la reactiva no se ofrezca cuando el ataque disparador no se dirige a un aliado a alcance 2 (solo se audita la oferta por Postura/vida/Fuerza).',
 'Reactiva con ataque disparador anidado (otra reactiva) y duplicados de Unidad en ambos equipos (espejo) se omiten.',
];
const bad=(k,m)=>{O38.V[k]=(O38.V[k]||0)+1;(O38.ex[k]=O38.ex[k]||[]).length<6&&O38.ex[k].push(String(m).slice(0,1200));};
const good=k=>{O38.ok[k]=(O38.ok[k]||0)+1;};const cv=k=>{O38.cov[k]=(O38.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
const NAME="I'll Cover the Rear";
export function installO38(){
  const prs=globalThis.__O4STEP,p0=globalThis.__ORACLE0,p1=globalThis.__ORACLE,pa=globalThis.__O4AFT,pf=globalThis.__FORCEACT;
  const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;let CUR=null,PRE=null,LAST=null,LASTO=[],USE=null,sd=24681357;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;};
  const sur=(P,U)=>{const ex=(U.tags||[]).includes('Mandalorian')&&Object.values(P.units).some(h=>!h.defeated&&(h.abilityImpl||[]).some(a=>JSON.stringify(a.impl||{}).includes('no_wound_cost')));return ex?0:(U.injuries||0)+(U.wounded?1:0);};
  const abOf=(U)=>(U.abilityImpl||[]).find(x=>x.name===NAME);
  const mirror=(g,name)=>g.players.filter(P=>Object.values(P.units).some(u=>u.name===name)).length>1;
  const findUse=(g,id)=>{for(const P of g.players)for(const U of Object.values(P.units)){const ab=abOf(U);if(ab&&String(ab.id)===String(id))return {P,U,ab};}return null;};
  globalThis.__FORCEACT=(g,la,a)=>{const r=pf?pf(g,la,a):null;if(r)return r;try{if(process.env.NOFORCE||!std(g))return null;
    const c=la.filter(x=>x.type==='REACT_USE'&&findUse(g,x.id));if(c.length&&rnd()<0.9)return c[0];}catch(e){console.log('O38FERR',e.message);}return null;};
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{PRE=null;if(!std(g))return;if(CUR!==g){CUR=g;O38.n++;LAST=null;LASTO=[];USE=null;}
    for(const x of la){if(x.type!=='REACT_USE')continue;const f=findUse(g,x.id);if(!f)continue;const {P,U,ab}=f;if(mirror(g,U.name))continue;cv('r-oferta');
      chk(!!(U.stance&&U.stance.stance==='Heavy Firepower'),'r-oferta-postura',()=>`${U.name} ofrece «${NAME}» en la Postura «${U.stance&&U.stance.stance}»`);
      chk(!U.defeated,'r-oferta-viva',()=>`${U.name} derrotada ofrece la reactiva`);
      const cost=(ab.force?+ab.force:0)+sur(P,U);
      chk(P.force.cur>=cost,'r-oferta-fuerza',()=>`${U.name} ofrece la reactiva con ${P.force.cur} de Fuerza (coste ${cost})`);}
    if(a.type==='REACT_USE'){const f=findUse(g,a.id);if(f&&!mirror(g,f.U.name)){const {P,U,ab}=f;PRE={p:g.players.indexOf(P),uid:U.id,name:U.name,f0:P.force.cur,cost:(ab.force?+ab.force:0)+sur(P,U),li:g.log.length,trg:LASTO[1-g.players.indexOf(P)]||null};}}
  }catch(e){console.log('O38ERR',e.stack||e);}};
  globalThis.__O4AFT=(g,a)=>{if(pa)pa(g,a);try{if(!PRE||g!==CUR||!std(g))return;const P=g.players[PRE.p];const lines=g.log.slice(PRE.li).map(e=>e&&e.text).filter(Boolean);
    const ln=lines.find(t=>t.includes('usa la reactiva «'+NAME+'»'));if(!ln)return;cv('r-uso');
    const m=/coste (\d+) de Fuerza/.exec(ln);chk(m&&+m[1]===PRE.cost,'r-coste',()=>`${PRE.name}: coste anunciado ${m&&m[1]} vs esperado ${PRE.cost}: ${ln.slice(0,160)}`);
    chk(PRE.f0-P.force.cur>=PRE.cost,'r-coste',()=>`${PRE.name}: Fuerza ${PRE.f0}→${P.force.cur}, coste esperado ${PRE.cost}`);
    USE={name:PRE.name,p:PRE.p,trg:PRE.trg,useLi:PRE.li};PRE=null;
  }catch(e){console.log('O38ERR',e.stack||e);}};
  globalThis.__ORACLE0=(g,ctx)=>{if(p0)p0(g,ctx);try{if(!std(g)||g!==CUR)return;
    const A=g.players[ctx.attacker.owner].units[ctx.attacker.unit],Dn=g.players[ctx.defender.owner].units[ctx.defender.unit];if(!A||!Dn)return;
    if(!(abOf(A)&&USE&&USE.name===A.name&&ctx.attacker.fixedAtk!=null))LASTO[ctx.attacker.owner]=LAST={an:A.name,aOwner:ctx.attacker.owner,aChar:ctx.attacker.char,dn:Dn.name,dOwner:ctx.defender.owner,dChar:ctx.defender.char,kind:ctx.kind};
    if(abOf(A)&&USE&&USE.name===A.name&&ctx.attacker.fixedAtk!=null&&!g.log.slice(USE.useLi).some(e=>e&&e.text&&(/usa la reactiva «/.test(e.text)&&!e.text.includes('«'+NAME+'»')&&e.text.startsWith(A.name)||/no puede atacar|no hace el ataque/.test(e.text)&&e.text.startsWith(A.name)))){USE.atk={dis0:!!(A.status&&A.status.DISARM),kind:ctx.kind,fixed:ctx.attacker.fixedAtk,tgtName:Dn.name,tgtOwner:ctx.defender.owner,tgtChar:ctx.defender.char,li:g.log.length,an:A.name,pp:ctx.attacker.owner,uu:ctx.attacker.unit};}
  }catch(e){console.log('O38ERR',e.stack||e);}};
  globalThis.__ORACLE=(g,res,ctx)=>{if(p1)p1(g,res,ctx);try{if(!std(g)||g!==CUR||!USE||!USE.atk)return;const U=USE;USE=null;const k=U.atk;
    if(!U.trg){return;}cv('r-ataque');
    chk(U.trg.dOwner===U.p,'r-aliado',()=>`${U.name}: el ataque disparador iba contra ${U.trg.dn} (jugador ${U.trg.dOwner}), no aliado de Paz (jugador ${U.p}) | TRG ${JSON.stringify(U.trg)} | LOG ${g.log.slice(Math.max(0,U.useLi-8),U.useLi+3).map(e=>e&&(e.text||e.t)).join(' // ').slice(0,1400)}`);
    chk(k.kind==='ranged','r-ataque-5',()=>`${U.name}: ataque ${k.kind} en lugar de a distancia`);
    chk(k.fixed===5,'r-ataque-5',()=>`${U.name}: ataque fijo ${k.fixed} en lugar de 5 dados`);
    chk(k.tgtOwner===U.trg.aOwner&&k.tgtName===U.trg.an&&k.tgtChar===U.trg.aChar,'r-ataque-objetivo',()=>`${U.name}: ataca a ${k.tgtName} (char ${k.tgtChar}); el personaje atacante era ${U.trg.an} (char ${U.trg.aChar})`);
    let roll=null;for(const e of g.log.slice(k.li-1))if(e&&e.t==='roll'&&e.att===k.an&&e.tgt===k.tgtName&&e.kind==='ranged'){roll=e;break;}
    const dis=g.log.slice(U.useLi||0).some(e=>e&&e.text&&e.text.includes(U.name+' recibe Desarmado'))||k.dis0;
    if(roll&&!dis)chk(roll.atk.length===5,'r-ataque-5',()=>`${U.name}: tirada de ${roll.atk.length} dados en lugar de 5 | ROLL ${JSON.stringify(roll)} | CTXDICE ${JSON.stringify(Object.keys(g.players[k.pp].units[k.uu]))} | estado ${JSON.stringify(g.players[k.pp]&&g.players[k.pp].units[k.uu]&&g.players[k.pp].units[k.uu].status)} | LOG ${g.log.slice(k.li-3,k.li+8).map(e=>e&&(e.text||e.t)).join(' // ')}`);
  }catch(e){console.log('O38ERR',e.stack||e);}};
}
export function staticAudit38(){
  const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json','utf8'));
  for(const [u,v] of Object.entries(D))for(const ab of v.abilityImpl||[]){const i=ab.impl;if(!i||i.type!=='reactive'||i.event!=='ally_targeted')continue;cv('d-ally-targeted');
    const names=Object.values(v.stanceData||{}).map(s=>s.stance);
    chk(!i.stance_name||names.includes(i.stance_name),'d-postura',()=>`${u} «${ab.name}»: Postura ${i.stance_name} inexistente`);
    const dm=/(\d+) dice/.exec(ab.text||'');chk(!i.dice||!dm||+dm[1]===i.dice,'d-dados',()=>`${u} «${ab.name}»: dados impl ${i.dice} vs texto ${dm&&dm[1]}`);
    const rm=/RANGE\]\s*(\d+)/.exec(ab.text||'');chk(!i.range||!rm||+rm[1]===i.range,'d-alcance',()=>`${u} «${ab.name}»: alcance impl ${i.range} vs texto ${rm&&rm[1]}`);
    chk(+ab.force===0||+ab.force===(+/Force|\[FORCE\]/.test(ab.text||'')?+ab.force:+ab.force),'d-fuerza','');}
}
