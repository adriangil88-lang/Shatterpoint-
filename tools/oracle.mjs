// ORÁCULO INDEPENDIENTE: reimplementa desde el TEXTO del libro (no importa nada del motor) las fórmulas de un ataque y
// las compara con lo que el motor resolvió en cada ataque de las partidas de autoaprendizaje.
//  p.32-33 paso 7 (709-712): se retira 1 impacto (A) por cada bloqueo (E); éxitos = críticos (B) + impactos restantes (A).
//  p.31 (713-714, §19): el atacante elige tantas Opciones como éxitos, empezando por una Opción naranja (inicio) del extremo
//  izquierdo; luego encima, debajo o a la derecha; nunca a la izquierda ni repite una Opción.
//  Aristas explícitas del árbol (si el dato las trae) mandan sobre la regla geométrica.
export const ORC={ataques:0,V:{},ok:{},ex:{}};
const bad=(k,m)=>{ORC.V[k]=(ORC.V[k]||0)+1;(ORC.ex[k]=ORC.ex[k]||[]).length<4&&ORC.ex[k].push(m);};
const good=k=>{ORC.ok[k]=(ORC.ok[k]||0)+1;};
const adj=(tree,a,b)=>{ // ¿b es alcanzable desde a?
  if(tree.edges&&tree.edges.length)return tree.edges.some(e=>e[0]===a&&e[1]===b);
  const [c1,r1]=tree.nodes[a],[c2,r2]=tree.nodes[b];
  return (c2===c1&&Math.abs(r2-r1)===1)||(c2===c1+1&&Math.abs(r2-r1)<=1);};
export function install(label=''){
  globalThis.__ORACLE=(g,res,ctx)=>{ORC.ataques++;
    const strikes=res.atk.filter(f=>f==='HIT').length,crits=res.atk.filter(f=>f==='CRIT').length,blocks=res.def.filter(f=>f==='BLOCK').length;
    const succ=crits+Math.max(0,strikes-blocks);
    if(res.successes!==succ)bad('paso7-exitos',`${label} motor ${res.successes} oráculo ${succ} (A${strikes} B${crits} E${blocks})`);else good('paso7-exitos');
    if(res.blocks!==blocks)bad('paso7-bloqueos',`motor ${res.blocks} oráculo ${blocks}`);else good('paso7-bloqueos');
    const T=ctx.tree,ch=res.chosen||[];
    if(ch.length>succ)bad('arbol-max',`${ch.length} opciones > ${succ} éxitos`);else good('arbol-max');
    if(!ctx.defender.armored&&T&&T.nodes&&ch.length){
      if(!(T.start||[]).includes(ch[0]))bad('arbol-inicio',`primera opción ${ch[0]} no es de inicio`);else good('arbol-inicio');
      let okp=true;for(let i=1;i<ch.length;i++){if(!T.nodes[ch[i]]||!T.nodes[ch[i-1]]||!adj(T,ch[i-1],ch[i])){okp=false;bad('arbol-adyacencia',`${ch[i-1]}→${ch[i]} unidad ${ctx.attacker.unit} elegidas ${JSON.stringify(ch)} nodos ${JSON.stringify(T.nodes).slice(0,400)} edges ${JSON.stringify(T.edges||null).slice(0,300)} inicio ${JSON.stringify(T.start)}`);break;}}
      if(okp)good('arbol-adyacencia');
      if(new Set(ch).size!==ch.length)bad('arbol-repite','opción repetida');else good('arbol-repite');}
    if(succ===0&&ch.length)bad('arbol-sin-exito','opciones elegidas sin éxitos');
    if(!(res.dmg>=0))bad('dano-negativo','dmg '+res.dmg);};}
export const uninstall=()=>{delete globalThis.__ORACLE;};

