// ORÁCULO 12 (duodécima auditoría; independiente de oracle.mjs, oracle9/10/11.mjs). Domina EMPUJAR/ATRAER, COBERTURA y fichas de RESGUARDO, y el libro de cuentas del STRUGGLE/MOMENTUM.
// Fuente: SWP01 CoreRules pp.20 (Struggle y Momentum: 361-383), 24-28 (Push, Pull, Place: 494-596), 37 (Cobertura y Hunker: 843-853), 29 (Engagement: 614-617).
// Geometría propia (no importa geometry.js ni push.js del motor).
//  A) EMPUJAR/ATRAER (gancho __ORPUSH de push.js): dirección colineal con el origen (Away/Toward), desplazamiento ≤ la plantilla, ficha Capturada inmóvil, no atraviesa peanas ni terreno de igual o mayor
//     Elevación (se detiene al tocarlos), si se detiene antes de tiempo hay un obstáculo real justo después (campo, peana, terreno).
//  B) COBERTURA (ataque a distancia, ganchos __ORACLE0/__ORACLE): la tirada de defensa lleva al menos Defensa + fichas de Resguardo; cobertura de terreno por geometría continua propia.
//     RESGUARDO (transiciones): una Unidad Enzarzada no tiene fichas; se pierden al empezar su activación; sólo suben con un anuncio de Resguardo/Concentración.
//  C) STRUGGLE (transiciones): al final de cada Turno (salvo el primero) la ficha se mueve tantos pasos como objetivos activos controlados hacia el jugador activo; si ya ocupa casilla propia con
//     Momentum, gana el Struggle; Momentum: centro → ambos; mitad rival → el activo; mitad propia → ninguno. Tras ganar: reinicio del medidor.
import fs from 'fs';
export const O12={n:0,empujes:0,ataques:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O12.V[k]=(O12.V[k]||0)+1;let x='';try{const g=globalThis.__O12G;if(g&&process.env.O12CTX&&(O12.ex[k]||[]).length<3)x=' || LOG: '+g.log.slice(-12).map(e=>e&&e.text).filter(Boolean).join(' // ');}catch(e){}(O12.ex[k]=O12.ex[k]||[]).length<6&&O12.ex[k].push(m+x);};
const good=k=>{O12.ok[k]=(O12.ok[k]||0)+1;};
const cv=k=>{O12.cov[k]=(O12.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
export const NO_VERIFICADO12=[
  'Longitudes de las plantillas de Alcance (1=25,4; 2=76,2; 3=152,4; 4=203,2; 5=254 mm) y del campo (900 mm): el texto de las reglas no da cifras; se aceptan las del motor como constantes del juego (oráculo 9 ya lo anota).',
  'Tolerancia de «misma Elevación» (76,2 mm = Alcance 2): el reglamento habla de Elevaciones de las partes de terreno, no de milímetros; el oráculo reutiliza la tolerancia del motor para clasificar bloqueos de Empujar.',
  'Colocar (Place) y Teletransportes: no hay gancho; sólo se vigilan por solape de peanas (oráculo 1).',
  'Empujar con efectos de Desplazar/Reposicionar de capacidades que mueven por sus propias plantillas (Jump, Dash, Advance): cubiertos por el oráculo 1; aquí sólo Push/Pull con plantilla de Alcance.',
  'Giro de la plantilla de 90° (reglas 585-596): el motor mueve en línea recta; el oráculo sólo comprueba la dirección recta Away/Toward y no la libertad angular del jugador.',
  'Cobertura de terreno: el oráculo sólo acota por debajo con fichas; la parte de terreno se calcula con geometría continua y se compara sólo cuando no hay otras fuentes de dados de defensa.',
  'Regla 846 (terreno «de igual o mayor Elevación que el atacante»): clasificada con la tolerancia anterior.',
  'Struggle: bono de Objetivo prioritario (reglas especiales de cada Mission Set) se admite como +1 casilla; no se verifica qué objetivo lo concede.',
  'Struggle en Key Operations y Limited Engagement (otros medidores): el arnés sólo conecta el modo estándar.',
  'Resguardo y Trabado a Alcance 2 con LOS (regla 853): el oráculo 12 sólo exige 0 fichas cuando hay peanas en contacto exacto; la definición completa de Trabado (Alcance 2, LOS, mismo nivel) la audita el oráculo 1 (trabado-motor-vs-oraculo), no el Resguardo de ese caso; mutación M9 no detectada por esa razón.',
  'Fichas de Resguardo ganadas por capacidades: sólo se exige un anuncio de Resguardo/Concentración en el registro, no su cantidad.',
];
const RANGE={1:25.4,2:76.2,3:152.4,4:203.2,5:254},LV=76.2,FIELD=900;
// ---- geometría propia
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const dSeg=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;let u=l?((p.x-a.x)*dx+(p.y-a.y)*dy)/l:0;u=Math.max(0,Math.min(1,u));return Math.hypot(p.x-a.x-u*dx,p.y-a.y-u*dy);};
const inPoly=(p,pts)=>{let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)c=!c;}return c;};
const dPoly=(p,pts)=>inPoly(p,pts)?0:Math.min(...pts.map((a,i)=>dSeg(p,a,pts[(i+1)%pts.length])));
const dRect=(p,t)=>{const cx=Math.max(t.x,Math.min(p.x,t.x+t.w)),cy=Math.max(t.y,Math.min(p.y,t.y+t.h));return Math.hypot(p.x-cx,p.y-cy);};
// la peana (círculo) toca/solapa la parte de terreno
const touchT=(o,t,eps=1e-6)=>t.shape==='poly'?dPoly(o,t.pts)<=o.r+eps:t.shape==='circle'?Math.hypot(o.x-t.x,o.y-t.y)<=t.r+o.r+eps:dRect(o,t)<=o.r+eps;
const segInt=(a,b,c,d)=>{const d1=cross(c,d,a),d2=cross(c,d,b),d3=cross(a,b,c),d4=cross(a,b,d);return((d1>0)!==(d2>0))&&((d3>0)!==(d4>0));};
const segT=(p,q,t)=>{
  if(t.shape==='circle'){return dSeg({x:t.x,y:t.y},p,q)<=t.r;}
  const P=t.shape==='poly'?t.pts:[{x:t.x,y:t.y},{x:t.x+t.w,y:t.y},{x:t.x+t.w,y:t.y+t.h},{x:t.x,y:t.y+t.h}];
  return inPoly(p,P)||inPoly(q,P)||P.some((a,i)=>segInt(p,q,a,P[(i+1)%P.length]));};
