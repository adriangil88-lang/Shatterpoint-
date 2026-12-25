// ORÁCULO 44 (cuadragésima cuarta auditoría; independiente). INMUNIDAD [Immunity X] a estados (Inmovilizado/Desarmado/Expuesto/Extenuado) con TODAS las fuentes enumeradas desde los datos (14 capacidades): static_keywords (Chopper, Dark Troopers, Deathtrooper Specialist, Dengar, Shaak Ti…), aura_immunity {tag, range, self, needs_focus (=Resguardo), char_contesting, card in_deck_or_reserve/not_in_deck, src_not_wounded}, immune_heal (Obi-Wan).
//  i-estado-inmune   : una Unidad con inmunidad activa (recalculada AQUÍ al inicio y al final de la acción) nunca tiene ni gana ese estado.
//  i-anuncio-justif. : «X es inmune a E» sólo se anuncia si la Unidad era inmune (antes o después) a ese estado.
//  i-recibe-inmune   : «X recibe E» nunca para una Unidad inmune a E antes y después.
//  i-sin-fuente-desp : ninguna capacidad concede inmunidad a Desplazamiento (comprobación estática de datos) y nunca se anuncia «inmune a Desplazamiento».
//  i-obiwan-cura     : Obi-Wan «Greater Purpose»: inmune a Expuesto y al ser inmune se cura en su lugar (daño o estado) si tiene qué curar.
import fs from 'fs';
import {STATUS,isImmune} from '../ui/engine/effects.js';
import {contesting} from '../ui/engine/objectives.js';
export const O44={n:0,V:{},ok:{},ex:{},cov:{}};
export const NO_VERIFICADO44=[
 'Posición de la carta de Orden de la Unidad (Luke: in_deck_or_reserve / not_in_deck): se lee de P.revealed/discard/removed del estado (dato público), no se recalcula la mecánica de mazo.',
 'Disputa de objetivo con Heridas especiales («Down But Not Out», Padmé) y palabras clave temporales de Ventajas: la Unidad Herida se omite.',
 'Instante exacto en que se retira un estado ya poseído cuando la Unidad ADQUIERE inmunidad por un aura (el motor lo purga en un hook propio): sólo se exige que no persista al final de la acción siguiente.',
 'Ventajas de Campaña que conceden/anulan inmunidad (Stalwart, etc.): no auditadas.',
];
const bad=(k,m)=>{O44.V[k]=(O44.V[k]||0)+1;(O44.ex[k]=O44.ex[k]||[]).length<6&&O44.ex[k].push(String(m).slice(0,1100));};
const good=k=>{O44.ok[k]=(O44.ok[k]||0)+1;};const cv=k=>{O44.cov[k]=(O44.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json','utf8'));
const RNG={1:25.4,2:76.2,3:152.4,4:203.2,5:254};
const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-(b.r||0));
const parts=ab=>{const im=ab.impl;if(!im)return[];return im.type==='multi'?(im.parts||[]):[im];};
const TOK=['PIN','DISARM','EXPOSE','STRAIN'];
const LAB=Object.fromEntries(Object.entries(STATUS).map(([k,v])=>[v,k]));
// datos estáticos: ninguna fuente de inmunidad a Desplazamiento
let SRC=0,DISP=0;for(const u of Object.values(D))for(const ab of u.abilityImpl||[])for(const p of parts(ab)){if(p.type==='cond_immunity')DISP++;const j=JSON.stringify(p);if(/mmun/.test(j))SRC++;}
export function staticAudit44(){chk(DISP===0,'i-sin-fuente-desp',()=>`${DISP} capacidades cond_immunity en los datos: hay inmunidad a Desplazamiento y el oráculo debe auditarla`);cv('d-fuentes:'+SRC);}
const STAT_ST=new Set(['auto']);
function snap(g){const ch=Object.values(g.chars).map(c=>({id:c.id,x:c.x,y:c.y,r:c.r,owner:c.owner,unit:c.unit,vis:!c.defeated&&c.placed!==false&&!c.mounted&&!c.hidden,def:!!c.defeated,mounted:!!c.mounted,cobj:!!(c.contestObj&&c.contestObj.length)}));
  const U={};g.players.forEach((P,o)=>{for(const u of Object.values(P.units))U[o+':'+u.id]={o,id:u.id,name:u.name,tags:u.tags||[],cover:u.cover||0,wounded:!!u.wounded,defeated:!!u.defeated,status:{...u.status},dmg:u.damage||0};});
  const out=g.players.map(P=>{const r=P.revealed&&P.revealed.unit;return {rev:r,disc:new Set(P.discard.map(x=>x.unit)),rem:new Set((P.removed||[]).map(x=>x.unit))};});
  return {ch,U,obj:(g.objectives||[]).map(o=>({x:o.x,y:o.y,r:o.r||0,active:!!o.active})),out};}
const cardOut=(S,o,uid)=>S.out[o].rev===uid||S.out[o].disc.has(uid)||S.out[o].rem.has(uid);
// inmunidad independiente de la Unidad (o,id) al estado st en la foto S. Devuelve true/false/undefined(no determinable)
function immune(S,o,id,st){const u=S.U[o+':'+id];if(!u||u.defeated)return false;const mine=S.ch.filter(c=>c.owner===o&&c.unit===id&&!c.def);if(!mine.length)return false;let unk=false;
  for(const V of Object.values(S.U)){if(V.o!==o||V.defeated)continue;
    for(const ab of (D[V.name]&&D[V.name].abilityImpl)||[]){if(!STAT_ST.has(ab.status))continue;for(const p of parts(ab)){
      if(p.type==='static_keywords'){if(V.id===id&&(p.keywords||[]).some(k=>k.k==='Immunity'&&String(k.arg).toUpperCase()===st))return true;}
      else if(p.type==='aura_immunity'&&p.status===st){
        if(p.tag&&!(p.self&&V.id===id)&&!u.tags.includes(p.tag))continue;
        if(p.needs_focus&&!(u.cover>0))continue;
        if(p.src_not_wounded&&V.wounded)continue;
        if(p.card){const out=cardOut(S,o,V.id);if(p.card==='in_deck_or_reserve'&&out)continue;if(p.card==='not_in_deck'&&!out)continue;}
        if(p.char_contesting){if(mine.some(m=>m.cobj)||u.wounded){unk=true;continue;}if(!mine.some(m=>S.obj.some(ob=>ob.active&&gap(m,ob)<=76.2+1e-9)))continue;}
        if(p.self&&V.id===id)return true;
        if(p.range==null)continue; // sin alcance: sólo la propia Unidad
        if(S.ch.some(x=>x.owner===o&&x.unit===V.id&&!x.def&&mine.some(m=>gap(x,m)<=(RNG[p.range]||1e9)+1e-6)))return true;}}}}
  return unk?undefined:false;}
export function installO44(){
  const ps=globalThis.__O4STEP,pa=globalThis.__O4AFT;const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;let CUR=null,PRE=null;
  globalThis.__O4STEP=(g,la,a)=>{if(ps)ps(g,la,a);PRE=null;try{if(!std(g))return;if(CUR!==g){CUR=g;O44.n++;}PRE={S:snap(g),li:g.log.length,E:Object.fromEntries(g.players.flatMap((P,o)=>Object.values(P.units).map(u=>[o+':'+u.id,TOK.map(st=>isImmune(g,o,u,st))])))};}catch(e){console.log('O44ERR',e.stack||e);}};
  globalThis.__O4AFT=(g,a)=>{if(pa)pa(g,a);try{const P=PRE;PRE=null;if(!P||g!==CUR||!std(g))return;const S1=snap(g),S0=P.S;
    for(const k of Object.keys(S1.U)){const u1=S1.U[k],u0=S0.U[k];if(!u0||u1.defeated)continue;
      for(const st of TOK){const i0=immune(S0,u1.o,u1.id,st),i1=immune(S1,u1.o,u1.id,st);if(i0===undefined||i1===undefined){cv('i-indeterminado');continue;}
        if(i0||i1)cv('i-inmune-'+st);
        if(u1.status[st]&&i0&&i1){chk(false,'i-estado-inmune',()=>`${u1.name} inmune a ${st} (antes y después) pero tiene el estado (tenía antes: ${!!u0.status[st]}) tras ${a.type}`);}
        else if(i0&&i1)good('i-estado-inmune');}}
    {const L=g.log.slice(P.li).map(e=>e&&e.text).filter(Boolean);const ow=L.filter(t=>t==='Obi-Wan Kenobi, Out of Hiding es inmune a Expuesto.');
      if(ow.length===1&&L.filter(t=>/ es inmune a /.test(t)).length===1&&!L.some(t=>/sufre \d+ de daño|queda Herida|Obi-Wan Kenobi, Out of Hiding recibe |ya tiene/.test(t))){const k=Object.keys(S0.U).find(x=>S0.U[x].name==='Obi-Wan Kenobi, Out of Hiding');if(k){const u0=S0.U[k];const sk=Object.keys(u0.status).filter(x=>true).length>0;const dm=u0.dmg>0&&!u0.wounded;const curo=L.some(t=>/«Greater Purpose»\): un personaje se cura en su lugar/.test(t));
        // el estado Expuesto no se pudo recibir (inmune): el daño o un estado previo se cura en su lugar
        cv('i-obiwan');chk(curo===(dm||sk),'i-obiwan-cura',()=>`Obi-Wan inmune a Expuesto: cura en su lugar=${curo}, esperado ${dm||sk} (daño ${u0.dmg}, herido ${u0.wounded}, estados ${JSON.stringify(u0.status)})`);}}}
    for(const e of g.log.slice(P.li)){const t=e&&e.text;if(!t)continue;let m;
      if((m=/^(.+) es inmune a (.+)\.$/.exec(t))){const tok=LAB[m[2]];if(!tok){chk(false,'i-sin-fuente-desp',()=>`anuncio de inmunidad a «${m[2]}»: ${t}`);continue;}
        const ks=Object.keys(S1.U).filter(x=>S1.U[x].name===m[1]);if(ks.length>1){cv('i-espejo-omitido');continue;}const k=ks[0];if(!k){cv('i-anuncio-sin-unidad');continue;}const u=S1.U[k];const i0=immune(S0,u.o,u.id,tok),i1=immune(S1,u.o,u.id,tok);
        if(i0===undefined||i1===undefined)continue;cv('i-anuncio');chk(i0||i1,'i-anuncio-justif',()=>`${m[1]}: «es inmune a ${m[2]}» sin fuente (antes ${i0}, después ${i1})`);}
      else if((m=/^(.+) recibe (.+)\.$/.exec(t))){const tok=LAB[m[2]];if(!tok)continue;const ks=Object.keys(S1.U).filter(x=>S1.U[x].name===m[1]);if(ks.length!==1){if(ks.length>1)cv('i-espejo-omitido');continue;}const k=ks[0];const u=S1.U[k];
        const i0=immune(S0,u.o,u.id,tok),i1=immune(S1,u.o,u.id,tok);if(i0===undefined||i1===undefined)continue;cv('i-recibe');if(process.env.O44DBG&&i0&&i1)console.log('O44ENG','pre',JSON.stringify(P.E[k]),'tok',tok,isImmune(g,u.o,g.players[u.o].units[u.id],tok),JSON.stringify((g.objectives||[]).filter(o=>o.active).map(o=>contesting(g,o)[u.o].map(c=>c.id))),a.type,JSON.stringify(g.log.slice(P.li).map(e=>e&&(e.text||e.t)).slice(0,25)));if(process.env.O44DBG&&i0&&i1)console.log('O44DBG',m[1],tok,JSON.stringify(S0.ch.filter(c=>c.unit===u.id&&c.owner===u.o).map(c=>[c.id,c.x|0,c.y|0,c.cobj,c.mounted,c.def])),JSON.stringify(S0.obj),JSON.stringify(S0.ch.filter(c=>c.owner===u.o&&/Bodhi/.test(c.id)).map(c=>[c.id,c.x|0,c.y|0])),JSON.stringify(g.chars[S0.ch.find(c=>c.unit===u.id&&c.owner===u.o).id]),JSON.stringify(S0.U[k]),JSON.stringify(P.li));
        chk(!(i0&&i1),'i-recibe-inmune',()=>`${m[1]} recibe ${m[2]} siendo inmune (antes y después)`);}}
  }catch(e){console.log('O44ERR',e.stack||e);}};
}
