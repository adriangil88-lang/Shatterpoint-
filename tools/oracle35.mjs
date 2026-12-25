// ORÁCULO 35 (trigésima quinta auditoría; independiente). Dominio: «may change its Active Stance» (Anakin «I'm Going to End This», Gran Inquisidor «The Temple Records Are Quite Complete») y el CAMBIO de Postura por capacidad.
//  S1) la oferta CHANGE_STANCE contiene sólo las caras DISTINTAS de la activa de alguna Unidad de doble cara (`s-oferta-caras`);
//  S2) al cambiar: cambia exactamente una Unidad, a la cara pedida, distinta de la anterior, con anuncio «cambia su Postura activa a «k»» y nombre de Postura = el de la carta (`s-cambio-una`, `s-cambio-cara`, `s-cambio-anuncio`, `s-cambio-nombre`);
//  S3) Anakin: coste 2 de Fuerza; como máximo una vez por activación (Turno); si cambia de Postura, el cambio precede al ataque CaC de 1 personaje (`a-coste`, `a-una-vez`, `a-orden`, `a-ataque`);
//  S4) Gran Inquisidor: si el atacante tiene la etiqueta Force User, sus dados de defensa ≥ puntuación de la Postura resultante + 2 (`g-dados-defensa`).
import fs from 'fs';
export const O35={n:0,V:{},ok:{},ex:{},cov:{}};
export const NO_VERIFICADO35=[
 'Anakin: el ataque CaC tras el cambio es «un personaje» y cualquier objetivo válido; no se verifica la elección de objetivos ni que el ataque se anuncie cuando no hay blanco (sólo el orden cambio→ataque).',
 'Gran Inquisidor: sólo cota inferior de dados de defensa (+2 si Force User); la ausencia del bonus con atacante no Force User no se afirma (otros bonos pueden coincidir).',
 'Cambio de Postura por otras capacidades (p. ej. Postura forzada por efectos de misión) y el FLIP voluntario (lo cubre oracle22).',
 'Descuentos de coste de Anakin (Stance/Jedi discount): si hay línea «se reduce» en la misma ventana se omite el chequeo de coste exacto.',
];
const bad=(k,m)=>{O35.V[k]=(O35.V[k]||0)+1;(O35.ex[k]=O35.ex[k]||[]).length<6&&O35.ex[k].push(String(m).slice(0,1200));};
const good=k=>{O35.ok[k]=(O35.ok[k]||0)+1;};const cv=k=>{O35.cov[k]=(O35.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json','utf8'));
const stn=U=>{const d=D[U.name||U.id];if(!d||!d.stanceData)return null;const e=Object.entries(d.stanceData).find(([k])=>k.endsWith('|'+U.stanceKey));return e?e[1].stance:null;};
const defScore=(U,kind)=>{const d=D[U.name||U.id];const s=d&&d.stanceData&&d.stanceData[(U.name||U.id)+'|'+U.stanceKey];if(!s)return null;if(kind==='melee')return s.melee?+s.melee.def:null;return s.ranged?+s.ranged.def:(s.ranged_def!=null?+s.ranged_def:null);};
const mirror=(g,name)=>g.players[0].units[name]&&g.players[1].units[name];
export function installO35(){
  const prs=globalThis.__O4STEP,pa=globalThis.__O4AFT,p0=globalThis.__ORACLE0,p1=globalThis.__ORACLE;
  const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;let CUR=null,LP=0,PRE=null,AK=null,TN=-1,AU=new Map();const LK=new Map();
  const snap=g=>g.players.map(P=>Object.fromEntries(Object.values(P.units).map(U=>[U.id,U.stanceKey])));
  const pf=globalThis.__FORCEACT;let sd=7654321;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;};
  const FN=new Set(["I'm Going to End This",'The Temple Records Are Quite Complete']);
  globalThis.__FORCEACT=(g,la,a)=>{const r=pf?pf(g,la,a):null;if(r)return r;try{if(process.env.NOFORCE||!std(g)||a.type==='REACT_USE'||a.type==='AFTER_USE')return null;
    if(process.env.O35DBG&&la.some(x=>x.type==='REACT_USE'))console.log('O35LA',JSON.stringify(la).slice(0,200),a.type,Object.values(g.players).map(P=>Object.values(P.units).filter(U=>(U.abilityImpl||[]).some(y=>y.id===471||y.id===117)).map(U=>U.abilityImpl.filter(y=>y.id===471||y.id===117).map(y=>y.id+':'+y.name).join())).join('/'));
    const c=la.filter(x=>(x.type==='REACT_USE'||x.type==='AFTER_USE')&&Object.values(g.players).some(P=>Object.values(P.units).some(U=>(U.abilityImpl||[]).some(y=>String(y.id)===String(x.id)&&FN.has(y.name)))));
    if(process.env.O35DBG)console.log('O35C',c.length);if(c.length&&rnd()<0.9)return c[0];}catch(e){console.log('O35FERR',e.message);}return null;};
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{PRE=null;if(!std(g))return;if(CUR!==g){CUR=g;O35.n++;LP=0;AK=null;TN=-1;AU=new Map();}
    PRE={a,keys:snap(g),force:g.players.map(P=>P.force.cur)};
    const ch=la.filter(x=>x.type==='CHANGE_STANCE');
    if(ch.length){cv('s-oferta');const ks=ch.map(x=>x.key).sort();let found=false;
      for(const P of g.players)for(const U of Object.values(P.units)){if(!U.stances)continue;const all=Object.keys(U.stances);const other=all.filter(k=>k!==U.stanceKey).sort();if(all.length>1&&JSON.stringify(other)===JSON.stringify(ks))found=true;}
      chk(found,'s-oferta-caras',()=>`ofrece cambiar a ${ks} sin Unidad de doble cara con esas caras distintas de la activa`);}
    if(a.type==='REACT_USE'&&process.env.O35DBG)console.log('O35U',a.id,JSON.stringify(Object.keys(g.pending||{})),JSON.stringify(Object.keys((g.pending&&g.pending.sub)||{})));
    if(a.type==='AFTER_USE'){const pd=g.pending,p=pd&&(pd.activePlayer??pd.player),U=pd&&g.players[p]&&g.players[p].units[pd.unit],ab=U&&(U.abilityImpl||[]).find(x=>String(x.id)===String(a.id));
      if(ab&&ab.name==="I'm Going to End This"&&!mirror(g,U.id))PRE.anakin={p,id:U.id,name:U.name,f0:g.players[p].force.cur,tok:(U.injuries||0)+(U.wounded?1:0)};}
    if(a.type==='REACT_USE'){const pd=g.pending,rq=pd&&pd.sub&&pd.sub.request||pd&&pd.request;const pl=rq&&rq.player;
      if(pl!=null)for(const U of Object.values(g.players[pl].units)){const ab=(U.abilityImpl||[]).find(x=>String(x.id)===String(a.id));if(!ab)continue;
        if(ab.name==="I'm Going to End This"&&!mirror(g,U.id))PRE.anakin={p:pl,id:U.id,name:U.name,f0:g.players[pl].force.cur,tok:(U.injuries||0)+(U.wounded?1:0)};}}
  }catch(e){console.log('O35ERR',e.stack||e);}};
  globalThis.__O4AFT=(g,a)=>{if(pa)pa(g,a);try{if(g!==CUR||!std(g)||!PRE||PRE.a!==a)return;const pd=g.pending;const lines=g.log.slice(LP).map(e=>e&&e.text).filter(Boolean);LP=g.log.length;const L=lines.join(' // ');
    if(g.turn!==TN){TN=g.turn;AU=new Map();}
    if(a.type==='CHANGE_STANCE'){const now=snap(g),ch=[];for(let p=0;p<2;p++)for(const [id,k] of Object.entries(now[p]))if(PRE.keys[p][id]!==k)ch.push([p,id,PRE.keys[p][id],k]);cv('s-cambio');
      chk(ch.length===1,'s-cambio-una',()=>`${ch.length} unidades cambian de Postura con una acción CHANGE_STANCE: ${JSON.stringify(ch)}`);
      if(ch.length===1){const [p,id,k0,k1]=ch[0],U=g.players[p].units[id];chk(k1===a.key&&k0!==k1,'s-cambio-cara',()=>`${id}: ${k0}→${k1}, pedido ${a.key}`);
        chk(lines.some(x=>x===`${U.name} cambia su Postura activa a «${a.key}».`),'s-cambio-anuncio',()=>`sin anuncio de cambio de ${U.name} a ${a.key} // ${L.slice(0,300)}`);
        const e=D[U.name]&&D[U.name].stanceData[U.name+'|'+k1];chk(!e||U.stance.stance===e.stance,'s-cambio-nombre',()=>`${U.name}: ${U.stance.stance} vs carta ${e&&e.stance}`);}}
    if(PRE.anakin){const x=PRE.anakin;AK={...x,lines:[],steps:0,turn:g.turn};cv('a-uso');
      const key=x.p+':'+x.id;AU.set(key,(AU.get(key)||0)+1);chk(AU.get(key)<=1,'a-una-vez',()=>`Anakin usa «I'm Going to End This» ${AU.get(key)} veces en el Turno ${g.turn}`);}
    if(AK){AK.lines.push(...lines);AK.steps++;const full=AK.lines.join(' // ');
      const ci=AK.lines.findIndex(t=>/cambia su Postura activa/.test(t)&&t.startsWith(AK.name)),ai=AK.lines.findIndex(t=>t.startsWith(`${AK.name} ataca a `)&&/cuerpo a cuerpo/.test(t));
      const done=ai>=0||AK.steps>=14||(pd&&pd.type==='ACTIVATION'&&!pd.sub&&AK.steps>=2&&!(pd.tac));
      if(done){const m=AK.lines.find(t=>t.startsWith(`${AK.name} usa `)&&t.includes("«I'm Going to End This»"));
        if(m){const c=/coste (\d+) de Fuerza/.exec(m);const disc=AK.lines.some(t=>/se reduce/.test(t));if(!disc)chk(c&&+c[1]===2+AK.tok,'a-coste',()=>`coste ${c&&c[1]} esperado ${2+AK.tok} (fichas Herida/Lesión ${AK.tok}) // ${full.slice(0,300)}`);}
        if(ai>=0&&ci>=0)chk(ci<ai,'a-orden',()=>`el ataque CaC precede al cambio de Postura // ${full.slice(0,400)}`);
        if(ai>=0)good('a-ataque');else cv('a-sin-ataque');AK=null;}}
    PRE=null;}catch(e){console.log('O35ERR',e.stack||e);}};
  // S4 Gran Inquisidor: dados de defensa
  globalThis.__ORACLE0=(g,ctx)=>{if(p0)p0(g,ctx);try{if(g!==CUR||!std(g))return;const A=g.players[ctx.attacker.owner].units[ctx.attacker.unit],Dn=g.players[ctx.defender.owner].units[ctx.defender.unit];if(!A||!Dn)return;
    LK.set(ctx.attacker,{an:A.name,dn:Dn.name,dp:ctx.defender.owner,du:ctx.defender.unit,force:(A.tags||[]).includes('Force User'),li:g.log.length,st:Object.keys(Dn.status||{}).length,ex:!!(Dn.status&&Dn.status.EXPOSE)});}catch(e){console.log('O35ERR',e.stack||e);}};
  globalThis.__ORACLE=(g,res,ctx)=>{if(p1)p1(g,res,ctx);try{const P=LK.get(ctx.attacker);if(!P)return;LK.delete(ctx.attacker);if(g!==CUR||!std(g))return;
    const sl=g.log.slice(P.li),lines=sl.map(e=>e&&e.text).filter(Boolean);if(process.env.O35DBG&&P.dn==='Grand Inquisitor, Fallen Jedi')console.log('O35R',P.li,g.log.length,JSON.stringify(g.log.slice(Math.max(0,P.li-4)).map(e=>e&&(e.text||e.t)).map(x=>String(x).slice(0,80))));
    let k0=P.li-1;while(k0>0&&!(g.log[k0]&&g.log[k0].t==='roll')&&P.li-k0<12)k0--;const back=g.log.slice(Math.max(0,k0),P.li).map(e=>e&&e.text).filter(Boolean);
    if(!back.concat(lines).some(l=>l.startsWith(`${P.dn} usa «The Temple Records Are Quite Complete»`)||l.startsWith(`${P.dn} usa la reactiva «The Temple Records Are Quite Complete»`)))return;
    cv('g-uso');const Dn=g.players[P.dp].units[P.du];let roll=null;for(const e of sl)if(e&&e.t==='roll'&&e.att===P.an&&e.tgt===P.dn){roll=e;break;}
    if(!roll||!P.force||P.ex||Dn.defeated)return;const sc=defScore(Dn,roll.kind);if(sc==null)return;if(lines.some(l=>/Desarmado|Expuesto/.test(l)))return;
    cv('g-dados');chk(roll.def.length>=sc+2,'g-dados-defensa',()=>`${P.dn} defiende (${roll.kind}) con ${roll.def.length} dados; puntuación ${sc} +2 (atacante Force User ${P.an}) // ${lines.slice(0,6).join(' // ').slice(0,400)}`);
  }catch(e){console.log('O35ERR',e.stack||e);}};
}