const ring=(o,n=16)=>[{x:o.x,y:o.y},...Array.from({length:n},(_,i)=>({x:o.x+o.r*Math.cos(2*Math.PI*i/n),y:o.y+o.r*Math.sin(2*Math.PI*i/n)}))];
const gapC=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r);

// Regla 514-515/525-526/537: terminar el empuje solapando PARCIALMENTE una parte de terreno de la misma Elevación detiene el movimiento en la última posición que no lo hacía
const ptInT=(x,y,t)=>t.shape==='circle'?Math.hypot(x-t.x,y-t.y)<=t.r+1e-9:t.shape==='rect'?(x>=t.x-1e-9&&x<=t.x+t.w+1e-9&&y>=t.y-1e-9&&y<=t.y+t.h+1e-9):dPoly({x,y,r:0},t.pts)<=1e-9;
const colgando=(p,terr,zc)=>{for(const te of terr){if(!(te.top>0))continue;if(te.impassable&&!te.roof)continue;if(Math.abs(te.top-zc)>76.2+1e-9)continue;if(!touchT(p,te,-1e-9))continue;
  let ent=ptInT(p.x,p.y,te);for(let k=0;k<48&&ent;k++){const a=k*Math.PI/24;if(!ptInT(p.x+(p.r-0.01)*Math.cos(a),p.y+(p.r-0.01)*Math.sin(a),te))ent=false;}if(!ent)return true;}return false;};
