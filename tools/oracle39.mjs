// ORÁCULO 39 (trigésima novena auditoría; independiente). Cierra TODOS los límites que dejaron las auditorías 36–38:
//  P1 Paz «I'll Cover the Rear»: (a) oferta sólo con algún personaje de Paz a ≤ Alcance 2 (76,2 mm borde a borde) del personaje objetivo (`r-oferta-alcance`); (b) NO se omite la oferta cuando se cumplen todas las condiciones (`r-oferta-falta`); (c) el salto previo respeta el desplazamiento máximo y el atacante queda a alcance de su arma (`r-salto-max`,`r-ataque-alcance`); (d) si el ataque se cancela, hay una causa geométrica (Trabado/alcance/LOS) (`r-cancel-causa`); (e) reactivas anidadas: disparador siempre enemigo (cobertura `r-anidada`).
//  P2 Tenaz (Steadfast) condicionado: Paz (Fearless), Baze (The Force Is With Me), C-3PO&R2-D2 (aura Angry Trilling, Ewoks a ≤5): el primer desplazamiento se ignora sólo si hay fuente enumerada (`t-tenaz-exacto`).
//  P3 Resguardo [1] de Baze (I Am One With the Force): ataque a distancia en acción de combate → dados de defensa ≥ Defensa de la Postura + 1 (`c-cover-dados`).
//  P4 C-3PO «Against My Programming»: trepar estando Trabado sólo si hay fuente (propia climb_engaged o aura a ≤5 de un Ewok) (`c-trepar-trabado`).
//  P5 Aura de Padmé con Padmé Herida: escenario forzado (env O39WOUND="Unidad|Unidad": esas Unidades empiezan Heridas) + oracle37 (`d-exacto`).
import fs from 'fs';
await import('../ui/engine/game.js');
const {moveKinds}=await import('../ui/engine/actions.js');
const {condDice}=await import('../ui/engine/cond.js');
export const O39={n:0,V:{},ok:{},ex:{},cov:{}};
export const NO_VERIFICADO39=[
 'Línea de visión con terreno obstruyente: la cancelación/oferta de Paz y el Trabado se aceptan sin recalcular LOS cuando hay terreno obstruyente (sólo se comprueba el caso sin terreno que obstruya).',
 'Resguardo [1] de Baze: sólo cota INFERIOR de dados de defensa (cota superior no medida: otras fuentes de dados de defensa y Resguardo de terreno/fichas no se recalculan).',
 'Tenaz: fuentes condicionales por contienda de objetivo, Resguardo/Concentración de la Unidad o Enzarzado con Primarios (Brothers in Arms, Resolve, HK-87, Kraken…) y auras con condición: los equipos con ellas se omiten.',
 'C-3PO: Escalar (Scale) concedido por el aura no se audita; sólo trepar Trabado (moveKinds frente a la expectativa independiente).',
 'Estado Herido de Padmé y Postura de C-3PO forzados por el arnés (env O39WOUND/O39STANCE: estado sintético wounded=true, daño 0): demuestra la regla pero no cubre cómo se llega a ese estado.',
 'Reactivas anidadas: sólo se verifica que el disparador sea siempre el último ataque ENEMIGO (cobertura baja, r-anidada).',
 'Movimiento JUMP: sólo cota de desplazamiento (84,1 mm + 2 radios) y alcance del arma; no el terreno atravesado.',
];
const bad=(k,m)=>{O39.V[k]=(O39.V[k]||0)+1;(O39.ex[k]=O39.ex[k]||[]).length<6&&O39.ex[k].push(String(m).slice(0,1400));};
const good=k=>{O39.ok[k]=(O39.ok[k]||0)+1;};const cv=k=>{O39.cov[k]=(O39.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json','utf8'));
const R2=76.2,RNG={1:25.4,2:76.2,3:152.4,4:203.2,5:254},JUMP=84.1;
const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r);
const parts=ab=>{const im=ab.impl;if(!im)return[];return im.type==='multi'?(im.parts||[]):[im];};
const stn=U=>{const d=D[U.name];if(!d||!d.stanceData)return null;const e=Object.entries(d.stanceData).find(([k])=>k.endsWith('|'+U.stanceKey));return e?e[1].stance:null;};
const stE=U=>{const d=D[U.name];if(!d||!d.stanceData)return null;const e=Object.entries(d.stanceData).find(([k])=>k.endsWith('|'+U.stanceKey));return e?e[1]:null;};
const impls=U=>((D[U.name]&&D[U.name].abilityImpl)||[]).flatMap(parts);
const vis=e=>!e.defeated&&e.placed!==false&&!e.mounted&&!e.hidden;
const obstr=(g,a)=>(g.terrain||[]).some(t=>t.obstructed&&t.top>a.z+R2);
const NAME="I'll Cover the Rear";
export function installO39(){
  const prs=globalThis.__O4STEP,p0=globalThis.__ORACLE0,p1=globalThis.__ORACLE,pa=globalThis.__O4AFT;
  const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  let OFF=[],CUR=null,LASTO=[],USE=null,EXP=null,PRE=null,TUSED={},live=[];const LK=new Map();
  const mirror=(g,name)=>g.players.filter(P=>Object.values(P.units).some(u=>u.name===name)).length>1;
  const pazOf=(U)=>(U.abilityImpl||[]).find(x=>x.name===NAME);
  const alive=(g,o,uid)=>Object.values(g.chars).filter(c=>c.owner===o&&c.unit===uid&&!c.defeated);
  const sur=(P,U)=>{const ex=(U.tags||[]).includes('Mandalorian')&&Object.values(P.units).some(h=>!h.defeated&&(h.abilityImpl||[]).some(a=>JSON.stringify(a.impl||{}).includes('no_wound_cost')));return ex?0:(U.injuries||0)+(U.wounded?1:0);};
  const evalExp=(g,why)=>{if(!EXP)return;const e=EXP;EXP=null;if(e.turn!==g.turn)return;cv('r-oferta-falta-eval');chk(!!e.offered,'r-oferta-falta',()=>`${e.name}: cumple todas las condiciones (Postura, Fuerza ${e.force}≥${e.cost}, alcance ${e.gap.toFixed(1)}mm≤76.2, no usada este turno) y no se ofrece la reactiva tras el ataque de ${e.an} a ${e.dn} (${why}) | ${e.info}`);};
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{PRE=null;if(!std(g)){return;}
    if(CUR!==g){CUR=g;O39.n++;LASTO=[];USE=null;EXP=null;TUSED={};live=[];OFF=[];}
    if(!g.__o39i&&g.pending&&g.pending.type==='ACTIVATION'){g.__o39i=1;
      if(process.env.O39WOUND){const nm=process.env.O39WOUND.split('|');for(const P of g.players)for(const U of Object.values(P.units))if(nm.includes(U.name)&&!U.wounded&&!U.defeated){U.wounded=true;U.damage=0;cv('p-herida-forzada');}}
      if(process.env.O39STANCE){const [nm,sn]=process.env.O39STANCE.split('=');for(const P of g.players)for(const U of Object.values(P.units))if(U.name===nm&&U.stances){const k=Object.keys(U.stances).find(k=>U.stances[k].stance===sn);if(k){U.stanceKey=k;U.stance=U.stances[k];cv('p-postura-forzada');}}}
    }
    const pd=g.pending;
    // P1 oferta
    for(const x of la){if(x.type!=='REACT_USE')continue;let f=null;for(const P of g.players)for(const U of Object.values(P.units)){const ab=pazOf(U);if(ab&&String(ab.id)===String(x.id))f={P,U};}if(!f||mirror(g,f.U.name))continue;
      const p=g.players.indexOf(f.P),t=LASTO[1-p];cv('r-oferta-geo');
      OFF.push({name:f.U.name,li:g.log.length,turn:g.turn});
      if(t){const tc=g.chars[t.dChar];const mine=alive(g,p,f.U.id);if(tc&&mine.length){const d=Math.min(...mine.map(m=>gap(m,tc)));chk(d<=R2+1e-6,'r-oferta-alcance',()=>`${f.U.name}: reactiva ofrecida con el objetivo ${t.dn} a ${d.toFixed(1)} mm (>76,2)`);}}}
    if(a.type==='REACT_USE'){for(const P of g.players)for(const U of Object.values(P.units)){const ab=pazOf(U);if(ab&&String(ab.id)===String(a.id)&&!mirror(g,U.name)){const p=g.players.indexOf(P);PRE={p,uid:U.id,name:U.name,li:g.log.length,trg:LASTO[1-p]||null,pos:Object.fromEntries(alive(g,p,U.id).map(c=>[c.id,{x:c.x,y:c.y,r:c.r}]))};}}}
    // P4b trepar: contraste directo de moveKinds del motor con la expectativa independiente (todos los personajes, cualquier momento)
    if(((g.__o39k=(g.__o39k||0)+1)%4)===0){for(const c of Object.values(g.chars)){if(c.defeated||c.mounted||c.frozen||c.hidden||c.placed===false)continue;const Uc=g.players[c.owner].units[c.unit];if(!Uc||Uc.defeated)continue;
      const en=Object.values(g.chars).some(e=>e.owner!==c.owner&&vis(e)&&!g.players[e.owner].units[e.unit].wounded&&gap(c,e)<=R2&&Math.abs(c.z-e.z)<=R2);
      if(en&&obstr(g,c))continue;const noEng=!en&&!Object.values(g.chars).some(e=>e.owner!==c.owner&&vis(e)&&gap(c,e)<=R2+30);
      const own=impls(Uc).some(i=>i.type==='climb_engaged');
      const aura=Object.values(g.players[c.owner].units).some(V=>!V.defeated&&impls(V).some(i=>i.type==='aura_climb_engaged'&&stn(V)===i.src_stance&&(Uc.tags||[]).includes(i.tag)&&alive(g,c.owner,V.id).some(x=>gap(x,c)<=RNG[i.range]+1e-6)));
      let kinds;try{kinds=moveKinds(g,c);}catch(e){continue;}
      if(en){cv('c-kinds-trabado');chk(kinds.includes('climb')===(own||aura),'c-kinds-trepar',()=>`${Uc.name}: moveKinds Trabado ${JSON.stringify(kinds)} con habilidad propia ${own} y aura ${aura}`);if(aura)cv('c-kinds-aura');}
      else if(noEng){cv('c-kinds-libre');chk(kinds.includes('climb'),'c-kinds-libre-trepar',()=>`${Uc.name}: libre y no puede trepar ${JSON.stringify(kinds)}`);}}}
    // P5 aura de dados de Padmé: contraste directo de condDice del motor con la expectativa independiente (equipos con sólo esta fuente de dados)
    if(((g.__o39p=(g.__o39p||0)+1)%4)===0){const BAD=/cond_dice|spend_force_dice|ally_attack_dice|dice_for_ally_damage|joint_engage_dice|dmg_for_dice|cond_keywords|aura_keywords|temp_kw|Inspiring Leader/;
      for(const [p,P] of g.players.entries()){const us=Object.values(P.units).filter(u=>!u.defeated);
        if(!us.every(u=>!BAD.test(JSON.stringify((D[u.name]&&D[u.name].abilityImpl)||[]))&&!BAD.test(u.name)&&!((D[u.name]&&D[u.name].abilityImpl)||[]).some(ab=>parts(ab).some(pt=>/dice|boost/.test(pt.type||'')&&!(pt.type==='aura_dice'&&pt.src_stance)))))continue;
        const en=Object.values(g.chars).find(e=>e.owner!==p&&vis(e));if(!en)continue;
        for(const U of us){for(const c of alive(g,p,U.id)){if(c.placed===false||c.hidden)continue;let exp=0;
          for(const V of us)for(const pt of ((D[V.name]&&D[V.name].abilityImpl)||[]).flatMap(parts))if(pt.type==='aura_dice'&&pt.src_stance&&(pt.sides||[]).includes('atk')&&stn(V)===pt.src_stance&&!(pt.src_not_wounded&&V.wounded)&&(!pt.role||(D[U.name].role==='Support'?'Supporting':D[U.name].role)===pt.role)&&(pt.tags||[]).every(t=>(U.tags||[]).includes(t)))exp+=pt.dice;
          let got;try{got=condDice(g,p,U,c.id,'atk',false,'melee',en.id);}catch(e){continue;}
          cv('p-condDice');if(us.some(v=>v.wounded&&JSON.stringify(D[v.name].abilityImpl).includes('aura_dice')))cv('p-condDice-fuente-herida');chk(got===exp,'p-aura-condDice',()=>`${U.name}: condDice ${got}, esperado ${exp} (Padmé herida: ${us.filter(v=>v.wounded&&JSON.stringify(D[v.name].abilityImpl).includes('aura_dice')).map(v=>v.name)})`);if(exp>0)cv('p-condDice-aura');}}}}
    // P4 trepar Trabado
    if(pd&&pd.sub&&pd.sub.action==='MOVE'&&pd.sub.queue&&pd.sub.queue.length){const ch=g.chars[pd.sub.queue[0]];
      if(ch&&la.some(x=>x.type==='MOVE_CHAR'&&x.kind==='climb')){const Uc=g.players[ch.owner].units[ch.unit];cv('c-climb-oferta');
        const en=Object.values(g.chars).filter(e=>e.owner!==ch.owner&&vis(e)&&!g.players[e.owner].units[e.unit].wounded&&gap(ch,e)<=R2&&Math.abs(ch.z-e.z)<=R2);
        if(en.length&&!obstr(g,ch)){cv('c-climb-trabado');
          const own=impls(Uc).some(i=>i.type==='climb_engaged');
          const aura=Object.values(g.players[ch.owner].units).some(V=>!V.defeated&&impls(V).some(i=>i.type==='aura_climb_engaged'&&stn(V)===i.src_stance&&(Uc.tags||[]).includes(i.tag)&&alive(g,ch.owner,V.id).some(x=>gap(x,ch)<=RNG[i.range]+1e-6)));
          if(aura)cv('c-climb-aura');
          chk(own||aura||Object.values(g.players[ch.owner].units).some(V=>!V.defeated&&JSON.stringify(V.abilityImpl||[]).match(/climb_engaged|ally_climb|climb/)&&!impls(V).length),'c-trepar-trabado',()=>`${Uc.name}: se ofrece TREPAR estando Trabado (enemigo a ${Math.min(...en.map(e=>gap(ch,e))).toFixed(1)}mm) sin habilidad ni aura de C-3PO`);}}}
  }catch(e){console.log('O39ERR',e.stack||e);}};
  globalThis.__O4AFT=(g,a)=>{if(pa)pa(g,a);try{
    if(USE&&!USE.atk&&!USE.canc&&g===CUR&&std(g)){const ln=g.log.slice(USE.li).map(e=>e&&e.text).filter(Boolean).find(t=>t.startsWith(USE.name+': el personaje no puede atacar'));
      if(ln){USE.canc=true;cv('r-cancel');const P=g.players[USE.p],mine=alive(g,USE.p,USE.uid),U=Object.values(P.units).find(u=>u.name===USE.name);const ac=USE.trg&&g.chars[USE.trg.aChar];
        const st=U&&U.stance&&U.stance.ranged;const mv=mine.find(c=>USE.pos[c.id]&&(USE.pos[c.id].x!==c.x||USE.pos[c.id].y!==c.y))||mine[0];
        if(mv&&ac){const enemEng=Object.values(g.chars).some(e=>e.owner!==USE.p&&vis(e)&&!g.players[e.owner].units[e.unit].wounded&&gap(mv,e)<=R2&&Math.abs(mv.z-e.z)<=R2);
          const fuera=st&&RNG[st.range]!==undefined&&gap(mv,ac)>RNG[st.range]+1e-6;const sinArma=!st;
          const los=obstr(g,mv)||obstr(g,ac);
          chk(sinArma||enemEng||fuera||los,'r-cancel-causa',()=>`${USE.name}: el ataque se cancela sin causa geométrica (arma ${!!st}, enzarzado ${enemEng}, distancia ${gap(mv,ac).toFixed(1)}mm de ${st&&RNG[st.range]}, terreno obstruyente ${los})`);}}}
    if(!PRE||g!==CUR||!std(g))return;const P=g.players[PRE.p];const ln=g.log.slice(PRE.li).map(e=>e&&e.text).filter(Boolean).find(t=>t.includes('usa la reactiva «'+NAME+'»'));if(!ln)return;
    cv('r-uso');if(EXP&&EXP.name===PRE.name)EXP=null;TUSED[PRE.name+':'+g.turn]=1;USE={turn:g.turn,name:PRE.name,p:PRE.p,uid:PRE.uid,pos:PRE.pos,trg:PRE.trg,li:PRE.li};PRE=null;
  }catch(e){console.log('O39ERR',e.stack||e);}};
  globalThis.__ORACLE0=(g,ctx)=>{if(p0)p0(g,ctx);try{if(!std(g)||g!==CUR)return;
    const A=g.players[ctx.attacker.owner].units[ctx.attacker.unit],Dn=g.players[ctx.defender.owner].units[ctx.defender.unit];if(!A||!Dn)return;
    
    const own=!!(USE&&!USE.atk&&!USE.canc&&USE.turn===g.turn&&pazOf(A)&&USE.name===A.name&&ctx.attacker.fixedAtk!=null&&!g.log.slice(USE.li).some(e=>e&&e.text&&e.text.startsWith(A.name)&&/usa la reactiva «/.test(e.text)&&!e.text.includes('«'+NAME+'»')));
    const nested=live.length>0;const rec={li:g.log.length,an:A.name,dn:Dn.name,kind:ctx.kind,nested,own,ac:ctx.attacker.char,dc:ctx.defender.char,ao:ctx.attacker.owner,doo:ctx.defender.owner,
      dExpose:!!(Dn.status&&Dn.status.EXPOSE),combat:!!ctx.attacker.combatAction,aReduce:JSON.stringify(A.abilityImpl||[]).includes('reduce_cover'),aIgn:JSON.stringify(A.abilityImpl||[]).includes('ignore_cover'),dStance:stn(Dn),dTags:Dn.tags||[],
      snap:Object.fromEntries(Object.values(g.chars).map(c=>[c.id,{x:c.x,y:c.y,r:c.r,z:c.z}])),dtempKw:((Dn.tempKw||[]).length>0)||((Dn.advs||[]).length>0)};
    if(!own)LASTO[ctx.attacker.owner]={an:A.name,aOwner:ctx.attacker.owner,aChar:ctx.attacker.char,dn:Dn.name,dOwner:ctx.defender.owner,dChar:ctx.defender.char,kind:ctx.kind,nested};
    if(own&&USE){const mv=[];const mine=alive(g,USE.p,USE.uid);for(const c of mine){const o=USE.pos[c.id];if(o){const d=Math.hypot(c.x-o.x,c.y-o.y);mv.push(d);chk(d<=JUMP+2*c.r+1e-6,'r-salto-max',()=>`${A.name}: desplazamiento ${d.toFixed(1)}mm > ${JUMP+2*c.r}`);}}
      const ac=g.chars[ctx.attacker.char],dc=g.chars[ctx.defender.char];USE.atk=true;rec.pazAtk=true;
      const st=A.stance&&A.stance.ranged;if(ac&&dc&&st){const rg=RNG[st.range];if(rg)chk(gap(ac,dc)<=rg+1e-6,'r-ataque-alcance',()=>`${A.name}: ataca a ${gap(ac,dc).toFixed(1)}mm con arma de alcance ${st.range} (${rg})`);}
      if(USE.trg&&(USE.trg.nested))cv('r-anidada');
      const en=Object.values(g.chars).filter(e=>e.owner!==USE.p&&vis(e)&&!g.players[e.owner].units[e.unit].wounded&&ac&&gap(ac,e)<=R2&&Math.abs(ac.z-e.z)<=R2);
      if(en.length&&!obstr(g,ac))bad('r-ataque-trabado',`${A.name}: ataque a distancia estando Trabado (${en.length} enemigos a ≤76,2 mm, sin terreno obstruyente)`);else good('r-ataque-trabado');}
    live.push(rec);LK.set(ctx.attacker,rec);}catch(e){console.log('O39ERR',e.stack||e);}};
  globalThis.__ORACLE=(g,res,ctx)=>{if(p1)p1(g,res,ctx);try{const P=LK.get(ctx.attacker);if(!P)return;LK.delete(ctx.attacker);const i=live.indexOf(P);if(i>=0)live.splice(i,1);if(!std(g)||g!==CUR)return;
    const slice=g.log.slice(P.li),lines=slice.map(e=>e&&e.text).filter(Boolean);let roll=null;for(const e of slice)if(e&&e.t==='roll'&&e.att===P.an&&e.tgt===P.dn&&e.kind===P.kind){roll=e;break;}
    const Dp=g.players[P.doo].units,Du=Object.values(Dp).find(u=>u.name===P.dn);
    // P3 Cover
    if(roll&&P.combat&&P.kind==='ranged'&&!P.dExpose&&Du&&!P.nested){let cvr=0;for(const pt of impls(Du))if(pt.type==='stance_keywords'&&pt.stance===P.dStance)for(const k of pt.keywords)if(k.k==='Cover')cvr+=+k.arg||0;
      const se=stE(Du),ds=se&&se.ranged?+se.ranged.def:null;if(cvr>0&&ds!=null&&!P.aIgn){cv('c-cover');const need=ds+cvr-(P.aReduce?1:0);chk(roll.def.length>=need,'c-cover-dados',()=>`${P.dn} (${P.dStance}) con Resguardo [${cvr}] ante ataque a distancia: ${roll.def.length} dados de defensa; esperado ≥ ${need} (Defensa ${ds})`);}}
    // P2 Tenaz condicionado
    if(!P.nested&&res&&Array.isArray(res.chosen)&&ctx.tree&&ctx.tree.nodes&&Du&&!Du.defeated&&!P.dtempKw){
      let k=0;for(const id of res.chosen){const n=ctx.tree.nodes[id];const t=Array.isArray(n)?n[2]:(n&&n.text)||'';if(/(^|\+)DISPLACE(\+|$)/.test(String(t)))k++;}
      const tenaz=lines.filter(t=>t===`${P.dn} (Tenaz) no es movido por el primer desplazamiento.`).length;
      const inmune=lines.some(t=>t===`${P.dn} es inmune a Desplazamiento.`);
      let known=true,has=false;const dch=P.snap[P.dc];
      for(const V of Object.values(Dp)){if(V.defeated)continue;for(const ab of (D[V.name]&&D[V.name].abilityImpl)||[]){if(!JSON.stringify(ab.impl||{}).includes('Steadfast'))continue;
        for(const pt of parts(ab)){const j=JSON.stringify(pt);if(!j.includes('Steadfast'))continue;
          if(pt.type==='static_keywords'){if(V.id===Du.id&&(pt.keywords||[]).some(k=>k.k==='Steadfast'))has=true;}
          else if(pt.type==='stance_keywords'){if(V.id===Du.id&&pt.stance===stn(V)&&pt.keywords.some(k=>k.k==='Steadfast'))has=true;}
          else if(pt.type==='cond_keywords'&&pt.cond&&pt.cond.stance_name&&Object.keys(pt.cond).length===1){if(V.id===Du.id&&stn(V)===pt.cond.stance_name)has=true;}
          else if(pt.type==='aura_keywords'&&pt.src_stance&&!pt.cond&&!pt.src_engaged){if(stn(V)===pt.src_stance&&(pt.tags||[]).every(t=>(Du.tags||[]).includes(t))&&dch&&alive(g,P.doo,V.id).some(x=>gap(P.snap[x.id]||x,dch)<=(pt.range==null?1e9:RNG[pt.range]||1e9)+1e-6))has=true;}
          else known=false;}}}
      if(known&&!inmune){cv(has?'t-tenaz-con':'t-tenaz-sin');chk(tenaz===(has&&k>0?1:0),'t-tenaz-exacto',()=>`${P.dn}: Tenaz esperado ${has} (${k} desplazamientos de Árbol), anuncios ${tenaz} | estancia ${stn(Du)} | tempKw ${JSON.stringify(Du.tempKw)} advs ${JSON.stringify(Du.advs)} kw ${JSON.stringify(Du.keywords)} | equipo ${Object.values(Dp).map(v=>v.name+':'+stn(v)+(v.defeated?'(X)':'')).join(',')} | LOG ${lines.slice(0,10).join(' // ').slice(0,700)}`);}}
    // P1 expectativa de oferta tras ataque enemigo contra aliado de Paz (el ORÁCULO se invoca tras las reactivas: se comparan las ofertas registradas desde el inicio del ataque)
    if(!P.pazAtk&&!P.nested){for(const Pl of g.players){const p=g.players.indexOf(Pl);if(p!==P.doo)continue;for(const U of Object.values(Pl.units)){const ab=pazOf(U);if(!ab||mirror(g,U.name))continue;
      const A=Object.values(g.players[P.ao].units).find(u=>u.name===P.an);if(!A||A.defeated||P.ao===p)continue;const ac=g.chars[P.ac],tc=g.chars[P.dc];if(!ac||ac.defeated||!tc)continue;
      const mine=alive(g,p,U.id);if(!mine.length||U.defeated)continue;const d=Math.min(...mine.map(m=>gap(m,tc)));const cost=(ab.force?+ab.force:0)+sur(Pl,U);
      const usada=lines.some(t=>/ya usó una Reactiva/.test(t))||lines.some(t=>/usa la reactiva «/.test(t)&&Object.values(Pl.units).some(u=>t.startsWith(u.name+' usa')));
      const ofr=OFF.some(o=>o.name===U.name&&o.li>=P.li);
      // Fuerza y Postura al cierre del ataque pueden haber cambiado: sólo se exige cuando siguen cumpliéndose y no se usó otra Reactiva en el evento
      if(stn(U)==='Heavy Firepower'&&d<=R2&&Pl.force.cur>=cost&&!usada&&!TUSED[U.name+':'+g.turn]&&!ofr){cv('r-oferta-falta-eval');bad('r-oferta-falta',`${U.name}: cumple Postura, Fuerza ${Pl.force.cur}≥${cost}, alcance ${d.toFixed(1)}mm y no se ofrece tras el ataque de ${P.an} a ${P.dn}`);}
      else if(stn(U)==='Heavy Firepower'&&d<=R2&&Pl.force.cur>=cost&&!usada&&!TUSED[U.name+':'+g.turn]){cv('r-oferta-falta-eval');good('r-oferta-falta');}}}}
  }catch(e){console.log('O39ERR',e.stack||e);}};
}
export function staticAudit39(){}
