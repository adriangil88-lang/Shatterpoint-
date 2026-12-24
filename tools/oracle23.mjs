// ORÁCULO 23 (vigésima tercera auditoría; independiente). Dominio: SELECCIÓN DE BLANCOS en el combate (reglas §17 y §25, spec 115-118, 138, 165) y condición de TRABADO.
//  Regla: cuerpo a cuerpo sólo contra personajes con los que se está trabado (enemigos a Alcance 2, MISMO nivel de altura y con línea de visión);
//         a distancia sólo contra enemigos dentro del alcance (G) del arma y con línea de visión, y NUNCA estando trabado con personajes de una Unidad NO herida enemiga;
//         una peana no es blanco si está derrotada, oculta, montada o sin colocar.
//  Geometría y línea de visión PROPIAS (nada de geometry.js): línea recta ininterrumpida desde CUALQUIER parte de la peana (32 puntos del perímetro + centro) al objeto; no atraviesa terreno
//  Obstruido de nivel superior al del observador (salvo que se solape con él, o el objeto esté sobre esa parte); Despejado nunca bloquea.
//  A) COMPLETITUD/EXACTITUD: en cada decisión de combate «estándar» (sin alcance prestado, sin efecto que restrinja blancos), el conjunto de ATAQUES ofrecidos por el motor es EXACTAMENTE
//     el conjunto esperado (`blancos-sobra-melee`, `blancos-falta-melee`, `blancos-sobra-distancia`, `blancos-falta-distancia`); sólo se admiten diferencias en el borde (±1 mm, variantes de muestreo) y las explicadas por una capacidad que lo declare (se cuentan).
//  B) ATAQUE ejecutado: el ataque elegido figura entre los esperados (`ataque-blanco-legal`).
//  C) MOVIMIENTO y trabado: un personaje trabado con una Unidad enemiga NO herida no tiene ofertas de Avanzar ni de Trepar (salvo capacidad que lo conceda) (`trabado-oferta-avanzar`, `trabado-oferta-trepar`),
//     y NO trabado con ella tiene que poder Avanzar en un MOVE básico (`libre-oferta-avanzar`).
//  D) ESTÁTICO: 4000 escenas aleatorias con terreno obstruido: el LOS y el trabado del motor (geometry.js) coinciden con los PROPIOS (`escena-los`, `escena-trabado`) salvo en el borde.
export const O23={n:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O23.V[k]=(O23.V[k]||0)+1;(O23.ex[k]=O23.ex[k]||[]).length<6&&O23.ex[k].push(String(m).slice(0,1100));};
const good=k=>{O23.ok[k]=(O23.ok[k]||0)+1;};const cv=k=>{O23.cov[k]=(O23.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
export const NO_VERIFICADO23=[
  'Longitudes físicas de las plantillas de alcance (1=25,4 mm, 2=76,2, 3=152,4, 4=203,2, 5=254): son piezas físicas del juego; el oráculo usa la misma tabla (no sale del texto de las reglas).',
  'Puntuaciones de ataque/defensa y alcance G de cada Postura: se toman de la Postura activa del motor (su exactitud frente a la carta la audita el oráculo 22).',
  'Blancos restringidos por capacidades/efectos (Interceder/shield_pm, no_ranged_*, ocultos, rol de blanco, alcance prestado `range_from_ally`, Fortified Position, ataques fijos de tácticas, reacciones): se EXIME el conjunto; sólo se comprueba que lo ofrecido no exceda lo geométricamente legal.',
  'Nivel de altura del terreno (z) y partes de terreno: se toman de g.terrain/g.chars (su coherencia la audita el oráculo 17).',
  'Línea de visión sobre terreno de forma no convexa en el borde exacto (±1 mm) y la regla «el objeto está sobre terreno» con varias partes superpuestas: se admite diferencia en el borde.',
  'Trabado/Alcance en modos KO y LE y en el operativo Jailbreak (jailGuard): el arnés sólo conecta el modo estándar.',
  'Que los efectos de capacidades que conceden Avanzar/Trepar trabado (engaged_advance, climb_engaged, Escalar, Reposicionar) se apliquen con su condición exacta: sólo se comprueba que existan en la Unidad o en una aliada.',
];
const RM={1:25.4,2:76.2,3:152.4,4:203.2,5:254};
const rmm=n=>RM[n]!==undefined?RM[n]:(n<=0?0:n*50.8);
const LVL=RM[2];
// ---------- geometría propia ----------
const cross=(ax,ay,bx,by,cx,cy)=>(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
const segSeg=(a,b,c,d)=>{const d1=cross(c.x,c.y,d.x,d.y,a.x,a.y),d2=cross(c.x,c.y,d.x,d.y,b.x,b.y),d3=cross(a.x,a.y,b.x,b.y,c.x,c.y),d4=cross(a.x,a.y,b.x,b.y,d.x,d.y);
  if(((d1>0&&d2<0)||(d1<0&&d2>0))&&((d3>0&&d4<0)||(d3<0&&d4>0)))return true;
  const on=(p,q,r)=>Math.min(p.x,q.x)-1e-9<=r.x&&r.x<=Math.max(p.x,q.x)+1e-9&&Math.min(p.y,q.y)-1e-9<=r.y&&r.y<=Math.max(p.y,q.y)+1e-9;
  if(Math.abs(d1)<1e-9&&on(c,d,a))return true;if(Math.abs(d2)<1e-9&&on(c,d,b))return true;if(Math.abs(d3)<1e-9&&on(a,b,c))return true;if(Math.abs(d4)<1e-9&&on(a,b,d))return true;return false;};
const P2=p=>({x:p.x!==undefined?p.x:p[0],y:p.y!==undefined?p.y:p[1]});
const polyPts=t=>(t.pts||[]).map(P2);
const rectPts=t=>[{x:t.x,y:t.y},{x:t.x+t.w,y:t.y},{x:t.x+t.w,y:t.y+t.h},{x:t.x,y:t.y+t.h}];
const inPoly=(p,pts)=>{let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)c=!c;}return c;};
const dSeg=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy;let t=L?((p.x-a.x)*dx+(p.y-a.y)*dy)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);};
const ptIn=(p,t)=>t.shape==='circle'?Math.hypot(p.x-t.x,p.y-t.y)<=t.r:t.shape==='poly'?inPoly(p,polyPts(t)):(p.x>=t.x&&p.x<=t.x+t.w&&p.y>=t.y&&p.y<=t.y+t.h);
const shapePts=t=>t.shape==='poly'?polyPts(t):rectPts(t);
const segHits=(a,b,t)=>{
  if(t.shape==='circle'){return dSeg({x:t.x,y:t.y},a,b)<=t.r;}
  if(ptIn(a,t)||ptIn(b,t))return true;
  const P=shapePts(t);for(let i=0;i<P.length;i++)if(segSeg(a,b,P[i],P[(i+1)%P.length]))return true;return false;};
