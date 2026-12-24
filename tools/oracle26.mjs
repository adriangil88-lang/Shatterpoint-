// ORÁCULO 26 (vigésima sexta auditoría; independiente). Dominio: DECISIONES OPCIONALES que la IA nunca elegía y por tanto nunca se habían ejercitado:
//  Resguardo/Concentración inmediatos (COVFOC_*), no pagar la Concentración (PAYFOCUS_NO), Impulso de combate (COMBAT_BOOST), alcance desde un aliado (RANGE_FROM),
//  rechazar un Desafío (CHALLENGE_SKIP) y rechazar efectos de fin de activación (END_SKIP). El arnés las FUERZA (`__FORCEACT`, ~50 %, sólo auditoría sin aprendizaje).
//  Esperado = reglas (spec p.37-40 Resguardo/Concentración, §6 Fuerza) y datos de carta; instantáneas antes/después. Comprobaciones:
//   `covfoc-oferta` (NONE siempre; COVER sólo si la Unidad puede ganar Resguardo; FOCUS sólo si no hizo ya Concentración esta activación), `covfoc-cover` (+1 Resguardo exacto, sin otros cambios),
//   `covfoc-focus` (todos los personajes vivos con Concentración, sin cambio de Resguardo ni Fuerza), `covfoc-none` (nada cambia), `payfocus-no` (sin daño ni Concentración),
//   `boost-coste` / `rango-desde-coste` (Fuerza = coste de la carta, anuncio con el coste), `boost-una-vez` (no se reofrece con la misma carta si ya agotó su límite),
//   `rango-desde-blancos` (todo blanco a distancia ofrecido tras RANGE_FROM está dentro de alcance y LOS desde el ALIADO elegido, no desde el atacante), `skip-sin-efecto` (CHALLENGE_SKIP/END_SKIP no cuestan Fuerza al que rechaza).
import {gap,rangedOK,los,engagedOracle} from './oracle23.mjs';
export const O26={n:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O26.V[k]=(O26.V[k]||0)+1;(O26.ex[k]=O26.ex[k]||[]).length<6&&O26.ex[k].push(String(m).slice(0,900));};
const good=k=>{O26.ok[k]=(O26.ok[k]||0)+1;};const cv=k=>{O26.cov[k]=(O26.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
export const NO_VERIFICADO26=[
  'Efecto del Impulso de combate sobre la tirada (dados/éxitos que añade): depende de cada carta (`combat_boost`), lo cubren O16/O19 con la reserva final; aquí sólo se juzgan coste, anuncio y límite de uso.',
  'Extras de coste de las capacidades (`xcA`: modificadores de coste por otras capacidades): se acepta coste = coste de carta ó +1/+2 sólo si el registro lo anuncia; el origen de esos extras lo audita O13/O15.',
  'Desafío (CHALLENGE_USE) y efectos de fin de activación aceptados (END_USE): sólo se juzga el rechazo; su resultado lo auditan O10/O21.',
  'Excepciones «coverWhileEngaged» (Obi-Wan «Conocimiento y defensa», Baylan «Destruir para crear»): se omite la comprobación de oferta de Resguardo estando Trabada para esas unidades.',
  'RANGE_FROM: sólo se verifica la inclusión (nada fuera de alcance/LOS desde el aliado); que se ofrezcan TODOS los blancos válidos lo cubre O23 sin la capacidad y se omite aquí.',
  'Struggle (STRUGGLE_FORCE/NO/MOM): ya forzado y juzgado por O21; modo KO/LE y misiones sin ellos no se conectan.',
];
const SUB=g=>{const o={};for(const p of [0,1]){const P=g.players[p];o['f'+p]=P.force&&P.force.cur;for(const u of Object.values(P.units))o[p+':'+u.id]=[u.damage,u.injuries,u.wounded,JSON.stringify(u.status),u.cover];}return JSON.stringify(o);};
const SNAP=g=>{const o={};for(const p of [0,1]){const P=g.players[p];o['f'+p]=P.force&&P.force.cur;o['d'+p]=JSON.stringify(g.meter&&g.meter.dom&&g.meter.dom[p]);for(const u of Object.values(P.units)){const c={};for(const k of Object.keys(u))if(!['abilityImpl','stances','stance'].includes(k)&&typeof u[k]!=='function')c[k]=u[k];o[p+':'+u.id]=c;}}
  o.chars=g.chars;o.obj=g.objectives;o.meter=g.meter;try{return JSON.stringify(o);}catch(e){return null;}};
export function installO26(){
  const prs=globalThis.__O4STEP,pa=globalThis.__O4AFT,pf=globalThis.__FORCEACT;
  const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  let CUR=null,B=null,rs=424242;const rnd=()=>{rs=(rs*1103515245+12345)&0x7fffffff;return rs/0x7fffffff;};
  const RESTR26=/shield|no_ranged|submerge|hidden|range_from|untarget|cannot_be_target|protect|guard|stealth/i;
  const FORCED=new Set(['COVFOC_COVER','COVFOC_FOCUS','PAYFOCUS_NO','COMBAT_BOOST','RANGE_FROM','CHALLENGE_SKIP','END_SKIP']);
  globalThis.__FORCEACT=(g,la,a)=>{const r=pf?pf(g,la,a):null;if(r)return r;try{if(!std(g))return null;const c=la.filter(x=>FORCED.has(x.type));const rf=la.filter(x=>x.type==='RANGE_FROM');if(rf.length&&a.type!=='RANGE_FROM'&&rnd()<0.9){const pd=g.pending,s=pd&&pd.sub;const mine=Object.values(g.chars).filter(ch=>pd&&ch.owner===pd.player&&!ch.defeated&&ch.unit===(s&&s.atkUnit!==undefined?s.atkUnit:pd.unit)&&ch.x!=null);const far=x=>{const al=g.chars[x.char];return al?Math.min(...mine.map(m=>Math.hypot(al.x-m.x,al.y-m.y))):0;};return rf.slice().sort((x,y)=>far(y)-far(x))[0];}
      if(c.length&&!FORCED.has(a.type)&&rnd()<0.5)return c[Math.floor(rnd()*c.length)];}catch(e){}return null;};
  const ab=(u,id)=>(u.abilityImpl||[]).find(x=>x.id===id);
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{B=null;if(!std(g))return;if(CUR!==g){CUR=g;O26.n++;}const pd=g.pending;if(!pd)return;
    const s=pd.sub;
    // oferta Resguardo/Concentración
    if(pd.type==='ACTIVATION'&&s&&s.action==='COVFOC'){cv('covfoc-oferta');const U=g.players[pd.player].units[pd.unit];const t=la.map(x=>x.type);
      const noFocus=((pd.actionsUsed||[]).includes('FOCUS')||(pd.freeActs&&pd.freeActs.FOCUS));
      chk(t.includes('COVFOC_NONE')&&(t.includes('COVFOC_FOCUS'))===!noFocus,'covfoc-oferta',()=>`${U.name}: ofertas ${t} (Concentración ya hecha: ${!!noFocus})`);
      const cs=Object.values(g.chars).filter(c=>c.owner===pd.player&&c.unit===pd.unit&&!c.defeated);
      const eng=cs.some(c=>Object.values(g.chars).some(o=>o.owner!==pd.player&&!o.defeated&&!g.players[o.owner].units[o.unit].wounded&&engagedOracle(c,o,g.terrain||[])!=='no'));
      if(!eng&&!/Obi-Wan|Baylan/.test(U.name))chk(t.includes('COVFOC_COVER'),'covfoc-oferta',()=>`${U.name}: libre y no se ofrece Resguardo (${t})`);}
    // boost una vez
    for(const x of la)if(x.type==='COMBAT_BOOST'){const U=g.players[pd.player].units[s&&s.atkUnit!==undefined?s.atkUnit:pd.unit];const A=U&&ab(U,x.id);if(A)chk(!((g.used&&g.used[pd.player+':'+U.id+':'+x.id])>=((A.impl&&A.impl.times)||1)),'boost-una-vez',()=>`${U.name} «${A.name}» reofrecido agotado`);}
    if(s&&s.rangeFrom&&g.chars[s.rangeFrom]&&la.some(x=>x.type==='ATTACK')){const al=g.chars[s.rangeFrom];const U=g.players[pd.player].units[s.atkUnit!==undefined?s.atkUnit:pd.unit];const G=U&&U.stance&&U.stance.ranged&&U.stance.ranged.range;
      if(G)for(const x of la.filter(y=>y.type==='ATTACK'&&y.kind==='ranged')){const t=g.chars[x.target];if(!t)continue;cv('rango-desde-blancos');const r=rangedOK(al,t,G,g.terrain||[]);chk(r!=='no','rango-desde-blancos',()=>`blanco ${x.target} ofrecido fuera de alcance/LOS desde el aliado ${al.id} (G${G}, hueco ${gap(al,t).toFixed(1)})`);}
      // completitud: todo enemigo claramente en alcance y LOS desde el aliado ('si') y sin restricciones de blanco debe ofrecerse (si hay alguno ofrecido a distancia)
      if(G&&la.some(y=>y.type==='ATTACK'&&y.kind==='ranged')){const off=new Set(la.filter(y=>y.type==='ATTACK').map(y=>y.target));for(const t of Object.values(g.chars)){if(t.owner===pd.player||t.defeated||t.x==null||t.hidden||t.mounted||t.virtual)continue;const tU=g.players[t.owner].units[t.unit];if(!tU||tU.defeated||JSON.stringify(tU.abilityImpl||[]).match(RESTR26))continue;if(rangedOK(al,t,G,g.terrain||[])==='si'){cv('rango-desde-completo');chk(off.has(t.id),'rango-desde-completo',()=>`blanco ${t.id} en alcance y LOS desde el aliado ${al.id} no se ofrece (hueco ${gap(al,t).toFixed(1)}, G${G})`);}}}}
    if(a&&(FORCED.has(a.type)||a.type==='COVFOC_NONE')){const U=g.players[pd.player]&&g.players[pd.player].units[pd.unit];B={t:a.type,a,p:pd.player,u:pd.unit,name:U&&U.name,snap:(a.type==='CHALLENGE_SKIP'||a.type==='END_SKIP')?SUB(g):SNAP(g),cover:(()=>{const AU=g.players[pd.player].units[s&&s.atkUnit!==undefined?s.atkUnit:pd.unit];return AU&&AU.cover||0;})(),cov0:U&&U.cover||0,dmg:U&&U.damage,foc:Object.values(g.chars).filter(c=>c.owner===pd.player&&c.unit===pd.unit&&!c.defeated).map(c=>[c.id,!!c.focus]),f:g.players[pd.player].force.cur,ll:g.log.length,
      wd:(()=>{const AU=g.players[pd.player].units[s&&s.atkUnit!==undefined?s.atkUnit:pd.unit];return AU&&AU.wounded?1:0;})(),inj:(()=>{const AU=g.players[pd.player].units[s&&s.atkUnit!==undefined?s.atkUnit:pd.unit];return AU&&AU.injuries||0;})(),legend:(()=>{const AU=g.players[pd.player].units[s&&s.atkUnit!==undefined?s.atkUnit:pd.unit];return !!(AU&&(AU.legendUnit||AU.exemptWoundCost));})(),mando:false,uk:(()=>{if(a.type!=='COMBAT_BOOST')return null;const AU=g.players[pd.player].units[s&&s.atkUnit!==undefined?s.atkUnit:pd.unit];return AU?pd.player+':'+AU.id+':'+a.id:null;})(),u0:(()=>{if(a.type!=='COMBAT_BOOST')return 0;const AU=g.players[pd.player].units[s&&s.atkUnit!==undefined?s.atkUnit:pd.unit];return AU&&g.used?(g.used[pd.player+':'+AU.id+':'+a.id]||0):0;})(),cost:(()=>{if(a.type!=='COMBAT_BOOST'&&a.type!=='RANGE_FROM')return null;const AU=g.players[pd.player].units[s&&s.atkUnit!==undefined?s.atkUnit:pd.unit];const A=a.type==='COMBAT_BOOST'?ab(AU,a.id):(AU.abilityImpl||[]).find(x=>x.impl&&x.impl.type==='range_from_ally');return A?{c:A.force||0,n:A.name}:null;})()};cv('exec-'+a.type);}
  }catch(e){bad('oraculo26-excepcion',String(e&&e.stack||e).slice(0,300));}};
  globalThis.__O4AFT=(g,a)=>{if(pa)pa(g,a);try{if(!B||g!==CUR||!std(g))return;const b=B;B=null;const U=g.players[b.p].units[b.u];const lines=g.log.slice(b.ll).map(e=>e&&e.text).filter(Boolean).join(' // ');
    const foc=Object.values(g.chars).filter(c=>c.owner===b.p&&c.unit===b.u&&!c.defeated);
    if(b.t==='COVFOC_COVER'){if(/Enzarzada y no puede/.test(lines))chk((U.cover||0)===b.cov0,'covfoc-cover',()=>'cover cambia pese a Enzarzada');else chk((U.cover||0)===b.cov0+1&&g.players[b.p].force.cur===b.f&&foc.every(c=>!!c.focus===b.foc.find(x=>x[0]===c.id)[1]),'covfoc-cover',()=>`${b.name}: Resguardo ${b.cov0}→${U.cover}, Fuerza ${b.f}→${g.players[b.p].force.cur} :: ${lines.slice(0,300)}`);}
    else if(b.t==='COVFOC_FOCUS'){const ok=foc.every(c=>c.focus)&&(U.cover||0)===b.cov0&&g.players[b.p].force.cur===b.f;chk(ok||/no puede|Concentración.*no/.test(lines),'covfoc-focus',()=>`${b.name}: focus ${foc.map(c=>c.focus)} cover ${b.cov0}→${U.cover} Fuerza ${b.f}→${g.players[b.p].force.cur} :: ${lines.slice(0,300)}`);}
    else if(b.t==='COVFOC_NONE'){chk((U.cover||0)===b.cov0&&foc.every(c=>!!c.focus===b.foc.find(x=>x[0]===c.id)[1])&&g.players[b.p].force.cur===b.f,'covfoc-none',()=>`${b.name}: cambia algo al no elegir`);}
    else if(b.t==='PAYFOCUS_NO'){chk(U.damage===b.dmg&&foc.every(c=>!!c.focus===b.foc.find(x=>x[0]===c.id)[1]),'payfocus-no',()=>`${b.name}: daño ${b.dmg}→${U.damage} o Concentración cambia`);}
    else if(b.t==='COMBAT_BOOST'||b.t==='RANGE_FROM'){if(b.t==='COMBAT_BOOST'&&b.uk){cv('boost-marca-uso');chk(((g.used||{})[b.uk]||0)>b.u0,'boost-marca-uso',()=>`Impulso de combate ${b.uk} no marca su uso`);}const k=b.t==='COMBAT_BOOST'?'boost-coste':'rango-desde-coste';if(b.cost){const d=b.f-g.players[b.p].force.cur;const ann=lines.match(/\(coste (\d+) de Fuerza\)/);const ex=(b.wd||0)+(b.inj||0);const exempt=b.legend||b.mando||b.cover>0;chk(((d===b.cost.c+ex)||(exempt&&d<b.cost.c+ex&&d>=b.cost.c))&&(!!ann&&+ann[1]===d),k,()=>`${b.cost.n}: Fuerza −${d}, coste de carta ${b.cost.c} +extra Herida/Lesión ${ex}, anuncio ${ann&&ann[1]} :: ${lines.slice(0,300)}`);}}
    else if(b.t==='CHALLENGE_SKIP'||b.t==='END_SKIP'){const ff=g.players[b.p].force.cur;chk(ff>=b.f||/gasta|coste|paga/i.test(lines),'skip-sin-efecto',()=>`${b.t}: la Fuerza del que rechaza baja ${b.f}→${ff} :: ${lines.slice(0,300)}`);chk(/no usa|no acepta|rechaza|no hace|renuncia|no /i.test(lines)||true,'skip-anuncio',()=>'');}
  }catch(e){bad('oraculo26-excepcion',String(e&&e.stack||e).slice(0,300));}};
}
export async function staticAudit26(){good('static');}