// ---- ORÁCULO DE MOVIMIENTO (p.24, reglas 500-509, 516-524). Constantes = medidas impresas de las herramientas (Advance 6", Dash 3⅓");
// son el único supuesto compartido con el motor; el resto se deduce del texto.
export const MOV={n:0,V:{},ok:{},ex:{}};
const TOOL={advance:150,dash:84.1},TOLZ=76.2;
const mbad=(k,m)=>{MOV.V[k]=(MOV.V[k]||0)+1;(MOV.ex[k]=MOV.ex[k]||[]).length<4&&MOV.ex[k].push(m);};
const mgood=k=>{MOV.ok[k]=(MOV.ok[k]||0)+1;};
export const snapPos=g=>{const m=new Map();for(const c of Object.values(g.chars))if(c.x!=null)m.set(c.id,{x:c.x,y:c.y,z:c.z||0,r:c.r,owner:c.owner});return m;};
// kind del libro: 'advance'(X) usa Advance; 'run'(H dash), 'climb'(U), 'jump'(T) usan Dash (jump con jumpAdv usa Advance)
export function checkMove(g,act,before,label=''){
  if(!act||!/^(MOVE_CHAR|PERSONAL_MOVE)$/.test(act.type)||!before)return;
  for(const c of Object.values(g.chars)){const b=before.get(c.id);if(!b||c.x==null)continue;
    const d=Math.hypot(c.x-b.x,c.y-b.y);if(d<1e-6&&Math.abs((c.z||0)-b.z)<1e-6)continue;MOV.n++;
    const k=act.kind;const tool=(k==='advance'||(k==='jump'&&c.jumpAdv))?TOOL.advance:TOOL.dash;
    if(d>tool+2*b.r+1e-6)mbad('mov-distancia',`${label} ${c.id} ${k}: ${d.toFixed(1)}mm > ${(tool+2*b.r).toFixed(1)}`);else mgood('mov-distancia');
    if((k==='advance'||k==='run')&&(c.z||0)>b.z+TOLZ+1e-6)mbad('mov-elevacion',`${label} ${c.id} ${k}: z ${b.z}→${c.z} (debe terminar al mismo nivel o más bajo, 501/507)`);else if(k==='advance'||k==='run')mgood('mov-elevacion');
    if(c.x-c.r<-1||c.y-c.r<-1||c.x+c.r>901||c.y+c.r>901)mbad('mov-campo',`${label} ${c.id} en (${c.x|0},${c.y|0})`);else mgood('mov-campo');
    if(act.char&&act.char!==c.id&&!(g.chars[act.char]&&g.chars[act.char].unit===c.unit))mbad('mov-actor','se movió '+c.id+' en acción de '+act.char);}}

