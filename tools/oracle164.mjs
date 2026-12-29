// Oráculo 164 — Campañas de Key Operations (Apéndice B del libro KO, pp. 8-9 y 11) con MODELO PROPIO, sin reutilizar campaign.js.
// Del texto: 3 Operaciones de Campaña + 1 Última Oportunidad; Veterano Primario/Secundario; 1 XP por ganar y 2 por perder (se conserva);
// desbloqueo antes del Setup salvo el primero; Tier con XP ≤ Experiencia y sin dos Ventajas desbloqueadas «de este modo»; 2 dados de defensa:
// Ventaja bloqueada de una de las caras o, si son iguales, cualquiera bloqueada del Tier; Tier 4: «Select and Unlock» de los Tiers 1-3, activa en la
// siguiente Operación además de la elegida; Tier 5 (Savvy Guard): elegir cualquiera sin tirar; primera derrota → Última Oportunidad (una sola vez);
// perder la Última Oportunidad concluye; la Campaña concluye con 2 derrotas o al completar las Operaciones; Heroic / Desperate / Lockdown.
import {newCampaign,nextOperation,recordResult,unlockTiers,rollUnlock,unlock,setActive,activeAdvantages,advList,PACKS} from '/home/claude/work/ui/engine/campaign.js';
import {DEF_FACES} from '/home/claude/work/ui/engine/dice.js';
let seed=+process.env.SEED||164;const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};const RI=n=>Math.floor(R()*n);
const V=[];const viol=(id,m)=>{if(V.length<40)V.push(id+' '+m);};const cnt={};const c=k=>{cnt[k]=(cnt[k]||0)+1;};
// ---- Transcripción propia (p.11 y hojas DOC18/DOC23): por Tier [E=Bloqueo, F=Pericia, D=Fallo] ----
const FACE={E:'BLOCK',F:'XP',D:'MISS'};
const PK={
 veteran_operative:{xp:[1,2,3],T:[['Covert Operations','Reckless','Reset the Clock'],['Escape Lines','Vendetta','Stalwart'],['Deft','Strong with The Force','Bulwark']],t4:true,t5:false},
 savvy_guard:{xp:[1,2,3],T:[['Special Surprise','Imposing','Stalwart'],['Vendetta','Driven','Fortified Position'],['Strong with the Force','Fight to the Last','Run Out the Clock']],t4:true,t5:true}};
const ci=s=>s.toLowerCase();
// conjuntos por Tier de las hojas DOC23 (sin cara en la carta: sólo se comprueban los NOMBRES por Tier)
const DOC23={isb_agent:[['Convincing Cover','Reset the Clock','Unexpected Attack'],['Driven','Provide Intel','Silver Tongued'],['Operator','Skulk','Sleeper Agent']],
 imperial_garrison_officer:[['Fortified Position','Imperial Authority','Superior Equipment'],['Driven','Ruthless','Well-Funded'],['Operator','Remorseless','Run Out the Clock']],
 rebel_freedom_fighter:[['Convincing Cover','Fortified Position','Stalwart'],['Down But Not Out','Inspiring Leader','Lie in Wait'],['Fight to the Last','Friends in High Places','Strong with the Force']],
 rebel_saboteur:[['Covert Operations','Reckless','Special Surprise'],['Hidden Cache','Inspiring Leader','Nothing to Lose'],['Remorseless','Scrappy','Skulk']]};
// ---- A. Datos de los packs frente a mi transcripción ----
for(const [k,m] of Object.entries(PK)){
  const P=PACKS[k];if(!P){viol('pack-falta',k);continue;}
  m.T.forEach((names,i)=>{const T=P.tiers[i];
    if(T.xp!==m.xp[i])viol('pack-xp',k+' T'+(i+1));
    ['E','F','D'].forEach((f,j)=>{if(ci(T.adv[FACE[f]])!==ci(names[j]))viol('pack-cara',k+' T'+(i+1)+' '+f+': '+T.adv[FACE[f]]+' vs '+names[j]);c('pack-cara');});});
  const T4=P.tiers[3];if(T4.xp!==4||T4.adv.BLOCK.select!==1||T4.adv.XP.select!==2||T4.adv.MISS.select!==3||!T4.bonusActive)viol('pack-t4',k);
  const T5=P.tiers[4];if(m.t5){if(!T5||T5.xp!==5||!T5.any||!T5.bonusActive)viol('pack-t5',k);}else if(T5)viol('pack-t5-sobra',k);
  if(P.tiers.length!==(m.t5?5:4))viol('pack-ntiers',k);}
