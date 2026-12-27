// ORÁCULO 48 (cuadragésima octava auditoría; independiente). VENTAJAS DE CAMPAÑA de Key Operations con EFECTO DE ESTADO (no de dados), desde el TEXTO transcrito (DOC18/DOC23). Se compara el estado antes y después de CADA acción:
//  st-sin-pregunta   : Stalwart: una Unidad aliada (no la Veterana) a G5 de la Veterana NO Herida gana una condición sin que se haya ofrecido/resuelto la decisión.
//  st-no-evita / st-daño : Stalwart «sí»: la Unidad no gana la condición y la Veterana sufre exactamente 1 de daño; «no»: la gana.
//  st-pregunta-ilegal: se ofrece Stalwart con la Veterana Herida, la propia Veterana, o más allá de G5.
//  ftl-*             : Fight to the Last: ofrecida sólo si la Veterana no está Herida, otra Unidad aliada Herida a G5; «sí»: +1 Lesión, quita Herida, todo el daño y a lo sumo una condición; la Veterana sufre 2.
//  rem-*             : Remorseless: ofrecido sólo si la Veterana disputa el objetivo Activo elegido; «sí»: el control pasa a su jugador y refresca 1 de Fuerza (hasta el máximo).
//  fhp-*             : Friends in High Places: Target Zone aliada a G4 de un personaje de la Veterana, Unidad enemiga a G3 de ella; daño = nº de IMPACTO/CRÍTICO de los 4 dados.
//  ss-*              : Special Surprise: 5 dados; cada Unidad enemiga que disputa el objetivo sufre tantos como IMPACTO/CRÍTICO.
//  rotc-*            : Run Out the Clock: el Momentum adicional se da UNA sola vez, en la primera ocasión en que una Unidad aliada Hiere a una Unidad enemiga (sin restricción de Turno).
//  rtc-*             : Reset the Clock: una sola vez, al final del primer Turno del Aggressor.
import fs from 'fs';
export const O48={n:0,V:{},ok:{},ex:{},cov:{}};
export const NO_VERIFICADO48=[
 'Skulk (acción adicional = COVER), Scrappy (DASH + ataque de 5 dados), Silver Tongued, Operator, Provide Intel, Reckless (Momentum), Deft, Escape Lines (INMOVILIZADO), Fortified Position (ataque emplazado) y Hidden Cache (curar dos veces): sin auditoría dinámica.',
 'Stalwart/Fight to the Last se comprueban sólo ante estados ganados por una acción; condiciones concedidas por reacciones anidadas dentro de la misma acción se atribuyen a esa acción.',
 'Disputar un objetivo se toma de objectives.contesting del motor (auditado en estándar por 20/21).',
 'Run Out the Clock cuando ambos Veteranos son la misma Unidad (mismo nombre en el log): sólo se comprueba que alguna Unidad quede Herida, no la unicidad.',
 'Run Out the Clock con «Target the Leaders» (misión trigger, Apoyo Herido sin Momentum) queda fuera.',
 'Momentum exacto (meter) tras cada decisión: lo audita el oráculo de KO; aquí sólo la presencia/unicidad de los avisos.',
];
const bad=(k,m)=>{O48.V[k]=(O48.V[k]||0)+1;(O48.ex[k]=O48.ex[k]||[]).length<6&&O48.ex[k].push(String(m).slice(0,1300));};
const good=k=>{O48.ok[k]=(O48.ok[k]||0)+1;};const cv=k=>{O48.cov[k]=(O48.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
const R5=254;
const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-(a.r||0)-(b.r||0));
const chars=(g,o,u)=>Object.values(g.chars).filter(c=>c.owner===o&&c.unit===u&&!c.defeated&&c.placed!==false&&c.x!=null);
const near=(g,o1,u1,o2,u2,R)=>chars(g,o1,u1).some(a=>chars(g,o2,u2).some(b=>gap(a,b)<=R+1e-6));
const holder=(g,p,n)=>{const V=g.adv&&g.adv[p];return V&&V.names.includes(n)?g.players[p].units[V.unit]:null;};
const snap=g=>({turn:g.turn,active:g.active,cur:g.current,agg:g.aggressor,log:g.log.length,pend:g.pending&&g.pending.type,item:g.pending&&g.pending.item&&{...g.pending.item},
  force:[0,1].map(p=>g.players[p].force.cur),fmax:[0,1].map(p=>g.players[p].force.max),
  U:[0,1].map(p=>Object.fromEntries(Object.values(g.players[p].units).map(u=>[u.id,{n:u.name,st:{...u.status},d:u.damage||0,w:!!u.wounded,inj:u.injuries||0,def:!!u.defeated,role:u.role}]))),
  ctl:Object.fromEntries((g.objectives||[]).map(o=>[o.id,o.control])),
  pos:Object.values(g.chars).map(c=>({o:c.owner,u:c.unit,x:c.x,y:c.y,r:c.r,d:!!c.defeated,pl:c.placed!==false})),
  cont:Object.fromEntries((g.objectives||[]).filter(o=>o.active).map(o=>[o.id,globalThis.__ENG_CONT?(c=>[0,1].map(q=>(c[q]||[]).map(x=>x.unit)))(globalThis.__ENG_CONT(g,o)):[[],[]]]))});
const nearS=(S,o1,u1,o2,u2,R)=>S.pos.filter(c=>c.o===o1&&c.u===u1&&!c.d&&c.pl&&c.x!=null).some(a=>S.pos.filter(c=>c.o===o2&&c.u===u2&&!c.d&&c.pl&&c.x!=null).some(b=>gap(a,b)<=R+1e-6));
const nvtext=(lines,re)=>lines.filter(t=>re.test(t));
export function installO48(){
  let PRE=null,CURG=null;const SEEN={rotc:[false,false],rtc:false,agDone:0};
  const p0=globalThis.__O48PRE,p1=globalThis.__O48AFT;
  globalThis.__O48PRE=(g,a)=>{if(p0)p0(g,a);try{if(!g.adv||!g.op||!g.meter||!g.meter.ko)return;if(CURG!==g){CURG=g;O48.n++;SEEN.rotc=[false,false];SEEN.rtc=false;SEEN.agDone=0;}
    const S=snap(g);S.a=a;PRE=S;
    // preguntas ofrecidas: validar sus precondiciones con el estado PREVIO a la elección
    const pd=g.pending;if(pd&&pd.type==='ADV_ASK'){const it=pd.item,p=it.player,Hn=g.players[p].units[it.holder],U=g.players[p].units[it.unit];
      if(it.kind==='stalwart'){cv('st-pregunta');chk(!Hn.wounded&&it.holder!==it.unit&&near(g,p,it.holder,p,it.unit,R5),'st-pregunta-ilegal',()=>`Stalwart ofrecido: Veterana ${Hn.name} herida ${Hn.wounded}, unidad ${U.name}, a G5 ${near(g,p,it.holder,p,it.unit,R5)}`);}
      if(it.kind==='ftl'){cv('ftl-pregunta');chk(!Hn.wounded&&it.holder!==it.unit&&U.wounded&&near(g,p,it.holder,p,it.unit,R5),'ftl-pregunta-ilegal',()=>`Fight to the Last ofrecido: Veterana ${Hn.name} herida ${Hn.wounded}, ${U.name} herida ${U.wounded}, a G5 ${near(g,p,it.holder,p,it.unit,R5)}`);}
      if(it.kind==='remorseless'){for(const o of pd.options.filter(x=>x.id.startsWith('obj:'))){const oid=o.id.slice(4);const ob=g.objectives.find(x=>String(x.id)===oid);cv('rem-pregunta');chk(!!(ob&&ob.active&&(S.cont[ob.id]||[[],[]])[p].includes(it.holder)),'rem-pregunta-ilegal',()=>`Remorseless ofrece el objetivo ${oid} que la Veterana no disputa o no está Activo`);}}
      if(it.kind==='friends'){for(const o of pd.options.filter(x=>x.id.startsWith('tz:'))){const [,tid,eu]=o.id.split(':');const t=(g.advTokens||[]).find(x=>x.id===tid);cv('fhp-pregunta');
        const okTz=t&&t.kind==='tz'&&t.owner===p&&chars(g,p,it.holder).some(c=>gap(c,{x:t.x,y:t.y,r:0})<=203.2+1e-6);const okEn=t&&chars(g,1-p,eu).some(c=>gap(c,{x:t.x,y:t.y,r:0})<=152.4+1e-6);
        chk(okTz&&okEn,'fhp-pregunta-ilegal',()=>`Friends in High Places ofrece ${o.id}: TZ a G4 ${okTz}, enemigo a G3 ${okEn}`);}}}
  }catch(e){console.log('O48ERR',e.stack||e);}};
  globalThis.__O48AFT=(g,a)=>{if(p1)p1(g,a);try{if(!PRE||!g.adv||!g.op||!g.meter||!g.meter.ko||CURG!==g)return;const S=PRE;PRE=null;
    const lines=g.log.slice(S.log).map(e=>e&&e.text).filter(Boolean);const post=snap(g);
    const isPick=a.type==='ADV_PICK';const it=isPick?S.item:null;
    // --- Stalwart: toda condición ganada por una Unidad aliada a G5 de la Veterana no Herida necesita decisión
    for(const p of [0,1]){const H=holder(g,p,'Stalwart');if(!H)continue;const Hs=S.U[p][H.id];
      for(const [uid,u0] of Object.entries(S.U[p])){if(uid===H.id)continue;const u1=post.U[p][uid];if(!u1||u1.def)continue;
        for(const st of Object.keys(u1.st))if(!u0.st[st]){
          if(isPick&&it.kind==='stalwart'&&it.unit===uid&&it.player===p){cv('st-no');continue;} // decisión «no»: la condición se aplica
          if(isPick&&it.kind==='ftl')continue;
          const elig=!Hs.w&&!post.U[p][H.id].w&&nearS(S,p,H.id,p,uid,R5)&&nearS(post,p,H.id,p,uid,R5);cv('st-ganada');
          chk(!elig||(g.advQ||[]).some(q=>q.kind==='stalwart'&&q.unit===uid&&q.st===st)||(g.pending&&g.pending.type==='ADV_ASK'&&g.pending.item.kind==='stalwart'&&g.pending.item.unit===uid),'st-sin-pregunta',()=>`${u1.n} gana ${st} a G5 de ${H.name} (no Herida) sin decisión de Stalwart (acción ${a.type}) LOG: ${lines.slice(0,6).join(' // ')}`);}}}
    if(isPick&&it){const p=it.player,Hn0=S.U[p][it.holder],U0=S.U[p][it.unit],Hn1=post.U[p][it.holder],U1=post.U[p][it.unit];
      if(it.kind==='stalwart'&&a.id==='yes'){cv('st-si');if(lines.some(t=>t.includes('está Captured')))0;chk(lines.some(t=>/Captured: no sufre daño/.test(t))||(!U1.st[it.st])&&Hn1.d-Hn0.d===1,'st-daño',()=>`Stalwart sí: ${U1.n} ${it.st} ${!!U1.st[it.st]}; daño de ${Hn1.n} ${Hn0.d}→${Hn1.d} (esperado +1) LOG: ${lines.slice(0,6).join(' // ')}`);}
      if(it.kind==='stalwart'&&a.id==='no'){chk(!!U1.st[it.st]||U1.def,'st-no-evita',()=>`Stalwart no: ${U1.n} no ganó ${it.st}`);}
      if(it.kind==='ftl'&&a.id!=='no'){cv('ftl-si');const lost=Object.keys(U0.st).filter(s=>!U1.st[s]).length;
        chk(U1.inj===U0.inj+1&&!U1.w&&U1.d===0&&lost<=1&&Hn1.d-Hn0.d===2,'ftl-efecto',()=>`FtL sí: ${U1.n} Lesión ${U0.inj}→${U1.inj}, herida ${U1.w}, daño ${U1.d}, condiciones quitadas ${lost}; ${Hn1.n} daño ${Hn0.d}→${Hn1.d} (esperado +2)`);}
      if(it.kind==='remorseless'&&a.id.startsWith('obj:')){cv('rem-si');const oid=a.id.slice(4);const ob=g.objectives.find(x=>String(x.id)===oid);const exF=Math.min(S.fmax[p],S.force[p]+1);
        chk(ob&&ob.control===p&&post.force[p]===exF,'rem-efecto',()=>`Remorseless sí: control ${ob&&ob.control} (esperado ${p}); Fuerza ${S.force[p]}→${post.force[p]} (esperado ${exF})`);}
      if(it.kind==='friends'&&a.id!=='no'){cv('fhp-si');const eu=a.id.split(':')[2];const tx=nvtext(lines,/tira 4 dados de ataque/)[0]||'';const faces=(tx.match(/ataque \(([^)]*)\)/)||[,''])[1].split(', ');const n=faces.filter(f=>f==='HIT'||f==='CRIT').length;
        const E0=S.U[1-p][eu],E1=post.U[1-p][eu];chk(faces.length===4&&E1.d-E0.d>=0&&(E1.d-E0.d===n||E1.w||E1.def||E0.w),'fhp-daño',()=>`FHP: ${faces.join(',')} => ${n} de daño; ${E1.n} daño ${E0.d}→${E1.d}`);}
      if(it.kind==='ftl'||it.kind==='stalwart'||it.kind==='remorseless'||it.kind==='friends')cv('pick-'+it.kind);}
    // --- Special Surprise (aviso con 5 dados)
    for(const t of lines){const m=t.match(/^(.*) \(«Special Surprise»\): objetivo (\S+); tira 5 dados de ataque \(([^)]*)\): (\d+) resultado/);if(!m)continue;cv('ss-tirada');const faces=m[3].split(', '),n=faces.filter(f=>f==='HIT'||f==='CRIT').length;
      chk(faces.length===5&&+m[4]===n,'ss-dados',()=>`Special Surprise: ${m[3]} => ${n}; aviso ${m[4]}`);
      const holderP=[0,1].find(p=>holder(g,p,'Special Surprise')&&holder(g,p,'Special Surprise').name===m[1]);const ob=g.objectives.find(x=>String(x.id)===m[2]);
      if(holderP!==undefined&&ob&&n>0){const enemy=new Set(((S.cont[ob.id]||[[],[]])[1-holderP])||[]);for(const uid of enemy){const E0=S.U[1-holderP][uid],E1=post.U[1-holderP][uid];if(!E0||E0.def)continue;cv('ss-daño');chk(E1.d-E0.d===n||E1.def||E1.w||E0.w,'ss-daño',()=>`Special Surprise: ${E0.n} daño ${E0.d}→${E1.d}, esperado +${n}`);}}}
    // --- Run Out the Clock
    for(const p of [0,1]){const H=holder(g,p,'Run Out the Clock');if(!H)continue;
      const H2=holder(g,1-p,'Run Out the Clock');const same=H2&&H2.name===H.name;const wounded=lines.some(t=>t.includes(H.name+' («Run Out the Clock»)'))&&(same?[0,1]:[1-p]).some(q=>Object.entries(post.U[q]).some(([id,u1])=>!S.U[q][id].w&&u1.w));const ann=lines.some(t=>t.includes(H.name+' («Run Out the Clock»)'));
      if(ann){cv('rotc-aviso');chk((same||!SEEN.rotc[p])&&wounded,'rotc-unica',()=>`Run Out the Clock anunciado ${SEEN.rotc[p]?'por 2ª vez':'sin que una Unidad enemiga quede Herida en esta acción'} PRE-HERIDAS ${JSON.stringify(Object.values(S.U[1-p]).map(u=>[u.n,u.w,u.d]))} POST ${JSON.stringify(Object.values(post.U[1-p]).map(u=>[u.n,u.w,u.d]))} LOG: ${lines.slice(0,6).join(' // ')}`);SEEN.rotc[p]=true;}
      else if(!same&&wounded&&!SEEN.rotc[p]&&!(g.op&&g.op.id==='trigger')){cv('rotc-primera');chk(false,'rotc-falta',()=>`primera vez que una Unidad aliada de ${H.name} Hiere (${Object.values(post.U[1-p]).filter(u=>u.w).map(u=>u.n)}) sin Momentum adicional (activo ${S.active}, acción ${a.type}) LOG: ${lines.slice(0,6).join(' // ')}`);SEEN.rotc[p]=true;}}
    // --- Reset the Clock
    {const H=holder(g,g.aggressor,'Reset the Clock');const ann=lines.some(t=>t.includes('«Reset the Clock»'));
      if(ann){cv('rtc-aviso');chk(!SEEN.rtc&&!!H&&S.active===g.aggressor&&SEEN.agDone===0,'rtc-unica',()=>`Reset the Clock anunciado ${SEEN.rtc?'por 2ª vez':'fuera del primer Turno del Aggressor'} (activo ${S.active}, turnos del Aggressor ya terminados ${SEEN.agDone})`);SEEN.rtc=true;}
      if(S.active===g.aggressor&&(post.active!==g.aggressor||post.turn!==S.turn))SEEN.agDone++;}
  }catch(e){console.log('O48ERR',e.stack||e);}};
}