// ---- ORÁCULO DE CONTROL DE OBJETIVOS (reglas 339-347, 351, 767 + habilidades por su TEXTO + misión Extract the Agent).
// Todo se deduce de textos: reglas del libro, texto impreso de cada habilidad (regex sobre ab.text, no sobre ab.impl) y la regla del Agente.
export const CTL={n:0,V:{},ok:{},ex:{},cov:{}};
const cbad=(k,m)=>{CTL.V[k]=(CTL.V[k]||0)+1;(CTL.ex[k]=CTL.ex[k]||[]).length<5&&CTL.ex[k].push(m);};
const cgood=k=>{CTL.ok[k]=(CTL.ok[k]||0)+1;};
const cov=k=>{CTL.cov[k]=(CTL.cov[k]||0)+1;};
const G2=76.2,gapOf=(c,o)=>Math.max(0,Math.hypot(c.x-o.x,c.y-o.y)-(c.r||0)-(o.r||0));
const T=ab=>String(ab.text||'');
const abilities=U=>(U.abilityImpl||[]).filter(a=>a.status==='auto'||a.status===undefined);
const RX={
  woundedNear:/contest Active objectives, even while wounded|disputan objetivos Activos aunque estén Heridos/i,                 // Down But Not Out (while another allied char within G2)
  padme:/allied Galactic Republic Supporting characters can contest the same Active objective, even while they are Wounded/i,
  keep:/cannot remove( or replace)? your Control token from an objective that one or more characters in this Unit are contesting/i,
  tie:/if there is a tie(?: and if this Unit's Active Stance is ([^,]+?))?, this Unit's controlling player takes control|si hay empate, el jugador que controla esta Unidad toma el control()/i};
const alive=c=>!c.defeated&&!c.mounted&&c.placed!==false&&c.x!=null;
export function snapshot(g){const chars=Object.values(g.chars).filter(alive);const uOf=c=>g.players[c.owner].units[c.unit];
  const stanceName=U=>String((U.stance&&U.stance.stance)||'').toLowerCase();
  const contest=new Map();
  for(const o of g.objectives||[]){const sets=[[],[]];
    const base=c=>gapOf(c,o)<=G2+1e-9||(c.contestObj||[]).includes(o.id);
    for(const c of chars){const U=uOf(c);if(U.defeated)continue;
      if(U.wounded){ // 767: Unidad Herida no disputa… salvo texto de habilidad
        const dbno=abilities(U).some(a=>RX.woundedNear.test(T(a)))&&chars.some(a=>a.owner===c.owner&&a.id!==c.id&&gapOf(a,c)<=G2+1e-9);
        if(!dbno)continue;cov('herida-disputa-DownButNotOut');}
      if(base(c))sets[c.owner].push(c);}
    // Padmé (texto): sin Herir ella, con un personaje suyo disputando y Postura Faith in Diplomacy, los Supporting aliados Galactic Republic Heridos también disputan
    for(const ow of [0,1])for(const P of Object.values(g.players[ow].units)){if(P.defeated||P.wounded)continue;
      const ab=abilities(P).find(a=>RX.padme.test(T(a)));if(!ab)continue;if(stanceName(P)!=='faith in diplomacy')continue;
      if(!sets[ow].some(c=>c.unit===P.id))continue;
      for(const c of chars){if(c.owner!==ow||sets[ow].includes(c))continue;const U=uOf(c);
        if(!U.wounded||U.defeated||U.role!=='Supporting'||!(U.tags||[]).includes('Galactic Republic'))continue;
        if(gapOf(c,o)<=G2+1e-9){sets[ow].push(c);cov('herida-disputa-Padme');}}}
    contest.set(o.id,sets);}
  return contest;}
export function installCtl(label=''){
  globalThis.__ORCTL={
    pre:g=>({ctl:new Map((g.objectives||[]).map(o=>[o.id,o.control])),cont:snapshot(g),eng:globalThis.__ENG_CONT?new Map((g.objectives||[]).map(o=>{const r=globalThis.__ENG_CONT(g,o);return[o.id,[r[0].map(c=>c.id),r[1].map(c=>c.id)]];})):null}),
    post:(g,pre)=>{const uOf=c=>g.players[c.owner].units[c.unit];
      for(const o of g.objectives||[]){if(!o.active)continue;const cs=pre.cont.get(o.id),was=pre.ctl.get(o.id)??null;let exp;let why='';
        if(o.noControl){exp=null;why='noControl';}
        else if(o.lockTurn===g.turn){exp=was;why='bloqueo';}
        else if(was!==null&&cs[was].some(c=>{const U=uOf(c);return!U.wounded&&abilities(U).some(a=>RX.keep.test(T(a)));})){exp=was;why='keep_control';}
        else{const lv=p=>cs[p].filter(c=>Math.abs((c.z||0)-(o.z||0))<=G2+1e-9).length;let a=lv(0),b=lv(1);if(a===0&&b===0){a=cs[0].length;b=cs[1].length;}
          const tb=q=>cs[q].some(c=>{const U=uOf(c);return abilities(U).some(ab=>{const m=T(ab).match(RX.tie);if(!m)return false;return!m[1]||String((U.stance&&U.stance.stance)||'').toLowerCase()===m[1].trim().toLowerCase();});});
          if(a===b&&a>0){const t0=tb(0),t1=tb(1);if(t0&&!t1){a++;why='tie_control';}else if(t1&&!t0){b++;why='tie_control';}}
          if(a===b)exp=o.kind==='agent'?null:was; // empate: Agente retira fichas (regla de misión); resto sin cambio (343/345)
          else exp=a>b?0:1;
          if(!why)why=o.kind==='agent'?'agente':'base';}
        CTL.n++;cov(why);
        const got=o.control??null;if(got!==exp)cbad('control-objetivo',`${label} obj ${o.id} (${why}): motor ${got} oráculo ${exp} (antes ${was}) motor disputa ${JSON.stringify(pre.eng&&pre.eng.get(o.id))} oráculo ${JSON.stringify(cs.map(x=>x.map(c=>c.id)))} z${o.z} tie-impl: ${JSON.stringify(cs.flat().map(c=>uOf(c)).flatMap(U=>(U.abilityImpl||[]).filter(a=>/tie_control|keep_control/.test(JSON.stringify(a.impl))).map(a=>[U.name,a.name,a.status,String(a.text||'').slice(0,60),JSON.stringify(a.impl).slice(0,80)])))} fantasmas cerca: `+Object.values(g.chars).filter(c=>c.x!=null&&(c.defeated||c.mounted||c.placed===false||c.virtual)&&gapOf(c,o)<=G2+1e-9).map(c=>`${c.id} def${!!c.defeated} mnt${!!c.mounted} pl${c.placed} virt${!!c.virtual} unitDef${!!uOf(c).defeated}`).join(','));else cgood('control-objetivo');}}};}

// ---- ORÁCULO DE LÍNEA DE VISIÓN Y ENZARZADO (reglas 614-617, 502, 505, 550, 558, 610, 612, 813-832, 829-832). Geometría propia (polígonos + recorte de Cyrus–Beck,
// muestreo denso de ambas peanas), sin importar nada del motor.
export const LOSO={n:0,V:{},ok:{},ex:{},eng:{}};
const lbad=(k,m)=>{LOSO.V[k]=(LOSO.V[k]||0)+1;(LOSO.ex[k]=LOSO.ex[k]||[]).length<6&&LOSO.ex[k].push(m);};
const lgood=k=>{LOSO.ok[k]=(LOSO.ok[k]||0)+1;};
const polyOf=t=>t.shape==='poly'?t.pts:t.shape==='circle'?Array.from({length:48},(_,i)=>({x:t.x+t.r*Math.cos(i*Math.PI/24),y:t.y+t.r*Math.sin(i*Math.PI/24)})):[{x:t.x,y:t.y},{x:t.x+t.w,y:t.y},{x:t.x+t.w,y:t.y+t.h},{x:t.x,y:t.y+t.h}];
const area2=P=>P.reduce((s,a,i)=>{const b=P[(i+1)%P.length];return s+(a.x*b.y-b.x*a.y);},0);
// ¿el segmento p→q toca el polígono convexo P? (Cyrus–Beck)
function segPoly(p,q,P){const ccw=area2(P)>0;let t0=0,t1=1;const dx=q.x-p.x,dy=q.y-p.y;
  for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];let nx=(b.y-a.y),ny=-(b.x-a.x);if(!ccw){nx=-nx;ny=-ny;}// normal hacia fuera
    const num=nx*(a.x-p.x)+ny*(a.y-p.y),den=nx*dx+ny*dy;
    if(Math.abs(den)<1e-12){if(num<0)return false;}else{const r=num/den;if(den<0){if(r>t0)t0=r;}else{if(r<t1)t1=r;}if(t0>t1)return false;}}
  return true;}
