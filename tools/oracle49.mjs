// ORÁCULO 49 (cuadragésima novena auditoría; independiente). Ventajas KO restantes sin dados, desde el TEXTO de las cartas (DOC18/DOC23):
//  tok-*     : colocación de fichas de Ventaja: Fortified Position a >G5 de todo personaje aliado; Hidden Cache y Escape Lines a >G2 de todo objetivo; 2ª Escape Line a G5 de la 1ª.
//  intel-*   : Provide Intel: al final de cada Turno propio, si la Unidad disputa un objetivo Activo, +1 ficha; con 3 se retiran y se pone en cola 1 decisión de Momentum; nunca en el Turno rival ni sin disputar.
//  fort-*    : Fortified Position: una vez por Turno, personaje aliado a G1 y misma Elevación de la ficha; ataque a distancia 7 dados, Alcance G5.
//  esc-*     : Escape Lines: un personaje enemigo que usa una Escape Line aliada gana INMOVILIZADO (y sólo entonces).
//  skulk-*   : Skulk: tercera acción sólo COVER, sólo con la Ventaja y sólo si aún no se hizo; sin Skulk (ni otra fuente) nunca hay 3 acciones.
//  cache-*   : Hidden Cache: al inicio de la activación, con un personaje a G2 de la Cache aliada, se ofrece curar dos veces (RR); nunca sin Cache cerca; ≤2 curas.
//  reck-*    : Reckless: se ofrece sólo al gastar Fuerza (>0) para una capacidad; «sí» devuelve esa Fuerza (hasta el máximo).
import fs from 'fs';
export const O49={n:0,V:{},ok:{},ex:{},cov:{}};
export const NO_VERIFICADO49=[
 'Silver Tongued, Operator, Deft (valor ±1 de la tirada de misión), Covert Operations, Sleeper Agent, Lie in Wait, Imperial Authority: sin auditoría dinámica.',
 'Elevación de la Fortified Position: se usa la tolerancia levelDiff=2 del reglamento (CFG), no la altura relativa de cada pieza.',
 'Escape Lines: sólo se audita el INMOVILIZADO tras usar el punto de acceso; el destino del movimiento emparejado no se recalcula.',
 'Skulk: no se audita la acción COVER en sí (efecto de cobertura) ni combinación con otras acciones adicionales (LE/doble combate).',
 'Provide Intel: la omisión de la ficha sólo se verifica cuando el Turno acaba con END_ACTIVATION (otros cierres de Turno por Agente/Operación comprueban sólo el aviso presente).',
 'Provide Intel: el Momentum resultante lo audita el oráculo de KO; aquí sólo la ficha, el conteo y la cola de decisión.',
];
const bad=(k,m)=>{O49.V[k]=(O49.V[k]||0)+1;(O49.ex[k]=O49.ex[k]||[]).length<6&&O49.ex[k].push(String(m).slice(0,1300));};
const good=k=>{O49.ok[k]=(O49.ok[k]||0)+1;};const cv=k=>{O49.cov[k]=(O49.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
const G={1:25.4,2:76.2,3:152.4,4:203.2,5:254};
const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-(a.r||0)-(b.r||0));
const chars=(g,o,u)=>Object.values(g.chars).filter(c=>c.owner===o&&(u==null||c.unit===u)&&!c.defeated&&c.placed!==false&&c.x!=null);
const has=(g,p,n)=>{const V=g.adv&&g.adv[p];return V&&V.names.includes(n)?g.players[p].units[V.unit]:null;};
const snap=g=>({turn:g.turn,active:g.active,force:[0,1].map(p=>g.players[p].force.cur),fmax:[0,1].map(p=>g.players[p].force.max),
  toks:(g.advTokens||[]).map(t=>({...t})),intel:[0,1].map(p=>{const V=g.adv&&g.adv[p];const U=V&&g.players[p].units[V.unit];return U?U.intelTok||0:0;}),
  mq:(g.momQueue||[]).length,st:Object.fromEntries([0,1].flatMap(p=>Object.values(g.players[p].units).map(u=>[p+':'+u.id,Object.keys(u.status||{}).join(',')]))),
  pos:Object.fromEntries(Object.values(g.chars).map(c=>[c.id,{x:c.x,y:c.y,z:c.z||0,r:c.r,o:c.owner,u:c.unit}])),
  pd:g.pending&&g.pending.type==='ACTIVATION'?{unit:g.pending.unit,player:g.pending.player,au:[...(g.pending.actionsUsed||[])]}:null,
  fortUsed:[0,1].map(p=>g.adv&&g.adv[p]?{...g.adv[p].used}:{})});
export function installO49(){
  let PRE=null,CURG=null,FORTNOW=null;const SEEN={};const p0=globalThis.__O49PRE,p1=globalThis.__O49AFT,ps=globalThis.__O49STEP,pa=globalThis.__ORACLE0;
  globalThis.__ORACLE0=(g,ctx)=>{if(pa)pa(g,ctx);try{if(g!==CURG||!FORTNOW)return;const st=ctx.attacker&&ctx.attacker.stance&&ctx.attacker.stance.ranged;if(!st)return;cv('fort-ataque');
    chk(+st.atk===7,'fort-dados',()=>`Fortified Position: dados de ataque ${st.atk} (esperado 7)`);
    const rg=st.range!=null?st.range:(st.rng!=null?st.rng:null);if(rg!=null)chk(+rg===5||+rg===254,'fort-alcance',()=>`Fortified Position: alcance ${rg} (esperado G5)`);FORTNOW=null;}catch(e){console.log('O49ERR',e.stack||e);}};
  globalThis.__O49STEP=(g,la)=>{if(ps)ps(g,la);try{if(!g.adv||!g.op||!g.meter||!g.meter.ko)return;
    if(CURG!==g){CURG=g;O49.n++;FORTNOW=null;for(const k of Object.keys(SEEN))delete SEEN[k];}
    if(process.env.KOTELE49&&la.some(x=>x.type==='ACTIVATE')){const p=g.active,Pl=g.players[p],ru=Pl.revealed&&Pl.revealed.unit;if(ru){const cs=chars(g,p,ru);const fo=(g.advTokens||[]).find(t=>t.kind==='fort'&&t.owner===p),ca=(g.advTokens||[]).find(t=>t.kind==='cache'&&t.owner===p);
      const tp=(c,t,off)=>{c.x=t.x+off;c.y=t.y;c.z=t.z||0;};
      if(fo&&has(g,p,'Fortified Position')&&g.players[p].units[ru]&&(g.adv[p].unit===ru)&&cs[0]&&(g.turn%2===0)){tp(cs[0],fo,(cs[0].r||20)+8);cv('tele-fort');}
      if(ca&&has(g,p,'Hidden Cache')&&g.adv[p].unit===ru&&cs[cs.length-1]&&cs[cs.length-1]!==cs[0]){tp(cs[cs.length-1],ca,-((cs[0].r||20)+30));cv('tele-cache');}}}
    const pd=g.pending;if(pd&&pd.type==='ACTIVATION'&&!pd.sub&&!pd.tac){const U=g.players[pd.player].units[pd.unit];if(!U)return;
      const sk=has(g,pd.player,'Skulk'),isSk=sk&&sk.id===pd.unit;const au=pd.actionsUsed||[];
      const acts=la.filter(a=>a.type==='ACTION');
      if(au.length>=2&&acts.length){cv('skulk-oferta');chk(isSk&&acts.every(a=>a.action==='COVER'||a.action==='COMBAT'),'skulk-ilegal',()=>`Con ${au.length} acciones (${au}) se ofrece ${acts.map(a=>a.action)} a ${U.name} (Skulk ${isSk})`);}
      if(isSk&&au.length===2&&!au.includes('COVER')){cv('skulk-cover');chk(acts.some(a=>a.action==='COVER')||(g.winner!=null),'skulk-falta',()=>`${U.name} tiene Skulk y 2 acciones sin COVER pero no se ofrece COVER (acciones ${au})`);}
      if(au.length>=3&&!isSk)bad('skulk-tercera',`${U.name} sin Skulk con ${au.length} acciones (${au})`);}
  }catch(e){console.log('O49ERR',e.stack||e);}};
  globalThis.__O49PRE=(g,a)=>{if(p0)p0(g,a);try{if(!g.adv||!g.op||!g.meter||!g.meter.ko||CURG!==g)return;const S=snap(g);S.a=a;S.__ll=g.log.length;S.cb=[0,1].map(q=>{const H=has(g,q,'Provide Intel');if(!H)return false;return (g.objectives||[]).some(o=>o.active&&((globalThis.__ENG_CONT(g,o)[q]||[]).some(x=>x.unit===H.id)));});S.ct=[0,1].map(q=>{const H=has(g,q,'Provide Intel');if(!H)return null;return (g.objectives||[]).filter(o=>o.active).map(o=>o.id+':'+((globalThis.__ENG_CONT(g,o)[q]||[]).some(x=>x.unit===H.id)?1:0)).join(',')+' act:'+(g.objectives||[]).map(o=>o.id+(o.active?'*':'')).join('')});PRE=S;
    if(a.type==='ATTACK'&&a.fort){FORTNOW=true;cv('fort-uso');const p=g.pending&&g.pending.player;const AU=g.pending&&g.pending.unit;
      const toks=(g.advTokens||[]).filter(t=>t.kind==='fort'&&t.owner===p);
      const cand=chars(g,p,AU).filter(c=>toks.some(t=>gap(c,{x:t.x,y:t.y,r:0})<=G[1]+1e-6&&Math.abs((t.z||0)-(c.z||0))<=G[2]+1e-6));
      chk(!!has(g,p,'Fortified Position')&&cand.length>0&&!(g.adv[p].used['fort:'+g.turn]),'fort-condiciones',()=>`Fortified Position usada sin cumplir condiciones (Ventaja ${!!has(g,p,'Fortified Position')}, personajes a G1 ${cand.length}, usada ya ${g.adv[p].used['fort:'+g.turn]})`);
      const tg=g.chars[a.target];if(tg){chk(cand.some(c=>gap(c,tg)<=G[5]+1e-6),'fort-rango-objetivo',()=>`objetivo ${tg.id} fuera de G5 de todo personaje a G1 de la ficha`);}}
    const pd=g.pending;if(pd&&pd.type==='ADV_ASK'){const it=pd.item,p=it.player;
      S.item={...it};if(it.kind==='reckless'){cv('reck-pregunta');chk(it.cost>0,'reck-ilegal',()=>`Reckless ofrecido con coste ${it.cost}`);}}
    if(pd&&pd.type==='EFFECT'||(pd&&pd.q&&pd.q.kind==='cache_heal')){}
  }catch(e){console.log('O49ERR',e.stack||e);}};
  globalThis.__O49AFT=(g,a)=>{if(p1)p1(g,a);try{if(!PRE||!g.adv||!g.op||!g.meter||!g.meter.ko||CURG!==g)return;const S=PRE;PRE=null;const post=snap(g);
    const L=g.log.slice(S.__ll||0);
    // fichas nuevas
    for(let i=S.toks.length;i<post.toks.length;i++){const t=post.toks[i];cv('tok-'+t.kind);
      const objs=g.objectives||[];
      if(t.kind==='fort')chk(chars(g,t.owner).every(c=>gap(c,{x:t.x,y:t.y,r:0})>G[5]),'tok-fort-lejos',()=>`Fortified Position a ≤G5 de un personaje aliado (${t.x},${t.y})`);
      if(t.kind==='cache'||t.kind==='esc')chk(objs.every(o=>gap({x:o.x,y:o.y,r:o.r||0},{x:t.x,y:t.y,r:0})>G[2]),'tok-'+t.kind+'-objetivo',()=>`${t.kind} a ≤G2 de un objetivo (${t.x},${t.y})`);
      if(t.kind==='esc'){const o=post.toks.filter(q=>q.kind==='esc'&&q.owner===t.owner&&q.id!==t.id);if(o.length)chk(o.some(q=>gap({x:q.x,y:q.y,r:0},{x:t.x,y:t.y,r:0})<=G[5]),'tok-esc-segunda-g5',()=>`2ª Escape Line a más de G5 de la 1ª`);}}
    // Provide Intel
    for(const p of [0,1]){const H=has(g,p,'Provide Intel');if(!H)continue;
      const contest=()=>{for(const o of (g.objectives||[]))if(o.active&&globalThis.__ENG_CONT){const cc=globalThis.__ENG_CONT(g,o)[p]||[];if(cc.some(x=>x.unit===H.id&&!x.defeated))return true;}return false;};
      const ann=L.some(t=>t.text&&t.text.includes('(«Provide Intel»): pone una ficha'));
      const IT=(SEEN.intel=SEEN.intel||{});const key=p+':'+S.turn;
      if(ann){cv('intel-anuncio');chk(S.active===p&&(S.cb[p]||contest()),'intel-fuera-turno',()=>`Provide Intel anunciado con activo ${S.active} o sin disputar un objetivo Activo: pre ${JSON.stringify(S.ct)} post ${(g.objectives||[]).map(o=>o.id+(o.active?'*':'')+':'+((globalThis.__ENG_CONT(g,o)[p]||[]).some(x=>x.unit===H.id)?1:0)).join(',')} turno ${S.turn}->${post.turn} act ${a.type}`);
        const exp=S.intel[p]+1>=3?0:S.intel[p]+1;chk(post.intel[p]===exp,'intel-conteo',()=>`Provide Intel: fichas ${S.intel[p]}→${post.intel[p]} (esperado ${exp})`);
        if(S.intel[p]+1>=3){cv('intel-3');chk(post.mq>=S.mq+1||L.some(t=>t.text&&t.text.includes('retira las fichas')),'intel-momentum',()=>`Provide Intel con 3 fichas sin decisión de Momentum`);}
        IT[key]=(IT[key]||0)+1;chk(IT[key]===1,'intel-unica',()=>`Provide Intel dos veces en el mismo Turno`);}
      else chk(post.intel[p]===S.intel[p],'intel-conteo-sin-aviso',()=>`Provide Intel: fichas ${S.intel[p]}→${post.intel[p]} sin aviso`);
      if(S.active===p&&(post.turn!==S.turn||post.active!==p)){cv('intel-fin-turno');const c=a.type==='END_ACTIVATION'?!!S.cb[p]:null;if(c!==null)chk(!!IT[key]===c,'intel-presencia',()=>`Provide Intel: fin de Turno con disputa=${c} pero fichas puestas=${IT[key]||0} IT=${JSON.stringify(IT)} intelDone=${g.intelDone} tok=${S.intel[p]}->${post.intel[p]} def=${H.defeated} cb=${S.cb[p]} ct=${JSON.stringify(S.ct[p])} acc=${a.type} turno ${S.turn}->${post.turn} LOG:${L.slice(-4).map(x=>x.text).join(' // ')}`);(SEEN.cA=SEEN.cA||{})[p]=null;}
      if(S.pd&&S.pd.player===p&&post.active===p&&post.turn===S.turn)(SEEN.cA=SEEN.cA||{})[p]=!!(S.cb[p]||contest());}
    // Escape Lines
    for(const t of L){const x=t.text||'';if(/usó una Escape Line enemiga/.test(x)){cv('esc-uso');const nm=x.split(' usó una')[0];let ok=null;for(const q of [0,1])for(const u of Object.values(g.players[q].units))if(u.name===nm&&(post.st[q+':'+u.id]||'').includes('PIN'))ok=true;
      chk(ok===true||L.some(y=>/ya tiene Inmovilizado|inmune a Inmovilizado/.test(y.text||'')),'esc-pin',()=>`Escape Line enemiga usada y ${nm} no tiene Inmovilizado`);}}
    if(a.type==='PERSONAL_MOVE'||a.type==='MOVE'){for(const t of L){if(/usa el punto de acceso/.test(t.text||'')){cv('esc-acceso');
      const mv=Object.entries(post.pos).filter(([id,q])=>{const p0=S.pos[id];return p0&&(p0.x!==q.x||p0.y!==q.y);});
      const fromEsc=mv.some(([id,q])=>(g.access||[]).some(ac=>ac.esc&&ac.owner!==q.o&&gap({x:S.pos[id].x,y:S.pos[id].y,r:S.pos[id].r},{x:ac.x,y:ac.y,r:0})<=(S.pos[id].r||0)+G[1]));
      const said=L.some(y=>/Escape Line enemiga/.test(y.text||''));
      chk(fromEsc===said,'esc-origen',()=>`acceso usado: origen en Escape Line enemiga=${fromEsc} pero aviso=${said}`);}}}
    // Hidden Cache
    {const heals=L.filter(t=>/\(«Hidden Cache»\): .* retira /.test(t.text||'')).length;if(heals){cv('cache-cura');
      const H=[0,1].map(p=>has(g,p,'Hidden Cache')).filter(Boolean);
      chk(H.some(h=>chars(g,h.owner!=null?h.owner:(g.players[0].units[h.id]===h?0:1),h.id).some(c=>(g.advTokens||[]).some(t=>t.kind==='cache'&&t.owner===c.owner&&gap(c,{x:t.x,y:t.y,r:0})<=G[2]))),'cache-cerca',()=>`curación de Hidden Cache sin personaje a G2 de la Cache`);
      const hk='h'+S.turn;SEEN[hk]=(SEEN[hk]||0)+heals;chk(SEEN[hk]<=2,'cache-max2',()=>`${SEEN[hk]} curaciones de Hidden Cache en el Turno ${S.turn}`);}}
    // Reckless
    if(a.type==='ADV_PICK'&&S.item&&S.item.kind==='reckless'&&a.id==='yes'){const p=S.item.player;cv('reck-si');const ex=Math.min(S.fmax[p]!=null?S.fmax[p]:S.force[p]+S.item.cost,S.force[p]+S.item.cost);
      chk(post.force[p]===ex,'reck-fuerza',()=>`Reckless sí: Fuerza ${S.force[p]}→${post.force[p]} (esperado ${ex})`);}
  }catch(e){console.log('O49ERR',e.stack||e);}};
}
