// ORÁCULO 22 (vigésima segunda auditoría; independiente). Dominio: POSTURAS (reglas §4, p.11-14; spec 34-48, 78).
//  Regla: una Unidad sólo usa puntuaciones, árbol y tablas de su Postura ACTIVA; con carta de doble cara puede darle la vuelta UNA vez por activación, en cualquier momento de su activación;
//  tras el despliegue cada jugador elige la Postura activa de sus unidades de doble cara; las puntuaciones (dados de ataque/defensa por tipo de ataque) salen de la carta.
//  Todo el esperado se lee de ui/data/game_data.json (nunca del motor):
//  A) DATOS: cada Unidad cargada en la partida tiene EXACTAMENTE las Posturas de su carta, con las mismas puntuaciones/tablas/árbol (`postura-datos-motor`); `U.stance` es la de `U.stanceKey` (`postura-coherente`).
//  B) PASOS: la Postura sólo cambia con una causa anunciada (`postura-cambio-sin-causa`); la vuelta de carta pasa a la OTRA cara (`postura-flip-distinta`), sólo se ofrece en la activación propia de una Unidad de doble cara y como máximo una vez (`postura-flip-oferta`, `postura-flip-una-vez`);
//     elección inicial: opciones = las caras de la carta, una elección por Unidad de doble cara (`postura-inicial-opciones`, `postura-inicial-cada`).
//  C) ATAQUES: el árbol usado es el de la Postura activa del atacante (`postura-arbol`); los dados de defensa ≥ puntuación de la Postura activa del defensor según el tipo de ataque (`postura-dados-defensa`); los dados de ataque ≥ puntuación de la Postura activa (`postura-dados-ataque`).
//  D) ESTÁTICO: las 136 Unidades — tablas de pericia continuas (filas 1-2, 3-4, 5+ sin huecos ni solapes), puntuaciones enteras ≥0, al menos un ataque, árbol con nodos de inicio (`postura-estatico-*`).
import fs from 'fs';
export const O22={n:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O22.V[k]=(O22.V[k]||0)+1;(O22.ex[k]=O22.ex[k]||[]).length<6&&O22.ex[k].push(String(m).slice(0,900));};
const good=k=>{O22.ok[k]=(O22.ok[k]||0)+1;};const cv=k=>{O22.cov[k]=(O22.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
export const NO_VERIFICADO22=[
  'Vuelta de carta (FLIP) ejecutada: la IA nunca la elige en partidas (3661 ofertas verificadas, 0 usos), así que `postura-flip-distinta`/`-una-vez` no se ejercitan en juego y las mutaciones M3 (la vuelta no cambia la Postura), M4 y M9 no las detecta O22 (M4/M9 las detectan otros oráculos). Pendiente: forzar FLIP en el arnés cuando el usuario lo decida.',
  'Las 7 Posturas marcadas `placeholder` en los datos (sin puntuaciones) y las marcadas `_lowres`/`_check`: no hay carta legible que contrastar; se cuentan en la cobertura `postura-placeholder`.',
  'Elección inicial de Postura: sólo se comprueban opciones y una elección por Unidad; el criterio de la IA lo cubre el autoaprendizaje, no este oráculo.',
  'Dados de ataque/defensa EXACTOS: capacidades, Concentración y estados añaden dados; sólo se verifica la cota inferior (la igualdad exacta sin modificadores la verifica O18 para el ataque).',
  'Cambios de Postura causados por capacidades de otras Unidades (p. ej. forzar una Postura): se aceptan si el registro los anuncia con la palabra «Postura».',
  '«What Does This Do?» (Paploo): usa la Tabla de Pericia CaC del objetivo; el árbol de combate sigue siendo el propio y se audita (`postura-arbol`); la tabla la audita O16.',
  'Alcance máximo del ataque a distancia (G): lo verifica `oracle.mjs`.',
  'Modos Key Operations y Limited Engagement: el arnés sólo conecta el modo estándar.',
];
const DATA=JSON.parse(fs.readFileSync(new URL('../ui/data/game_data.json',import.meta.url)));
const NORM=n=>String(n).toLowerCase().replace(/[^a-z0-9]/g,'');const BYN=Object.fromEntries(Object.entries(DATA).map(([k,v])=>[NORM(k),[k,v]]));
const unitData=name=>{const e=BYN[NORM(name)];return e?e[1]:null;};const dkey=(name,k)=>{const e=BYN[NORM(name)];return e?(e[1].stances.find(x=>x.endsWith('|'+k))||e[0]+'|'+k):null;};
const dataOf=(name,key)=>{const d=unitData(name);return d&&d.stanceData?d.stanceData[dkey(name,key)]:null;};
const expDef=(sd,kind)=>{if(!sd)return null;if(kind==='melee')return sd.melee?+sd.melee.def:null;if(kind==='ranged')return sd.ranged?+sd.ranged.def:(sd.ranged_def!=null?+sd.ranged_def:null);return null;};
const expAtk=(sd,kind)=>{if(!sd)return null;const t=sd[kind];return t?+t.atk:null;};
export function installO22(){
  const prs=globalThis.__O4STEP,pa=globalThis.__O4AFT,p0=globalThis.__ORACLE0,p1=globalThis.__ORACLE;
  const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  let CUR=null,B=null,Ba=null,Bla=null,F=null,INI=null;
  const sn=g=>{const o={};for(const p of [0,1])for(const u of Object.values(g.players[p].units))if(u.stances&&!u.virtual)o[p+':'+u.id]={k:u.stanceKey,n:Object.keys(u.stances).length,name:u.name};return o;};
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{B=null;if(!std(g))return;
    if(CUR!==g){CUR=g;F={};INI={done:new Set(),dep:false};O22.n++;
      for(const p of [0,1])for(const u of Object.values(g.players[p].units)){if(u.virtual)continue;const d=unitData(u.name);if(!d){bad('postura-datos-motor',`${u.name}: sin carta en los datos`);continue;}cv('postura-unidad');
        const keys=Object.keys(u.stances||{}).map(k=>dkey(u.name,k)),dk=d.stances.filter(k=>d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged));
        chk(JSON.stringify([...keys].sort())===JSON.stringify([...dk].sort()),'postura-datos-motor',`${u.name}: Posturas del motor ${keys} / carta ${dk}`);
        for(const k0 of Object.keys(u.stances||{})){const k=dkey(u.name,k0),sd=d.stanceData[k],e=u.stances[k0];if(!sd||!e)continue;
          for(const f of ['melee','ranged','defense','tree'])chk(JSON.stringify(e[f]||null)===JSON.stringify(sd[f]||null),'postura-datos-motor',`${u.name}/${k}: ${f} distinto de la carta`);}}}
    O22.n++;B=sn(g);Ba=a;Bla=la;const pd=g.pending;B.__ll=g.log.length;B.__q=pd&&pd.stanceQueue&&pd.stanceQueue[0]?{p:pd.stanceQueue[0].p,unit:pd.stanceQueue[0].unit}:null;
    for(const [id,s] of Object.entries(B)){if(id.startsWith('__'))continue;const u=g.players[+id[0]].units[id.slice(2)];chk(u.stance===u.stances[s.k]||JSON.stringify(u.stance)===JSON.stringify(u.stances[s.k]),'postura-coherente',`${u.name}: stance ≠ stances[${s.k}]`);}
    // ofertas de vuelta de carta
    const flips=la.filter(x=>x.type==='FLIP');
    if(flips.length&&pd){const u=g.players[pd.player].units[pd.unit];cv('postura-flip-oferta');
      chk(pd.type==='ACTIVATION'&&pd.player===g.active&&u&&Object.keys(u.stances).length>1,'postura-flip-oferta',`FLIP ofrecido con pending ${pd.type}, jugador ${pd.player}, unidad ${pd.unit}, caras ${u&&Object.keys(u.stances).length}`);
      const k=g.turn+'|'+pd.player+'|'+pd.unit;chk(!F[k],'postura-flip-una-vez',`FLIP ofrecido otra vez en la misma activación de ${pd.unit} (turno ${g.turn})`);
      chk(JSON.stringify(flips.map(x=>x.key).sort())===JSON.stringify(Object.keys(u.stances).filter(x=>x!==u.stanceKey).sort()),'postura-flip-oferta',`opciones ${flips.map(x=>x.key)} con Postura activa ${u.stanceKey}`);}
    // elección inicial
    const ch=la.filter(x=>x.type==='CHOOSE_STANCE');
    if(ch.length&&pd){const q=pd.stanceQueue&&pd.stanceQueue[0];const u=q&&g.players[q.p].units[q.unit];cv('postura-inicial');
      chk(u&&JSON.stringify(ch.map(x=>x.key).sort())===JSON.stringify(Object.keys(u.stances).sort()),'postura-inicial-opciones',`opciones ${ch.map(x=>x.key)} para ${u&&u.name}`);}
    if(INI&&pd&&pd.type==='DEPLOY'&&pd.phase==='stance')INI.dep=true;
    if(INI&&INI.dep&&!(pd&&pd.type==='DEPLOY')){INI.dep=false;const dbl=[];for(const p of [0,1])for(const u of Object.values(g.players[p].units))if(!u.virtual&&u.stances&&Object.keys(u.stances).length>1)dbl.push(p+':'+u.id);
      cv('postura-inicial-fin');chk(dbl.every(x=>INI.done.has(x))&&INI.done.size===dbl.length,'postura-inicial-cada',`unidades de doble cara ${dbl.length}, elecciones ${[...INI.done]}`);}
  }catch(e){bad('oraculo22-excepcion',String(e&&e.stack||e).slice(0,300));}};
  globalThis.__O4AFT=(g,a)=>{if(pa)pa(g,a);try{if(!B||!std(g)||g!==CUR)return;const b=B,A=sn(g);B=null;const t=a&&a.type;const lines=g.log.slice(-8).map(e=>e&&e.text).filter(Boolean);
        for(const [id,s] of Object.entries(A)){const x=b[id];if(!x)continue;const u=g.players[+id[0]].units[id.slice(2)];
      if(x.k!==s.k){cv('postura-cambio');
        const causa=['CHOOSE_STANCE','FLIP','CHANGE_STANCE'].includes(t)||lines.some(l=>l.includes(u.name)&&/Postura/.test(l));chk(causa,'postura-cambio-sin-causa',`${u.name}: ${x.k}→${s.k} sin anuncio (acción ${t} ${JSON.stringify(a).slice(0,100)} ll ${b.__ll}/${g.log.length} PREV:${g.log.slice(Math.max(0,b.__ll-3),b.__ll+2).map(e=>JSON.stringify(e).slice(0,90)).join("|")}) :: ${lines.slice(0,4).join(' // ').slice(0,300)}`);
        if(t==='FLIP'&&a.key===s.k){chk(x.k!==s.k&&x.n>1,'postura-flip-distinta',`${u.name}: vuelta ${x.k}→${s.k}`);const pd=g.pending;}}}
    if(t==='FLIP'){const pu=a.unit||null;}
    if(t==='CHOOSE_STANCE'&&b.__q)INI.done.add(b.__q.p+':'+b.__q.unit);
    if(t==='FLIP'){const who=Object.keys(A).filter(id=>b[id]&&b[id].k!==A[id].k);for(const id of who){const k=g.turn+'|'+id.replace(':','|');F[k]=(F[k]||0)+1;chk(F[k]<=1,'postura-flip-una-vez',`${id}: ${F[k]} vueltas en el turno ${g.turn}`);}}
  }catch(e){bad('oraculo22-excepcion',String(e&&e.stack||e).slice(0,300));}};
  // ataques
  const LK=new Map();
  globalThis.__ORACLE0=(g,ctx)=>{if(p0)p0(g,ctx);try{if(g!==CUR||!std(g))return;const A=g.players[ctx.attacker.owner].units[ctx.attacker.unit],D=g.players[ctx.defender.owner].units[ctx.defender.unit];if(!A||!D)return;
    LK.set(ctx.attacker,{actx:JSON.stringify({fx:ctx.attacker.fixedAtk,s:Object.keys(A.status||{}),w:A.wounded,i:A.injuries,fo:ctx.attacker.focus,cv:A.cover,t:A.tempKw,kw:A.kwArg}),dctx:JSON.stringify({s:Object.keys(D.status||{}),w:D.wounded,i:D.injuries,cv:D.cover,kw:D.kwArg}),adis:!!(A.status&&A.status.DISARM),ddis:!!(D.status&&D.status.DISARM),dexp:!!(D.status&&D.status.EXPOSE),fx:ctx.attacker.fixedAtk,li:g.log.length,an:A.name,dn:D.name,ak:A.stanceKey,dk:D.stanceKey,kind:ctx.kind,nest:LK.size>0});}catch(e){bad('oraculo22-excepcion',String(e&&e.stack||e).slice(0,300));}};
  globalThis.__ORACLE=(g,res,ctx)=>{if(p1)p1(g,res,ctx);try{const P=LK.get(ctx.attacker);if(!P)return;LK.delete(ctx.attacker);if(g!==CUR||!std(g))return;
    const sl=g.log.slice(P.li),lines=sl.map(e=>e&&e.text).filter(Boolean);if(lines.some(l=>/Postura/.test(l)))return;cv('postura-ataque');
    const sa0=null;const sa=dataOf(P.an,P.ak),sdf=dataOf(P.dn,P.dk);let roll=null;for(const e of sl)if(e&&e.t==='roll'&&e.att===P.an&&e.tgt===P.dn&&e.kind===P.kind){roll=e;break;}
    if(ctx.tree&&sa&&sa.tree&&!P.nest){chk(JSON.stringify(ctx.tree)===JSON.stringify(sa.tree),'postura-arbol',`${P.an}/${P.ak}: árbol usado ≠ árbol de la carta :: utc ${P.utc} def ${P.dn} :: ${lines.slice(0,5).join(' // ').slice(0,300)}`);}
    if(roll){const ea=expAtk(sa,P.kind),ed=expDef(sdf,P.kind);
      if(ea!=null&&!P.nest&&P.fx==null&&!P.adis&&!lines.some(l=>/Desarmado/.test(l)&&l.includes(P.an)))chk(roll.atk.length>=ea||roll.atk.length===0,'postura-dados-ataque',`${P.an}/${P.ak} (${P.kind}): ${roll.atk.length} dados, puntuación ${ea} :: ${P.actx} :: ${lines.slice(0,6).join(' // ').slice(0,500)}`);
      if(ed!=null&&!P.nest&&!P.ddis&&!P.dexp&&!lines.some(l=>/Expuesto/.test(l)&&l.includes(P.dn)))chk(roll.def.length>=ed,'postura-dados-defensa',`${P.dn}/${P.dk} defiende (${P.kind}) con ${roll.def.length} dados, puntuación ${ed} :: ${P.dctx} :: ${lines.slice(0,6).join(' // ').slice(0,500)}`);}
  }catch(e){bad('oraculo22-excepcion',String(e&&e.stack||e).slice(0,300));}};
}
const rangeOk=rows=>{let nx=1;for(const [r] of rows){const m=/^(\d+)(?:-(\d+)|\+)?$/.exec(String(r).trim());if(!m)return false;const lo=+m[1],hi=m[2]?+m[2]:(/\+$/.test(r)?Infinity:lo);if(lo!==nx&&!(nx===1&&lo===0))return false;nx=hi+1;if(hi===Infinity&&r!==rows[rows.length-1][0])return false;}return true;};
export async function staticAudit22(){
  try{for(const [name,d] of Object.entries(DATA)){cv('postura-estatico-unidad');
      chk(d.stances&&(d.stances.length===1||d.stances.length===2)&&d.stances.every(k=>d.stanceData[k]),'postura-estatico-caras',`${name}: caras ${d.stances}`);
      for(const k of d.stances){const s=d.stanceData[k];if(!s)continue;if(s.placeholder){cv('postura-placeholder');continue;}
        const hasAtk=!!(s.melee||s.ranged);chk(hasAtk&&!!s.defense,'postura-estatico-ataque',`${k}: sin ataque o sin tabla de defensa`);
        for(const t of ['melee','ranged']){const x=s[t];if(!x)continue;chk(Number.isInteger(+x.atk)&&+x.atk>=0&&Number.isInteger(+x.def)&&+x.def>=0,'postura-estatico-puntuacion',`${k}/${t}: atk ${x.atk} def ${x.def}`);
          chk(Array.isArray(x.table)&&x.table.length>=1&&rangeOk(x.table),'postura-estatico-tabla',`${k}/${t}: tabla ${JSON.stringify(x.table)}`);
          if(t==='ranged')chk(Number.isFinite(+x.range)&&+x.range>=1&&+x.range<=8,'postura-estatico-alcance',`${k}: alcance ${x.range}`);}
        if(s.defense)chk(Array.isArray(s.defense.table)&&rangeOk(s.defense.table),'postura-estatico-tabla',`${k}/defensa: ${JSON.stringify(s.defense.table)}`);
        const tr=s.tree;chk(tr&&Array.isArray(tr.start)&&tr.start.length>=1&&tr.start.every(x=>tr.nodes[x]),'postura-estatico-arbol',`${k}: árbol sin nodos de inicio`);}}
  }catch(e){bad('oraculo22-excepcion-estatico',String(e&&e.stack||e).slice(0,300));}
}
