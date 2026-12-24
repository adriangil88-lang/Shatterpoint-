// ORÁCULO 28 (vigésima octava auditoría; independiente). Dominio: TÁCTICAS DE BATALLA (cartas PRIM «Trampas Ewok», GS_TURN, GS_BRUTAL, GS_RESULTS).
// Esperado = texto de cada carta (btactics.js BT_CARDS, texto oficial) + reglas de Conflicto/Estados. Instantáneas antes/después del paso que resuelve el efecto.
//   `bt-objetivo` (sólo objetivos Activos), `bt-trampas-dado` / `bt-trampas-estado` / `bt-trampas-dano` / `bt-trampas-empuje` (Trampas Ewok por cara del dado),
//   `bt-descarte` (la carta va al descarte y no a la reserva), `bt-fin` (termina con ORDER_CHOICE), `bt-reserva-oferta` (activar de la reserva sólo si el texto lo permite),
//   `bt-brutal-dano` (2 de daño a cada Unidad a Alcance 2 del objetivo), `bt-resguardo` (se retiran todas las fichas de Resguardo), `bt-gambit-*`.
const {RNG}=await import('../ui/engine/rng.js');const GeoG=await import('../ui/engine/geometry.js');
const FACES=['CRIT','HIT','HIT','HIT','XP','XP','MISS','MISS'];let TGT=0,TGT2=0,rs=2828281;const rnd=()=>{rs=(rs*1103515245+12345)&0x7fffffff;return rs/0x7fffffff;};
export const O28={n:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O28.V[k]=(O28.V[k]||0)+1;(O28.ex[k]=O28.ex[k]||[]).length<6&&O28.ex[k].push(String(m).slice(0,900));};
const good=k=>{O28.ok[k]=(O28.ok[k]||0)+1;};const cv=k=>{O28.cov[k]=(O28.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
export const NO_VERIFICADO28=[
  'Resultado exacto de la tirada del dado de Trampas Ewok (aleatorio): sólo se verifica el efecto coherente con la cara anunciada en el registro.',
  'Daño exacto con prevención/Inmunidad/escudos de habilidades de las Unidades (se tolera una diferencia cuando el registro cita «inmune», «previene» o «Captured»).',
  'Movimiento DASH/ADVANCE/REPOSITION concedido por las Tácticas: lo juzgan los oráculos de movimiento (O1…); aquí sólo se verifica el daño/Resguardo posterior.',
  'Efecto xp_swap de «Vuelve su fuerza contra ellos» A (XP añadido por cada XP de defensa) y Extenuado posterior: el ataque lo juzgan O3/O9; no hay comprobación propia del reemplazo.',
  'Alcance 5 desde Thrawn para el objetivo de «A veces la brutalidad…» A: sólo se verifica que sea un objetivo Activo.',
  'Modos KO/LE y partidas sin misión: no se conectan.',
];
const R2=76.2,gp=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-(a.r||0)-(b.r||0));
const stOf=u=>Object.keys(u.status||{}).filter(k=>u.status[k]).sort();
export function installO28(){
  const prs=globalThis.__O4STEP,pa=globalThis.__O4AFT;
  const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  const pf=globalThis.__FORCEACT;
  globalThis.__FORCEACT=(g,la,a)=>{const r=pf?pf(g,la,a):null;if(r)return r;try{
    if(std(g)&&g.pending&&g.pending.type==='ORDER_CHOICE'&&!g.pending.btNext&&a.type==='REVEAL'&&rnd()<0.6){const P1=g.players[g.pending.player],i=P1.deck.findIndex(c=>c.kind==='bt');if(i>0){const [c]=P1.deck.splice(i,1);if(rnd()<0.6){c.card=['GS_BRUTAL','GS_RESULTS','GS_TURN','PRIM'][TGT2++%4];cv('bt-cambiada');}P1.deck.unshift(c);cv('bt-adelantada');}}
    if(std(g)&&g.pending){const pq=g.pending;
      if(pq.btNext&&la.some(x=>x.type==='TAKE_RESERVE')&&a.type!=='TAKE_RESERVE'&&rnd()<0.5)return la.find(x=>x.type==='TAKE_RESERVE');
      if(pq.bt&&pq.sub&&pq.sub.action==='TACTIC_MODE'&&rnd()<0.7){const ms=la.filter(x=>x.type==='TACTIC_MODE'&&/^m[01]$/.test(x.id));if(ms.length)return ms[Math.floor(rnd()*ms.length)];}
      if(pq.bt==='GS_BRUTAL'&&la.some(x=>x.type==='TACTIC_MODE'&&x.id==='yes')&&rnd()<0.6)return la.find(x=>x.id==='yes');}
    if(std(g)&&g.pending&&g.pending.bt==='GS_BRUTAL'&&g.pending.sub&&g.pending.sub.action==='MOVE'&&g.pending.sub.queue&&g.pending.sub.queue.length<=1&&la.some(x=>x.type==='SKIP_CHAR')&&rnd()<0.8){for(const pp of [0,1])for(const u of Object.values(g.players[pp].units))if(!u.defeated&&!Object.values(g.chars).some(c=>c.owner===pp&&c.unit===u.id&&!c.defeated&&Object.values(g.chars).some(e=>e.owner!==pp&&!e.defeated&&Math.hypot(c.x-e.x,c.y-e.y)<(c.r||20)+(e.r||20)+90))){u.cover=1+Math.floor(rnd()*2);g.log.push({t:'announce',text:`${u.name} gana una ficha de Resguardo (total ${u.cover}) [forzado por el oráculo 28].`});}cv('bt-resguardo-forzado');return la.find(x=>x.type==='SKIP_CHAR');}
    if(std(g)&&g.pending&&g.pending.bt==='GS_BRUTAL'&&a.type==='TACTIC_CHOOSE'&&/^obj:/.test(a.id)){const ob0=(g.objectives||[]).find(o=>'obj:'+o.id===a.id);if(ob0)for(const c of Object.values(g.chars))if(!c.defeated&&Math.hypot(c.x-ob0.x,c.y-ob0.y)<200&&rnd()<0.7){g.players[c.owner].units[c.unit].cover=1+Math.floor(rnd()*2);g.log.push({t:'announce',text:`${g.players[c.owner].units[c.unit].name} gana una ficha de Resguardo [forzado por el oráculo 28].`});}}
    if(std(g)&&g.pending&&g.pending.bt==='GS_RESULTS'&&a.type==='TACTIC_CHOOSE'&&g.pending.sub&&g.pending.sub.options.some(o=>o.kind==='unit')){const o0=g.pending.sub.options.find(o=>o.id===a.id);if(o0&&o0.owner!==undefined){g.players[o0.owner].units[o0.unit].cover=2;g.log.push({t:'announce',text:`${g.players[o0.owner].units[o0.unit].name} gana una ficha de Resguardo [forzado por el oráculo 28].`});}}
    if(!std(g)||a.type!=='TACTIC_CHOOSE'||!/^obj:/.test(a.id))return null;const pd=g.pending;if(!pd||pd.bt!=='PRIM')return null;
    const ob=(g.objectives||[]).find(o=>'obj:'+o.id===a.id);if(!ob)return null;
    const want=['CRIT','HIT','XP','MISS'][TGT++%4];for(let k=1;k<400;k++){const q=new RNG(1);q.s=(g.rngState+k*0x9E3779B1)>>>0;const q2=new RNG(1);q2.s=q.s;if(FACES[q2.int(8)]===want){g.rngState=q.s;break;}}
    if(rnd()<0.85){const ens=Object.values(g.chars).filter(c=>c.owner!==pd.player&&!c.defeated&&!c.mounted&&!g.players[c.owner].units[c.unit].wounded&&!g.players[c.owner].units[c.unit].defeated);
      const c=ens[Math.floor(rnd()*ens.length)];
      if(c)for(let k=0;k<40;k++){const ang=rnd()*6.283,d=(c.r||20)+(ob.r||0)+8+rnd()*40;const d0={x:ob.x+Math.cos(ang)*d,y:ob.y+Math.sin(ang)*d,r:c.r||20};
        const z=GeoG.groundZ(d0,g.terrain||[]);d0.z=z;
        if((g.terrain||[]).some(t=>t.impassable&&GeoG.overlapsT(d0,t))||GeoG.hangs(d0,g.terrain||[]))continue;
        if(Object.values(g.chars).some(o=>o.id!==c.id&&!o.defeated&&Math.abs((o.z||0)-z)<1&&Math.hypot(o.x-d0.x,o.y-d0.y)<(o.r||20)+d0.r+1))continue;
        c.x=d0.x;c.y=d0.y;c.z=z;const UU=g.players[c.owner].units[c.unit];if(rnd()<0.4&&!(UU.immune&&UU.immune.PIN)&&!/immun/i.test(JSON.stringify(UU.abilityImpl||[])+JSON.stringify(UU.abilities||[])+JSON.stringify(UU.keywords||'')))UU.status.PIN=true;break;}}
    return null;}catch(e){console.log('O28ERR',e.stack||e);return null;}};
  let CUR=null,B=null,MODE={},TR={},LAST={},STP=null,STPD=null,GBS=null;
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{B=null;STP=STPD;STPD=null;GBS=null;if(!std(g))return;if(CUR!==g){CUR=g;O28.n++;MODE={};TR={};LAST={};STP=null;STPD=null;}
    if(g.btBuff&&g.btBuff.kind==='gambit')GBS={o:g.btBuff.owner,ll:g.log.length,U0:{0:Object.fromEntries(Object.values(g.players[0].units).map(u=>[u.name,{dmg:u.damage,w:!!u.wounded,d:!!u.defeated}])),1:Object.fromEntries(Object.values(g.players[1].units).map(u=>[u.name,{dmg:u.damage,w:!!u.wounded,d:!!u.defeated}]))}};
    const pd0=g.pending;
    if(pd0&&pd0.type==='ORDER_CHOICE'&&pd0.btNext&&!pd0.deckEmpty&&LAST[pd0.player]){const lb=LAST[pd0.player],P0=g.players[pd0.player];cv('bt-reserva-oferta');
      const allowed=lb.mode==='A'&&['GS_TURN','GS_BRUTAL','GS_RESULTS'].includes(lb.bt)&&P0.reserve!==null;
      chk(P0.discard.some(c=>c.kind==='bt'&&c.card===lb.bt),'bt-descarte',()=>`${lb.bt} no está en el descarte al terminar`);
      chk(la.some(x=>x.type==='TAKE_RESERVE')===allowed,'bt-reserva-oferta',()=>`${lb.bt}/${lb.mode}: TAKE_RESERVE ofrecida=${la.some(x=>x.type==='TAKE_RESERVE')} esperada=${allowed}`);}
    const pd=g.pending;if(!pd||!pd.bt)return;
    if(a.type==='TACTIC_MODE'&&/^m[01]$/.test(a.id))MODE[pd.bt+':'+g.turn+':'+pd.player]=a.id==='m0'?'A':'B';
    const p=pd.player,E=g.players[1-p];
    LAST[p]={bt:pd.bt,mode:MODE[pd.bt+':'+g.turn+':'+p]};
    const snapU=pp=>Object.fromEntries(Object.values(g.players[pp].units).map(u=>[u.id,{st:stOf(u),dmg:u.damage,w:!!u.wounded,d:!!u.defeated,cov:u.cover||0,name:u.name}]));
    const snapC=()=>Object.values(g.chars).map(c=>({id:c.id,owner:c.owner,unit:c.unit,x:c.x,y:c.y,r:c.r,z:c.z,def:!!c.defeated,mt:!!c.mounted}));
    const kT=pd.bt+':'+g.turn+':'+p;if(!TR[kT])TR[kT]={ll:g.log.length,U0:{0:snapU(0),1:snapU(1)}};
    STP={kT,bt:pd.bt,p,a:JSON.stringify(a),ll:g.log.length,U0:{0:snapU(0),1:snapU(1)},C0:snapC()};
    // opciones de Unidad (GS_BRUTAL B / GS_RESULTS B): Galactic Empire y rol exigido
    if(pd.sub&&pd.sub.action==='TACTIC_CHOOSE'&&pd.sub.options.some(o=>o.kind==='unit'&&o.owner===p)&&(pd.bt==='GS_BRUTAL'||pd.bt==='GS_RESULTS')){cv('bt-unidad-oferta');
      const roles=pd.bt==='GS_BRUTAL'?['Supporting']:['Supporting','Secondary'];
      const exp=new Set(Object.values(g.players[p].units).filter(u=>!u.defeated&&(u.tags||[]).includes('Galactic Empire')&&roles.includes(u.role)).map(u=>p+':'+u.id));
      const got=new Set(pd.sub.options.filter(o=>o.owner===p).map(o=>o.id));
      chk(exp.size===got.size&&[...exp].every(x=>got.has(x)),'bt-unidad-oferta',()=>`${pd.bt}: esperadas ${[...exp]} ofrecidas ${[...got]}`);}
    if(pd.bt==='GS_BRUTAL'&&a.type==='TACTIC_MODE'&&(a.id==='yes'||a.id==='no'))STP.bB=a.id;
    if(pd.bt==='GS_TURN'&&MODE[kT]==='B'&&a.type==='TACTIC_CHOOSE'&&g.chars[a.id])TR[kT].ch=a.id;
    if(pd.bt==='GS_BRUTAL'&&a.type==='TACTIC_CHOOSE'&&/^obj:/.test(a.id))TR[kT].ob=(g.objectives||[]).find(o=>'obj:'+o.id===a.id);
    // elección de objetivo: sólo Activos
    if(pd.sub&&pd.sub.action==='TACTIC_CHOOSE'&&pd.sub.options.some(o=>o.kind==='obj')){cv('bt-objetivo');
      const act=new Set((g.objectives||[]).filter(o=>o.active).map(o=>'obj:'+o.id));
      chk(la.filter(x=>x.type==='TACTIC_CHOOSE').every(x=>act.has(x.id)),'bt-objetivo',()=>`ofrecidos ${la.map(x=>x.id)} ; activos ${[...act]}`);
      chk(la.some(x=>x.type==='TACTIC_CHOOSE')===[...act].length>0||pd.bt==='GS_BRUTAL','bt-objetivo',()=>`sin opciones teniendo objetivos activos`);
      if(a.type==='TACTIC_CHOOSE'){const ob=(g.objectives||[]).find(o=>'obj:'+o.id===a.id);
        if(ob&&(pd.bt==='PRIM'||pd.bt==='GS_BRUTAL'))B={k:pd.bt,p,ob:{x:ob.x,y:ob.y,r:ob.r||0},U0:{0:snapU(0),1:snapU(1)},C0:snapC(),ll:g.log.length,mode:MODE[pd.bt+':'+g.turn+':'+p]};}}
    else if(a.type==='TACTIC_CHOOSE'||a.type==='TACTIC_DONE'||a.type==='TACTIC_MODE'||a.type==='MOVE_CHAR'||a.type==='SKIP_CHAR'){if(pd.bt==='GS_BRUTAL'&&MODE[pd.bt+':'+g.turn+':'+p]==='A'&&pd.tac===null){}}
  }catch(e){console.log('O28ERR',e.stack||e);}};
  globalThis.__O4AFT=(g,a)=>{if(pa)pa(g,a);try{
    if(GBS&&g===CUR&&std(g)){const q=GBS;GBS=null;const lines=g.log.slice(q.ll).map(e=>e&&e.text).filter(Boolean);
      const gl=lines.filter(l=>/^«Apuesta temeraria»: .+ sufre \d+ de daño\.$/.test(l));
      if(gl.length){cv('bt-gambit');chk(gl.length===1,'bt-gambit-una',()=>`${gl.length} líneas de daño propio`);
        chk(/sufre 3 de daño\.$/.test(gl[0]),'bt-gambit-dano',()=>`daño propio anunciado distinto de 3: ${gl[0]}`);const nm=gl[0].replace(/^«Apuesta temeraria»: /,'').replace(/ sufre \d+ de daño\.$/,'');const u0=q.U0[q.o][nm];const u1=Object.values(g.players[q.o].units).find(u=>u.name===nm);
        if(u0&&u1)chk(u0.w||u0.d||u1.damage-u0.dmg>=3||u1.wounded||u1.defeated,'bt-gambit-dano',()=>`${nm} daño ${u0.dmg}→${u1.damage} esperado +3`);
        chk(lines.some(l=>/Apuesta temeraria|empuj/i.test(l)),'bt-gambit-empuje',()=>'sin empuje en el registro');}}
if(STP&&g===CUR&&std(g)&&g.pending&&g.pending.sub&&g.pending.sub.action==='MOVE'&&STP.bt==='GS_BRUTAL'){STPD=STP;STP=null;cv('bt-brutal-diferido');}
if(STP&&g===CUR&&std(g)){const q=STP;STP=null;const lines=g.log.slice(q.ll).map(e=>e&&e.text).filter(Boolean);const s=lines.join(' // ');const T=TR[q.kT];
      const now=pp=>Object.fromEntries(Object.values(g.players[pp].units).map(u=>[u.id,{dmg:u.damage,cov:u.cover||0,w:!!u.wounded,d:!!u.defeated,st:stOf(u)}]));
      if(q.bt==='GS_BRUTAL'&&/retira todas sus fichas de Resguardo/.test(s)&&T&&T.ob&&/"id":"obj:/.test(q.a)){cv('bt-brutal-dano');
        const ob=T.ob;const inR=new Set(Object.values(g.chars).filter(c=>!c.defeated&&gp(c,{x:ob.x,y:ob.y,r:0})<=R2+1e-9).map(c=>c.owner+':'+c.unit));
        const post=[now(0),now(1)];const mentioned=new Set([...s.matchAll(/«[^»]*»: (.+?) sufre 2 de daño y retira/g)].map(m=>m[1]));
        for(const pp of [0,1])for(const [uid,u0] of Object.entries(q.U0[pp])){const k=pp+':'+uid,po=post[pp][uid];
          if(inR.has(k)){chk(po.cov===0,'bt-resguardo',()=>`${k} conserva ${po.cov} Resguardo // ${s.slice(0,400)}`);
            {const nm=u0.name,tot=lines.reduce((t,l)=>{const m=l.match(/^(.+?)(?: \([^)]*\))? sufre (\d+) de daño \(/);return m&&(m[1]===nm)?t+(+m[2]):t;},0);
              const n2=lines.filter(l=>l.includes(nm+' sufre 2 de daño y retira')).length;
              chk(n2===1,'bt-brutal-dano',()=>`${k}: líneas «sufre 2 de daño y retira» = ${n2} (esperado 1) // ${s.slice(0,300)}`);
              {const ix=lines.findIndex(l=>l.includes(nm+' sufre 2 de daño y retira'));const nx=lines[ix+1]||'';chk(u0.d||u0.w||po.w||po.d||/sufre 2 de daño \(/.test(nx)||/inmune|previene|Captured/.test(s),'bt-brutal-dano',()=>`${k}: el daño aplicado no es 2: «${nx}»`);}
              chk(u0.d||u0.w||po.w||po.d||po.dmg-u0.dmg===tot||/inmune|previene|Captured/.test(s),'bt-brutal-dano',()=>`${k} daño ${u0.dmg}→${po.dmg} pero el registro suma ${tot} // ${s.slice(0,400)}`);
              chk(u0.d||u0.w||po.dmg-u0.dmg>=2||/inmune|previene|Captured/.test(s),'bt-brutal-dano',()=>`${k} recibe <2 de daño: ${u0.dmg}→${po.dmg}`);}}
          else chk(po.dmg===u0.dmg&&po.cov<=u0.cov,'bt-brutal-ajena',()=>`${k} fuera de Alcance 2 cambia daño ${u0.dmg}→${po.dmg} Resguardo ${u0.cov}→${po.cov}`);}}
      if(q.bt==='GS_RESULTS'&&lines.some(l=>/^«[^»]*»: .+ pierde todas sus fichas de Resguardo\.$/.test(l)&&!/se elige/.test(l))){cv('bt-resultados-b');const m=lines.map(l=>l.match(/^«[^»]*»: (.+) pierde todas sus fichas de Resguardo\.$/)).find(Boolean);const u=Object.values(g.players[q.p].units).find(x=>m&&x.name===m[1]);
        chk(!!u&&(u.cover||0)===0&&(u.tags||[]).includes('Galactic Empire')&&['Supporting','Secondary'].includes(u.role),'bt-resultados-b',()=>`Unidad ${m&&m[1]} cover ${u&&u.cover} tags ${u&&u.tags} role ${u&&u.role}`);}
      if(q.bt==='GS_BRUTAL'&&q.bB){cv('bt-brutal-b-'+q.bB);const post=now(q.p);let ch=0;for(const [uid,u0] of Object.entries(q.U0[q.p])){const po=post[uid];if(po.dmg!==u0.dmg){ch++;chk(po.dmg-u0.dmg===2||po.w||po.d,'bt-brutal-b-dano',()=>`${uid} daño ${u0.dmg}→${po.dmg} esperado +2`);}}
        const hl=lines.find(l=>/^«[^»]*»: .+ sufre 2 de daño\.$/.test(l));if(hl){const nm2=hl.replace(/^«[^»]*»: /,'').replace(/ sufre 2 de daño\.$/,'');const u2=Object.values(q.U0[q.p]).find(u=>u.name===nm2);chk(!(u2&&(u2.w||u2.d)),'bt-brutal-b-herida',()=>`${nm2} ya estaba Herida/derrotada y «sufre» 2 de daño (no puede: no hay «si lo hace»)`);}
        const noCan=lines.some(l=>/no puede sufrir daño/.test(l));if(noCan){cv('bt-brutal-b-herida');chk(!hl&&!(g.pending&&g.pending.sub&&g.pending.sub.action==='MOVE'&&g.pending.bt==='GS_BRUTAL'),'bt-brutal-b-herida',()=>'Unidad que no puede sufrir daño y aun así hay DASH');}
        chk(q.bB==='yes'?ch===1||noCan||/inmune|Captured/.test(s):ch===0,'bt-brutal-b-dano',()=>`respuesta ${q.bB}: Unidades con daño cambiado=${ch} // ${s.slice(0,300)}`);}
      if(g.pending&&g.pending.type==='ORDER_CHOICE'&&g.pending.btNext&&T&&q.bt==='GS_TURN'&&T.ch){cv('bt-turn-b-extenuado');const c=g.chars[T.ch],U=g.players[c.owner].units[c.unit],all=g.log.slice(T.ll).map(e=>e&&e.text).filter(Boolean).join(' // ');
        chk(U.status.STRAIN||U.defeated||/ya tiene Extenuado|inmune a Extenuado|Captured/.test(all),'bt-turn-b-extenuado',()=>`${U.name} sin Extenuado tras la Táctica B // ${all.slice(-400)}`);}
    }
    if(!B||g!==CUR||!std(g))return;const b=B;B=null;
    const lines=g.log.slice(b.ll).map(e=>e&&e.text).filter(Boolean);const s=lines.join(' // ');const E=1-b.p;
    const U1=Object.fromEntries(Object.values(g.players[E].units).map(u=>[u.id,{st:stOf(u),dmg:u.damage,w:!!u.wounded,d:!!u.defeated}]));
    const P=g.players[b.p];
    chk(P.discard.some(c=>c.kind==='bt'&&c.card===b.k)&&!(P.reserve&&P.reserve.kind==='bt'),'bt-descarte',()=>`${b.k} no está en el descarte o está en la reserva`);
    if(b.k==='PRIM'){cv('trampas');
      const m=s.match(/tirada de 1 dado de ataque → (CRIT|HIT|XP|MISS|BLANK|[A-Z]+)/);const face=m&&m[1];
      const foes=b.C0.filter(c=>c.owner===E&&!c.def&&!c.mt&&!b.U0[E][c.unit].w&&!b.U0[E][c.unit].d&&gp(c,b.ob)<=R2+1e-9);
      const dbno=Object.values(g.players[E].units).some(u=>(u.abilityImpl||[]).some(x=>x.impl&&JSON.stringify(x.impl).includes('contest_wounded')));
      const units=[...new Set(foes.map(c=>c.unit))];
      chk(!!face&&['CRIT','HIT','XP','MISS'].includes(face),'bt-trampas-dado',()=>`cara no válida: ${face} // ${s}`);
      if(!face)return;cv('trampas-'+face);
      if(!dbno){
      const noneMsg=/ningún personaje enemigo disputa/.test(s);
      chk(noneMsg===(foes.length===0),'bt-trampas-disputan',()=>`disputan(indep)=${foes.length} mensaje ninguno=${noneMsg} // ${s}`);
      const pinF=face==='CRIT'||face==='XP'||face==='MISS';
      const imm=/inmune|previene|Captured|ignora|no sufre/i.test(s);
      for(const uid of Object.keys(U1)){const pre=b.U0[E][uid],post=U1[uid];const inU=units.includes(uid);const nCh=foes.filter(c=>c.unit===uid).length;
        if(!inU){chk(JSON.stringify(pre.st)===JSON.stringify(post.st)&&pre.dmg===post.dmg,'bt-trampas-ajena',()=>`${uid} no disputa pero cambia ${pre.st}/${pre.dmg}→${post.st}/${post.dmg} // ${s}`);continue;}
        if(pinF&&!imm){const had=pre.st.includes('PIN');chk(post.st.includes('PIN'),'bt-trampas-estado',()=>`${uid} debería tener PIN (${face}) // ${s}`);
          if(had)cv('pin-previo');}
        if(!imm&&!pre.w&&!pre.d){const pinBack=pinF&&pre.st.includes('PIN')&&!imm?1:0;
          const exp=(face==='CRIT'||face==='HIT'?2*nCh:face==='XP'?2:0)+pinBack;
          const got=post.dmg-pre.dmg;
          chk(got===exp||post.w||post.d,'bt-trampas-dano',()=>`${uid} cara ${face}: daño esperado ${exp}, real ${got} (${pre.dmg}→${post.dmg}) nCh=${nCh} // ${s}`);}
      }
      if(face==='CRIT'){for(const c of foes){const now=g.chars[c.id];if(!now||now.defeated)continue;const d0=gp(c,b.ob),d1=gp(now,b.ob);
          chk(d1+1e-6>=d0,'bt-trampas-empuje',()=>`${c.id} se acerca al objetivo ${d0.toFixed(1)}→${d1.toFixed(1)} // ${s}`);
          chk(Math.hypot(now.x-c.x,now.y-c.y)<=76.2+2*(c.r||0)+1e-6,'bt-trampas-empuje',()=>`${c.id} se mueve ${Math.hypot(now.x-c.x,now.y-c.y).toFixed(1)} > Alcance 2`);}}
      }
    }
    }catch(e){console.log('O28ERR',e.stack||e);}};
}
export async function staticAudit28(){}