for(const [k,tiers] of Object.entries(DOC23)){const P=PACKS[k];if(!P){viol('doc23-falta',k);continue;}
  tiers.forEach((names,i)=>{const got=Object.values(P.tiers[i].adv).map(ci).sort().join('|'),exp=names.map(ci).sort().join('|');if(got!==exp)viol('doc23-nombres',k+' T'+(i+1)+' '+got+' vs '+exp);c('doc23');});
  if(P.tiers[3].xp!==4||P.tiers.length!==4)viol('doc23-t4',k);}
// El dado de defensa tiene 2 Bloqueo, 2 Pericia, 2 Fallo (pág. de iconos y libro): cada cara 1/3
const df={};for(const f of DEF_FACES)df[f]=(df[f]||0)+1;if(DEF_FACES.length!==6||df.BLOCK!==2||df.XP!==2||df.MISS!==2)viol('dado-defensa','caras '+JSON.stringify(df));
// ---- Modelo propio de la progresión (tabla p.9 + texto) ----
function M0(ag){return{ag,defeats:0,played:0,lco:false,seq:[],done:false,next:'op1',xp:[0,0],degree:null,victor:null};}
function Mrec(m,aggWon){ // devuelve nuevo estado
  if(m.done)throw new Error('fin');
  const kind=m.next==='lco'?'lco':'op';
  const win=aggWon?m.ag:1-m.ag,lose=1-win;m.xp[win]+=1;m.xp[lose]+=2;
  m.seq.push([m.next,aggWon]);
  if(kind==='op')m.played++;else m.lco=true;
  if(!aggWon)m.defeats++;
  if(m.defeats>=2||(kind==='lco'&&!aggWon)){return fin(m);}
  if(!aggWon&&!m.lco&&m.played<3){m.next='lco';return m;} // primera derrota con Operaciones por jugar → Última Oportunidad en lugar de la siguiente
  if(m.played>=3)return fin(m); // fin de las Operaciones (también la 1ª derrota en la 3ª: duda registrada)
  m.next='op'+(m.played+1);return m;}
function fin(m){m.done=true;m.next=null;if(m.defeats>=2){m.victor=1-m.ag;m.degree='Lockdown Victory';}else{m.victor=m.ag;m.degree=m.defeats===0?'Heroic Victory':'Desperate Victory';}return m;}
const nm={op1:'O1',op2:'O2',op3:'O3',lco:'LCO'};
// ---- B. Progresión: TODAS las secuencias posibles de resultados (hasta 5 partidas), ambos roles ----
for(const ag of [0,1]){const walk=(hist)=>{
  const e=newCampaign({ops:['O1','O2','O3'],lastChance:'LCO',aggressor:ag,vets:[{unit:'A',role:'Primary'},{unit:'B',role:'Secondary'}]});const m=M0(ag);
  for(const w of hist){recordResult(e,w);Mrec(m,w);}
  const n=nextOperation(e);const mn=m.done?null:nm[m.next];
  if(m.done!==e.concluded)viol('prog-concluye',`ag=${ag} ${hist} motor=${e.concluded} modelo=${m.done}`);
  if(!m.done&&n&&n.name!==mn)viol('prog-siguiente',`ag=${ag} ${hist} motor=${n&&n.name} modelo=${mn}`);
  if(m.done&&n!==null)viol('prog-siguiente-null',`${hist}`);
  if(m.done){if(e.victor!==m.victor||e.degree!==m.degree)viol('prog-grado',`ag=${ag} ${hist} motor=${e.victor}/${e.degree} modelo=${m.victor}/${m.degree}`);c('fin');}
  if(e.players[0].xp!==m.xp[0]||e.players[1].xp!==m.xp[1])viol('prog-xp',`ag=${ag} ${hist} motor=${e.players.map(p=>p.xp)} modelo=${m.xp}`);
  if(e.defeats!==m.defeats)viol('prog-derrotas',`${hist}`);
  c('estado');
  if(m.done){let th=false;try{recordResult(e,true)}catch(x){th=true}if(!th)viol('prog-tras-fin','registrar tras concluir no falla');return;}
  walk([...hist,true]);walk([...hist,false]);};
  walk([]);}
