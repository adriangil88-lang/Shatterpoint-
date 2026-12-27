// ORÁCULO 52 (quincuagésima segunda auditoría; independiente). Conjuntos de objetivos de las operaciones «choose_obj», «choose_contesting_enemy»,
// «choose_enemy_contesting» y «choose_near_own» de las Tácticas/habilidades activas. Lo esperado se deriva del TEXTO de la carta (alcance «within [RANGE]n»,
// «Active objective», «controlled by an opposing player», «that you do not control», «that is contesting») y de las posiciones, con el mapa de disputa del
// oráculo de control (snapshot de oracle.mjs, independiente del motor). Verifica además (estático) que el alcance de cada op coincide con el del texto.
import {snapshot} from './oracle.mjs';
export const O52={n:0,V:{},ok:{},ex:{},cov:{}};
export const NO_VERIFICADO52=[
 'choose_obj con origen «from_stored» (Delta, Give Me An Explosive Solution) o «from:char» (Fireworks): el origen del alcance depende de una elección previa; sólo se comprueba el conjunto sin alcance (subconjunto).',
 'choose_obj con «store» de una Unidad elegida a la vez (Long Live the Empire, We Will Not Stand Down): sólo el conjunto de objetivos, no la Unidad.',
 'choose_pair / choose_engaged_foe / choose_tag_char_engaged / choose_own / choose_own_char / choose_ally_char / choose_tags: sin oráculo en esta auditoría.',
 'Casos vacíos de choose_contesting_enemy (el estado depende del objetivo elegido antes): sólo se comprueban las ofertas, no el mensaje de vacío.',
 'Disputa de Unidades Heridas por texto (Down But Not Out, Padmé): se usa el mapa de disputa del oráculo de control (que ya las modela); si éste falla, falla aquí también.',
 'El mensaje «no hay objetivo válido» también lo emite «choose» (Unidad elegida): las habilidades que combinan choose_obj con choose no se comprueban en el caso vacío.',
 'Habilidades de Tácticas de Batalla con texto genérico por modos (Gran Estrategia: «Elige y resuelve uno de los siguientes efectos»): el alcance/estado de cada modo no se deriva (se cuenta «texto-modos»); el texto en español de Trampas Ewok sí se normaliza.',
 'Alcance «99» de «I Wasn\'t Sneaking…»: el alcance real es el del objetivo elegido (RANGE 3 desde la Unidad), no el de la elección del enemigo; se comprueba que no se aplica alcance al enemigo.',
];
const bad=(k,m)=>{O52.V[k]=(O52.V[k]||0)+1;const a=(O52.ex[k]=O52.ex[k]||[]);a.length<8&&a.push(String(typeof m==='function'?m():m).slice(0,1500));};
const good=k=>{O52.ok[k]=(O52.ok[k]||0)+1;};const cv=k=>{O52.cov[k]=(O52.cov[k]||0)+1;};
const G={1:25.4,2:76.2,3:152.4,4:203.2,5:254};
const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-(a.r||0)-(b.r||0));
const alive=c=>!c.defeated&&!c.mounted&&c.placed!==false&&c.x!=null;
const OPS=new Set(['choose_obj','choose_contesting_enemy','choose_enemy_contesting','choose_near_own']);
export function installO52(){
  let PRE=null;const SEEN=new WeakSet(),STAT=new WeakSet();
  const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
  const NT=t=>String(t).replace(/objetivo Activo/gi,'Active objective').replace(/\bun objetivo\b/gi,'an objective').replace(/a Alcance (\d)/g,'within [RANGE]$1').replace(/\bpersonajes? enemigos?\b/gi,'enemy character');
  const rangesOf=t=>[...String(t).matchAll(/within \[RANGE\](\d)/g)].map(m=>+m[1]);
  const staticCheck=(ab)=>{if(STAT.has(ab))return;STAT.add(ab);if(!ab.impl||!ab.impl.ops||!ab.impl.ops.some(o=>OPS.has(o.op)))return;if(!/objective|enemy|character/i.test(NT(ab.text))){cv('texto-modos:'+String(ab.name).slice(0,40));return;}if(!ab.impl||!ab.impl.ops)return;
    for(const op of ab.impl.ops)if(OPS.has(op.op)&&op.range!=null&&op.range!==99){const R=rangesOf(NT(ab.text));cv('est-'+op.op);
      chk(R.includes(op.range),'dato-alcance',()=>`«${ab.name}» op ${op.op} range ${op.range} no figura en el texto (${R})`);}
    if(ab.impl.ops.some(o=>o.op==='choose_obj')){const tx=NT(ab.text);const ops=ab.impl.ops.filter(o=>o.op==='choose_obj');
      for(const op of ops){const act=/\bActive objective\b/i.test(tx),opp=/controlled by an opposing player/i.test(tx),nm=/that you do not control/i.test(tx);
        chk(!!(op.active||op.opp_control)===(act&&!/^One character in this Unit may choose an objective/.test(tx)),'dato-active',()=>`«${ab.name}» active=${op.active} vs texto Active=${act}`);
        chk(!!op.opp_control===opp,'dato-opp',()=>`«${ab.name}» opp_control=${op.opp_control} vs texto ${opp}`);
        chk(!!op.not_mine===nm||(nm&&ab.impl.ops.some(o=>o.op==='choose_obj'&&o.not_mine)),'dato-notmine',()=>`«${ab.name}» not_mine=${op.not_mine} vs texto ${nm}`);}}};
  const own=(g,p,u)=>Object.values(g.chars).filter(c=>alive(c)&&c.owner===p&&c.unit===u);
  const checkOffer=(g,pd)=>{const t=pd.tac,ab=t.ab,op=ab.impl.ops[t.i-1],p=pd.player,opts=pd.sub.options;if(!op||!OPS.has(op.op))return;
    const tx=NT(ab.text),R=rangesOf(tx);if(!/objective|enemy|character/i.test(tx)){cv('texto-modos');return;}const mine=own(g,p,pd.unit);const CT=snapshot(g);
    const nm=x=>g.chars[x]?g.chars[x].id:x;
    if(op.op==='choose_obj'){cv('obj-oferta');const act=/\bActive objective\b/i.test(tx)&&!/^One character in this Unit may choose an objective/.test(tx),opp=/controlled by an opposing player/i.test(tx),notMine=/that you do not control/i.test(tx);
      const rg=(!op.from_stored&&!op.from&&!op.from_tag&&op.range!=null)?R[0]:null;
      const want=new Set();for(const o of g.objectives||[]){if(act&&!o.active)continue;if(opp&&!(o.active&&o.control!=null&&o.control!==p))continue;if(notMine&&o.control===p)continue;
        if(rg!=null&&!mine.some(m=>gap(m,{x:o.x,y:o.y,r:0})<=G[rg]+1e-6))continue;want.add('obj:'+o.id);}
      const got=new Set(opts.map(o=>o.id));const partial=!!(op.from_stored||op.from||op.from_tag);
      const extra=[...got].filter(x=>!want.has(x)),miss=partial?[]:[...want].filter(x=>!got.has(x));
      if(partial&&op.range!=null)cv('obj-parcial');
      chk(!extra.length,'obj-sobra',()=>`«${ab.name}»: ofrece ${extra} fuera del texto (act=${act} opp=${opp} notMine=${notMine} rg=${rg}; jugador ${p})`);
      chk(!miss.length,'obj-falta',()=>`«${ab.name}»: no ofrece ${miss} permitidos por el texto (ofrece ${[...got]})`);return;}
    if(op.op==='choose_contesting_enemy'){const ob=pd.tac.chosen&&pd.tac.chosen.kind==='obj'&&(g.objectives||[]).find(o=>o.id===pd.tac.chosen.obj);if(!ob)return;cv('cont-oferta');
      const rg=op.unit?null:R[0];const cs=(CT.get(ob.id)||[[],[]])[1-p];
      const wantC=cs.filter(c=>rg==null||mine.some(m=>gap(m,c)<=G[rg]+1e-6));
      const want=new Set(op.unit?wantC.map(c=>c.owner+':'+c.unit):wantC.map(c=>c.id));
      const got=new Set(opts.map(o=>o.kind==='unit'?o.id:o.id));
      const extra=[...got].filter(x=>!want.has(x)),miss=[...want].filter(x=>!got.has(x));
      chk(!extra.length,'cont-sobra',()=>`«${ab.name}»: ofrece ${extra.map(nm)} que no disputa(n) ${ob.id} a alcance ${rg}`);chk(!miss.length,'cont-falta',()=>`«${ab.name}»: no ofrece ${miss.map(nm)} que disputa(n) ${ob.id} a alcance ${rg}`);return;}
    if(op.op==='choose_enemy_contesting'){cv('encont-oferta');const rg=R[0];const want=new Set();
      for(const c of Object.values(g.chars)){if(!alive(c)||c.owner===p||!mine.some(m=>gap(m,c)<=G[rg]+1e-6))continue;
        for(const o of g.objectives||[]){if(!o.active)continue;if(((CT.get(o.id)||[[],[]])[c.owner]).some(x=>x.id===c.id))want.add(c.id+'|'+o.id);}}
      const got=new Set(opts.map(o=>o.cid+'|'+o.obj));const extra=[...got].filter(x=>!want.has(x)),miss=[...want].filter(x=>!got.has(x));
      chk(!extra.length,'encont-sobra',()=>`«${ab.name}»: ofrece ${extra}`);chk(!miss.length,'encont-falta',()=>`«${ab.name}»: no ofrece ${miss}`);return;}
    if(op.op==='choose_near_own'){const o0=pd.tac.own&&g.chars[pd.tac.own.id];if(!o0)return;cv('near-oferta');const rg=R[0];
      const want=new Set(Object.values(g.chars).filter(c=>alive(c)&&c.owner!==p&&gap(o0,c)<=G[rg]+1e-6).map(c=>c.id));const got=new Set(opts.map(o=>o.id));
      const extra=[...got].filter(x=>!want.has(x)),miss=[...want].filter(x=>!got.has(x));
      chk(!extra.length,'near-sobra',()=>`«${ab.name}»: ofrece ${extra}`);chk(!miss.length,'near-falta',()=>`«${ab.name}»: no ofrece ${miss}`);}};
  const pre=(g)=>{try{const pd=g.pending;const o=[];const P=pd&&pd.player!=null?g.players[pd.player]:null;const U=P&&P.units[pd.unit];
    if(U)for(const ab of (U.abilityImpl||[]))if(ab.impl&&ab.impl.ops){staticCheck(ab);for(const op of ab.impl.ops)if(op.op==='choose_obj'||op.op==='choose_enemy_contesting')o.push({ab,op,p:pd.player,unit:pd.unit});}
    PRE={log:g.log.length,o};}catch(e){console.log('O52ERR',e.stack||e);}};
  const run=(g,a)=>{try{if(!g||!g.chars)return;const pd=g.pending;O52.n++;
    if(pd&&pd.tac&&pd.sub&&pd.sub.action==='TACTIC_CHOOSE'&&!SEEN.has(pd.sub)){SEEN.add(pd.sub);staticCheck(pd.tac.ab);checkOffer(g,pd);}
    if(PRE){const L=g.log.slice(PRE.log).map(e=>e&&e.text).filter(Boolean);
      for(const x of L){let m=x.match(/^«(.+?)»: no hay objetivo válido\.$/);
        if(m){const c=PRE.o.filter(z=>z.ab.name===m[1]&&z.op.op==='choose_obj'&&!z.ab.impl.ops.some(o=>o.op==='choose'||o.op==='damage_up_to'||o.op==='choose_own'));if(c.length===1){const {ab,op,p,unit}=c[0];const tx=NT(ab.text),R=rangesOf(tx);if(!/objective/i.test(tx)){cv('texto-modos');continue;}cv('obj-vacio');
          const act=/\bActive objective\b/i.test(tx),opp=/controlled by an opposing player/i.test(tx),notMine=/that you do not control/i.test(tx);const rg=(!op.from_stored&&!op.from&&!op.from_tag&&op.range!=null)?R[0]:null;
          const mine=own(g,p,unit);const w=(g.objectives||[]).filter(o=>(!act||o.active)&&(!opp||(o.active&&o.control!=null&&o.control!==p))&&(!notMine||o.control!==p)&&(rg==null||mine.some(mm=>gap(mm,{x:o.x,y:o.y,r:0})<=G[rg]+1e-6)));
          chk(!w.length||op.from_stored,'obj-vacio',()=>`«${ab.name}»: el motor dice «no hay objetivo válido» y el texto permite ${w.map(o=>o.id)}`);}}}}
  }catch(e){console.log('O52ERR',e.stack||e);}};
  const p0=globalThis.__O52PRE,p1=globalThis.__O52AFT;
  globalThis.__O52PRE=(g,a)=>{if(p0)p0(g,a);pre(g);};globalThis.__O52AFT=(g,a)=>{if(p1)p1(g,a);run(g,a);};
}