// ¿la peana solapa la parte de terreno? (distancia del centro a la forma ≤ radio)
const baseOverlaps=(o,t)=>{
  if(t.shape==='circle')return Math.hypot(o.x-t.x,o.y-t.y)<=t.r+o.r;
  if(ptIn(o,t))return true;const P=shapePts(t);let m=1e9;for(let i=0;i<P.length;i++)m=Math.min(m,dSeg(o,P[i],P[(i+1)%P.length]));return m<=o.r;};
const perim=(o,n,k=1)=>{const out=[{x:o.x,y:o.y}];for(let i=0;i<n;i++){const a=2*Math.PI*i/n;out.push({x:o.x+k*o.r*Math.cos(a),y:o.y+k*o.r*Math.sin(a)});}return out;};
export const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r;
// línea de visión de a a b (spec 165)
export function los(a,b,terr,n=32,k=1){
  const az=a.z||0,bz=b.z||0;
  const bl=(terr||[]).filter(t=>t.obstructed&&(t.top||0)>az+LVL&&!baseOverlaps(a,t)&&!(bz>=(t.top||0)-LVL));
  if(!bl.length)return true;
  for(const p of perim(a,n,k))for(const q of perim(b,n,k))if(!bl.some(t=>segHits(p,q,t)))return true;
  return false;}