// Filas literales de la tabla de la p.9 (sin duda): comprobación directa
const row=(ag,hist,names,end)=>{const e=newCampaign({ops:['O1','O2','O3'],lastChance:'LCO',aggressor:ag,vets:[{unit:'A',role:'Primary'},{unit:'B',role:'Primary'}]});
  const got=[];got.push(nextOperation(e).name);for(const w of hist){recordResult(e,w);const n=nextOperation(e);got.push(n?n.name:null);}
  if(got.join()!==names.join())viol('tabla-p9',`fila ${hist} → ${got} (esperado ${names})`);if(end&&e.degree!==end)viol('tabla-p9-grado',`${hist} → ${e.degree}`);c('fila');};
for(const ag of [0,1]){
 row(ag,[true,false,true,true],['O1','O2','LCO','O3',null],'Desperate Victory');           // Op1(A) Op2(S) LCO(A) Op3
 row(ag,[false,true,true,true],['O1','LCO','O2','O3',null],'Desperate Victory');           // Op1(S) LCO(A) Op2(A) Op3
 row(ag,[true,true,true],['O1','O2','O3',null],'Heroic Victory');                            // Op1(A) Op2(A) Op3(A)
 row(ag,[false,false],['O1','LCO',null],'Lockdown Victory');}                               // Op1(S) LCO(S)
// ---- C. Validación del alta de Campaña ----
const thr=f=>{try{f();return false}catch(x){return true}};
const vets=[{unit:'A',role:'Primary'},{unit:'B',role:'Secondary'}];
if(!thr(()=>newCampaign({ops:['a','b'],lastChance:'l',aggressor:0,vets})))viol('alta','2 Operaciones aceptadas');
if(!thr(()=>newCampaign({ops:['a','b','c','d'],lastChance:'l',aggressor:0,vets})))viol('alta','4 Operaciones aceptadas');
if(!thr(()=>newCampaign({ops:['a','b','c'],lastChance:null,aggressor:0,vets})))viol('alta','sin Última Oportunidad aceptada');
if(!thr(()=>newCampaign({ops:['a','b','c'],lastChance:'l',aggressor:2,vets})))viol('alta','rol inválido');
for(const r of ['Supporting','Leader',undefined])if(!thr(()=>newCampaign({ops:['a','b','c'],lastChance:'l',aggressor:0,vets:[{unit:'A',role:r},vets[1]]})))viol('alta','Veterano '+r+' aceptado');
for(const ag of [0,1]){const e=newCampaign({ops:['a','b','c'],lastChance:'l',aggressor:ag,vets});
  if(e.players[ag].pack!=='veteran_operative'||e.players[1-ag].pack!=='savvy_guard')viol('alta-pack','Aggressor→Veteran Operative, Sentinel→Savvy Guard');c('alta');}
// ---- D. Desbloqueo: elegibilidad y resultado de TODAS las parejas de dados ----
const rng2=(a,b)=>{const s=[a,b];let i=0;return{int:n=>s[i++%2]%n};};
const faceIdx=f=>DEF_FACES.indexOf(f); // índice de cada cara en el dado (el motor y el modelo sólo comparten la identidad de las caras)
const FACES=['BLOCK','XP','MISS'];
function mkCamp(ag,pack,xp,unlocked,playedOne=true){
  const e=newCampaign({ops:['a','b','c'],lastChance:'l',aggressor:ag,vets});const p=1-ag;
  e.players[p].pack=pack;e.players[p].xp=xp;e.players[p].unlocked=unlocked.map(u=>({...u}));
  if(playedOne)e.results.push({kind:'op',name:'a',aggressorWon:true});return{e,p};}