const zEn=(p,terr)=>{let z=0;for(const te of terr)if(!te.impassable&&ptInT(p.x,p.y,te))z=Math.max(z,te.top);return z;};
const inFld=o=>o.x-o.r>=-1e-6&&o.y-o.r>=-1e-6&&o.x+o.r<=FIELD+1e-6&&o.y+o.r<=FIELD+1e-6;
// Cobertura de terreno (843-849): defensor a Alcance 1 de partes de igual/mayor Elevación que el atacante y línea de cualquier parte de su peana a cualquier parte de la otra a través de ellas
const terrCover=(att,def,terr)=>{for(const t of terr||[]){if(!(t.top>=(att.z||0)-LV-1e-9))continue;if(!(touchT(def,t,RANGE[1])))continue;
  for(const p of ring(att))for(const q of ring(def))if(segT(p,q,t))return true;}return false;};
export function installO12(){
  const prs=globalThis.__O4STEP,p0=globalThis.__ORACLE0,p1=globalThis.__ORACLE,pp=globalThis.__ORPUSH;
  const stdOnly=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  // ---------- A) Empujar / Atraer
  globalThis.__ORPUSH=(g,ch,origin,n,mode,pre,post)=>{if(pp)pp(g,ch,origin,n,mode,pre,post);try{
    if(!stdOnly(g))return;O12.empujes++;globalThis.__O12G=g;
    const L=RANGE[n]!=null?RANGE[n]:(n<=0?0:n*50.8);const dx=ch.x-pre.x,dy=ch.y-pre.y,d=Math.hypot(dx,dy);
    if(ch.frozen){chk(d<1e-9,'empuja-inmovil',`${ch.id} Capturada/Fuera de servicio se movió ${d.toFixed(2)} mm`);return;}
    cv('empuje');
    chk(d<=L+1e-6,'empuja-longitud',`${ch.id} se movió ${d.toFixed(2)} mm con plantilla Alcance ${n} (${L})`);
    let ox=pre.x-origin.x,oy=pre.y-origin.y;const m=Math.hypot(ox,oy);
    if(m>1e-9&&d>1e-6){let ux=ox/m,uy=oy/m;if(mode==='toward'){ux=-ux;uy=-uy;}
      chk(Math.abs(dx*uy-dy*ux)<1e-3&&dx*ux+dy*uy>0,'empuja-direccion',`${ch.id}: ${mode==='toward'?'Atraer':'Empujar'} fuera de la recta origen→personaje (desvío ${Math.abs(dx*uy-dy*ux).toFixed(3)} mm)`);
      const others=Object.values(g.chars).filter(o=>o.id!==ch.id&&!o.defeated);
      const terr=g.terrain||[];
      const blocked=(t)=>{ // bloqueo en el punto t (peana del personaje)
        if(!inFld(t))return'campo';
        for(const o of others)if((o.z||0)>=(ch.z||0)-LV&&Math.hypot(o.x-t.x,o.y-t.y)<o.r+t.r)return'peana '+o.id;
        for(const te of terr){if(te.top<(ch.z||0)-LV-1e-9)continue;if(!(te.impassable||te.obstructed||te.top>(ch.z||0)+LV))continue;
          if(touchT(t,te,-1e-9)&&!touchT({x:pre.x,y:pre.y,r:ch.r},te,-1e-9))return'terreno';}
        return null;};
      const ux2=ux,uy2=uy;
      // (1) no atraviesa: ningún punto del recorrido ya hecho está bloqueado
      let thru=null;for(let s=2;s<=d-0.5;s+=2){const b=blocked({x:pre.x+ux2*s,y:pre.y+uy2*s,r:ch.r});if(b){thru=b;break;}}
      chk(!thru,'empuja-atraviesa',`${ch.id} atraviesa ${thru} al ser movido ${d.toFixed(1)} mm`);
      // (2) si se detiene antes de la longitud completa, hay un obstáculo justo después
      if(d<L-2.5){cv('empuje-corto');const b=blocked({x:pre.x+ux2*(d+2),y:pre.y+uy2*(d+2),r:ch.r})||blocked({x:pre.x+ux2*(d+1),y:pre.y+uy2*(d+1),r:ch.r})||blocked({x:pre.x+ux2*(d+1.5),y:pre.y+uy2*(d+1.5),r:ch.r}); // el motor avanza de 1 en 1 mm: el primer contacto (también rozando una peana) detiene el empuje
        const cuelga=!b&&[d+1,d+2,d+1.5].some(q=>{const P={x:pre.x+ux2*q,y:pre.y+uy2*q,r:ch.r};return colgando(P,terr,zEn(P,terr))||colgando(P,terr,pre.z||0);});if(cuelga)cv('empuje-corto-cuelga');
        chk(!!b||cuelga,'empuja-parada-injustificada',`${ch.id} se detuvo a ${d.toFixed(1)} de ${L} mm sin obstáculo (campo/peana/terreno) a 2 mm más allá; cerca: ${Object.values(g.chars).filter(o=>o.id!==ch.id&&Math.hypot(o.x-(pre.x+ux2*(d+2)),o.y-(pre.y+uy2*(d+2)))<o.r+ch.r+2).map(o=>o.id+(o.defeated?'(derrotado)':'')+' z'+o.z).join(',')||'nada'} z${ch.z} terr:${(g.terrain||[]).filter(te=>touchT({x:pre.x+ux2*(d+2),y:pre.y+uy2*(d+2),r:ch.r+30},te,0)||touchT({x:pre.x+ux2*(d+1),y:pre.y+uy2*(d+1),r:ch.r+3},te,0)).map(te=>te.shape+' top'+te.top+(te.impassable?' imp':'')+(te.obstructed?' obs':'')+' '+(te.shape==='rect'?[te.x,te.y,te.w,te.h].join(','):te.shape==='circle'?[te.x,te.y,te.r].join(','):'poly')+' wasTouch'+touchT({x:pre.x,y:pre.y,r:ch.r},te,-1e-9)).join(';')||'ninguno'} stop@${(pre.x+ux2*d).toFixed(1)},${(pre.y+uy2*d).toFixed(1)}`);}
      else cv('empuje-completo');
    }else if(d<=1e-6){cv('empuje-nulo');}
  }catch(e){bad('oraculo12-excepcion',String(e&&e.stack||e).slice(0,260));}};
  // ---------- B) Cobertura en el ataque a distancia
  const live=[],LK=new Map();
  globalThis.__ORACLE0=(g,ctx)=>{if(p0)p0(g,ctx);try{
    if(!stdOnly(g)||ctx.defender.armored)return;
    const A=g.players[ctx.attacker.owner].units[ctx.attacker.unit],D=g.players[ctx.defender.owner].units[ctx.defender.unit];
    const st0=ctx.defender.stance,ds=st0&&(st0[ctx.kind]||(ctx.kind==='ranged'&&st0.ranged_def!=null?{def:+st0.ranged_def}:st0.melee)); // sin ataque a distancia la carta da `ranged_def`
    const rec={exp:!!(D.status&&D.status.EXPOSE),tok:D.cover||0,kind:ctx.kind,ds:ds?ds.def:null,ignore:/ignore_cover/.test(JSON.stringify(A.abilityImpl||[])),reduce:/reduce_cover/.test(JSON.stringify(A.abilityImpl||[])),
      tc:ctx.kind==='ranged'?terrCover(ctx.attacker,ctx.defender,g.terrain):false,logIdx:g.log.length,an:A.name,dn:D.name,nested:live.length>0};
    for(const q of live)q.nested=true;live.push(rec);LK.set(ctx.attacker,rec);
  }catch(e){bad('oraculo12-excepcion',String(e&&e.stack||e).slice(0,260));}};
  globalThis.__ORACLE=(g,res,ctx)=>{if(p1)p1(g,res,ctx);try{
    const P=LK.get(ctx.attacker);if(!P)return;LK.delete(ctx.attacker);const i=live.indexOf(P);if(i>=0)live.splice(i,1);O12.ataques++;globalThis.__O12G=g;
    let roll=null;for(let k=P.logIdx;k<g.log.length;k++){const e=g.log[k];if(e&&e.t==='roll'&&e.att===P.an&&e.tgt===P.dn&&e.kind===P.kind){roll=e;break;}}
    const expNow=P.exp||g.log.slice(P.logIdx).some(e=>e&&e.text&&(e.text.startsWith(P.dn+' recibe Expuesto')||e.text.startsWith(P.dn+' ya tiene Expuesto')));
    if(!roll||P.ds==null||P.kind!=='ranged'||P.ignore||P.nested||expNow)return;
    cv('cobertura-ataque');
    const minimo=P.ds+Math.max(0,P.tok-(P.reduce?1:0)); // «Sonar Detection»: el objetivo reduce su valor de Resguardo en 1
    chk(roll.def.length>=minimo,'cobertura-fichas',`tirada de defensa de ${roll.def.length} dados < Defensa ${P.ds} + ${P.tok} fichas de Resguardo`);
    if(P.tc&&P.tok>0&&!P.reduce){cv('cobertura-terreno-posible');}
    if(!P.tc&&P.tok===0&&roll.def.length>P.ds){cv('dados-defensa-extra');}
  }catch(e){bad('oraculo12-excepcion',String(e&&e.stack||e).slice(0,260));}};
  // ---------- B2) Resguardo + C) Struggle: transiciones
  let CUR=null,S=null,DEFER=null,FC=false,LA=null;
  const snap=g=>({turn:g.turn,active:g.active,pt:g.pending&&g.pending.type,pu:g.pending&&g.pending.unit,bt:!!(g.pending&&g.pending.bt),logLen:g.log.length,
    cover:g.players.map(P=>Object.fromEntries(Object.values(P.units).map(u=>[u.id,{c:u.cover||0,n:u.name,w:!!u.wounded,df:!!u.defeated}]))),
    meter:{conf:g.meter.conf,dom:[[...g.meter.dom[0]],[...g.meter.dom[1]]],claimed:{...g.meter.claimed}},
    obj:(g.objectives||[]).map(o=>({id:o.id,a:!!o.active,c:o.control==null?null:o.control,pri:!!o.priority}))});
  const proc=(g,la,a)=>{try{
    if(!stdOnly(g)){S=null;return;}
    if(CUR!==g||(S&&g.turn<S.turn)){CUR=g;S=null;DEFER=null;LA=null;}
    O12.n++;globalThis.__O12G=g;
    const N=snap(g);
    if(S){
      const lg=g.log.slice(S.logLen).map(e=>e&&e.text).filter(Boolean).join(' // ');
      // --- Resguardo
      const engA=g.chars?Object.values(g.chars):[];
      for(const p of [0,1])for(const [id,u] of Object.entries(N.cover[p])){const b=S.cover[p][id];if(!b)continue;
        chk(u.c>=0,'resguardo-no-negativo',`${u.n}: Resguardo ${u.c}`);
        if(u.c>b.c){cv('resguardo-sube');chk(/Resguardo|Concentraci|Cobertura|Hunker|cover/i.test(lg),'resguardo-sube-anunciado',`${u.n}: Resguardo ${b.c}→${u.c} sin anuncio en el registro`);}
        // 853: una Unidad con un personaje Enzarzado no tiene fichas (aproximación suficiente: peanas en contacto con un enemigo de Unidad no Herida al mismo nivel)
        if(u.c>0&&!u.df){const U=g.players[p].units[id];const exc=/engaged|enzarz|while_engaged|coverWhileEngaged/i.test(JSON.stringify(U.abilityImpl||[]))||Object.values(g.players[p].units).some(V=>!V.defeated&&/coverWhileEngaged|cover_engaged|cover_while/i.test(JSON.stringify(V.abilityImpl||[])));
          if(!exc){let touch=null;for(const c of engA){if(c.owner!==p||c.unit!==id||c.defeated)continue;for(const o of engA){if(o.owner===p||o.defeated)continue;const OU=g.players[o.owner].units[o.unit];if(OU.wounded||OU.defeated)continue;
            if(Math.abs((c.z||0)-(o.z||0))<=1e-6&&gapC(c,o)<=1e-6){touch=o;break;}}if(touch)break;}
            cv('resguardo-enzarzada');chk(!touch,'resguardo-enzarzada',`${u.n} tiene ${u.c} ficha(s) de Resguardo con una peana en contacto con ${touch&&touch.id}`);}}
      }
      // se pierden al empezar su activación (852)
      if(N.pt==='ACTIVATION'&&!N.bt&&(S.pt!=='ACTIVATION'||S.pu!==N.pu)&&N.pu!=null){const p=g.active;const u=N.cover[p][N.pu],b=S.cover[p][N.pu];
        if(u&&b&&b.c>0){cv('resguardo-activacion');chk(u.c===0||/Resguardo|Concentraci|no se activa este Turno/i.test(lg)||/conserva (su ficha|\d+ fichas) de Resguardo/.test(g.log.slice(-80).map(e=>e&&e.text).join(' ')),'resguardo-activacion',`${u.n} empieza su activación con ${u.c} ficha(s) de Resguardo (tenía ${b.c})`);}}
      // --- Struggle (final de Turno)
      if(N.turn===S.turn+1&&N.turn>=1&&!DEFER){const B=(LA&&LA.turn===S.turn)?LA:S;DEFER={p:S.active,first:S.turn===0,meter:B.meter,sobj:B.obj,turn:S.turn,logLen:B.logLen!=null?B.logLen:S.logLen};}
      if(DEFER&&(N.pt==='ORDER_CHOICE'||g.winner!=null||g.phase==='over')){
        const D0=DEFER;DEFER=null;const fcSkip=FC;FC=false;if(fcSkip){cv('struggle-first-contact-omitido');}else{const p=D0.p,first=D0.first;cv('struggle-turno');
        const wonNow=N.meter.claimed[0]!==D0.meter.claimed[0]||N.meter.claimed[1]!==D0.meter.claimed[1];
        const ended=!!g.winner||g.phase==='over';
        // objetivos controlados por p tras el control del final de Turno: se leen del estado ANTES del reinicio, que sólo existe si no hubo victoria
        const ctrl=N.obj.filter(o=>o.a&&o.c===p).length;
        if(!wonNow&&!ended){
          const cont=first?0:ctrl;let exp=null;
          const side=q=>q===0?1:-1;
          const lgD=g.log.slice(D0.logLen).map(e=>e&&e.text).filter(Boolean);
          const chal=[];for(const t of lgD){const m=/Challenging the Odds: el jugador (\d) gasta 1 Fuerza y mueve la ficha/.exec(t);if(m)chal.push(+m[1]-1);}
          const abil=lgD.filter(t=>/se mueve la ficha de Struggle una casilla hacia/.test(t)).length;
          const priLog=lgD.some(t=>/Controlas un objetivo activo con ficha de Objetivo prioritario/.test(t));
          const ex=(k,ab=null)=>{ // simula k pasos de ficha + Momentum
            let conf=D0.meter.conf;const dom=[[...D0.meter.dom[0]],[...D0.meter.dom[1]]];let win=null;
            if(ab!=null){const nx=conf+side(ab);if(Math.abs(nx)<=8){if(dom[ab].includes(nx))return{conf,dom,win:ab};conf=nx;}}
            for(const q of chal){const nx=conf+side(q);if(Math.abs(nx)<=8){if(dom[q].includes(nx))return{conf,dom,win:q};conf=nx;}}
            if(first)return{conf,dom,win};
            for(let i=0;i<k;i++){const nx=conf+side(p);if(Math.abs(nx)>8)break;if(dom[p].includes(nx)){win=p;break;}conf=nx;}
            if(win!=null)return{conf,dom,win};
            const addDom=q=>{for(let s=8;s>=1;s--){const sq=side(q)*s;if(!dom[q].includes(sq)){if(sq===conf){return q;}dom[q].push(sq);return null;}}return null;};
            if(conf===0){for(const q of [p,1-p]){const w=addDom(q);if(w!=null)return{conf,dom,win:w};}}
            else if(Math.sign(conf)===side(1-p)){const w=addDom(p);if(w!=null)return{conf,dom,win:w};}
            return{conf,dom,win};};
          const same=(e)=>e.win==null&&e.conf===N.meter.conf&&e.dom[0].length===N.meter.dom[0].length&&e.dom[1].length===N.meter.dom[1].length&&e.dom[0].every(x=>N.meter.dom[0].includes(x))&&e.dom[1].every(x=>N.meter.dom[1].includes(x));
          const anyPri=N.obj.some(o=>o.pri)||D0.sobj.some(o=>o.pri);
          const cands=[ex(cont)];if(!first&&(anyPri||priLog))cands.push(ex(cont+1));
          if(abil){for(const q of [0,1]){cands.push(ex(cont,q));if(!first&&(anyPri||priLog))cands.push(ex(cont+1,q));}}
          // el Momentum de Heridas/habilidades del mismo paso (activación + fin de Turno) puede añadir fichas: se acepta que el medidor tenga ≥ fichas que la simulación si el registro lo anuncia
          const extraMom=/Momentum|Predominio|queda Herida|Herida/i.test(lg);
          const ok=cands.some(same)||(extraMom&&cands.some(e=>e.win==null&&e.conf===N.meter.conf&&e.dom[0].length<=N.meter.dom[0].length&&e.dom[1].length<=N.meter.dom[1].length));
          chk(ok,'struggle-fin-turno',`fin del Turno ${D0.turn} del jugador ${p+1} (${ctrl} objetivos): ficha ${D0.meter.conf}→${N.meter.conf}, Momentum ${D0.meter.dom[0].length}/${D0.meter.dom[1].length}→${N.meter.dom[0].length}/${N.meter.dom[1].length}; esperado ${cands.map(e=>`conf ${e.conf} mom ${e.dom[0].length}/${e.dom[1].length}${e.win!=null?' gana '+e.win:''}`).join(' o ')}`);
        }else if(wonNow){cv('struggle-victoria');
          const w=N.meter.claimed[0]>D0.meter.claimed[0]?0:1;
          chk(N.meter.claimed[w]===D0.meter.claimed[w]+1,'struggle-reclama-una',`reclamadas ${D0.meter.claimed[0]}/${D0.meter.claimed[1]}→${N.meter.claimed[0]}/${N.meter.claimed[1]}`);
          if(!ended){chk(N.meter.conf===0&&N.meter.dom[0].length===1&&N.meter.dom[0][0]===8&&N.meter.dom[1].length===1&&N.meter.dom[1][0]===-8,'struggle-reinicio',`tras ganar el Struggle: ficha ${N.meter.conf}, Momentum ${JSON.stringify(N.meter.dom)}`);
            chk(N.obj.every(o=>o.c===null),'struggle-reinicio-control','quedan fichas de Control tras ganar el Struggle');}
          else chk(N.meter.claimed[w]>=2,'struggle-fin-partida',`la partida terminó con ${N.meter.claimed[w]} Cartas de Lucha`);
        }
        }
      }
    }
    if(N.pt==='STRUGGLE_REVEAL')FC=true;
    if(N.pt==='ACTIVATION'&&!DEFER)LA={meter:N.meter,obj:N.obj,turn:N.turn,logLen:N.logLen};
    S=N;
  }catch(e){bad('oraculo12-excepcion',String(e&&e.stack||e).slice(0,260));}};
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);proc(g,la,a);};
}
// ---- estático: tabla de Alcances coherente con las herramientas (4 herramientas de Alcance 2–5 + ancho = Alcance 1)
export async function staticAudit12(){
  const src=fs.readFileSync(new URL('../ui/engine/geometry.js',import.meta.url),'utf8');
  const m=/RANGE:\{([^}]*)\}/.exec(src);const R={};if(m)for(const kv of m[1].split(',')){const [k,v]=kv.split(':');R[+k]=+v;}
  for(const k of [1,2,3,4,5])chk(R[k]===RANGE[k],'datos-alcances',`Alcance ${k}: motor ${R[k]} mm ≠ oráculo ${RANGE[k]} mm`);
  const ks=Object.keys(R).map(Number).sort((a,b)=>a-b);chk(ks.every((k,i)=>i===0||R[k]>R[ks[i-1]]),'datos-alcances-crecientes','los Alcances no crecen');
  chk(ks.length===5,'datos-cinco-alcances','debe haber 5 herramientas de Alcance (reglas 272-273)');
  // --- Escenarios sintéticos (valores calculados a mano, sin reutilizar el motor): empuje y movimiento con peanas de personajes Derrotados
  const {pushChar}=await import('../ui/engine/push.js');const GG=await import('../ui/engine/geometry.js');
  const mk=(ex)=>({chars:{a:{id:'a',owner:0,unit:'u',x:300,y:450,z:0,r:20},...ex},terrain:[]});
  { // 1) un personaje Derrotado a 100 mm no frena un empuje de Alcance 3 (152,4 mm) hacia +x
    const g=mk({d:{id:'d',owner:1,unit:'v',x:400,y:450,z:0,r:20,defeated:true}});pushChar(g,g.chars.a,{x:0,y:450},3,'away');
    chk(Math.abs(g.chars.a.x-452.4)<1e-6,'empuja-escenario-derrotado',`empuje con peana de Derrotado: x=${g.chars.a.x} (esperado 452,4)`);
    // 2) un personaje vivo del mismo nivel a 100 mm sí lo frena: se detiene al tocar su peana (distancia entre centros 40)
    const g2=mk({d:{id:'d',owner:1,unit:'v',x:400,y:450,z:0,r:20}});pushChar(g2,g2.chars.a,{x:0,y:450},3,'away');
    chk(Math.abs(g2.chars.a.x-360)<=1.01&&g2.chars.a.x<=360,'empuja-escenario-vivo',`empuje contra un personaje vivo: x=${g2.chars.a.x} (esperado ≈360)`);
    // 3) atraer: hacia el origen, longitud completa de Alcance 2 (76,2)
    const g3=mk({});pushChar(g3,g3.chars.a,{x:0,y:450},2,'toward');
    chk(Math.abs(g3.chars.a.x-223.8)<1e-6,'empuja-escenario-atraer',`atraer Alcance 2: x=${g3.chars.a.x} (esperado 223,8)`);
    // 4) la peana de un Derrotado no impide terminar un Avance sobre ella
    const g4=mk({d:{id:'d',owner:1,unit:'v',x:340,y:450,z:0,r:20,defeated:true}});
    const r4=GG.canMoveTo(g4.chars.a,{x:340,y:450},'advance',Object.values(g4.chars),[]);
    chk(r4.ok,'mov-escenario-derrotado','no se puede terminar un movimiento sobre la peana de un Derrotado: '+(r4.why||''));
    // 5) pero sí se bloquea sobre un personaje vivo
    const g5=mk({d:{id:'d',owner:1,unit:'v',x:340,y:450,z:0,r:20}});
    const r5=GG.canMoveTo(g5.chars.a,{x:340,y:450},'advance',Object.values(g5.chars),[]);
    chk(!r5.ok,'mov-escenario-vivo','se permite solapar la peana de un personaje vivo');
    // 6) terreno rectangular: un círculo cerca de la ESQUINA (fuera del rect, dentro del cuadrado envolvente) no solapa
    const t={shape:'rect',x:500,y:500,w:100,h:100,top:50,impassable:true,id:'t'};
    const g6={chars:{a:{id:'a',owner:0,unit:'u',x:480,y:480,z:0,r:20}},terrain:[t]};
    const r6=GG.canMoveTo(g6.chars.a,{x:480,y:480},'advance',[],[t]);const dd=Math.hypot(20,20);
    chk(r6.ok,'geom-escenario-esquina',`círculo a ${dd.toFixed(1)} mm de la esquina de un rectángulo (radio 20) tratado como solapado`);
  }
}