const sameLvl=(a,b,e=0)=>Math.abs((a.z||0)-(b.z||0))<=LVL+e;
// trabado (spec 118): enemigo a Alcance 2, mismo nivel, con LOS. Devuelve «sí»/«no»/«borde» según variantes
function engagedV(a,b,terr){
  const gp=gap(a,b);const rng=gp<=rmm(2)-0.5?1:gp<=rmm(2)+0.5?0:-1;       // 1 dentro, 0 borde, -1 fuera
  const dz=Math.abs((a.z||0)-(b.z||0));const lv=dz<=LVL-0.5?1:dz<=LVL+0.5?0:-1;
  if(rng<0||lv<0)return'no';
  const l1=los(a,b,terr,32,1),l2=los(a,b,terr,16,0.98),l3=los(a,b,terr,48,1.02);
  const lv3=l1&&l2&&l3?1:(!l1&&!l2&&!l3)?-1:0;
  if(lv3<0)return'no';
  return(rng===1&&lv===1&&lv3===1)?'si':'borde';}
export const engagedOracle=(a,b,terr)=>engagedV(a,b,terr);
export const rangedOK=(a,b,G,terr)=>{const gp=gap(a,b);const rng=gp<=rmm(G)-0.5?1:gp<=rmm(G)+0.5?0:-1;if(rng<0)return'no';
  const l1=los(a,b,terr,32,1),l2=los(a,b,terr,16,0.98),l3=los(a,b,terr,48,1.02);const l=l1&&l2&&l3?1:(!l1&&!l2&&!l3)?-1:0;if(l<0)return'no';return(rng===1&&l===1)?'si':'borde';};