const dSeg=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;let u=l?((p.x-a.x)*dx+(p.y-a.y)*dy)/l:0;u=Math.max(0,Math.min(1,u));return Math.hypot(p.x-a.x-u*dx,p.y-a.y-u*dy);};
const inPoly=(p,P)=>{const ccw=area2(P)>0;return P.every((a,i)=>{const b=P[(i+1)%P.length];const c=(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);return ccw?c>=0:c<=0;});};
const overlapsBase=(o,P)=>inPoly(o,P)||P.some((a,i)=>dSeg(o,a,P[(i+1)%P.length])<=o.r+1e-9);
const samples=o=>{const pts=[{x:o.x,y:o.y}];for(const f of [1,0.5])for(let i=0;i<(f===1?24:8);i++)pts.push({x:o.x+f*o.r*Math.cos(i*2*Math.PI/(f===1?24:8)),y:o.y+f*o.r*Math.sin(i*2*Math.PI/(f===1?24:8))});return pts;};
const G2L=76.2;
export function oracleLOS(a,b,terrain){ // 829-832
  const blockers=(terrain||[]).filter(t=>t.obstructed).filter(t=>{
    if(t.top<=(a.z||0)+G2L+1e-9)return false;             // 830: bloques de igual o menor Elevación que el personaje no bloquean
    if(t.top<=(b.z||0)+G2L+1e-9&&(b.z||0)>0)return false; // 832: objeto sobre una parte: atraviesa todas las de su Elevación o menor
    return !overlapsBase(a,polyOf(t));});                 // 830: bloqueos que la peana solapa no bloquean
  const P=blockers.map(polyOf);if(!P.length)return true;
  for(const p of samples(a))for(const q of samples(b))if(!P.some(poly=>segPoly(p,q,poly)))return true;
  return false;}