const tiersOf=pack=>pack==='savvy_guard'?5:4;
const ADVS=(pack)=>PK[pack].T; // Tiers 1-3
let nroll=0;
for(let it=0;it<6000;it++){
  const pack=['veteran_operative','savvy_guard'][RI(2)],ag=RI(2);
  // estado aleatorio de desbloqueadas: por Tier (via) 0-2 Ventajas elegidas al azar entre las del Tier 1-3
  const unlocked=[];const names=PK[pack].T.flat();
  const nu=RI(5);for(let k=0;k<nu;k++){const via=1+RI(tiersOf(pack));const pool=via<=3?PK[pack].T[via-1]:names;const nme=pool[RI(pool.length)];
    if(!unlocked.some(u=>u.name===nme)&&unlocked.filter(u=>u.via===via).length<2)unlocked.push({via,name:nme});}
  const xp=RI(8);const first=R()<.15;
  const {e,p}=mkCamp(ag,pack,xp,unlocked,!first);
  const got=unlockTiers(e,p);
  // modelo de elegibilidad
  const has=nme=>unlocked.some(u=>u.name===nme);
  const lockedIn=t=>PK[pack].T[t-1].filter(n=>!has(n));
  const exp=[];
  if(!first)for(let t=1;t<=tiersOf(pack);t++){
    const cost=t;if(cost>xp)continue; if(unlocked.filter(u=>u.via===t).length>=2)continue;
    let any=false;
    if(t<=3)any=lockedIn(t).length>0;else if(t===4)any=lockedIn(1).length+lockedIn(2).length+lockedIn(3).length>0;else any=names.some(n=>!has(n));
    if(any)exp.push(t);}
  if(got.join()!==exp.join())viol('tier-elegible',`${pack} xp=${xp} unl=${JSON.stringify(unlocked)} primera=${first} motor=${got} modelo=${exp}`);c('elegibilidad');
  if(first&&got.length)viol('tier-antes-1ª-Operación','hay Tiers elegibles antes de la 2ª');
  // tirada: para cada Tier elegible, todas las parejas de caras
  for(const t of exp){
    if(t===5){const r=rollUnlock(e,p,t,rng2(0,0));const want=names.filter(n=>!has(n)).sort().join('|');
      if(r.dice!==null||r.choices.slice().sort().join('|')!==want||!r.bonus)viol('tier5',`${JSON.stringify(unlocked)} motor=${r.choices}`);c('t5');continue;}
    for(const a of FACES)for(const b of FACES){nroll++;
      const r=rollUnlock(e,p,t,rng2(faceIdx(a),faceIdx(b)));
      // modelo
      let ch=[];const addFace=f=>{ // ventajas que corresponden a la cara f en el Tier t
        const col={BLOCK:0,XP:1,MISS:2}[f];
        if(t<=3){const nme=PK[pack].T[t-1][col];if(!has(nme))ch.push(nme);}
        else{const sel=col+1;for(const nme of PK[pack].T[sel-1])if(!has(nme))ch.push(nme);}};
      if(a===b)FACES.forEach(addFace);else{addFace(a);addFace(b);}
      const want=[...new Set(ch)].sort().join('|'),have=[...new Set(r.choices)].sort().join('|');
      if(want!==have)viol('tirada',`${pack} T${t} dados ${a},${b} unl=${JSON.stringify(unlocked.map(u=>u.name))} motor=${have} modelo=${want}`);
      if(r.dice[0]!==a||r.dice[1]!==b)viol('tirada-dados',`pedidos ${a},${b} → ${r.dice}`);
      if(!!r.bonus!==(t>=4))viol('tirada-bono',`T${t} bonus=${r.bonus}`);
      c('tirada');}}
}
// ---- E. Efecto de desbloquear: marca via, no gasta XP, bono sólo ese Tier y sólo para la siguiente Operación ----
for(let it=0;it<1500;it++){
  const pack=['veteran_operative','savvy_guard'][RI(2)],ag=RI(2);
  const {e,p}=mkCamp(ag,pack,9,[],true);const xp0=e.players[p].xp;
  const tiers=unlockTiers(e,p);const t=tiers[RI(tiers.length)];
  const f=FACES[RI(3)],g=R()<.4?f:FACES[RI(3)];
  const r=rollUnlock(e,p,t,rng2(faceIdx(f),faceIdx(g)));if(!r.choices.length)continue;
  const nme=r.choices[RI(r.choices.length)];
  if(!thr(()=>unlock(e,p,t,'No existe')))viol('unlock-no-elegible','aceptó Ventaja no ofrecida');
  unlock(e,p,t,nme,r);
  const P=e.players[p];
  if(!P.unlocked.some(u=>u.name===nme&&u.via===t))viol('unlock-registro',`${nme} via ${t}`);
  if(P.xp!==xp0)viol('unlock-gasta-xp','la Experiencia debe conservarse');
  if(t>=4&&!P.bonus.includes(nme))viol('unlock-bono','Tier 4/5: activa en la siguiente Operación');
  if(t<4&&P.bonus.length)viol('unlock-bono-sobra','Tier 1-3 no concede bono');
  // activa: sólo desbloqueadas; el bono dura una Operación
  if(!thr(()=>setActive(e,p,'Nada')))viol('activa-no-desbloqueada','');
  setActive(e,p,nme);const act=activeAdvantages(e,p);
  if(act[0]!==nme||(t>=4&&act.length!==2&&P.bonus[0]!==nme)){}
  if(t>=4&&!act.includes(nme))viol('activa-bono','');
  recordResult(e,R()<.5);if(e.players[p].bonus.length)viol('bono-persiste','el bono sigue activo tras la Operación');
  // mismo Tier con 2 desbloqueadas deja de ser elegible
  c('unlock');}
{ // dos Ventajas desbloqueadas «de este modo» en un Tier cierran ese Tier aunque queden bloqueadas
  const {e,p}=mkCamp(0,'savvy_guard',9,[{via:1,name:'Special Surprise'},{via:1,name:'Imposing'}]);
  if(unlockTiers(e,p).includes(1))viol('dos-en-tier','el Tier 1 con 2 Ventajas sigue elegible');
  const {e:e2,p:p2}=mkCamp(0,'savvy_guard',9,[{via:2,name:'Special Surprise'},{via:4,name:'Imposing'}]); // vía distinta: no cuentan para el Tier 1
  if(!unlockTiers(e2,p2).includes(1))viol('dos-en-tier','ventajas desbloqueadas por otro Tier cerraron el Tier 1');}
{ // Tier 5 sólo Savvy Guard; Veteran Operative con 5 XP no tiene Tier 5
  const {e,p}=mkCamp(0,'veteran_operative',5,[]);if(unlockTiers(e,p).includes(5))viol('t5','Veteran Operative con Tier 5');
  const {e:e2,p:p2}=mkCamp(0,'savvy_guard',5,[]);if(!unlockTiers(e2,p2).includes(5))viol('t5','Savvy Guard no ofrece Tier 5 con 5 XP');}
// ---- Resumen ----
if(cnt.fin<18||cnt.tirada<2000||cnt.unlock<200||cnt.elegibilidad<5000)viol('muestra',JSON.stringify(cnt));
console.log(JSON.stringify({cnt,violaciones:V.length,V,
 dudas:['Primera derrota en la 3ª Operación de Campaña (sin derrotas previas): el libro dice que la primera derrota lleva a la Última Oportunidad «en lugar de pasar a la siguiente Operación», pero no hay siguiente; el motor concluye (Desperate Victory) sin jugarla. La tabla p.9 no tiene fila para ese caso. Pregunta: ¿se juega la Última Oportunidad tras perder la Operación 3?'],
 limites:['Las caras de dado de los 4 packs DOC23 no vienen en las cartas (sólo se comprueban los nombres por Tier, no su columna); el Tier 4/5 de esos packs sigue como supuesto del motor.','No se prueba la UI del desbloqueo ni el registro de la hoja de Campaña (campaña en papel).','Sólo reglas de Campaña; los efectos de cada Ventaja los cubren los oráculos 47-50 y 154-162.']}));