// ---------- instalación ----------
const stdOnly=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission&&!(g.op&&g.op.id==='jailbreak');
const RESTR=/shield|no_ranged|submerge|hidden|range_from|untarget|cannot_be_target|protect/i;
let PROC=null;
export function installO23(){
  const prs=globalThis.__O4STEP;
  const proc=(g,la,a)=>{try{
    if(!stdOnly(g))return;
    O23.n++;
    const pd=g.pending;if(!pd||pd.type!=='ACTIVATION'||pd.ploy)return;
    const s=pd.sub;const p=pd.player;
    const terr=g.terrain||[];
    const chars=Object.values(g.chars||{});
    const alive=c=>c&&!c.defeated&&c.placed!==false&&!c.mounted&&!c.hidden&&c.x!=null;
    const unitOf=c=>g.players[c.owner].units[c.unit];
    // ---- A/B) selección de blancos en un combate estándar
    if(s&&s.action==='COMBAT'&&(la||[]).length&&(la||[]).every(x=>x&&['ATTACK','SKIP_CHAR','COMBAT_BOOST','RANGE_FROM'].includes(x.type))&&s.queue&&s.queue.length&&!s.scope&&!s.targetRole&&!s.contestingOnly&&!s.rangeFrom&&s.fixedAtk==null&&!s.tactic&&!s.reaction&&s.atkUnit===undefined){
      const ch=g.chars[s.queue[0]];const AU=ch&&unitOf(ch);
      if(ch&&AU&&!AU.defeated&&AU.stance&&!ch.mounted&&!ch.hidden&&ch.x!=null){
        const off=(la||[]).filter(x=>x&&x.type==='ATTACK'&&!x.fort);
        const offM=new Set(off.filter(x=>x.kind==='melee').map(x=>x.target)),offR=new Set(off.filter(x=>x.kind==='ranged').map(x=>x.target));
        const st=AU.stance;const hasM=!!st.melee,G=st.ranged&&st.ranged.range;
        const enemies=chars.filter(o=>o.owner!==ch.owner&&alive(o));
        // ¿trabado con una Unidad enemiga NO herida? (variante sí/borde)
        let engSure=false,engMaybe=false;
        for(const o of chars.filter(o=>o.owner!==ch.owner&&alive(o)&&!unitOf(o).wounded)){const e=engagedV(ch,o,terr);if(e==='si')engSure=true;else if(e==='borde')engMaybe=true;}
        // capacidades restrictivas en el bando defensor o en el atacante
        const restrDef=o=>Object.values(g.players[o.owner].units).some(U=>!U.defeated&&(U.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&RESTR.test(JSON.stringify(ab.impl).slice(0,400))));
        const restrAtk=Object.values(g.players[ch.owner].units).some(U=>!U.defeated&&(U.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&/range_from|jail|redeploy/i.test(JSON.stringify(ab.impl).slice(0,300))));
        for(const o of enemies){
          // cuerpo a cuerpo
          if(!s.rangedOnly&&hasM){const e=engagedV(ch,o,terr);
            if(e==='si'){if(!offM.has(o.id)){if(restrDef(o)){cv('blancos-restringido-falta-melee');}else bad('blancos-falta-melee',`${ch.id}→${o.id}: trabado (gap ${gap(ch,o).toFixed(1)}, dz ${((ch.z||0)-(o.z||0)).toFixed(1)}) y el motor no ofrece ataque cuerpo a cuerpo`);}else good('blancos-falta-melee');}
            else if(e==='no'){if(offM.has(o.id))bad('blancos-sobra-melee',`${ch.id}→${o.id}: NO trabado (gap ${gap(ch,o).toFixed(1)}, dz ${((ch.z||0)-(o.z||0)).toFixed(1)}) y el motor ofrece cuerpo a cuerpo`);else good('blancos-sobra-melee');}
            else cv('blancos-borde-melee');}
          else if(offM.has(o.id)&&(s.rangedOnly||!hasM))bad('blancos-sobra-melee',`${ch.id}→${o.id}: ofrece cuerpo a cuerpo sin ataque de ese tipo (rangedOnly=${!!s.rangedOnly} melee=${hasM})`);
          // a distancia
          if(!s.meleeOnly&&G){
            if(engSure){if(offR.has(o.id))bad('blancos-sobra-distancia',`${ch.id}→${o.id}: ofrece ataque a distancia estando trabado con una Unidad enemiga no herida`);else good('blancos-sobra-distancia');}
            else if(!engMaybe){const r=rangedOK(ch,o,G,terr);
              if(r==='si'){if(!offR.has(o.id)){if(restrDef(o)||restrAtk)cv('blancos-restringido-falta-distancia');else bad('blancos-falta-distancia',`LA=${JSON.stringify((la||[]).map(x=>x.type+':'+(x.kind||'')+':'+(x.target||''))).slice(0,200)} sub=${JSON.stringify({a:s.attacked,mo:s.meleeOnly,ro:s.rangedOnly,r:s.reaction})} W=${unitOf(g.chars[o.id]).wounded} eLOS=${globalThis.__GEO23&&globalThis.__GEO23.hasLOS(ch,o,terr)} eRange=${globalThis.__GEO23&&globalThis.__GEO23.inRange(ch,o,G)} ch=${JSON.stringify({x:ch.x,y:ch.y,z:ch.z,r:ch.r})} o=${JSON.stringify({x:o.x,y:o.y,z:o.z,r:o.r})} terr=${JSON.stringify(terr).slice(0,600)} ${ch.id}→${o.id}: en alcance G${G} (gap ${gap(ch,o).toFixed(1)}) con LOS y no se ofrece ataque a distancia`);}else good('blancos-falta-distancia');}
              else if(r==='no'){if(offR.has(o.id))bad('blancos-sobra-distancia',`${ch.id}→${o.id}: fuera de alcance G${G} o sin LOS (gap ${gap(ch,o).toFixed(1)}) y el motor ofrece ataque a distancia`);else good('blancos-sobra-distancia');}
              else cv('blancos-borde-distancia');}
            else cv('blancos-trabado-borde');}
          else if(offR.has(o.id)&&(s.meleeOnly||!G))bad('blancos-sobra-distancia',`${ch.id}→${o.id}: ofrece ataque a distancia sin ese ataque (meleeOnly=${!!s.meleeOnly} G=${G})`);
        }
        // blancos ofrecidos que no son enemigos vivos
        for(const x of off){const o=g.chars[x.target];if(!o||o.owner===ch.owner||!alive(o))bad('blancos-no-enemigo',`${ch.id}→${x.target}: blanco no válido (aliado, derrotado, oculto o montado)`);else good('blancos-no-enemigo');}
        cv('blancos-decision');
        // B) ataque elegido
        if(a&&a.type==='ATTACK'&&!a.fort){const legal=a.kind==='melee'?engagedV(ch,g.chars[a.target],terr)!=='no':(!engSure&&rangedOK(ch,g.chars[a.target],G||0,terr)!=='no');chk(legal,'ataque-blanco-legal',`${ch.id}→${a.target} ${a.kind}: ataque elegido no legal`);}
      }}
    // ---- C) movimiento y trabado
    if(s&&s.action==='MOVE'&&s.queue&&s.queue.length&&!s.ability){
      const ch=g.chars[s.queue[0]];
      if(ch&&alive(ch)&&!s.kinds){
        const U=unitOf(ch);
        const mv=(la||[]).filter(x=>x&&x.type==='MOVE_CHAR');
        if(mv.length){
          let eng='no';for(const o of chars.filter(o=>o.owner!==ch.owner&&alive(o)&&!unitOf(o).wounded)){const e=engagedV(ch,o,terr);if(e==='si'){eng='si';break;}if(e==='borde')eng='borde';}
          const grants=Object.values(g.players[ch.owner].units).some(V=>!V.defeated&&(V.abilityImpl||[]).some(ab=>ab.status==='auto'&&ab.impl&&/engaged_advance|climb_engaged|aura_climb|redeploy|dash_to_advance|dash_adv|jump_instead|Scale/i.test(JSON.stringify(ab.impl).slice(0,500))))||/Scale|Escal/.test(JSON.stringify(U.keywords||[])+JSON.stringify(U.tempKw||[]));
          const kinds=new Set(mv.map(x=>x.kind));
          if(eng==='si'&&!grants){chk(!kinds.has('advance'),'trabado-oferta-avanzar',`${ch.id}: trabado con Unidad enemiga no herida y se ofrece AVANZAR`);chk(!kinds.has('climb'),'trabado-oferta-trepar',`${ch.id}: trabado con Unidad enemiga no herida y se ofrece TREPAR`);}
          else if(eng==='no'){const adv=mv.some(x=>x.kind==='advance');chk(adv||U.status&&U.status.PIN||mv.length===0,'libre-oferta-avanzar',`${ch.id}: no trabado y no se ofrece AVANZAR (${[...kinds]})`);}
        }}}
  }catch(e){bad('oraculo23-excepcion',String(e&&e.stack||e).slice(0,400));}};
  PROC=proc;globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);proc(g,la,a);};
}
// ---------- estático: LOS y trabado del motor vs propios en escenas aleatorias ----------
export async function staticAudit23(){
  try{
    const GEO=await import('../ui/engine/geometry.js');globalThis.__GEO23=GEO;
    let seed=987654;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    const mkT=()=>{const T=[];const n=1+Math.floor(rnd()*4);for(let i=0;i<n;i++){const k=Math.floor(rnd()*3);const x=100+rnd()*600,y=100+rnd()*600;const top=[0,50,100,152.4][Math.floor(rnd()*4)]+(rnd()<.5?0:76.2);
      const obs=rnd()<.7;if(k===0)T.push({shape:'rect',x,y,w:20+rnd()*120,h:20+rnd()*120,top,obstructed:obs,impassable:obs});
      else if(k===1)T.push({shape:'circle',x,y,r:15+rnd()*60,top,obstructed:obs,impassable:obs});
      else{const w=30+rnd()*100,h=30+rnd()*100;T.push({shape:'poly',pts:[{x,y},{x:x+w,y:y+h*0.3},{x:x+w*0.6,y:y+h},{x:x-w*0.2,y:y+h*0.7}],top,obstructed:obs,impassable:obs});}}return T;};
    let nl=0,okl=0,nt=0,okt=0,bord=0;
    for(let i=0;i<4000;i++){const T=mkT();const a={id:'A',x:50+rnd()*800,y:50+rnd()*800,z:rnd()<.8?0:76.2*(1+Math.floor(rnd()*2)),r:20},b={id:'B',x:0,y:0,z:rnd()<.8?0:76.2*(1+Math.floor(rnd()*2)),r:20};
      const ang=rnd()*6.283,d=40+rnd()*260;b.x=Math.max(25,Math.min(875,a.x+d*Math.cos(ang)));b.y=Math.max(25,Math.min(875,a.y+d*Math.sin(ang)));
      const me=GEO.hasLOS(a,b,T);const l1=los(a,b,T,32,1),l2=los(a,b,T,16,0.98),l3=los(a,b,T,48,1.02);nl++;
      if(l1===l2&&l2===l3){okl++;chk(me===l1,'escena-los',`LOS motor=${me} propio=${l1} a(${a.x.toFixed(0)},${a.y.toFixed(0)},z${a.z}) b(${b.x.toFixed(0)},${b.y.toFixed(0)},z${b.z}) T=${JSON.stringify(T).slice(0,300)}`);}else bord++;
      const eg=GEO.engagedWith(a,b,T),ov=engagedV(a,b,T);nt++;
      if(ov!=='borde'){okt++;chk(eg===(ov==='si'),'escena-trabado',`trabado motor=${eg} propio=${ov} gap ${gap(a,b).toFixed(1)} dz ${(a.z-b.z)} `);}}
    chk(okl>2500,'escena-cobertura-los',`sólo ${okl} escenas LOS sin borde (${bord} de borde)`);chk(okt>2500,'escena-cobertura-trabado',`sólo ${okt} escenas de trabado sin borde`);

    // ---- escenarios con el MOTOR REAL: decisión de combate en escenas aleatorias (terreno obstruido, niveles, alcances); el oráculo juzga la lista de ataques ofrecida
    {const {newGame,startGame}=await import('../ui/engine/game.js');const AC=await import('../ui/engine/actions.js');const fs=await import('fs');
      const D=JSON.parse(fs.readFileSync(new URL('../ui/data/game_data.json',import.meta.url),'utf8'));
      const ok1=n=>{const d=D[n];const s=d&&d.stances&&d.stanceData[d.stances[0]];return s&&(s.melee||s.ranged)&&(d.chars||1)===1&&!(d.abilityImpl||[]).some(a=>RESTR.test(JSON.stringify(a.impl||{}))||/range_from|engaged_advance|climb_engaged/.test(JSON.stringify(a.impl||{})));};
      const names=Object.keys(D).filter(ok1);
      const mk=n=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:[]};};
      let seed2=24680;const rnd=()=>{seed2=(seed2*1664525+1013904223)>>>0;return seed2/4294967296;};
      const mkT=()=>{const T=[];const n=Math.floor(rnd()*4);for(let i=0;i<n;i++){const x=100+rnd()*600,y=100+rnd()*600;const top=[0,50,100,152.4,228.6][Math.floor(rnd()*5)];const obs=rnd()<.7;
        if(rnd()<.5)T.push({shape:'rect',x,y,w:20+rnd()*120,h:20+rnd()*120,top,obstructed:obs,impassable:obs});else T.push({shape:'circle',x,y,r:15+rnd()*60,top,obstructed:obs,impassable:obs});}return T;};
      const nsc=1500;let hechos=0;
      for(let i=0;i<nsc;i++){const A=names[Math.floor(rnd()*names.length)];let B=names[Math.floor(rnd()*names.length)];if(B===A)B=names[(names.indexOf(A)+1)%names.length];
        const g=startGame(newGame({mode:'standard',seed:7+i,players:[{units:[mk(A),mk(B)],force:4},{units:[mk(B),mk(A)],force:4}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']],terrain:[]}));
        const cs=Object.values(g.chars);for(const c of cs){c.placed=true;c.defeated=false;c.hidden=false;c.mounted=false;}
        const att=cs.find(c=>c.owner===0),def=cs.find(c=>c.owner===1);const ally=cs.filter(c=>c!==att&&c!==def);
        att.x=100+rnd()*700;att.y=100+rnd()*700;att.z=rnd()<.75?0:76.2*(1+Math.floor(rnd()*2));
        const ang=rnd()*6.283,d=30+rnd()*(rnd()<.5?110:330);def.x=Math.max(30,Math.min(870,att.x+d*Math.cos(ang)));def.y=Math.max(30,Math.min(870,att.y+d*Math.sin(ang)));def.z=rnd()<.75?att.z:(rnd()<.5?0:152.4);
        ally[0].x=850;ally[0].y=850;ally[0].z=0;ally[1].x=40;ally[1].y=850;ally[1].z=0;
        g.terrain=mkT();
        if(rnd()<.5){const mx=(att.x+def.x)/2,my=(att.y+def.y)/2,top=[100,152.4,228.6][Math.floor(rnd()*3)];const w=Math.min(60,Math.max(8,d*0.15));
          g.terrain.push(rnd()<.5?{shape:'rect',x:mx-8,y:my-70,w:16,h:140,top,obstructed:true,impassable:true}:{shape:'circle',x:mx,y:my,r:w,top,obstructed:true,impassable:true});}
        g.mission=g.mission||{id:'scene'};
        g.phase='activation';g.current=att.unit;g.active=0;g.activationEnded=false;
        const wd=rnd()<.25;if(wd){const UD=g.players[1].units[def.unit];UD.wounded=true;UD.damage=UD.stamina;}
        g.pending={type:'ACTIVATION',player:0,unit:att.unit,actionsUsed:[],sub:{action:'COMBAT',queue:[att.id],...(rnd()<.2?{meleeOnly:true}:{}),...(rnd()<.2?{rangedOnly:true}:{})}};
        if(g.pending.sub.meleeOnly&&g.pending.sub.rangedOnly)delete g.pending.sub.rangedOnly;
        let la;try{la=AC.legalActionsAct(g);}catch(e){continue;}
        hechos++;const before=JSON.stringify(O23.V);cv('escena-motor-decision');
        // el hook comparte lógica: se juzga con PROC y se cuentan las violaciones propias de escena
        const v0=Object.keys(O23.V).reduce((s,k)=>s+O23.V[k],0);PROC&&PROC(g,la,null);const v1=Object.keys(O23.V).reduce((s,k)=>s+O23.V[k],0);
        if(v1>v0)(O23.ex['escena-motor']=O23.ex['escena-motor']||[]).length<3&&O23.ex['escena-motor'].push(`escena ${i}: ${A} vs ${B} terr=${JSON.stringify(g.terrain).slice(0,200)} att(${att.x|0},${att.y|0},z${att.z}) def(${def.x|0},${def.y|0},z${def.z}) ofrecidos=${JSON.stringify(la.filter(x=>x.type==='ATTACK').map(x=>x.kind)).slice(0,60)}`);}
      chk(hechos>400,'escena-motor-cobertura',`sólo ${hechos} escenas con decisión de combate`);}
    // autocomprobación del propio oráculo con valores a mano
    const W=[{shape:'rect',x:200,y:100,w:20,h:300,top:152.4,obstructed:true,impassable:true}];
    chk(!los({x:100,y:200,z:0,r:20},{x:300,y:200,z:0,r:20},W),'oraculo-muro-bloquea','el oráculo no bloquea la línea a través de un muro alto');
    chk(los({x:100,y:200,z:152.4,r:20},{x:300,y:200,z:0,r:20},W),'oraculo-nivel-alto-ve','el oráculo bloquea a un observador de igual nivel que el muro');
    chk(los({x:100,y:200,z:0,r:20},{x:300,y:200,z:0,r:20},[{...W[0],obstructed:false}]),'oraculo-despejado','el oráculo bloquea con terreno despejado');
    chk(engagedV({x:100,y:100,z:0,r:20},{x:150,y:100,z:0,r:20},[])==='si','oraculo-trabado-cerca','el oráculo no ve trabadas peanas a 10 mm');
    chk(engagedV({x:100,y:100,z:0,r:20},{x:300,y:100,z:0,r:20},[])==='no','oraculo-trabado-lejos','el oráculo traba peanas a 160 mm');
    chk(engagedV({x:100,y:100,z:0,r:20},{x:150,y:100,z:200,r:20},[])==='no','oraculo-trabado-nivel','el oráculo traba peanas de distinto nivel');
  }catch(e){bad('oraculo23-excepcion-estatico',String(e&&e.stack||e).slice(0,400));}
}