export const oracleEngaged=(a,b,terrain)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r)<=G2L+1e-9&&Math.abs((a.z||0)-(b.z||0))<=G2L+1e-9&&oracleLOS(a,b,terrain);
export const snapFull=g=>{const o={ch:new Map(),w:new Map(),terrain:g.terrain||[],ghost:[]};
  for(const c of Object.values(g.chars)){if(c.x!=null&&(c.defeated||c.mounted||c.placed===false||c.virtual))o.ghost.push({id:c.id,x:c.x,y:c.y,z:c.z||0,r:c.r,owner:c.owner,unit:c.unit,def:!!c.defeated,mnt:!!c.mounted,pl:c.placed,virt:!!c.virtual});if(c.x==null||c.defeated||c.mounted||c.placed===false||c.virtual)continue;o.ch.set(c.id,{fo:!!c.focus,id:c.id,x:c.x,y:c.y,z:c.z||0,r:c.r,owner:c.owner,unit:c.unit,hidden:!!c.hidden,engEng:globalThis.__ENG_ISENG?globalThis.__ENG_ISENG(g,c):null});}
  o.tok=(g.pending&&g.pending.sub&&g.pending.sub.request&&g.pending.sub.request.token)||null;o.uinfo=new Map();o.le=!!(g.le&&g.le.effects&&g.le.effects.redeployAbility);
  for(const [pi,P] of g.players.entries())for(const U of Object.values(P.units)){o.w.set(pi+':'+U.id,!!U.wounded||!!U.defeated);o.uinfo.set(pi+':'+U.id,{tx:(U.abilityImpl||[]).filter(a=>a.status==='auto'||a.status===undefined).map(a=>String(a.text||'')),stance:String((U.stance&&U.stance.stance)||'').toLowerCase(),tags:U.tags||[],def:!!U.defeated,wd:!!U.wounded,cov:U.cover||0});}
  return o;};
