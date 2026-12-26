// ORÁCULO 46 (cuadragésima sexta auditoría; independiente). OFERTA DE TIPOS DE MOVIMIENTO por personaje (Advance/Dash/Climb/Jump/Reposition) y sus modificadores, derivados del TEXTO de las capacidades:
//  Escalar/Scale (945): «al ir a Avanzar o Correr puede en su lugar Trepar». Fuentes: texto «have Scale»/«have … Scale» (Pathfinders, Commandos), temporal (Grievous), y AURAS del texto «allied X Units within [RANGE]n have Scale» según Postura (C-3PO «Divine Influence» — la implementación omitía esta mitad).
//  Trabado: no puede Avanzar (se convierte en Correr) salvo «would [ADVANCE] … may instead [REPOSITION]» (Asajj, Fourth Sister, RC-1138); no puede Trepar salvo «can [CLIMB] even while Engaged» (Gwarm, Weequay, C-3PO aura en su Postura).
//  Saltar: «when a character would [DASH], [ADVANCE], [CLIMB] or [REPOSITION], it may instead [JUMP]» (Sabine).
//  Correr→Avanzar: «would [DASH] … may instead [ADVANCE]» (RC-1138; Pathfinders con Resguardo).
//  m-oferta-sobra  : un tipo ofrecido que no está en el conjunto esperado.
//  m-oferta-falta  : un tipo esperado sin ninguna acción ofrecida (excepto Saltar/Reposition, que dependen de destinos concretos).
//  m-scale-texto   : toda Unidad con Escalar según el TEXTO (aura incluida) recibe «Trepar» en su oferta cuando puede Avanzar o Correr.
import fs from 'fs';
import {engaged} from './oracle40.mjs';
export const O46={n:0,V:{},ok:{},ex:{},cov:{}};
export const NO_VERIFICADO46=[
 'Alcance real de cada destino (lo audita oracle42) y exhaustividad de destinos dentro de cada tipo.',
 'Saltar/Reposition: sólo se comprueba que NO sobren; su presencia depende de que existan destinos válidos.',
 'Misión «jailbreak» (guardias: no pueden Avanzar) y efectos de la Edición Limitada (LE): se omiten.',
 'Daño de coste (RC-1138: sufre DAMAGE 1/2 al sustituir): lo auditan los oráculos de daño; aquí sólo la oferta.',
];
const bad=(k,m)=>{O46.V[k]=(O46.V[k]||0)+1;(O46.ex[k]=O46.ex[k]||[]).length<6&&O46.ex[k].push(String(m).slice(0,1100));};
const good=k=>{O46.ok[k]=(O46.ok[k]||0)+1;};const cv=k=>{O46.cov[k]=(O46.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json','utf8'));
const RNG={1:25.4,2:76.2,3:152.4,4:203.2,5:254};
const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-(b.r||0));
const stn=U=>{const d=D[U.name];if(!d||!d.stanceData)return null;const e=Object.entries(d.stanceData).find(([k])=>k.endsWith('|'+U.stanceKey));return e?e[1].stance:null;};
// reglas desde el TEXTO
const T={scaleStatic:new Set(),scaleAura:[],climbEngUnit:new Set(),climbEngAura:[],advInstead:new Set(),dashToAdv:new Set(),dashAdvCover:new Set(),jump:new Set()};
for(const [nm,u] of Object.entries(D))for(const ab of u.abilityImpl||[]){const t=(ab.text||'').replace(/\n/g,' ');
  if(/Characters in this Unit have [^.]*\bScale\b/.test(t)&&!/until the end of the Turn/.test(t))T.scaleStatic.add(nm);
  for(const m of t.matchAll(/While this Unit's Active Stance is ([^,]+?), allied ([\w ]+?) Units within \[RANGE\](\d) have ([^.]*?\bScale\b)/g))T.scaleAura.push({src:nm,stance:m[1],tag:m[2],range:+m[3]});
  if(/Characters? in this Unit can \[CLIMB\] even while they are Engaged/.test(t))T.climbEngUnit.add(nm);
  for(const m of t.matchAll(/While this Unit's Active Stance is ([^,]+?), [^.]*?allied ([\w ]+?) characters within \[RANGE\](\d) can \[CLIMB\] even while they are Engaged/g))T.climbEngAura.push({src:nm,stance:m[1],tag:m[2],range:+m[3]});
  if(/would \[ADVANCE\], (?:it may suffer \[DAMAGE\]\d\. If it does, it may )?(?:it may )?instead \[REPOSITION\]/.test(t)||/would \[ADVANCE\][^.]*instead \[REPOSITION\]/.test(t))T.advInstead.add(nm);
  if(/would \[DASH\][^]*?instead \[ADVANCE\]/.test(t)){if(/if this Unit has one or more Resguardo/.test(t))T.dashAdvCover.add(nm);else T.dashToAdv.add(nm);}
  if(/would \[DASH\], \[ADVANCE\], \[CLIMB\] or \[REPOSITION\], it may instead \[JUMP\]/.test(t))T.jump.add(nm);}
export function staticAudit46(){cv('d-scaleStatic:'+[...T.scaleStatic].join('/'));cv('d-scaleAura:'+T.scaleAura.length);chk(T.scaleAura.length>=1,'m-scale-texto',()=>'no se extrajo ningún aura de Escalar del texto');
  // datos: el aura de Escalar del texto debe existir como aura_keywords con Scale en la implementación
  for(const a of T.scaleAura){const u=D[a.src];const ok=(u.abilityImpl||[]).some(ab=>(ab.impl&&(ab.impl.type==='multi'?ab.impl.parts:[ab.impl])||[]).some(p=>p.type==='aura_keywords'&&JSON.stringify(p.keywords).includes('Scale')&&p.src_stance===a.stance&&(p.tags||[]).includes(a.tag)&&p.range===a.range));chk(ok,'m-scale-texto',()=>`${a.src}: el texto concede Escalar a ${a.tag} a Alcance ${a.range} en la Postura «${a.stance}» y no hay aura_keywords Scale equivalente en la implementación`);}}
const vis=c=>!c.defeated&&c.placed!==false&&!c.mounted&&!c.hidden;
export function installO46(){
  const ps=globalThis.__O4STEP;const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission&&!(g.op&&g.op.id==='jailbreak');let CUR=null;
  globalThis.__O4STEP=(g,la,a)=>{if(ps)ps(g,la,a);try{if(!std(g))return;if(CUR!==g){CUR=g;O46.n++;}
    const pd=g.pending;const sub=pd&&pd.sub;if(!sub||sub.action!=='MOVE'||!sub.queue||!sub.queue.length||!Array.isArray(sub.kinds))return;
    const mv=la.filter(x=>x.type==='MOVE_CHAR');if(!mv.length)return;const cid=sub.queue[0];const ch=g.chars[cid];if(!ch||!vis(ch))return;
    const U=g.players[ch.owner].units[ch.unit];if(!U||U.defeated)return;const o=ch.owner,id=U.id;
    const mine=Object.values(g.chars).filter(c=>c.owner===o&&c.unit!==undefined);
    const foes=Object.values(g.chars).filter(c=>c.owner!==o&&vis(c)&&!g.players[c.owner].units[c.unit].wounded);
    const eng=foes.some(f=>engaged(ch,f,g.terrain||[]));
    const st=u=>stn(u);
    const near=(V,r)=>Object.values(g.chars).some(x=>x.owner===o&&x.unit===V.id&&!x.defeated&&gap(x,ch)<=RNG[r]+1e-6);
    const scale=T.scaleStatic.has(U.name)||(U.keywords||[]).includes('Scale')||T.scaleAura.some(a=>Object.values(g.players[o].units).some(V=>V.name===a.src&&!V.defeated&&st(V)===a.stance&&(U.tags||[]).includes(a.tag)&&near(V,a.range)));
    const climbEng=T.climbEngUnit.has(U.name)||T.climbEngAura.some(a=>Object.values(g.players[o].units).some(V=>V.name===a.src&&!V.defeated&&st(V)===a.stance&&(U.tags||[]).includes(a.tag)&&near(V,a.range)));
    const advEng=T.advInstead.has(U.name);
    let E=new Set(sub.kinds);
    if((E.has('advance')||E.has('run'))&&!E.has('climb')&&scale){E.add('climb');cv('m-scale-aplica');}
    if(eng){cv('m-trabado');if(E.has('advance')&&!advEng){E.delete('advance');E.add('run');}if(E.has('climb')&&!climbEng)E.delete('climb');}
    if(T.jump.has(U.name)&&!E.has('jump')&&['run','advance','climb','reposition'].some(x=>E.has(x)))E.add('jump');
    if(T.dashToAdv.has(U.name)&&E.has('run')&&!E.has('advance')&&!eng)E.add('advance');
    if(T.dashAdvCover.has(U.name)&&E.has('run')&&!E.has('advance')&&(U.cover||0)>0)E.add('advance');
    const off=new Set(mv.filter(x=>x.dest!==undefined||true).map(x=>x.kind));
    for(const k of off)chk(E.has(k)||(k==='reposition'&&advEng),'m-oferta-sobra',()=>`${U.name}: se ofrece «${k}» pero el conjunto esperado es {${[...E]}} (base {${sub.kinds}}, trabado ${eng}, escalar ${scale}, trepar-trabado ${climbEng})`);
    for(const k of E){if(k==='jump'||k==='reposition')continue;cv('m-esperado-'+k);chk(off.has(k),'m-oferta-falta',()=>`${U.name}: falta «${k}» en la oferta {${[...off]}} (base {${sub.kinds}}, trabado ${eng}, escalar ${scale}, trepar-trabado ${climbEng})`);}
  }catch(e){console.log('O46ERR',e.stack||e);}};
}
