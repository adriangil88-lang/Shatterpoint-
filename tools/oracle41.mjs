// ORÁCULO 41 (cuadragésima primera auditoría; independiente). RESGUARDO / HUNKER (reglas 843-853), con la geometría independiente del oráculo 40:
//  c-exacto-dados   : dados de defensa de un ataque A DISTANCIA de acción de combate = Defensa de la Postura + Resguardo, con Resguardo = (ficha(s) de la Unidad + 1 si hay ficha y una parte de terreno de Elevación ≥ a Alcance 1 con línea libre [843-849] + Resguardo de Postura + auras aura_cover + «Defensive Positions») − reduce_cover del atacante, nunca < 0, y 0 si el atacante ignora el Resguardo. Sólo si ninguna fuente de dados enumerada (cond_dice/aura_dice/add_defense_dice/…) existe en el equipo defensor.
//  c-melee-sin-cover: ataques cuerpo a cuerpo: el Resguardo nunca suma dados de defensa (843: «contra un ataque a distancia») → dados = Defensa de la Postura (+ fuentes enumeradas).
//  h-trabado-sin-fichas: 852-853: una Unidad con algún personaje Trabado no tiene fichas de Resguardo (salvo capacidades que lo permiten: coverWhileEngaged).
//  h-ficha-no-negativa: nunca hay un número negativo/fraccionario de fichas.
import fs from 'fs';
await import('../ui/engine/game.js');const CD=await import('../ui/engine/cond.js');const AC=await import('../ui/engine/actions.js');
import {coverT,engaged} from './oracle40.mjs';
export const O41={n:0,V:{},ok:{},ex:{},cov:{}};
export const NO_VERIFICADO41=[
 'Fuentes de dados de defensa enumeradas (cond_dice, aura_dice, add_defense_dice…): con ellas sólo se comprueba la cota inferior (dados ≥ Defensa + Resguardo).',
 'Excepciones «mantiene Resguardo estando Trabado» (coverWhileEngaged/Impatience): no se auditan; esas Unidades se excluyen de h-trabado-sin-fichas.',
 'Ganancia de fichas (acción Concentración/Resguardo) y pérdida al inicio de la activación: no se recalculan aquí (cubiertas por oráculos 13-14).',
 'Estados forzados por el arnés del oráculo 28 (fichas de Resguardo dadas a Unidades ya Trabadas; enemigos recolocados junto al objetivo antes de TACTIC_CHOOSE de «Trampas Ewok») se excluyen de h-trabado-sin-fichas.',
 'Mutación M6 (reduce_cover de Aqua Droids): sólo 10 casos aplicables por 20 partidas con equipos forzados y suele coincidir con fuentes de dados; sin detección demostrada.',
 'Atacante con rangeFrom (Paz y similares): se usa la posición real del personaje atacante.',
];
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json','utf8'));
const bad=(k,m)=>{O41.V[k]=(O41.V[k]||0)+1;(O41.ex[k]=O41.ex[k]||[]).length<6&&O41.ex[k].push(String(m).slice(0,1200));};
const good=k=>{O41.ok[k]=(O41.ok[k]||0)+1;};const cv=k=>{O41.cov[k]=(O41.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
const parts=a=>a&&a.impl?(a.impl.type==='multi'?a.impl.parts:[a.impl]):[];
const imp=U=>((D[U.name]&&D[U.name].abilityImpl)||[]).filter(a=>a.status==='auto').flatMap(parts);
const stE=U=>{const d=D[U.name];if(!d||!d.stanceData)return null;const e=Object.entries(d.stanceData).find(([k])=>k.endsWith('|'+U.stanceKey));return e?e[1]:null;};
const stName=U=>{const e=stE(U);return e?e.stance:null;};
const DICE=/dice|boost|def_face|_face/i;
const diceSrc=(g,owner)=>Object.values(g.players[owner].units).some(U=>imp(U).some(i=>DICE.test(i.type||'')&&i.type!=='aura_cover')||(D[U.name]&&(D[U.name].abilityImpl||[]).some(a=>a.status!=='auto'&&a.status!==undefined&&false)));
export function installO41(){
  const p0=globalThis.__ORACLE0,p1=globalThis.__ORACLE,ps=globalThis.__O4STEP;const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;let CUR=null;const LK=new WeakMap();let k=0;
  globalThis.__O4STEP=(g,la,a)=>{if(ps)ps(g,la,a);try{if(!std(g))return;if(CUR!==g){CUR=g;O41.n++;k=0;}
    for(const p of [0,1])for(const U of Object.values(g.players[p].units)){if(U.defeated)continue;const c=U.cover||0;cv('h-unidad');chk(Number.isInteger(c)&&c>=0,'h-ficha-no-negativa',()=>`${U.name}: fichas ${c}`);}
    if((++k)%3!==0)return;if(a&&a.type==='TACTIC_CHOOSE'&&g.pending&&g.pending.bt==='PRIM')return; // el arnés del oráculo 28 recoloca (teletransporta) a un enemigo junto al objetivo justo antes de esta decisión: estado forzado
const T=g.terrain||[];
    for(const p of [0,1])for(const U of Object.values(g.players[p].units)){if(U.defeated||!(U.cover>0))continue;
      if(imp(U).some(i=>/keep|while_engaged|cover_discount/.test(i.type||'')||/Impatience/.test(JSON.stringify(i).slice(0,300))))continue;
      if(Object.values(g.players[p].units).some(V=>!V.defeated&&imp(V).some(i=>(i.type==='cover_engaged'&&(!i.self_only||V.id===U.id))||(i.cover_engaged_tag&&(U.tags||[]).includes(i.cover_engaged_tag)))))continue;
      const mine=Object.values(g.chars).filter(c=>c.owner===p&&c.unit===U.id&&!c.defeated&&c.placed!==false&&!c.mounted&&!c.hidden);
      const foes=Object.values(g.chars).filter(o=>o.owner!==p&&!o.defeated&&o.placed!==false&&!o.mounted&&!o.hidden&&!g.players[o.owner].units[o.unit].wounded);
      cv('h-con-fichas');const e=mine.find(m=>foes.some(o=>engaged(m,o,T)));if(e)cv('h-con-fichas-trabado');
      if(e&&process.env.O41DBG3){const o=foes.find(o=>engaged(e,o,T));console.log('O41E',JSON.stringify({u:U.name,cov:U.cover,pend:g.pending&&g.pending.type,eng:AC.isEngaged(g,e),ch:[e.id,e.x,e.y,e.z],foe:[o.id,o.x,o.y,o.z,g.players[o.owner].units[o.unit].wounded],last:g.log.slice(-4).map(l=>l&&(l.text||'')) }));}
      if(e&&g.log.some(l=>l&&l.text&&l.text.includes(U.name+' gana una ficha de Resguardo [forzado')))continue;
      chk(!e,'h-trabado-sin-fichas',()=>`${U.name} tiene ${U.cover} ficha(s) de Resguardo con el personaje ${e&&e.id} Trabado (852-853); pendiente ${g.pending&&g.pending.type}`);}
  }catch(e){console.log('O41ERR',e.stack||e);}};
  globalThis.__ORACLE0=(g,ctx)=>{if(p0)p0(g,ctx);try{if(!std(g)||g!==CUR)return;
    const A=g.players[ctx.attacker.owner].units[ctx.attacker.unit],Dn=g.players[ctx.defender.owner].units[ctx.defender.unit];if(!A||!Dn)return;
    const ac=g.chars[ctx.attacker.char],dc=g.chars[ctx.defender.char];
    LK.set(ctx.attacker,{li:g.log.length,an:A.name,dn:Dn.name,kind:ctx.kind,ao:ctx.attacker.owner,doo:ctx.defender.owner,tokens:Dn.cover||0,stance:stName(Dn),expose:!!(Dn.status&&Dn.status.EXPOSE),combat:!!ctx.attacker.combatAction,fixed:ctx.attacker.fixedAtk,
      ap:ac&&{x:ac.x,y:ac.y,r:ac.r,z:ac.z},dp:dc&&{x:dc.x,y:dc.y,r:dc.r,z:dc.z},T:(g.terrain||[]).map(t=>t),aImp:imp(A),aName:A.name,dtags:Dn.tags||[],drole:Dn.role,dunit:Dn.id,
      auras:Object.values(g.players[ctx.defender.owner].units).filter(U=>!U.defeated).map(U=>({u:U.id,name:U.name,imp:imp(U),alive:Object.values(g.chars).filter(c=>c.owner===ctx.defender.owner&&c.unit===U.id&&!c.defeated).map(c=>({x:c.x,y:c.y,r:c.r}))})),
      dsrc:diceSrc(g,ctx.defender.owner),
      mission:(()=>{const mc=g.mission&&g.mission.deck&&g.mission.deck[g.mission.conf];return mc&&mc.ta==='cover'?(g.objectives||[]).filter(o=>!o.active).map(o=>({x:o.x,y:o.y})):null;})()});
  }catch(e){console.log('O41ERR',e.stack||e);}};
  globalThis.__ORACLE=(g,res,ctx)=>{if(p1)p1(g,res,ctx);try{const P=LK.get(ctx.attacker);if(!P)return;LK.delete(ctx.attacker);if(!std(g)||g!==CUR)return;
    if(!P.combat||P.fixed!=null||P.expose)return;const slice=g.log.slice(P.li);let roll=null;for(const e of slice)if(e&&e.t==='roll'&&e.att===P.aName&&e.tgt===P.dn&&e.kind===P.kind){roll=e;break;}if(!roll||!P.ap||!P.dp)return;
    const Dn=Object.values(g.players[P.doo].units).find(u=>u.name===P.dn);if(!Dn)return;
    {const ri=slice.indexOf(roll);const pre=slice.slice(0,ri<0?slice.length:ri).map(e=>e&&e.text).filter(Boolean);if(pre.some(t=>/dado|usa la reactiva|usa «|se gasta|reactiva/i.test(t))){cv('c-omitido-efectos-previos');return;}}
    const stances=new Set([P.stance,stName(Dn)]);let ok=false,det=[];
    for(const sn of stances){const ent=Object.entries(D[P.dn]&&D[P.dn].stanceData||{}).find(([kk,v])=>v.stance===sn);if(!ent)continue;const S=ent[1];const side=P.kind==='ranged'?S.ranged:S.melee;if(!side||side.def==null)continue;
      let cover=0;
      if(P.kind==='ranged'&&!P.aImp.some(i=>i.type==='ignore_cover')){
        const terr=P.tokens>0?coverT(P.ap,P.dp,P.T):0;
        let kw=0;for(const i of imp(Dn))if(i.type==='stance_keywords'&&i.stance===sn)for(const q of i.keywords)if(q.k==='Cover')kw+=+q.arg||0;
        let aura=0;if(P.mission&&P.mission.some(o=>Math.max(0,Math.hypot(P.dp.x-o.x,P.dp.y-o.y)-P.dp.r)<=76.2+1e-9))aura=1;
        else for(const U of P.auras)for(const i of U.imp)if(i.type==='aura_cover'){if(i.roles&&!i.roles.includes(P.drole))continue;if(i.tag&&!P.dtags.includes(i.tag))continue;if(U.alive.some(x=>Math.max(0,Math.hypot(x.x-P.dp.x,x.y-P.dp.y)-x.r-P.dp.r)<=(RG[i.range||2]||76.2)+1e-9)){aura=1;break;}}
        if(P.aImp.some(i=>i.type==='reduce_cover'))cv('c-atacante-reduce');if(P.aImp.some(i=>i.type==='reduce_cover')&&terr+P.tokens+kw+aura>0)cv('c-reduce-aplicable');if(aura>0)cv('c-aura');if(terr>0)cv('c-terreno');if(kw>0)cv('c-kw');cover=Math.max(0,terr+P.tokens+kw+aura-(P.aImp.some(i=>i.type==='reduce_cover')?1:0));det.push(`${sn}: def ${side.def} terr ${terr} fichas ${P.tokens} kw ${kw} aura ${aura}`);}
      else det.push(`${sn}: def ${side.def} sin Resguardo (${P.kind})`);
      const exp=+side.def+cover;
      if(!P.dsrc&&roll.def.length===exp)ok=true;if(P.dsrc&&roll.def.length>=exp)ok=true;}
    if(!det.length)return;cv(P.kind==='ranged'?'c-ranged':'c-melee');if(P.tokens>0&&P.kind==='ranged')cv('c-con-fichas');
    if(!ok&&process.env.O41DBG){const dc=g.chars[ctx.defender.char];console.log('O41DBG',P.dn,P.kind,'roll',roll.def.length,'condDice',CD.condDice(g,P.doo,Dn,ctx.defender.char,'def',false,P.kind,ctx.attacker.char),'team',JSON.stringify(Object.values(g.players[P.doo].units).map(U=>[U.name,(U.abilityImpl||[]).filter(a=>a.status==='auto').map(a=>a.impl&&(a.impl.type==='multi'?a.impl.parts.map(x=>x.type):a.impl.type))])));}
    if(!ok&&process.env.O41DBG2)console.log('O41LOG',JSON.stringify(slice.slice(0,14).map(e=>e&&(e.text||e))).slice(0,1800));
    chk(ok,P.kind==='ranged'?'c-exacto-dados':'c-melee-sin-cover',()=>`${P.dn} ante ${P.aName} (${P.kind}): ${roll.def.length} dados de defensa; esperado ${P.dsrc?'≥':''} → ${det.join(' | ')}`);
  }catch(e){console.log('O41ERR',e.stack||e);}};
}
const RG={1:25.4,2:76.2,3:152.4,4:203.2,5:254};
export function staticAudit41(){}