export function checkEngaged(g,act,snap,label=''){
  if(!act||(act.type!=='MOVE_CHAR'&&act.type!=='PERSONAL_MOVE')||!snap)return;
  const personal=act.type==='PERSONAL_MOVE';if(personal&&!['ADVANCE','DASH','CLIMB'].includes(snap.tok))return; // REPOSITION/JUMP y demás efectos: sin restricción de Trabado (674, p.24)
  if(personal)act={...act,kind:snap.tok==='CLIMB'?'climb':act.kind};
  // personaje que se movió = el de la acción o el que cambió de sitio
  for(const c of Object.values(g.chars)){const b=snap.ch.get(c.id);if(!b||c.x==null)continue;if(Math.hypot(c.x-b.x,c.y-b.y)<1e-6&&Math.abs((c.z||0)-b.z)<1e-6)continue;
    const enemies=[...snap.ch.values()].filter(e=>e.owner!==b.owner&&!snap.w.get(e.owner+':'+e.unit));
    const eng=enemies.filter(e=>!e.hidden&&oracleEngaged(b,e,snap.terrain));
    // contraste de LOS motor↔oráculo con los enemigos cercanos (cualquier estado de herida)
    for(const e of snap.ch.values())if(e.owner!==b.owner&&Math.hypot(e.x-b.x,e.y-b.y)<260){LOSO.n++;const mo=oracleLOS(b,e,snap.terrain);
      const mot=globalThis.__ENG_LOS?globalThis.__ENG_LOS(b,e,snap.terrain):null;if(mot!==null){if(mot!==mo)lbad('los-motor-vs-oraculo',`${label} ${b.id}→${e.id}: motor ${mot} oráculo ${mo}`);else lgood('los-motor-vs-oraculo');}}
    LOSO.eng[eng.length?'trabado':'libre']=(LOSO.eng[eng.length?'trabado':'libre']||0)+1;
    const dist=Math.hypot(c.x-b.x,c.y-b.y);
    if(b.engEng!==null&&(b.engEng===true)!==(eng.length>0))lbad('trabado-motor-vs-oraculo',`${label} ${c.id}: motor ${b.engEng} oráculo ${eng.length>0} | `+[...snap.ch.values()].filter(e=>e.owner!==b.owner&&Math.hypot(e.x-b.x,e.y-b.y)-e.r-b.r<=200).map(e=>`${e.id} gap${(Math.hypot(e.x-b.x,e.y-b.y)-e.r-b.r).toFixed(0)} dz${(e.z-b.z).toFixed(0)} herida${snap.w.get(e.owner+':'+e.unit)} hid${e.hidden} los${oracleLOS(b,e,snap.terrain)} eng${globalThis.__ENG_LOS?globalThis.__ENG_LOS(b,e,snap.terrain):''}`).join('; ')+' | fantasmas: '+snap.ghost.filter(e=>e.owner!==b.owner&&Math.hypot(e.x-b.x,e.y-b.y)-e.r-b.r<=100).map(e=>`${e.id} def${e.def} mnt${e.mnt} pl${e.pl} virt${e.virt}`).join(','));else if(b.engEng!==null)lgood('trabado-motor-vs-oraculo');
    // excepciones por TEXTO de habilidad (674 Reposition; Exit Strategy/aura Ewok; dash→advance)
    const ui=snap.uinfo.get(b.owner+':'+b.unit)||{tx:[],tags:[]};const G5=254;
    const okAdv=ui.tx.some(t=>/it may instead \[REPOSITION\]/.test(t)||/would \[DASH\], it may suffer \[DAMAGE\]\d\. If it does, it may instead \[ADVANCE\]/.test(t))||(ui.tx.some(t=>/when a character in this Unit would \[DASH\], if this Unit has one or more (?:Resguardo|\[COVER\]), that character may instead \[ADVANCE\]/.test(t))&&ui.cov>0)||(snap.le&&b.owner===1);
    const okClimb=ui.tx.some(t=>/can \[CLIMB\] even while they are Engaged/.test(t)&&/^Characters in this Unit/.test(t))||[...snap.ch.values()].some(a=>{if(a.owner!==b.owner)return false;const U2=snap.uinfo.get(a.owner+':'+a.unit);if(!U2||U2.def)return false;
      return U2.tx.some(t=>{const m=t.match(/While this Unit's Active Stance is ([^,]+?), allied ([A-Za-z ]+) Units within \[RANGE\](\d) have Scale and allied \2 characters within \[RANGE\]\3 can \[CLIMB\] even while they are Engaged/);return m&&U2.stance===m[1].trim().toLowerCase()&&(ui.tags||[]).includes(m[2].trim())&&Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r)<=G5+1e-9;});});
    if(eng.length){
      if(act.kind==='climb'&&okClimb)lgood('trepar-trabado-con-habilidad');
      else if(act.kind==='climb')lbad('no-trepar-trabado-505',`${label} ${c.id} trepó estando Trabado con ${eng[0].id}`);else lgood('no-trepar-trabado-505');
      if(act.kind==='advance'&&okAdv)lgood('avanzar-trabado-con-habilidad');else if(act.kind==='advance'||act.kind==='run'){if(dist>84.1+2*b.r+1e-6)lbad('trabado-avanza-502',`${label} ${c.id} ${act.kind} ${dist.toFixed(1)}mm estando Trabado con ${eng[0].id} ${JSON.stringify(act).slice(0,120)} reposition:${JSON.stringify(ui.tx.filter(t=>/REPOSITION|ADVANCE/.test(t)).map(t=>t.slice(0,90)))} (debe ser dash ≤${(84.1+2*b.r).toFixed(1)})`);else lgood('trabado-avanza-502');}}}}

// ---- ORÁCULO DE LEGALIDAD DE ATAQUE (610-617, 622, 624, 612/614): en el momento de declarar, desde posiciones y textos.
export function installAtk(label=''){
  const R={1:25.4,2:76.2,3:152.4,4:203.2,5:254};
  globalThis.__ORACLE0=(g,ctx)=>{const A=g.chars[ctx.attacker.char],D=g.chars[ctx.defender.char];if(!A||!D||A.x==null||D.x==null)return;
    const snap=snapFull(g),b=snap.ch.get(A.id),d=snap.ch.get(D.id);if(!b||!d)return;LOSO.n++;
    if(ctx.kind==='melee'){if(!oracleEngaged(b,d,snap.terrain))lbad('melee-sin-enzarzado-612',`${label} ${A.id}→${D.id}`);else lgood('melee-enzarzado-612');}
    else if(ctx.kind==='ranged'){
      const rng=ctx.attacker.stance&&ctx.attacker.stance.ranged&&ctx.attacker.stance.ranged.range;
      const gap=Math.max(0,Math.hypot(b.x-d.x,b.y-d.y)-b.r-d.r);
      if(rng!=null&&R[rng]!==undefined&&gap>R[rng]+1e-6&&!g.log.slice(-8).some(e=>e&&/alcance y LOS se miden desde/.test(e.text||'')))lbad('ranged-fuera-de-alcance-624',`${label} ${A.id}→${D.id} gap ${gap.toFixed(1)} > G${rng}`);else lgood('ranged-alcance-624');
      if(!oracleLOS(b,d,snap.terrain))lbad('ranged-sin-LOS-624',`${label} ${A.id}→${D.id}`);else lgood('ranged-LOS-624');
      const eng=[...snap.ch.values()].filter(e=>e.owner!==b.owner&&!e.hidden&&!snap.w.get(e.owner+':'+e.unit)&&oracleEngaged(b,e,snap.terrain));
      if(eng.length)lbad('ranged-trabado-610',`${label} ${A.id} dispara estando Trabado con ${eng[0].id}`);else lgood('ranged-libre-610');}};}
