import {setHQ,detectQuality,createScene,makePiece,setLabel,billboard,toScene,S,THREE,attachModel,addTerrain,addPoly,addMapRender,MINI,setMiniScale} from './scene.js';
import {newGame,startGame,apply,legalActions,ingressFromRender} from './engine/game.js';
import {newLEGame,startLE,validateCadre} from './engine/le.js';
import {Policy} from './engine/ai/policy.js';
import {playGame} from './engine/ai/selfplay.js';
import * as FKO from './engine/ai/features_ko.js';
import {Session} from './engine/net/session.js';
import {validateSquad,candidates,randomSquad,randomTeam,validateTeam,roleOf} from './engine/squad.js';
import {RTCTransport} from './engine/net/transport.js';
import {T,getLang,setLang,applyI18n} from './i18n.js';
import {S as CFG,save as saveCfg,apply as applyCfg,onSettings,DEF} from './settings.js';
import {SND,buzz,toast,showDice as showDice0,setMusic,unlockAudio} from './fx.js';
const showDice=(r,spd=1)=>showDice0(r,spd*(CFG.fastFx?2.5:1));
import * as X from './extras.js';
import {openDocs} from './docs.js';
import {openGallery} from './gallery.js';
import {newCampaign,nextOperation,recordResult,unlockTiers,rollUnlock,unlock,setActive,advList,activeAdvantages,PACKS} from './engine/campaign.js';
import {RNG} from './engine/rng.js';
import * as GeoU from './engine/geometry.js';
import {deskPos} from './engine/jailbreak.js';
const $=id=>document.getElementById(id);
const Q=detectQuality();setHQ(Q.hq);$('mq').textContent=T('Calidad gráfica: ')+Q.lvl;
let rec=null,replayMode=false,tut=null,finished=false,turnKey=null,aiTeams=null,learned=false,TERR=[],DATA=null,scene=null,g=null,session=null,me=0,policy=null,pieces={},selected=null,logSeen=0,busy=false;
let COL=[0x2f6fb5,0xb53a3a];const palette=()=>CFG.cb?[0x2b8cff,0xff8c1a]:[0x2f6fb5,0xb53a3a];
// ---------- popups ----------
const modal=$('modal'),mbox=$('mbox');
let popQ=Promise.resolve();
function owtfCfg(seed){let v='off';try{v=(typeof location!=='undefined'&&new URLSearchParams(location.search).get('owtf'))||localStorage.getItem('sp_owtf')||'off';}catch(e){}if(!v||v==='off')return undefined;
  const RES=['Compassion','Control','Calm','Passion','Malice','Hate'],side=r=>['Compassion','Control','Calm'].includes(r)?'light':'dark';const ai=RES[((seed>>>0)%6)];
  return[{side:side(v),resonance:v,code:true},{side:side(ai),resonance:ai,code:true}];}
let popN=0; // si no hay otra ventana abierta se pinta de inmediato (el código que sigue a popup() consulta los controles al instante); si la hay, se encola
function popup(title,html,buttons,closable=false){const run=()=>popup0(title,html,buttons,closable);const p=popN===0?run():popQ.then(run);popN++;const fin=()=>{popN--;};p.then(fin,fin);popQ=p.then(()=>{},()=>{});return p;}
function popup0(title,html,buttons,closable=false){return new Promise(res=>{mbox.innerHTML=`<h3>${title}</h3><div>${html}</div><div id="mrow"></div>`;const row=mbox.querySelector('#mrow');
  if(closable){const x=document.createElement('button');x.textContent='✕';x.onclick=()=>{modal.classList.remove('on');res(null);};row.appendChild(x);}
  for(const b of buttons){const e=document.createElement('button');e.textContent=b.label;if(b.pri)e.className='pri';e.onclick=()=>{modal.classList.remove('on');res(b.v);};row.appendChild(e);}
  modal.classList.add('on');setTimeout(()=>{const b=mbox.querySelector('button.pri')||mbox.querySelector('button');if(b)b.focus();},30);});}
modal.addEventListener('pointerdown',e=>e.stopPropagation());
addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('on')){const x=[...mbox.querySelectorAll('#mrow button')].find(b=>b.textContent==='✕');if(x)x.click();}});
const ok=(text)=>popup(T('Aviso'),text,[{label:T('OK'),pri:1,v:1}]);
// ---------- escenario ----------
function stancesOf(d){const o={};for(const nm of d.stances){const k=nm.split('|').pop();if(d.stanceData[nm]&&(d.stanceData[nm].melee||d.stanceData[nm].ranged))o[k]=d.stanceData[nm];/* posturas placeholder sin datos: no se ofrecen */}return o;}
function mkUnit(name){const d=DATA[name];const ss=stancesOf(d);const k0=Object.keys(ss)[0];
  return{id:name,name,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,base:d.base||40,stance:ss[k0],stances:ss,stanceKey:k0,tags:d.tags||[],role:d.role||null,abilityImpl:d.abilityImpl,forcePts:(d.squad&&d.squad.force)??0};}
// Apéndice C (Core Rules 2026): una Unidad Cross-Era puede incluirse en cualquiera de las Eras mostradas en su carta o en cualquiera que quede entre ellas cronológicamente
const ERA_ORDER=['Fall of the Jedi','Reign of the Empire','Age of Rebellion','The New Republic','New Republic'];
function crossEra(e){if(!e||e.length<2)return e;const ix=e.map(x=>x==='New Republic'?3:ERA_ORDER.indexOf(x)).filter(i=>i>=0);if(!ix.length)return e;const lo=Math.min(...ix),hi=Math.max(...ix);const names=['Fall of the Jedi','Reign of the Empire','Age of Rebellion',e.includes('The New Republic')?'The New Republic':'New Republic'];return names.slice(lo,hi+1);}
function squadInfo(){const I={};for(const n in DATA){const d=DATA[n];const sd=d.stanceData&&d.stances&&d.stances.length&&d.stanceData[d.stances[0]];if(!sd||!d.role)continue;I[n]={role:d.role,points:d.squad&&d.squad.points,kind:d.squad&&d.squad.kind,eras:crossEra(d.squad&&d.squad.eras),unique:d.unique||n};}return I;}
const EXP={'Fall of the Jedi':'Caída de los Jedi','Reign of the Empire':'Reinado del Imperio','Age of Rebellion':'Era de la Rebelión','New Republic':'Nueva República'};
const ROLE_ES={Primary:'Primaria',Secondary:'Secundaria',Supporting:'Apoyo'};
// Selector de escuadra con validación (§8): 1 Primaria + 1 Secundaria + 1 Apoyo, misma época, PC <= PE, sin nombres repetidos.
function chooseSquad(title,rnd,taken=[]){return new Promise(res=>{const I=squadInfo();let st={p:'',era:'',s:'',a:''};const uq=n=>I[n].unique||n;const free=n=>!taken.some(t=>t===n||uq(t)===uq(n));
  const opt=(n,sel)=>{const q=I[n];const pt=q.points==null?'¿?':q.points+' '+(q.kind==='PE'?'PE':'PC');return `<option value="${n.replace(/"/g,'&quot;')}"${sel===n?' selected':''}>${n} (${pt})</option>`;};
  const draw=()=>{const P=Object.keys(I).filter(n=>I[n].role==='Primary'&&free(n)).sort();
    const eras=st.p&&I[st.p].eras||[];if(st.p&&!eras.includes(st.era))st.era=eras[0]||'';
    const S=candidates('Secondary',[...taken,...(st.p?[st.p]:[])],I,st.era).sort(),A=candidates('Supporting',[...taken,st.p,st.s].filter(Boolean),I,st.era).sort();
    if(st.s&&!S.includes(st.s))st.s='';if(st.a&&!A.includes(st.a))st.a='';
    const errs=(st.p&&st.s&&st.a)?validateSquad([st.p,st.s,st.a],I,st.era):['Elige las 3 unidades.'];
    const warn=[st.p,st.s,st.a].filter(n=>n&&I[n].points==null);
    const sel=(id,lbl,list,cur)=>`<div style="margin:6px 0"><b>${lbl}</b><br><select id="${id}" style="width:100%;font-size:16px"><option value="">—</option>${list.map(n=>opt(n,cur)).join('')}</select></div>`;
    const pe=st.p?I[st.p].points:null,cp=(st.s?I[st.s].points||0:0)+(st.a?I[st.a].points||0:0);
    mbox.innerHTML=`<h3>${title}</h3>`+sel('sqP','Primaria (PE)',P,st.p)+`<div style="margin:6px 0"><b>Época</b><br><select id="sqE" style="width:100%;font-size:16px">${eras.map(e=>`<option value="${e}"${e===st.era?' selected':''}>${EXP[e]||e}</option>`).join('')}</select></div>`+sel('sqS','Secundaria (PC)',S,st.s)+sel('sqA','Apoyo (PC)',A,st.a)
      +`<div>PC usados: <b>${cp}</b> / PE: <b>${pe==null?'—':pe}</b></div>`+(warn.length?`<div style="color:#e8b84a">Sin datos de puntos en la carta: ${warn.join(', ')} (no se puede validar su coste).</div>`:'')
      +`<div style="color:#e86a6a">${st.p&&st.s&&st.a?errs.join('<br>'):''}</div><div id="mrow"></div>`;
    const row=mbox.querySelector('#mrow');const bR=document.createElement('button');bR.textContent='Aleatoria';bR.onclick=()=>{const q=randomSquad(I,rnd||Math.random,free);if(q){st={p:q.names[0],era:q.era,s:q.names[1],a:q.names[2]};draw();}};row.appendChild(bR);
    const bO=document.createElement('button');bO.textContent='Confirmar';bO.className='pri';bO.disabled=errs.length>0;bO.onclick=()=>{modal.classList.remove('on');res({names:[st.p,st.s,st.a],era:st.era});};row.appendChild(bO);
    mbox.querySelector('#sqP').onchange=e=>{st.p=e.target.value;st.era='';st.s='';st.a='';draw();};mbox.querySelector('#sqE').onchange=e=>{st.era=e.target.value;draw();};
    mbox.querySelector('#sqS').onchange=e=>{st.s=e.target.value;draw();};mbox.querySelector('#sqA').onchange=e=>{st.a=e.target.value;draw();};};
  modal.classList.add('on');draw();});}
async function chooseTeam(rnd){const a=await chooseSquad('Tu escuadra 1 de 2',rnd);const b=await chooseSquad('Tu escuadra 2 de 2',rnd,a.names);return[a,b];}
function lcg(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function aiTeam(seed,enemy){const I=squadInfo();const r=lcg(seed);const T=policy&&policy.squads?policy.squads.choose(I,Math.random,(enemy||[]).flatMap(q=>q.names)):null;return T||randomTeam(I,r);}
const MAPC={},MAPR={};let MAPIDX=[],curMap=null,mapGrp=null;
async function loadMap(id){if(id==null||MAPC[id])return id;try{const m=await (await fetch('data/maps/m'+String(id).padStart(3,'0')+'.json')).json();MAPC[id]=m.terrain;MAPR[id]=m.render||[];}catch(e){return null;}return id;}
function pickMap(seed){const c=CFG.mapChosen?CFG.map:'rand';if(!c||c==='default'||!MAPIDX.length)return null;const ok=MAPIDX.filter(e=>e.terrain>0);if(c==='rand'){const good=ok.filter(e=>!/^bad Map/i.test(e.name));return good[(seed>>>0)%good.length].id;}const n=+c;return ok.some(e=>e.id===n)?n:null;}
// Reserva de Fuerza inicial = suma de la Fuerza (V) impresa en las cartas de Perfil de las Unidades del equipo (Core Rules «Will of the Force Pool»)
const forceOf=L=>L.reduce((t,x)=>t+((DATA[x.n]&&DATA[x.n].squad&&DATA[x.n].squad.force)||0),0);
function config(seed,teams,mapId){const I=squadInfo();const rnd=lcg(seed);
  const T0=teams&&teams[0]?teams[0]:randomTeam(I,rnd),T1=teams&&teams[1]?teams[1]:randomTeam(I,rnd);
  const A=T0.flatMap((q,k)=>q.names.map(n=>({n,k}))),B=T1.flatMap((q,k)=>q.names.map(n=>({n,k})));
  const mk=x=>({...mkUnit(x.n),squad:x.k});
  const QS=(typeof location!=='undefined'?new URLSearchParams(location.search):new URLSearchParams('')),KO=QS.get('mode')==='keyops',OPN=window.__camp?window.__camp.op:(KO&&['trigger','extract','jailbreak'].includes(QS.get('op'))?QS.get('op'):null);
  return{seed,...(OPN?{mode:'keyops',aggressor:window.__camp?window.__camp.aggressor:seed%2,op:OPN,adv:window.__camp&&window.__camp.adv?window.__camp.adv:undefined,opStage:+(QS.get('stage')||1)}:KO?{mode:'keyops',aggressor:seed%2,objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null},{id:'l',x:250,y:450,z:0,active:false,control:null},{id:'r',x:650,y:450,z:0,active:false,control:null}],objectiveSets:[['c'],['l','r'],['c']]}:(()=>{const m=QS.get('mission')||(()=>{try{return localStorage.getItem('sp_mission')}catch(e){return null}})()||'ntmto';const ids=['ntmto','ss','fc','sp','stp'];const mine=ids.includes(m)?m:'ntmto';const rival=ids[((seed>>>0)*2654435761>>>7)%ids.length];return{mission:mine,missionSets:[mine,rival]};})()),players:[{units:A.map(mk),force:forceOf(A)},{units:B.map(mk),force:forceOf(B)}],owtf:owtfCfg(seed),
    terrain:(mapId!=null&&MAPC[mapId])?MAPC[mapId]:TERR,access:(mapId!=null&&MAPR[mapId])?ingressFromRender(MAPR[mapId]):[]};}
// ---------- render del estado ----------
function buildPieces(){for(const k in pieces){scene.world.remove(pieces[k]);}pieces={};
  for(const id in g.chars){const c=g.chars[id];const d=DATA[c.unit];const grp=makePiece(c,COL[c.owner],d&&d.imgS,Q);pieces[id]=grp;scene.world.add(grp);if(d&&d.glb)attachModel(grp,d.glb,+id.split(':')[2],Q);}
  if(mapGrp){scene.world.remove(mapGrp);mapGrp=null;}const MR=curMap!=null?MAPR[curMap]:null;const hasModel=new Set((MR||[]).filter(r=>r.asset[0]!=='T').map(r=>r.guid));if(MR&&MR.length)addMapRender(scene.world,MR,Q).then(gp=>{mapGrp=gp;});
  for(const t of g.terrain){if(t.shape==='poly'){if(!hasModel.has(t.guid))addPoly(scene.world,t,Q);continue;}if(!t.glb)continue;const cx=t.shape==='circle'?t.x:t.x+t.w/2,cy=t.shape==='circle'?t.y:t.y+t.h/2;addTerrain(scene.world,{url:`assets/models/${t.glb}.glb`,x:cx,y:cy,h:t.top/100*0.9},Q);}
  for(const k of Object.keys(objMeshes)){if(k.startsWith('adv_')){try{objMeshes[k].parent&&objMeshes[k].parent.remove(objMeshes[k]);}catch(e){}delete objMeshes[k];}}
  for(const o of g.objectives){const m=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.05,Q.seg),new THREE.MeshStandardMaterial({color:0xe8b84a,emissive:0x553a00,transparent:true}));m.position.copy(toScene(o.x,o.y));m.position.y=.03;scene.world.add(m);objMeshes[o.id]=m;}
  if(g.op&&g.op.id==='jailbreak'){const D=deskPos(GeoU.CFG.field);const dm=new THREE.Mesh(new THREE.BoxGeometry(.5,.12,.3),new THREE.MeshStandardMaterial({color:0x9aa4b8,emissive:0x222a3a}));dm.position.copy(toScene(D.x,D.y));dm.position.y=.07;scene.world.add(dm);objMeshes.__desk=dm;}}
const objMeshes={};let HIDEP=false;
{let lt=0,lsrc=null;document.addEventListener('pointerup',e=>{const im=e.target&&e.target.closest&&e.target.closest('#mbox img,#info img,#coach img');if(!im||im.closest('.stk')&&im.closest('.stk').querySelector('button[data-id]'))return;const n=performance.now();if(lsrc===im.src&&n-lt<380){lt=0;zoomImg(im.src);e.preventDefault();}else{lt=n;lsrc=im.src;}},true);}
function syncObjectives(){for(const t of (g.advTokens||[])){const k='adv_'+t.id;if(!objMeshes[k]){const m=new THREE.Mesh(t.kind==='fort'?new THREE.BoxGeometry(.45,.35,.45):new THREE.TorusGeometry(.28,.07,8,16),new THREE.MeshStandardMaterial({color:t.owner===0?0x4a7be8:0xe84a4a,emissive:0x1a1a2a}));if(t.kind!=='fort')m.rotation.x=Math.PI/2;m.position.copy(toScene(t.x,t.y));m.position.y=t.kind==='fort'?.2:.1;scene.world.add(m);objMeshes[k]=m;}}
  for(const o of g.objectives){const m=objMeshes[o.id];if(!m)continue;m.material.opacity=o.active?1:0.18;m.material.color.setHex(o.control===0?0x4a7be8:o.control===1?0xe84a4a:o.kind==='console'||o.kind==='field'?0x4ae8d0:o.kind==='generator'||o.kind==='guard'?0xe8863a:0xe8b84a);m.scale.set(o.priority?1.7:1,o.priority?3:1,o.priority?1.7:1);}}
const GLY={STRAIN:'✱',DISARM:'⊘',EXPOSE:'◎',PIN:'⛓'};let targetable=new Set();
function sync(){syncObjectives();for(const id in g.chars){const c=g.chars[id],p=pieces[id];if(!p)continue;const U=g.players[c.owner].units[c.unit];
  if(c.placed===false){p.visible=false;continue;}const t=toScene(c.x,c.y,c.z);p.userData.target=t;if(!p.userData.init){p.position.copy(t);}p.userData.init=1;p.visible=!(U.defeated)&&!HIDEP;
  const st=Object.keys(U.status||{}).map(k=>GLY[k]||'').join('')+(U.priority?'★':'')+(U.cover?'▣':'');
  setLabel(p,`${U.damage}/${U.stamina}${U.wounded?'!':''}${st?' '+st:''}`,U.wounded?'#f66':'#fff');
  const tg=targetable.has(id);p.userData.ring.visible=(id===selected)||tg;p.userData.ring.material.color.setHex(tg?0xff5050:0xffffff);}
  renderTop();}
function opHud(){const o=g.op;if(!o)return'';
  if(o.id==='jailbreak'){if(o.stage===1)return` · Etapa I · Suspicion ${o.susp}/10 · Pool ${o.pool.length} · Noise ${o.noise.length}${o.alarm?' · ALARMA':''}`;
    const f=o.code.map(sq=>sq.filter(c=>c.filled).length+'/7');return` · Etapa II · Secuencia 1 ${f[0]} · Secuencia 2 ${f[1]}`;}
  if(o.id==='extract'){if(o.stage===1)return` · Etapa I · Lockdown ${o.lock}/5 · Docking Clamps activos ${g.objectives.filter(x=>x.kind==='clamp'&&x.active).length}`;
    const m=Object.values(g.chars).filter(c=>c.mounted).length;return` · Etapa II · Lockdown ${o.lockGone?'fuera':o.lock+'/5'} · Escape Ship en ${o.ship} · Daño ${o.core}/10${m?' · Montados '+m:''}`;}const SYM={XP:'XP',CRIT:'CRIT'};
  if(o.stage===1)return` · Etapa I · Core Shield ${o.core}/10`;
  return` · Etapa II · Reacción en Cadena ${o.chain.filter(x=>x.filled).length}/${o.chain.length} [${o.chain.map(x=>(x.filled?'■':'□')+SYM[x.face]).join(' ')}]${o.surged&&o.surged.length?' · Sobretensión: '+o.surged.join(','):''}`;}
function leHud(){if(!g.le)return null;const v=g.le.victory.pos,al=v>=6?'Roja':v>=3?'Amarilla':'Verde';const dash=g.le.dash?' · Dash '+Object.values(g.le.dash.tiers).join('/'):'';const gen=g.le.gen?' · Generadores '+Object.keys(g.le.gen.destroyed||{}).length+'/3':'';return `LE · Ronda ${g.le.round+1} · Cadre ${(g.le.cur||0)+1} · Alerta ${al} (${v}/8)${dash}${gen}`;}
function renderTop(){const m=g.meter;$('turn').textContent=leHud()||`${T('Turno')} ${g.turn} · J${g.active+1}${session?'':(g.active===me?' ('+T('tú')+')':' ('+T('IA')+')')} · ${m.claimed[0]+'–'+m.claimed[1]}${opHud()}`;
  const el=$('meter');el.innerHTML='';for(let i=-8;i<=8;i++){const d=document.createElement('div');d.className='sq';if(i===0)d.classList.add('c0');
    if(m.dom[0].includes(i))d.classList.add('d0');if(m.dom[1].includes(i))d.classList.add('d1');if(m.conf===i)d.classList.add('cf');el.appendChild(d);}
  const U=Object.values(g.players[me].units);const keep=$('info').querySelector('img.card');
  $('info').innerHTML=`<div class="force">${T('Fuerza')}: ${g.players[me].force.cur}/${g.players[me].force.max} ▾</div>`+U.map(u=>`<div><b>${u.name}</b> ${u.damage}/${u.stamina}${u.wounded?' · '+T('Herido'):''}${Object.keys(u.status||{}).map(k=>' '+(GLY[k]||'')+(ST_ES[k]||k)).join('')}</div>`).join('');if(keep)$('info').appendChild(keep);
  layoutHud();}
function layoutHud(){const b=$('top').getBoundingClientRect().bottom;$('ask').style.top=(b+6)+'px';const ah=$('ask').classList.contains('hide')?0:$('ask').getBoundingClientRect().height+6;$('info').style.top=(b+6+ah)+'px';$('log').style.top=(b+6+ah)+'px';}
// ----- registro con filtros; tocar una línea enfoca la cámara en la unidad nombrada -----
let logFilter='all';const LOGS=[];
const isCombat=t=>/ataque|daño|Herid|Derrotad|tirada|Lesión|defiende|dados/i.test(t);
function unitIn(text){let best=null;for(const id in g.chars){const nm=g.chars[id].unit;if(text.includes(nm)&&(!best||nm.length>best.nm.length))best={nm,id};}return best&&best.id;}
function renderLog(){const L=$('loglist');L.innerHTML='';for(const e of LOGS.slice(-120).reverse()){if(logFilter==='combat'&&!e.combat)continue;if(logFilter==='fx'&&e.combat)continue;
  const d=document.createElement('div');d.textContent=e.text;if(e.id){d.className='f';d.onclick=()=>{const c=g.chars[e.id];if(c&&scene)scene.focus(c.x,c.y);selected=e.id;sync();};}L.appendChild(d);}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#logtabs button');if(b){logFilter=b.dataset.f;document.querySelectorAll('#logtabs button').forEach(x=>x.classList.toggle('on',x===b));renderLog();}});
// Devuelve {notes, rolls}: avisos automáticos del motor y tiradas de dados, en orden
function flushLog(){const L=g.log;const out=[];for(;logSeen<L.length;logSeen++){const e=L[logSeen];
  if(e.t==='roll'){out.push({roll:e});LOGS.push({text:`🎲 ${e.att} → ${e.tgt}: ${e.atk.join(' ')} | ${e.def.join(' ')}`,combat:true});continue;}
  const text=e.text||(e.t==='dominance'?`Momentum J${e.p+1}`:e.t==='confrontation_won'?`Confrontación: J${e.p+1}`:null);if(!text)continue;
  LOGS.push({text,combat:isCombat(text),id:unitIn(text)});if(e.t==='announce')out.push({note:text});}
  renderLog();return out;}
// Efectos de sonido / destello según el texto del aviso
function noteFx(text){if(/sufre \d+ de daño/.test(text)){SND.hit();buzz(30);const id=unitIn(text);if(id&&pieces[id])pieces[id].userData.flash=1;}
  else if(/Herida|Herido/.test(text))SND.wound();else if(/Derrotad/.test(text)){SND.wound();buzz(60);}else if(/Bloqueo/.test(text))SND.block();}
// ---------- etiquetas de acciones ----------
const AN={MOVE:'Movimiento',FOCUS:'Concentración',COMBAT:'Combate',RECOVER:'Recuperación',COVER:'Ponerse a cubierto',ABILITY:'Capacidad'};
const ST_ES={STRAIN:'Extenuado',DISARM:'Desarmado',EXPOSE:'Expuesto',PIN:'Inmovilizado'};
function label0(a){switch(a.type){case'END_ORDER':return a.label||'Resolver antes este efecto';case'DEPLOY_MSET':return a.label;case'DEPLOY_SIDE':return a.side===0?'Desplegar en el lado inferior':'Desplegar en el lado superior';case'STANCE_FOCUS':return a.yes?'Sí: acción de concentración':'No';case'REVEAL':return'Revelar carta de Orden';case'ACCESS_SKIP':return'No usar el punto de acceso';case'ACCESS_USE':return'Usar el punto de acceso (colocarse junto al punto conectado)';case'TAKE_RESERVE':return'Tomar carta de la reserva';case'ACTIVATE':return'Activar unidad';case'TACTIC_DONE':return'Terminar la elección';case'TACTIC_MODE':return a.label;case'COMBAT_BOOST':return'Usar la capacidad de la acción de combate';case'RANGE_FROM':return'Medir alcance y LOS desde un aliado';case'PEEK_DECK':return'Mirar la carta superior del Mazo de Órdenes';case'HEDGE_ALLY':{const po=g.pending.player,u=g.players[po].units[a.unit];return'Hedged Bets: '+(u?u.name:a.unit)+' retira '+(ST_ES[a.st]||a.st);}case'HEDGE_ENEMY':{const po=1-g.pending.player,u=g.players[po].units[a.unit];return'Hedged Bets: '+(u?u.name:a.unit)+' (rival) gana '+(ST_ES[a.st]||a.st);}case'HEDGE_SKIP':return'Hedged Bets: terminar sin más efectos';case'SABACC':return'Sabacc Shift: ganar '+({STRAIN:'Extenuado',DISARM:'Desarmado',EXPOSE:'Expuesto',PIN:'Inmovilizado'}[a.st]||a.st)+', +2 de Fuerza y revelar la siguiente carta';case'SUBMERGE_TOP':return'Sumergir: la reserva arriba del mazo y esta carta a reserva';case'SUBMERGE_BOTTOM':return'Sumergir: la reserva abajo del mazo y esta carta a reserva';case'PUT_BOTTOM':return'Poner al fondo del mazo de Órdenes (1 Fuerza)';case'PUT_IN_RESERVE':return'Guardar en reserva (1 Fuerza)';
  case'PRIO_PICK':return'Objetivo prioritario: '+a.id;case'PLOY_GO':return'Resolver Clever Ploy (no barajar la carta)';case'PLOY_REFRESH':return'Refrescar 2 de Fuerza';case'PLOY_DASH':return'DASH de un personaje de '+(g.players[g.pending&&g.pending.player!=null?g.pending.player:g.active].units[a.unit]||{name:a.unit}).name;case'PLOY_MOVE':return'MOVE de cada personaje de '+(g.players[g.pending&&g.pending.player!=null?g.pending.player:g.active].units[a.unit]||{name:a.unit}).name;case'PLOY_SEARCH':return'Buscar en el mazo la carta de '+(g.players[g.pending&&g.pending.player!=null?g.pending.player:g.active].units[a.unit]||{name:a.unit}).name+' y ponerla en reserva';case'PLOY_HEAL':return'Retirar Herida, 3 de daño y 1 condición: '+(g.players[g.pending&&g.pending.player!=null?g.pending.player:g.active].units[a.unit]||{name:a.unit}).name;case'PLOY_COND':return a.st?'Retirar condición '+a.st:'No retirar condición';case'PLOY_INJ':return'Retirar una Lesión: '+(g.players[g.pending&&g.pending.player!=null?g.pending.player:g.active].units[a.unit]||{name:a.unit}).name;case'PLOY_OBJ':return'Elegir objetivo '+a.id;case'PLOY_SKIP':return'No elegir objetivo';case'STRUGGLE_NO':return'No revelar otra carta de Confrontación';case'STRUGGLE_FORCE':return'Gastar 1 Fuerza: revelar otra carta de Confrontación';case'STRUGGLE_MOM':return'Gastar 1 Momentum: revelar otra carta de Confrontación';case'PICK_UNIT':return'Elegir '+a.unit;case'SPEND_FORCE_REROLL':return'Gastar Fuerza y repetir';case'END_ACTIVATION':return'Terminar activación';case'ACTION':return AN[a.action]||a.action;
  case'JB_PRESS':return'Press for Information: '+(g.players[g.aggressor].units[a.unit]?g.players[g.aggressor].units[a.unit].name:a.unit)+' (Containment Field '+a.field+')';case'JB_SLICE':return'Slice: '+a.noise+' de Noise sobre el Containment Field '+a.field;case'JCAP_PICK':return'Colocar '+(g.players[g.aggressor].units[a.unit]?g.players[g.aggressor].units[a.unit].name:a.unit)+' junto a '+a.obj;case'OPCORE_ATTACK':{const c=g.chars[a.char];const U=c&&g.players[c.owner].units[c.unit];return'Atacar el Core Shield con '+(U?U.name:'?')+' ('+(a.kind==='melee'?'cuerpo a cuerpo':'a distancia')+') desde el Shield Generator '+a.gen;}case'OPSOP_PICK':{const o=g.pending&&g.pending.options&&g.pending.options.find(x=>x.id===a.id);return o?o.label:a.id;}case'OPAGENT_MOVE':return'Mover al Agente ('+(a.kind==='run'?'Correr':'Avanzar')+')';case'OPAGENT_SKIP':return'No mover al Agente';case'OPDASH_MOVE':{const c=g.chars[a.char];const U=c&&g.players[c.owner].units[c.unit];return'Correr con '+(U?U.name:'?')+' hacia un Shield Generator';}case'OPDASH_SKIP':return'No correr';case'OPCORE_SKIP':return'No atacar el Core Shield';case'OPCHOICE_PICK':{const o=g.pending&&g.pending.options&&g.pending.options.find(x=>x.id===a.id);return o?o.label:a.id;}case'MAP_PICK':{const pd=g.pending;const m=pd&&pd.maps&&pd.maps[a.idx];return'Mapa '+(a.idx+1)+(m?': objetivos activos '+m.join(', '):'');}case'CHALLENGE_USE':return'Gastar 1 Fuerza: mover la ficha de Confrontación una casilla hacia tus Predominio';case'CHALLENGE_SKIP':return'No gastar Fuerza';case'TIEFORCE_USE':return'Gastar 1 Fuerza: retirar la ficha de Control del oponente (o ganar 1 Momentum)';case'TIEFORCE_SKIP':return'No gastar Fuerza';case'USE_ABILITY':{const ab=((DATA[g.current]||{}).abilityImpl||[]).find(x=>x.id===a.id);return'Capacidad: '+(ab?ab.name:a.id)+(a.cov?` (retirando ${a.cov} Resguardo para pagar ${a.cov} Fuerza menos)`:'')+(a.pay==='damage'?' (pagar con DAÑO en lugar de Fuerza)':a.pay==='momentum'?' (pagar 1 Momentum en lugar de Fuerza)':'');}case'OWTF_CONTROL':return'«Control» (One With the Force): revelar en su lugar la Carta de Orden de '+(g.pending&&g.players[g.pending.player].units[a.unit]?g.players[g.pending.player].units[a.unit].name:a.unit)+' (se baraja el Mazo de Órdenes)';case'DEPLOY_SQUAD':return'Desplegar la escuadra: '+a.label;case'PAYFOCUS_YES':return'Sufrir 2 de daño y hacer una acción de Concentración';case'PAYFOCUS_NO':return'No sufrir el daño (sin acción de Concentración)';case'MOMRED_USE':{const ab=Object.values(DATA).flatMap(d=>d.abilityImpl||[]).find(x=>x.id===a.id);return'Usar «'+(ab?ab.name:a.id)+'»: el rival gana un Momentum menos';}case'MOMRED_SKIP':return'No usar la capacidad';case'MOM_ADD':return'Añadir un Momentum al lado del jugador '+(a.side+1);case'MOM_REMOVE':return'Retirar un Momentum del lado del jugador '+(a.side+1);case'MOM_SKIP':return'No modificar el Momentum';case'EFFECT_DASH':return'Carrera';case'EFFECT_TOKEN':return'Colocar la ficha de Ventaja aquí';case'ADV_PICK':return a.label||('Ventaja: '+a.id);case'ALLY_USE':return'Usar capacidad de otra Unidad aliada'+(a.cov?` (retirando ${a.cov} Resguardo: −${a.cov} Fuerza)`:'');case'ALLY_SKIP':return'No usar';case'DEPLOY':return'Desplegar aquí';case'FLIP':return'Dar la vuelta a la carta de Postura: '+a.key;case'AFTER_USE':{const ab=((DATA[g.current]||{}).abilityImpl||[]).find(x=>x.id===a.id);return'Usar: '+(ab?ab.name:a.id)+(a.cov?` (retirando ${a.cov} Resguardo: −${a.cov} Fuerza)`:'');}case'COVFOC_COVER':return'Ganar una ficha de Resguardo';case'COVFOC_FOCUS':return'Hacer inmediatamente una acción de Concentración';case'COVFOC_NONE':return'Ninguna de las dos';case'KEEPCOVER_YES':return'Conservar el Resguardo durante esta activación (se retira al final)';case'KEEPCOVER_NO':return'Retirar el Resguardo ahora';case'AFTER_SKIP':case'EFFECT_SKIP':case'END_SKIP':return'No usar';case'TACTIC_STATUS':return'Estado: '+a.st;case'EFFECT_PICK':return a.label||'Elegir';case'END_DASH':return'Carrera aquí';case'END_USE':{const q0=g.pending&&g.pending.queue&&g.pending.queue[0];if(q0&&q0.stage==='goodbye'){const K=g.players[g.pending.owner].units[q0.ku];return'Goodbye: '+K.name+' gasta '+a.n+' Momentum, mueve la ficha de Struggle y queda Derrotada';}if(q0&&q0.ou!==undefined){const U=g.players[1-g.pending.owner].units[q0.ou],ab=(U.abilityImpl||[]).find(x=>x.id===q0.id);return'Usar: '+(ab?ab.name:q0.id)+' ('+U.name+')';}return'Usar la capacidad de fin de activación';}case'END_PICK':if(a.side!==undefined)return(a.mode==='remove'?'Retirar un Momentum del lado del jugador ':'Añadir un Momentum al lado del jugador ')+(a.side+1);return a.char?'Personaje '+a.char+' disputa '+a.obj:'Objetivo '+a.obj;case'EFFECT_USE':{const U=g.players[g.pending.player].units[a.unit];const ab=U.abilityImpl.find(x=>x.id===a.id);return'Usar: '+ab.name+' ('+U.name+')';}case'CHANGE_STANCE':return'Cambiar a postura '+a.key;case'CHOOSE_STANCE':return'Postura '+a.key+' ('+((DATA[a.unit]||{}).stanceData&&((DATA[a.unit].stanceData[a.unit+'|'+a.key]||{}).stance)||'')+')';case'TACTIC':{const ab=((DATA[g.current]||{}).abilityImpl||[]).find(x=>x.id===a.id);return'Táctica: '+(ab?ab.name:a.id);}case'TACTIC_CHOOSE':{const mc=a.id.match(/^\d+:(.*):(\d+)$/);if(mc)return'Elegir: '+mc[1]+' (personaje '+(+mc[2]+1)+')';if(a.id.startsWith('obj:'))return'Elegir objetivo '+a.id.slice(4);return'Elegir: '+a.id.replace(/^\d+:/,'');}case'REACT_USE':{if(a.id==='bt_xp_buff')return'Añadir a tu tirada de ataque un XP por cada XP de la defensa (después tu Unidad gana Extenuado)';let nm=a.id;for(const k in DATA){const ab=(DATA[k].abilityImpl||[]).find(x=>x.id===a.id);if(ab){nm=ab.name;break;}}return'Usar capacidad: '+nm;}case'REACT_SKIP':return'No reaccionar';case'TACTIC_HEAL':return'Retirar '+a.what;case'TACTIC_SKIP':return'No retirar nada';case'PICK_STATUS':return'Retirar estado '+a.status;case'SKIP_CHAR':return'Omitir personaje';case'DECOY_PLACE':return'Colocar a '+String(a.char).split(':').pop()+' aquí (Decoy)';case'CHAR_FIRST':return'Resuelve primero: personaje '+String(a.char).split(':').pop();case'MOVE_CHAR':return`Mover (${a.kind}) → ${Math.round(a.dest.x)},${Math.round(a.dest.y)}`;case'ATTACK':{const tc=g.chars[a.target],tu=tc&&g.players[tc.owner].units[tc.unit];return`Atacar (${a.kind==='melee'?'c.c.':'distancia'}) a ${tu?tu.name:a.target}`;}
  case'TREE_PICK':return a.id==='stop'?'Dejar de avanzar por el árbol (renunciar a los éxitos restantes)':'Árbol: '+a.id;case'RESTORE_ANS':return a.what==='yes'?'Sí: retirar Herida, daño y una condición':'No retirar nada';case'RESTORE_COND':return a.what==='__focus'?'Ganar Resguardo':'Retirar condición: '+a.what;case'TARGET_PICK':{const rq=g.pending&&g.pending.sub&&g.pending.sub.request,o=rq&&rq.options&&rq.options.find(x=>x.id===a.id),c=g.chars&&g.chars[a.id];return'Elegir: '+(c?g.players[c.owner].units[c.unit].name+(o&&o.label?' ('+o.label+')':''):(o?o.label:a.id));}case'MODIFY_PASS':return'Continuar';case'DISPLACE_YES':return'Desplazar';case'DISPLACE_ANGLE':return a.deg===0?'Dirección: en línea recta':'Dirección: '+(a.deg>0?'+':'')+a.deg+'° respecto a la línea recta';case'DISPLACE_NO':return'No desplazar';
  case'LE_PICK_CADRE':return'Activar el cadre '+((a.cadre|0)+1);case'LE_PICK_ORDER':{const o=g.le&&g.le.legend&&g.le.legend.orders&&g.le.legend.orders.find(x=>x.uid===a.uid);return'Orden: '+(o?o.name:a.uid);}case'LE_WRENCH_PICK':return'Wrench in the Gears: generador '+a.gen;case'LE_GEN_ATTACK':return'Generador: '+(g.chars[a.char]?g.chars[a.char].unit:a.char)+(a.kind==='melee'?' (cuerpo a cuerpo)':' (a distancia)');case'LE_WRENCH_SKIP':return'No aplicar Wrench in the Gears';case'LE_GEN_SKIP':return'No atacar el generador';case'PERSONAL_SKIP':return'Omitir efecto';case'PERSONAL_MOVE':return`Mover (${a.kind})`;case'PERSONAL_HEAL':return'Curar '+a.what;case'HEAL_CHAR':return'Curar '+a.what;case'COVER_CHAR':return'Cubrirse';}return a.type;}
const label=a=>T(label0(a));
let markers=null;function showMarkers(){if(!scene)return;if(markers){scene.world.remove(markers);markers=null;}
  const pts=actions.map(posOf).filter(Boolean);if(!pts.length)return;markers=new THREE.Group();
  const geo=new THREE.RingGeometry(0.07,0.11,14),mat=new THREE.MeshBasicMaterial({color:0xe8b84a,transparent:true,opacity:0.8,side:THREE.DoubleSide});
  for(const q of pts){const r=new THREE.Mesh(geo,mat);r.rotation.x=-Math.PI/2;r.position.copy(toScene(q.x,q.y));r.position.y=0.02;markers.add(r);}markers.userData.mat=mat;scene.world.add(markers);}
let actions=[];const posOf=a=>a.dest||((a.type==='DEPLOY'||a.type==='DECOY_PLACE')?{x:a.x,y:a.y}:null);
// Frase fija «qué se me pide ahora»
function askText(){if(!g||g.winner!=null)return'';const pd=g.pending;if(!pd)return'';
  if(!(session?pd.player===me:pd.player===me))return session?T('Esperando al rival…'):T('Turno de la IA…');
  const U=pd.unit&&g.players[me].units[pd.unit];const uname=U?U.name:'';
  if(pd.type==='ORDER_CHOICE')return pd.canReserve?T('Tu turno: revela una carta de Orden (o toma la de la reserva).'):T('Tu turno: revela una carta de Orden.');
  if(pd.type==='REVEALED_UNIT')return T('Has revelado {0}: actívala o ponla en reserva.',uname||pd.unit);
  if(pd.type==='JCAP')return T(pd.phase==='pick'?'Elige una Unidad Captured y un Containment Field.':'Coloca el personaje Captured: toca un punto marcado.');
  if(pd.type==='DEPLOY'&&pd.jail&&pd.phase==='jfree')return T('Despliega tus personajes: toca un punto marcado.');
  if(pd.type==='ADV_ASK')return T('Ventaja de Campaña: elige una opción.');
  if(pd.type==='EFFECT_OPT'&&pd.queue&&pd.queue[0]&&pd.queue[0].kind==='adv_token')return T(pd.queue[0].label+': toca un punto marcado.');
  if(pd.type==='SHATTERPOINT'&&pd.decoyPlace)return T('Decoy: toca un punto marcado para colocar al personaje a Alcance 1.');
  if(pd.type==='DEPLOY'&&pd.phase==='side')return T('Primer Jugador: elige el lado del campo en el que desplegar.');
  if(pd.type==='DEPLOY')return T('Despliega tu escuadra: toca un punto marcado.');
  if(pd.type==='ACTIVATION'){const s=pd.sub;
    if(actions.some(a=>a.target))return T('Toca al enemigo al que quieres atacar.');
    if(actions.some(a=>posOf(a)))return T('Toca un punto marcado para mover a {0}.',uname);
    if(!s)return T('Activación de {0}: elige una acción ({1}/2 usadas).',uname,(pd.actionsUsed||[]).length);}
  const f=actions.find(a=>a.type!=='END_ACTIVATION')||actions[0];return f?T('Decide: {0}',label(f)):'';}
function renderAsk(){const el=$('ask');const t=askText();el.textContent=t;el.classList.toggle('hide',!t||$('top').classList.contains('hide'));layoutHud();}
function renderBar(){const bar=$('bar');bar.innerHTML='';const myTurn=g.pending&&g.pending.player===me&&g.winner==null;
  if(g.winner!=null){bar.textContent=T('Fin de la partida. Ganador: J')+(g.winner+1);renderAsk();return;}
  if(!myTurn){actions=[];targetable=new Set();showMarkers();bar.textContent=session?T('Esperando al rival…'):T('Turno de la IA…');renderAsk();return;}
  actions=(session?session.legal():legalActions(g));showMarkers();
  targetable=new Set(actions.filter(a=>a.target).map(a=>a.target));sync();
  const positional=actions.filter(a=>posOf(a)||a.target);const plain=actions.filter(a=>!(posOf(a)||a.target));
  if(document.body.classList.contains('land-phone')&&plain.length>1){const sel=document.createElement('select');sel.setAttribute('aria-label',T('Acción'));sel.innerHTML=plain.map((a,i)=>`<option value="${i}">${label(a)}</option>`).join('');
    const go=document.createElement('button');go.className='pri';go.textContent=T('Ejecutar');go.onclick=()=>{SND.click();buzz(10);doAct(plain[+sel.value]);};bar.appendChild(sel);bar.appendChild(go);}
  else for(const a of plain)addBtn(bar,a);
  if(positional.length){const hint=document.createElement('div');hint.style.cssText='width:100%;text-align:center;color:var(--mu)';hint.textContent=T('Toca el tablero o una ficha para elegir destino/objetivo');bar.appendChild(hint);
    for(const a of positional.filter(a=>a.target&&!a.dest))addBtn(bar,a);}
  renderAsk();decisionPopup();}
// Decisiones opcionales del jugador: popup en el momento en que se dan (reactivas, efectos opcionales, elecciones de capacidades)
const DEC=new Set(['OWTF_CONTROL','END_ORDER','DEPLOY_SIDE','DEPLOY_MSET','JB_PRESS','JB_SLICE','JCAP_PICK','OPAGENT_MOVE','OPAGENT_SKIP','OPDASH_SKIP','OPSOP_PICK','OPCORE_ATTACK','OPCORE_SKIP','OPCHOICE_PICK','MAP_PICK','PRIO_PICK','PLOY_GO','PLOY_REFRESH','PLOY_DASH','PLOY_MOVE','PLOY_SEARCH','PLOY_HEAL','PLOY_COND','PLOY_INJ','PLOY_OBJ','PLOY_SKIP','STRUGGLE_NO','STRUGGLE_FORCE','STRUGGLE_MOM','CHALLENGE_USE','CHALLENGE_SKIP','COVFOC_COVER','COVFOC_FOCUS','COVFOC_NONE','KEEPCOVER_YES','KEEPCOVER_NO','ACCESS_SKIP','PAYFOCUS_YES','PAYFOCUS_NO','STANCE_FOCUS','TACTIC_MODE','REACT_USE','REACT_SKIP','AFTER_USE','AFTER_SKIP','ALLY_USE','ALLY_SKIP','EFFECT_USE','EFFECT_DASH','EFFECT_TOKEN','ADV_PICK','MOM_ADD','MOM_REMOVE','MOM_SKIP','MOMRED_USE','MOMRED_SKIP','TIEFORCE_USE','TIEFORCE_SKIP','DEPLOY_SQUAD','EFFECT_SKIP','EFFECT_PICK','END_USE','END_SKIP','END_PICK','TACTIC_STATUS','DISPLACE_YES','DISPLACE_NO','DISPLACE_ANGLE','CHANGE_STANCE','TACTIC_CHOOSE','TARGET_PICK','RESTORE_ANS','RESTORE_COND','HEDGE_ALLY','HEDGE_ENEMY','HEDGE_SKIP']);
function abilText(a){if(/^HEDGE_/.test(a.type)){const P0=g.players[g.pending.player];for(const u of Object.values(P0.units)){const ab=(u.abilityImpl||[]).find(x=>x.impl&&x.impl.type==='hedged_bets');if(ab)return `<b>${u.name} — ${ab.name}</b><br>${ab.text}<br><i>Fuerzas listas restantes por asignar: ${g.pending.left}</i>`;}return '';}if(a.id===undefined)return '';const P=g.players[g.pending.player];for(const u of Object.values(P.units)){const ab=(u.abilityImpl||[]).find(x=>x.id===a.id);if(ab)return `<b>${u.name} — ${ab.name}</b><br>${ab.text}`;}return '';}
async function decisionPopup(){if(modal.classList.contains('on'))return;
  if(!actions.length||!actions.every(a=>DEC.has(a.type)&&!posOf(a)&&!a.target))return;
  const info=actions.map(abilText).find(x=>x)||'';const useful=actions.some(a=>/USE$/.test(a.type));
  const v=await popup(useful?T('¿Usar la capacidad?'):T('Elige una opción'),info||T('Elige una de las opciones.'),actions.map((a,i)=>({label:label(a),v:a,pri:/USE$/.test(a.type)})));
  if(v)doAct(v,true);}
function addBtn(bar,a){const b=document.createElement('button');b.textContent=label(a);if(a.type==='END_ACTIVATION'||a.type==='ACTIVATE'||a.type==='REVEAL')b.className='pri';b.onclick=()=>{SND.click();buzz(10);doAct(a);};bar.appendChild(b);}
// ---------- bucle de partida ----------
let RNGS=[],RIV=null,TURN0=0,lastActor=null,aiBusy=false,lastCam=null;
const recAct=(a,r0,w)=>{if(rec){rec.acts.push(JSON.parse(JSON.stringify(a)));RNGS.push({r:r0,w});}};
async function ployPre(a){if(!a||a.type!=='PLOY_GO'||!g.mission||!g.mission.deck)return;const c=g.mission.deck[g.mission.conf];if(!c||!c.ploy)return;
  await popup(T('Ardid (Clever Ploy)')+': '+c.name,`<div style="padding:4px 0">${c.ploy.text||''}</div>`,[{label:T('OK'),pri:1,v:1}]);}
function sumAct(a){const cur=g.pending&&g.pending.unit,pu=cur&&g.players[g.pending.player]&&g.players[g.pending.player].units[cur],tc=a.target&&g.chars[a.target],q=posOf(a);
  return `<div><b>${label(a)}</b></div>`+(pu?`<div>${T('Unidad')}: ${pu.name}</div>`:'')+(tc?`<div>${T('Objetivo')}: ${tc.unit}</div>`:'')+(q?`<div>${T('Destino')}: (${Math.round(q.x)}, ${Math.round(q.y)})</div>`:'');}
async function doAct(a,skipConfirm){if(busy||replayMode)return;
  if(CFG.confirmActs&&!skipConfirm&&!(a.type==='ATTACK'&&CFG.confirmAttack)){const v=await popup(T('Confirmar acción'),sumAct(a),[{label:T('Cancelar'),v:0},{label:T('Confirmar'),pri:1,v:1}],true);if(!v)return;}
  FXclear();busy=true;unlockAudio();try{await ployPre(a);if(session)await session.act(a);else{const r0=g.rngState;apply(g,a);recAct(a,r0,'me');lastActor='me';}}catch(e){console.error(e);await ok('Error: '+e.message);}busy=false;await tick();}
// Autoaprendizaje de la elección de equipo: al acabar una partida contra el jugador se actualizan las estadísticas y se guardan en el navegador
function learnFromGame(){if(learned||!aiTeams||session||!policy||!policy.squads)return;learned=true;const I=squadInfo();
  const mine=aiTeams[0].flatMap(q=>q.names),ai=aiTeams[1].flatMap(q=>q.names);const res=g.winner===1?1:0;
  policy.squads.observe(ai,mine,I,res);policy.squads.observe(mine,ai,I,1-res);
  try{localStorage.setItem('sp_policy',JSON.stringify(policy.toJSON()));}catch(e){}}
let peekSeen=null;
async function peekPopup(){const pk=g&&g.players[me]&&g.players[me].peek;if(!pk||peekSeen===pk.n+':'+pk.unit)return;peekSeen=pk.n+':'+pk.unit;const U=pk.unit&&DATA[pk.unit];await popup('Carta superior de tu Mazo de Órdenes',pk.sp?'<b>Carta de Punto de fractura</b>':`<b>${pk.unit}</b>${U&&U.img?`<br><img src="${U.img}" style="max-width:100%;max-height:50vh">`:''}`,[{label:'OK',pri:true}]);}
async function playItems(items){let batch=[];
  const flush=async()=>{if(!batch.length)return;let b=batch;batch=[];for(const n of b)noteFx(n);
    if(CFG.popups==='ploy'){b=b.filter(n=>!/Clever Ploy|No se baraja la carta de Punto de fractura/.test(n));for(const n of b.slice(-3))toast(n,3200);return;}  // modo reducido: sólo avisos de Ardid (antes de ejecutarse); el resto va al registro
    if(CFG.notices==='each'){for(const n of b)await ok(n);}
    else if(CFG.notices==='group'){await popup(T('Aviso'),b.slice(0,14).map(n=>`<div style="padding:3px 0">• ${n}</div>`).join('')+(b.length>14?`<div>… +${b.length-14}</div>`:''),[{label:T('OK'),pri:1,v:1}]);}
    else for(const n of b.slice(-3))toast(n,3200);};
  for(const it of items){if(it.roll){await flush();await showDice(it.roll);}else batch.push(it.note);}
  await flush();}
async function tick(){if(replayMode)return;if(session)g=session.g;sync();
  if(scene&&g.pending&&g.pending.type==='ACTIVATION'&&g.current&&g.current!==lastFocus){lastFocus=g.current;const c0=Object.values(g.chars).find(c=>c.unit===g.current&&c.owner===g.active);if(c0)scene.focus(c0.x,c0.y);}
  await peekPopup();await playItems(flushLog());sync();
  if(!session&&rec&&g.winner==null&&g.pending&&!rec.tutorial&&rec.acts.length)X.saveGame({...rec,diff:CFG.diff});
  if(g.winner!=null){renderBar();await finishGame();return;}
  if(session&&session.desync){await ok('Desincronización: '+session.lastError);return;}
  const key=g.pending&&g.pending.type==='ORDER_CHOICE'?g.turn+':'+g.pending.player:null;
  if(key&&key!==turnKey&&g.pending.player===me){turnKey=key;SND.turn();if(document.hidden&&CFG.notify&&window.Notification&&Notification.permission==='granted'){try{new Notification('Shatterpoint',{body:T('Es tu turno')});}catch(e){}}if(document.hidden)document.title='● '+T('Es tu turno');}
  if(!session&&g.pending&&g.pending.type==='ORDER_CHOICE'&&g.pending.player===me&&rec)TURN0=rec.acts.length;
  if(!session&&g.pending&&g.pending.player!==me){renderAsk();await new Promise(r=>setTimeout(r,350/(+CFG.aiSpeed||1)));aiStep();return;}
  renderBar();coachCheck();histBtns();}
async function finishGame(){if(finished)return;finished=true;const win=g.winner===me;win?SND.win():SND.lose();learnFromGame();
  const myUnits=Object.values(g.players[me].units);const r={win,myLost:myUnits.filter(u=>u.defeated).length,units:myUnits.map(u=>u.name),diff:CFG.diff,online:!!session,daily:rec&&rec.daily,tutorial:rec&&rec.tutorial};
  let fresh=[];if(rec&&rec.tutorial){fresh=X.recordTutorial();}else fresh=X.recordGame(r);
  if(rec&&!session){X.pushReplay({...rec,win,t:Date.now()});X.clearSave(rec.seed);}
  const txt=`Shatterpoint — ${win?'🏆':'💀'} ${T('Turno')} ${g.turn} · ${g.meter.claimed[me]}-${g.meter.claimed[1-me]}${rec&&rec.daily?' · '+T('Reto diario'):''}`;
  const ach=fresh.map(a=>`<div>🏆 ${getLang()==='en'?a.en:a.es}</div>`).join('');
  const v=await popup(win?T('¡Has ganado la partida!'):T('Has perdido la partida.'),ach,[{label:T('Compartir resultado'),v:'share'},...(rec&&!session?[{label:T('Repetir partida'),v:'replay'}]:[]),{label:T('OK'),pri:1,v:'ok'}]);
  if(v==='share'){try{if(navigator.share)await navigator.share({text:txt});else{await navigator.clipboard.writeText(txt);toast(T('Guardado'));}}catch(e){}}
  if(v==='replay')playReplay(rec);
  else if(window.__camp)await campAfter();}
const EXPLAIN=new Set(['ACTIVATE','REVEAL','ACTION','ATTACK','MOVE_CHAR','USE_ABILITY','TAKE_RESERVE','PUT_IN_RESERVE','END_ACTIVATION']);

// ---------- resaltado de lo que hace el rival: anillo en el origen y destino, estela del recorrido y destello de la ficha ----------
const FXL=[];
function FXclear(){if(!scene)return;while(FXL.length)scene.world.remove(FXL.pop().g);}
function trailFx(a,gg,spd){if(!scene||!a)return;const sub=gg.pending&&gg.pending.sub,qh=sub&&sub.queue&&gg.chars[sub.queue[0]];let from=null,to=null,col=0xffd34a,id=null;
  if((a.type==='MOVE_CHAR'||a.type==='PERSONAL_MOVE')&&a.dest){const c=gg.chars[a.char||(sub&&sub.request&&sub.request.char)||(sub&&sub.queue&&sub.queue[0])];if(c){from={x:c.x,y:c.y};id=c.id;}to=a.dest;}
  else if(a.type==='ATTACK'&&gg.chars[a.target]){from=qh||null;to=gg.chars[a.target];col=0xff5050;id=a.target;}
  else if((a.type==='DEPLOY'||a.type==='DECOY_PLACE')&&a.x!==undefined)to={x:a.x,y:a.y};
  else{const f=focusPt(a,gg);if(f)to=f;col=0x66ccff;}
  if(!to)return;const grp=new THREE.Group(),mk=(r,c)=>{const m=new THREE.Mesh(new THREE.RingGeometry(r*.78,r,40),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.85,depthTest:false,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.renderOrder=9;return m;};
  const T1=toScene(to.x,to.y,to.z||0),r1=mk(.5,col);r1.position.set(T1.x,.08,T1.z);grp.add(r1);
  if(from){const F=toScene(from.x,from.y,from.z||0),r0=mk(.35,0xffffff);r0.position.set(F.x,.08,F.z);grp.add(r0);
    const dx=T1.x-F.x,dz=T1.z-F.z,len=Math.hypot(dx,dz);if(len>.05){const pl=new THREE.Mesh(new THREE.PlaneGeometry(len,.09),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.85,depthTest:false,side:THREE.DoubleSide}));pl.rotation.x=-Math.PI/2;pl.renderOrder=9;
      const holder=new THREE.Group();holder.position.set((F.x+T1.x)/2,.08,(F.z+T1.z)/2);holder.rotation.y=-Math.atan2(dz,dx);holder.add(pl);grp.add(holder);}}
  scene.world.add(grp);FXL.push({g:grp,t0:performance.now(),dur:6500/(spd||+CFG.aiSpeed||1)});if(id&&pieces[id])pieces[id].userData.flash=1;}
function fxStep(now){for(let i=FXL.length-1;i>=0;i--){const f=FXL[i],k=(now-f.t0)/f.dur;if(k>=1){scene.world.remove(f.g);FXL.splice(i,1);continue;}const o=k<.7?.85:.85*(1-(k-.7)/.3);f.g.traverse(m=>{if(m.material)m.material.opacity=o*(.75+.25*Math.sin(now/180));});}}
async function aiStep(){if(aiBusy)return;const la=legalActions(g);if(!la.length){renderBar();return;}const p=g.pending.player;
  const POL=(g.le&&policyLE&&policyLE.legend)||(g.meter&&g.meter.ko&&policyKO?(p===g.aggressor?policyKO.aggressor:policyKO.sentinel):policy);
  const rq=g.pending.sub&&g.pending.sub.request,ctx={request:rq,char:rq&&rq.char};let a;
  if(CFG.diff==='easy'&&la.length>1&&!(rec&&rec.tutorial)&&Math.random()<0.4)a=la[Math.random()*la.length|0];
  else if(CFG.diff==='hard'&&POL.best)a=la[POL.best(g,la,p,ctx).idx];
  else a=la[POL.choose(g,la,p,ctx,Math.random,!g.le&&!(g.meter&&g.meter.ko&&policyKO),(g.meter&&g.meter.ko&&policyKO)?0.4:1).idx]; // Normal en KO: muestreo con temperatura 0.4 (a 1.0 el Agresor no gana: la política entrenada es poco nítida)
  if(CFG.aiExplain&&EXPLAIN.has(a.type)&&a.type!=='END_ACTIVATION'){const tg=a.target&&g.chars[a.target];toast('🤖 '+label(a)+(tg?' → '+tg.unit:''),1800/(+CFG.aiSpeed||1));}
  aiBusy=true;try{
    if(rec){if(g.pending.type==='ORDER_CHOICE'||!RIV)RIV={start:rec.acts.length,end:rec.acts.length};lastActor='ai';}   // empieza un nuevo tramo del rival (para 🎬)
    await camFollow(a,g);await ployPre(a);trailFx(a,g);
    const r0=g.rngState;apply(g,a);recAct(a,r0,'ai');if(RIV&&rec)RIV.end=rec.acts.length;
  }finally{aiBusy=false;}
  tick();}
// Cámara guía: durante el turno de la IA la cámara va al lugar donde actúa (velocidad ×1/2 o normal según Ajustes)
function focusPt(a,gg){const ch=id=>gg.chars[id];if(a.dest&&a.dest.x!==undefined)return a.dest;if(a.x!==undefined&&a.y!==undefined)return{x:a.x,y:a.y};
  const cur=gg.current&&Object.values(gg.chars).find(c=>c.unit===gg.current&&c.owner===gg.active&&!c.defeated&&c.placed!==false);
  if(a.target&&ch(a.target)){const t=ch(a.target);return cur?{x:(cur.x+t.x)/2,y:(cur.y+t.y)/2}:t;}
  if(a.char&&ch(a.char))return ch(a.char);if(a.id&&ch(a.id))return ch(a.id);
  const ob=a.obj&&(gg.objectives||[]).find(o=>o.id===a.obj);if(ob)return ob;
  return cur||null;}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function camFollow(a,gg,force,sp){const spd=(sp||+CFG.aiSpeed||1)*(CFG.fastFx?3:1);if(!scene||(!CFG.aiCam&&!force))return;const q=focusPt(a,gg);
  if(q&&(!lastCam||Math.hypot(q.x-lastCam.x,q.y-lastCam.y)>30)){scene.focus(q.x,q.y);lastCam={x:q.x,y:q.y};await sleep(520/spd+260);}
  else await sleep(220/spd);}
// ---------- selección en el tablero (apilamiento estilo Combat Commander) ----------
let MEAS=null; // regla 271: modo Medir (📏): toca dos personajes para ver la distancia entre peanas en cualquier momento
function measTap(ray){const hits=ray.intersectObjects(scene.world.children,true).filter(h=>h.object.userData.charId);const id=hits.length?hits[0].object.userData.charId:null;if(!id||!g.chars[id])return;
  if(!MEAS.a||MEAS.a===id){MEAS.a=id;toast(T('Medir: toca el segundo personaje'),1800);return;}
  const A=g.chars[MEAS.a],B=g.chars[id],d=GeoU.gap(A,B),band=GeoU.rangeBand(A,B);MEAS.a=null;
  toast(`${T('Distancia')}: ${(d/25.4).toFixed(1)}" · ${band?T('Alcance')+' '+band:T('más de Alcance 5')}`,4200);}
// Doble toque: sobre una ficha o una zona del mapa se despliegan TODAS las unidades que hay allí (con zoom de su carta)
let LT=null;
function zoomImg(src){if(!src)return;const z=document.createElement('div');z.id='zoom';z.innerHTML=`<img src="${src}">`;z.onclick=()=>z.remove();document.body.appendChild(z);}
function unitImg(unit){const d=DATA&&DATA[unit];return d&&(d.img||d.imgS);}
async function stackView(ids,title){const html=ids.map(id=>{const c=g.chars[id],d=DATA[c.unit],U=g.players[c.owner].units[c.unit];return`<div class="stk"><img src="${d?d.imgS:''}"><div style="flex:1"><b>${c.unit}</b><div style="color:var(--mu)">${c.owner===me?T('Tuya'):T('Rival')} · ${U.damage}/${U.stamina}${U.wounded?' · '+T('Herido'):''}</div></div><div class="bt"><button data-z="${c.unit}">${T('Ver carta')}</button></div></div>`;}).join('');
  return new Promise(res=>{mbox.innerHTML=`<h3>${title}</h3>${html}<div id="mrow"><button id="mx">✕</button></div>`;
    mbox.querySelectorAll('button[data-z]').forEach(b=>b.onclick=()=>zoomImg(unitImg(b.dataset.z)));mbox.querySelector('#mx').onclick=()=>{modal.classList.remove('on');res();};modal.classList.add('on');});}
async function dblTap(ray){if(!g||modal.classList.contains('on'))return false;
  const hits=ray.intersectObjects(scene.world.children,true).filter(h=>h.object.userData.charId);let ids=[...new Set(hits.map(h=>h.object.userData.charId))];
  const plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),pt=new THREE.Vector3();ray.ray.intersectPlane(plane,pt);const gx=pt.x/S+450,gy=pt.z/S+450;
  const near=Object.values(g.chars).filter(c=>c.placed!==false&&!g.players[c.owner].units[c.unit].defeated&&Math.hypot(c.x-gx,c.y-gy)<70).map(c=>c.id);
  ids=[...new Set([...ids,...near])];if(!ids.length)return false;await stackView(ids,T('Unidades en esta zona'));return true;}
async function onPick(ray){const nowT=performance.now(),dbl=LT&&nowT-LT<380;LT=nowT;if(dbl&&!MEAS&&await dblTap(ray)){LT=0;return;}
  if(MEAS&&g)return measTap(ray);if(!g||!g.pending||g.pending.player!==me||busy||modal.classList.contains('on'))return;
  const hits=ray.intersectObjects(scene.world.children,true).filter(h=>h.object.userData.charId);const ids=[...new Set(hits.map(h=>h.object.userData.charId))];
  const plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),pt=new THREE.Vector3();ray.ray.intersectPlane(plane,pt);const gx=pt.x/S+450,gy=pt.z/S+450;
  // objetivos de ataque posibles
  const tgt=actions.filter(a=>a.target);const tids=ids.filter(id=>tgt.some(a=>a.target===id));
  if(tids.length){let id=tids[0];if(tids.length>1){id=await pickStack(tids,T('Elegir objetivo'));if(!id)return;}
    const opts=tgt.filter(a=>a.target===id);let a=opts.length===1?opts[0]:await chooseAct(opts);if(!a)return;
    if(CFG.confirmAttack&&a.type==='ATTACK'){const okk=await attackPreview(a);if(!okk)return;}
    return doAct(a);}
  const dst=actions.filter(a=>posOf(a));if(dst.length){let best=null,bd=1e9;for(const a of dst){const q=posOf(a),d=Math.hypot(q.x-gx,q.y-gy);if(d<bd){bd=d;best=a;}}if(best&&bd<60)return doAct(best);}
  if(ids.length){selected=ids[0];const c=g.chars[selected];const d=DATA[c.unit];if(d)showCard(d);sync();}}
async function attackPreview(a){const pd=g.pending,s0=pd.sub,AU=g.players[me].units[pd.unit],tc=g.chars[a.target],DU=g.players[tc.owner].units[tc.unit];
  const ac=s0&&s0.queue&&g.chars[s0.queue[0]],gap=ac?GeoU.gap(ac,tc):0,reach=(gap/GeoU.rangeMM(1)).toFixed(1);const as=AU.stance&&AU.stance[a.kind],ds=DU.stance&&(DU.stance[a.kind]||DU.stance.melee);
  const html=`<div><b>${a.kind==='melee'?T('Cuerpo a cuerpo'):T('A distancia')}</b> · ${T('Distancia')}: ${reach} ${T('alcances')}</div>`+(as&&ds?`<div>${T('Dados de ataque')}: <b>${as.atk}</b> · ${T('Dados de defensa')}: <b>${ds.def}</b></div>`:'')+`<div>${T('Daño actual')}: ${DU.damage}/${DU.stamina}${DU.wounded?' ('+T('Herido')+')':''}</div>`;
  const v=await popup(T('Atacar a {0}',DU.name),html,[{label:T('Cancelar'),v:0},{label:T('Confirmar'),pri:1,v:1}],true);return !!v;}
async function chooseAct(opts){const r=await popup(T('Elegir acción'),'',opts.map(o=>({label:label(o),v:o})),true);return r;}
async function pickStack(ids,title){const html=ids.map(id=>{const c=g.chars[id],d=DATA[c.unit];return`<div class="stk"><img src="${d?d.imgS:''}"><div style="flex:1"><b>${c.unit}</b></div><button data-id="${id}">Elegir</button></div>`;}).join('');
  return new Promise(res=>{mbox.innerHTML=`<h3>${title}</h3>${html}<div id="mrow"><button id="mx">✕</button></div>`;
    mbox.querySelectorAll('button[data-id]').forEach(b=>b.onclick=()=>{modal.classList.remove('on');res(b.dataset.id);});mbox.querySelector('#mx').onclick=()=>{modal.classList.remove('on');res(null);};modal.classList.add('on');});}
function showCard(d){const i=$('info');i.classList.remove('hide');const old=i.querySelector('img.card');if(old)old.remove();const im=document.createElement('img');im.className='card';im.src=d.img;i.appendChild(im);}
// ---------- inicio ----------

// ---------- pantalla de inicio: partidas guardadas ----------
async function savesPopup(){const draw=()=>{const L=X.listSaves();return new Promise(res=>{
  const rows=L.map((x,i)=>{const r=x.rec,nm=(r.teams||[]).flatMap(t=>(t.names||t||[]).slice?(t.names||[]):[]).slice(0,4).join(', ');const d=x.t?new Date(x.t).toLocaleString():'';
    return`<div class="stk"><div style="flex:1"><b>${d||T('Partida guardada')}</b><div style="color:var(--mu)">${x.n||0} ${T('acciones')} · ${r.diff||''}${r.map!=null?' · '+T('mapa')+' '+r.map:''}</div><div style="color:var(--mu);font-size:.85em">${nm}</div></div><div class="bt"><button class="pri" data-c="${i}">${T('Continuar')}</button><button data-d="${i}">🗑</button></div></div>`;}).join('');
  mbox.innerHTML=`<h3>${T('Partidas guardadas')}</h3>${rows||'<div>'+T('No hay partida guardada.')+'</div>'}<div id="mrow"><button id="mx">✕</button></div>`;
  mbox.querySelectorAll('button[data-c]').forEach(b=>b.onclick=()=>{modal.classList.remove('on');$('menu').classList.add('hide');resumeGame(L[+b.dataset.c].rec);res();});
  mbox.querySelectorAll('button[data-d]').forEach(b=>b.onclick=async()=>{X.deleteSave(L[+b.dataset.d].rec.seed);res();await draw();});
  mbox.querySelector('#mx').onclick=()=>{modal.classList.remove('on');$('bCont').classList.toggle('hide',!X.listSaves().length);res();};modal.classList.add('on');});};await draw();}
// ---------- entrenamiento de la IA entre partidas (IA contra IA, autoaprendizaje REINFORCE) ----------
async function trainPopup(){if(!DATA){toast(T('Cargando…'));return;}
  const n=await popup(T('Entrenar la IA'),T('La IA jugará contra sí misma y aprenderá de cada partida (política y elección de equipo). Se guarda en este dispositivo y se usa en las partidas contra la IA. Puede tardar unos minutos; mantén la pantalla encendida.'),[{label:T('Cancelar'),v:0},{label:'10',v:10},{label:'50',v:50},{label:'200',v:200}],true);if(!n)return;
  if(!policy)policy=await loadPolicy();let stop=false,done=0,w=[0,0];const t0=performance.now();
  const paint=()=>{mbox.innerHTML=`<h3>${T('Entrenando la IA…')}</h3><div>${done}/${n} ${T('partidas')} · ${T('victorias')} J1 ${w[0]} / J2 ${w[1]}</div><div style="margin:8px 0;height:10px;background:#222b3b;border-radius:5px"><div style="height:100%;width:${100*done/n}%;background:var(--ac);border-radius:5px"></div></div><div style="color:var(--mu);font-size:.85em">${T('Partidas aprendidas en total')}: ${policy.games} · ${((performance.now()-t0)/1000)|0}s</div><div id="mrow"><button id="mx">${done<n?T('Parar y guardar'):T('Cerrar')}</button></div>`;mbox.querySelector('#mx').onclick=()=>{stop=true;modal.classList.remove('on');};modal.classList.add('on');};
  paint();const save=()=>{try{localStorage.setItem('sp_policy',JSON.stringify(policy.toJSON()));}catch(e){}};
  const I=squadInfo();
  while(done<n&&!stop){const seed=(Math.random()*1e9)|0;try{const T0=aiTeam(seed,[]),T1=aiTeam(seed+1,T0);
      const r=playGame({mk:sd=>newGame(config(sd,[T0,T1],null)),policies:[policy,policy],seed,rng:Math.random,learn:true,maxSteps:1500});
      if(r.winner!=null){w[r.winner]++;const a=T0.flatMap(q=>q.names),b=T1.flatMap(q=>q.names);policy.squads.observe(a,b,I,r.winner===0?1:0);policy.squads.observe(b,a,I,r.winner===1?1:0);}}catch(e){console.error(e);}
    done++;if(done%3===0||done===n)save();paint();await new Promise(r=>setTimeout(r,0));}
  save();if(!stop){paint();toast(T('Entrenamiento guardado'),2200);}}
// ---------- versión de interfaz: móvil / tableta / PC y vertical / horizontal ----------
function devClass(){const w=innerWidth,h=innerHeight,b=document.body.classList,mn=Math.min(w,h),small=mn<600,tab=!small&&mn<1000;
  b.toggle('dev-phone',small);b.toggle('dev-tablet',tab);b.toggle('dev-pc',!small&&!tab);b.toggle('land',w>h);b.toggle('port',w<=h);
  const lp=small&&w>h;const was=b.contains('land-phone');b.toggle('land-phone',lp);if(lp!==was&&g&&g.pending&&!replayMode)try{renderBar();}catch(e){}}
addEventListener('resize',devClass);addEventListener('orientationchange',devClass);devClass();

// ---------- robustez: registro de errores local, guardado al salir de la pestaña, sin conexión y calidad adaptativa ----------
try{const ELOG=()=>JSON.parse(localStorage.getItem('sp_errors')||'[]');const pushE=m=>{try{const L=ELOG();L.push({t:new Date().toISOString(),m:String(m).slice(0,300)});while(L.length>20)L.shift();localStorage.setItem('sp_errors',JSON.stringify(L));}catch(e){}};
  addEventListener('error',e=>pushE((e.message||'error')+' @'+(e.filename||'').split('/').pop()+':'+e.lineno));addEventListener('unhandledrejection',e=>pushE('promesa: '+(e.reason&&e.reason.message||e.reason)));}catch(e){}
const saveNow=()=>{try{if(!session&&rec&&g&&g.winner==null&&!rec.tutorial&&rec.acts.length)X.saveGame({...rec,diff:CFG.diff});}catch(e){}};
addEventListener('pagehide',saveNow);document.addEventListener('visibilitychange',()=>{if(document.hidden)saveNow();});
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){const hadCtl=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{const chk=()=>reg.update().catch(()=>{});
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')chk();});window.addEventListener('pageshow',chk);setInterval(chk,30*60*1000);}).catch(()=>{});
  // Actualización automática (escritorio y móvil): al llegar una versión nueva se recarga sola si estás en el menú; en partida sale el aviso y se recarga al volver al menú (nunca a mitad de una partida).
  let reloading=false;const inMenu=()=>{const m=document.getElementById('menu');return !m||!m.classList.contains('hide');};
  const doReload=()=>{if(reloading)return;reloading=true;location.reload();};
  const bar=()=>{if(document.getElementById('updBar'))return;
    const b=document.createElement('div');b.id='updBar';b.style.cssText='position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));z-index:99999;background:#16203a;border:2px solid #f0c24b;border-radius:12px;padding:10px 12px;display:flex;align-items:center;gap:10px;color:#eef;font-size:15px';
    b.innerHTML='<span style="flex:1">Hay una versión nueva (se aplicará al volver al menú)</span><button id="updGo" style="background:#f0c24b;color:#111;border:0;border-radius:8px;padding:8px 14px;font-weight:700">Actualizar</button><button id="updX" style="background:none;border:0;color:#aab;font-size:20px;padding:4px 8px">✕</button>';
    document.body.appendChild(b);b.querySelector('#updGo').onclick=doReload;b.querySelector('#updX').onclick=()=>b.remove();};
  let pendingUpd=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!hadCtl)return;if(inMenu())doReload();else{pendingUpd=true;bar();}});
  setInterval(()=>{if(pendingUpd&&inMenu())doReload();},2000);}
// Modo sin conexión: indicador y descarga silenciosa del paquete esencial (código, datos, mapas, cartas) la primera vez y tras cada versión nueva, para poder jugar sin red sin pasar por el menú.
(()=>{if(!('serviceWorker' in navigator)||!location.protocol.startsWith('http'))return;
  const badge=()=>{let b=document.getElementById('offBadge');if(!navigator.onLine){if(!b){b=document.createElement('div');b.id='offBadge';b.textContent='📴 Sin conexión · jugando con lo descargado';b.style.cssText='position:fixed;top:calc(4px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:99998;background:#3a2a16;border:1px solid #f0c24b;color:#fde9b0;border-radius:10px;padding:3px 10px;font-size:12px;pointer-events:none';document.body.appendChild(b);}}else if(b)b.remove();};
  window.addEventListener('online',()=>{badge();silent();});window.addEventListener('offline',badge);
  async function silent(){try{if(!navigator.onLine)return;const reg=await navigator.serviceWorker.ready;const w=reg.active||navigator.serviceWorker.controller;if(!w)return;const L=(await (await fetch('precache.json',{cache:'no-cache'})).json()).core;if(!L||!L.length)return;w.postMessage({t:'precache',urls:L,silent:1});}catch(e){}}
  window.addEventListener('load',()=>{badge();setTimeout(silent,4000);});})();
async function offlinePopup(){if(!('serviceWorker' in navigator)||!location.protocol.startsWith('http')){await ok(T('Este navegador no permite el modo sin conexión (hace falta abrir el juego desde su dirección web).'));return;}
  const st=navigator.storage&&navigator.storage.estimate?await navigator.storage.estimate():null;const free=st?`${((st.quota-st.usage)/1048576)|0} MB ${T('libres')}`:'';
  const v=await popup(T('Jugar sin conexión'),`<div>${T('Esencial')}: ${T('código, datos de unidades, mapas y cartas (unos 40 MB).')}</div><div>${T('Completo')}: ${T('además modelos 3D y texturas (unos 360 MB). Los PDF de reglas y la calidad máxima no se descargan; lo que veas se guarda solo.')}</div><div style="color:var(--mu)">${free}</div>`,[{label:T('Cancelar'),v:0},{label:T('Esencial'),v:'core'},{label:T('Completo'),pri:1,v:'full'}],true);if(!v)return;
  let list;try{list=(await (await fetch('precache.json')).json())[v];}catch(e){await ok(T('No se pudo leer la lista de archivos.'));return;}
  const reg=await navigator.serviceWorker.ready;let fin=false;const paint=(d,t,f)=>{mbox.innerHTML=`<h3>${T('Descargando…')}</h3><div>${d}/${t}${f?' · '+f+' '+T('fallos'):''}</div><div style="margin:8px 0;height:10px;background:#222b3b;border-radius:5px"><div style="height:100%;width:${100*d/t}%;background:var(--ac);border-radius:5px"></div></div><div id="mrow"><button id="mx">${d>=t?T('Cerrar'):T('Segundo plano')}</button></div>`;mbox.querySelector('#mx').onclick=()=>modal.classList.remove('on');modal.classList.add('on');};
  navigator.serviceWorker.addEventListener('message',e=>{const m=e.data;if(m&&m.t==='pc'){if(modal.classList.contains('on'))paint(m.done,m.total,m.fail);if(m.end){fin=true;toast(T('Listo para jugar sin conexión'),3000);}}});
  try{if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist();}catch(e){}
  paint(0,list.length,0);(reg.active||navigator.serviceWorker.controller).postMessage({t:'precache',urls:list});}
const AQ={n:0,s:0,pr:Q.pr};
let lastFocus=null;
function startUI(){$('menu').classList.add('hide');for(const id of ['top','info','log','bar'])$(id).classList.remove('hide');$('emotes').classList.toggle('hide',!session);$('rbar').classList.add('hide');
  $('info').classList.toggle('compact',innerWidth<700);if(innerWidth<700||innerHeight<520)$('log').classList.add('hide');if(!scene){scene=createScene($('c'),Q,onPick);}buildPieces();logSeen=0;LOGS.length=0;renderLog();finished=false;turnKey=null;lastFocus=null;targetable=new Set();
  scene.R.setPixelRatio(CFG.battery?1:Q.pr);let last=performance.now();
  scene.R.setAnimationLoop(now=>{if(CFG.battery&&now-last<33)return;const dt=Math.min(.1,(now-last)/1000||.016);last=now;scene.ctl.update();{AQ.n++;AQ.s+=dt;if(AQ.n>=90){const avg=AQ.s/AQ.n;AQ.n=0;AQ.s=0;if(avg>.034&&AQ.pr>1){AQ.pr=Math.max(1,AQ.pr-.5);scene.R.setPixelRatio(AQ.pr);}else if(avg<.02&&AQ.pr<Q.pr&&!CFG.battery){AQ.pr=Math.min(Q.pr,AQ.pr+.25);scene.R.setPixelRatio(AQ.pr);}}}
    const foes={};for(const i in g.chars){const c=g.chars[i];(foes[c.owner]=foes[c.owner]||[]).push(c);}
    for(const k in pieces){const p=pieces[k],c=g.chars[k];if(!c)continue;
      if(!p.userData.model)billboard(p,scene.cam);else{const e=(foes[1-c.owner]||[])[0];if(e)p.userData.model.rotation.y=Math.atan2(e.x-c.x,e.y-c.y);}
      const t=p.userData.target;if(t&&c.placed!==false){const dx=t.x-p.position.x,dz=t.z-p.position.z,d=Math.hypot(dx,dz),f=1-Math.pow(.0006,dt);p.position.x+=dx*f;p.position.z+=dz*f;p.position.y=t.y+(d>.02?Math.min(.22,d*.45):0);}
      if(p.userData.flash>0){p.userData.flash=Math.max(0,p.userData.flash-dt*3);const sc=1+.3*p.userData.flash;p.scale.set(sc,sc,sc);}}
    fxStep(now);if(markers&&markers.userData.mat)markers.userData.mat.opacity=.55+.35*Math.sin(now/200);
    scene.R.render(scene.sc,scene.cam);});}
let policyKO=null;async function loadPolicyKO(){try{const r=await fetch('data/policy_ko.json');if(r.ok){const j=await r.json();policyKO={aggressor:Policy.fromJSON(j.aggressor,FKO),sentinel:Policy.fromJSON(j.sentinel,FKO)};}}catch(e){}}
let policyLE=null;async function loadPolicyLE(){try{const r=await fetch('data/policy_le.json');if(r.ok){const j=await r.json();policyLE={cadre:Policy.fromJSON(j.cadre),legend:Policy.fromJSON(j.legend)};}}catch(e){}}
async function loadPolicy(){loadPolicyLE();loadPolicyKO();let base=null;try{const r=await fetch('data/policy.json');if(r.ok)base=Policy.fromJSON(await r.json());}catch(e){}
  try{const s=localStorage.getItem('sp_policy');if(s){const loc=Policy.fromJSON(JSON.parse(s));if(!base)return loc;if(loc.squads.n>base.squads.n)base.squads=loc.squads;}}catch(e){}return base||new Policy();}
// ---------- tutorial guiado (no bloquea la partida) ----------
const L2=(es,en)=>getLang()==='en'?en:es;
const mineNow=()=>g&&g.pending&&g.pending.player===me&&g.winner==null;
const TUT=[
 {id:'welcome',hl:'#c',when:()=>true,text:()=>L2('<b>Bienvenido.</b> Arrastra para girar la cámara, pellizca para acercar y toca una ficha para ver su carta. Cada jugador activa sus unidades por turnos.','<b>Welcome.</b> Drag to rotate the camera, pinch to zoom and tap a piece to see its card. Players take turns activating units.')},
 {id:'meter',hl:'#meter',when:()=>true,text:()=>L2('Arriba está el <b>medidor de Confrontación</b>. Los cilindros dorados del tablero son <b>objetivos</b>: controlarlos al final de tu turno te da ventaja.','The <b>Struggle meter</b> is at the top. The golden cylinders on the board are <b>objectives</b>: controlling them at the end of your turn gives you the edge.')},
 {id:'deck',hl:'#bar',when:()=>mineNow()&&g.pending.type==='ORDER_CHOICE',text:()=>L2('Cada turno <b>revelas una carta de Orden</b>: dice qué unidad se activa. Pulsa «Revelar carta de Orden».','Each turn you <b>reveal an Order card</b> that says which unit activates. Press “Reveal an Order card”.')},
 {id:'revealed',hl:'#bar',when:()=>mineNow()&&g.pending.type==='REVEALED_UNIT',text:()=>L2('Puedes <b>activar</b> la unidad o guardarla en la <b>reserva</b> pagando Fuerza. Activa por ahora.','You can <b>activate</b> the unit or put it in <b>reserve</b> by paying Force. Activate for now.')},
 {id:'act',hl:'#bar',when:()=>mineNow()&&g.pending.type==='ACTIVATION'&&!g.pending.sub,text:()=>L2('Una activación tiene <b>2 acciones distintas</b>: Movimiento, Combate, Concentración, Recuperación… Elige «Movimiento».','An activation has <b>2 different actions</b>: Move, Combat, Focus, Recover… Pick “Move”.')},
 {id:'move',hl:null,when:()=>mineNow()&&actions.some(a=>a.type==='MOVE_CHAR'),text:()=>L2('Los <b>puntos dorados</b> son destinos válidos. Toca uno para mover al personaje (o «Saltar» para dejarlo).','The <b>golden dots</b> are valid destinations. Tap one to move the character (or “Skip” to leave it).')},
 {id:'attack',hl:null,when:()=>mineNow()&&actions.some(a=>a.target),text:()=>L2('Los enemigos al alcance se marcan en <b>rojo</b>. Toca uno para atacar: verás un resumen y luego los <b>dados</b> (impacto ✦, crítico ✹, pericia ◆).','Enemies in range are ringed in <b>red</b>. Tap one to attack: you will see a summary and then the <b>dice</b> (hit ✦, crit ✹, expertise ◆).')},
 {id:'force',hl:'#info',when:()=>g.turn>=2&&mineNow(),text:()=>L2('El panel izquierdo muestra tu <b>Fuerza</b> y el daño de tus unidades. La Fuerza paga reservas y capacidades; se recupera al renovar el mazo.','The left panel shows your <b>Force</b> and your units\' damage. Force pays for reserves and abilities and refreshes when the deck renews.')},
 {id:'goal',hl:'#top',when:()=>g.turn>=3&&mineNow(),text:()=>L2('<b>Objetivo:</b> gana quien reclame <b>2 confrontaciones</b>. ¡Ya sabes lo básico! Puedes cerrar este tutorial cuando quieras.','<b>Goal:</b> the first to claim <b>2 confrontations</b> wins. You know the basics now! Close this tutorial whenever you like.')},
];
let coachBusy=false;
function coachCheck(){if(!tut||coachBusy||!g)return;for(let i=0;i<TUT.length;i++){const st=TUT[i];if(tut.shown.has(st.id)||!st.when())continue;tut.shown.add(st.id);coachBusy=true;X.tutorialStep(i);
  const el=$('coach');el.innerHTML=`<div>${st.text()}</div><div class="cb2"><button id="cSkip">${T('Saltar tutorial')}</button><button class="pri" id="cOk">${T('Entendido')}</button></div>`;el.classList.remove('hide');
  const h=st.hl&&document.querySelector(st.hl);if(h&&st.hl!=='#c')h.classList.add('hl');
  const close=(all)=>{el.classList.add('hide');if(h)h.classList.remove('hl');coachBusy=false;if(all)tut=null;};
  $('cOk').onclick=()=>close(false);$('cSkip').onclick=()=>close(true);return;}}
// ---------- partidas ----------
function recFromCfg(seed,teams,extra){return{seed,teams,acts:[],diff:CFG.diff,t:Date.now(),...extra};}
async function startAI({teams,seed,daily=false,tutorial=false,camp=false}={}){if(!camp)window.__camp=null;unlockAudio();me=0;session=null;replayMode=false;finished=false;learned=false;seed=seed??((Math.random()*1e9)|0);
  const mine=teams?teams[0]:await chooseTeam(lcg(seed));const ai=teams?teams[1]:aiTeam(seed,mine);aiTeams=[mine,ai];
  const mapId=await loadMap(daily||tutorial?null:pickMap(seed));curMap=mapId;rec=recFromCfg(seed,[mine,ai],{daily,tutorial,map:mapId});RNGS=[];RIV=null;TURN0=0;lastActor=null;lastCam=null;tut=tutorial?{shown:new Set()}:null;
  g=startGame(newGame(config(seed,[mine,ai],mapId)));startUI();window.__g=g;await tick();}

// Selector de cadre (LE): 2 Secundarias + 2 Apoyo de la misma Era, SP <= límite de la misión, sin nombres únicos repetidos
async function chooseCadre(title,limit,taken,rnd,auto=false){const I=squadInfo();const roleOf2=n=>I[n].role==='Support'?'Supporting':I[n].role;
  const eras=[...new Set(Object.values(I).flatMap(i=>i.eras||[]))].sort();const free=n=>!taken.some(t=>t===n||(I[t]&&I[t].unique===I[n].unique));
  const randomCadre=()=>{for(let t=0;t<600;t++){const era=eras[(rnd()*eras.length)|0];const pool=r=>Object.keys(I).filter(n=>roleOf2(n)===r&&(I[n].eras||[]).includes(era)&&free(n));
    const ps=pool('Secondary'),pu=pool('Supporting');if(ps.length<2||pu.length<2)continue;const pk=(a,x)=>a.splice((rnd()*a.length)|0,1)[0];
    const names=[pk(ps),pk(pu),pk(ps),pk(pu)];if(!validateCadre(names,I,era,limit,[]).length)return{names,era};}return null;};
  let st=randomCadre()||{names:['','','',''],era:eras[0]},msg='';
  if(auto&&st.names[0])return st.names;
  for(;;){const opt=(r,sel)=>'<option value="">—</option>'+Object.keys(I).filter(n=>roleOf2(n)===r&&(I[n].eras||[]).includes(st.era)).sort().map(n=>`<option value="${n}"${n===sel?' selected':''}>${n} (${I[n].points||'?'} SP)</option>`).join('');
    const sp=st.names.reduce((a,n)=>a+((I[n]&&I[n].points)||0),0);
    const html=`<div style="color:var(--mu);font-size:.85em;margin-bottom:6px">${T('2 Secundarias + 2 Apoyo de una misma Era. Límite: {0} SP.',limit)} · ${sp} SP</div>`+(msg?`<div style="color:#e88;font-size:.85em;margin-bottom:6px">${msg}</div>`:'')+
      `<div style="display:grid;gap:6px"><label>${T('Era')} <select id="cE">${eras.map(e=>`<option${e===st.era?' selected':''}>${e}</option>`).join('')}</select></label>`+
      ['Secondary','Supporting','Secondary','Supporting'].map((r,k)=>`<label>${T(ROLE_ES[r]||r)} <select class="cU">${opt(r,st.names[k])}</select></label>`).join('')+'</div>';
    const v=await popup(title,html,[{label:T('Aleatorio'),v:'r'},{label:T('Cambiar Era'),v:'e'},{label:T('Confirmar'),pri:1,v:'ok'}]);
    const era=mbox.querySelector('#cE').value,names=[...mbox.querySelectorAll('select.cU')].map(x=>x.value);
    if(v==='r'){st=randomCadre()||st;msg='';continue;}
    if(v==='e'){st={era,names:era===st.era?names:['','','','']};msg='';continue;}
    const err=validateCadre(names,I,era,limit,[]).concat(names.filter(n=>n&&!free(n)).map(n=>n+': ya está en el otro cadre.'));
    if(!err.length)return names;st={era,names};msg=err.join(' ');}}
// ---------- Legendary Encounters (2 cadres contra un Galactic Legend; la Legend la lleva la IA) ----------
async function startLEGame({mission='entrance',seed,pick=false}={}){window.__camp=null;unlockAudio();me=0;session=null;replayMode=false;finished=false;learned=false;seed=seed??((Math.random()*1e9)|0);rec=null;tut=null;
  let chosen=null;{const lim=mission==='guests'?17:16;const c0=await chooseCadre(T('Cadre 1 de 2'),lim,[],lcg(seed),!pick);const c1=await chooseCadre(T('Cadre 2 de 2'),lim,c0,lcg(seed+1),!pick);chosen=[c0,c1];}
  const LUD=await (await fetch('data/le_units.json')).json(),ORD=(await (await fetch('data/le_anakin_orders.json')).json()).cards;
  const r=lcg(seed),pickN=(role,n,used)=>{const c=Object.keys(DATA).filter(k=>DATA[k].role===role&&DATA[k].stances&&DATA[k].stances.length&&stancesOf(DATA[k])&&!used.has(k));const out=[];while(out.length<n&&c.length){const i=(r()*c.length)|0;out.push(c.splice(i,1)[0]);}out.forEach(x=>used.add(x));return out;};
  const used=new Set(),cad=k=>{const names=chosen?chosen[k]:[...pickN('Secondary',1,used),...pickN('Supporting',1,used),...pickN('Secondary',1,used),...pickN('Supporting',1,used)];return{force:4,units:names.map(n=>({...mkUnit(n),positions:undefined}))};};
  const lu=(n,id)=>{const d=LUD[n],st=d.stanceData.A;return{id,name:n,stamina:d.stamina,durability:d.durability,chars:d.chars||1,tags:d.tags,role:d.minion?'Minion':'Primary',abilityImpl:[],stances:{A:st},stance:st,minion:!!d.minion,base:40};};
  const orders=ORD.map(c=>({name:c.n,refresh:c.refresh,copies:typeof c.copies==='number'?c.copies:(c.n==='Into the Fray'?3:1)}));
  const mapId=await loadMap(null);curMap=mapId;
  // Modelos 3D de la Legend: el mod trae los de «General Anakin Skywalker» y «501st Clone Troopers» (mismo personaje/soldados); se usan para Anakin y los 501st Clone Veteran
  for(const [id,src] of [['anakin','General Anakin Skywalker'],['v501','501st Clone Troopers']])if(DATA[src]&&!DATA[id])DATA[id]={imgS:DATA[src].imgS,glb:DATA[src].glb,chars:DATA[src].chars,base:DATA[src].base};
  g=newLEGame({seed,deploy:true,mission,cadres:[cad(0),cad(1)],terrain:TERR,legend:{legendId:'anakin',force:7,orders,units:[lu('Anakin Skywalker, General of the Republic','anakin'),{...lu('501st Clone Veteran','v501'),chars:2}]}});
  startLE(g);startUI();window.__g=g;window.__la=()=>legalActions(g);window.__act=a=>{apply(g,a);return tick();};window.__ai=aiStep;window.__tick=tick;await tick();}
// ---------- Campañas de Key Operations (libro KO, Apéndice B) ----------
const CK='sp_campaign',OPNAME={trigger:'Trigger a Chain Reaction',extract:'Extract the Agent',jailbreak:'Jail Break!'};
let CAMP=null;
const campSave=()=>{try{localStorage.setItem(CK,JSON.stringify(CAMP))}catch(e){}};
const campLoad=()=>{try{const v=JSON.parse(localStorage.getItem(CK)||'null');return v&&v.c&&!v.c.concluded?v:null}catch(e){return null}};
const vetCands=names=>[...new Set(names)].filter(n=>DATA[n]&&['Primary','Secondary'].includes(DATA[n].role));
const optsHtml=(arr,sel)=>arr.map(([v,l])=>`<option value="${v}"${v===sel?' selected':''}>${l}</option>`).join('');
async function campaignMenu(){
  const sv=campLoad();
  if(sv){const v=await popup(T('Campaña'),T('Hay una Campaña en curso. ¿Continuar?'),[{label:T('Cerrar'),v:null},{label:T('Nueva Campaña'),v:'new'},{label:T('Continuar'),pri:1,v:'cont'}]);if(v==='cont'){CAMP=sv;return campPlayNext();}if(v!=='new')return;}
  const ops=Object.entries(OPNAME),pick=['trigger','extract','jailbreak','trigger'];let role='0',pk='';
  const html=`<div style="color:var(--mu);font-size:.85em">${T('Una Campaña son 3 Operaciones de Campaña + 1 Operación de Última Oportunidad. Experiencia: 1 por ganar, 2 por perder. Se acaba con la segunda derrota.')}</div>`+
   [1,2,3,4].map(i=>`<div class="set"><span>${i<4?T('Operación ')+i:T('Última Oportunidad')}</span><select data-i="${i-1}">${optsHtml(ops,pick[i-1])}</select></div>`).join('')+
   `<div class="set"><span>${T('Tu papel')}</span><select data-r="1">${optsHtml([['0',T('Aggressor')],['1',T('Sentinel')]],'0')}</select></div>`+
   `<div class="set"><span>${T('Pack de Ventajas')}</span><select data-pk="1">${optsHtml([['',T('Por papel (Veteran Operative / Savvy Guard)')],['isb_agent','ISB Agent'],['imperial_garrison_officer','Imperial Garrison Officer'],['rebel_freedom_fighter','Rebel Freedom Fighter'],['rebel_saboteur','Rebel Saboteur']],'')}</select></div>`;
  mbox.innerHTML='';const wait=popup(T('Nueva Campaña'),html,[{label:T('Cerrar'),v:null},{label:T('Elegir escuadras'),pri:1,v:'go'}]);
  mbox.querySelectorAll('select[data-i]').forEach(e=>e.onchange=()=>{pick[+e.dataset.i]=e.value;});mbox.querySelectorAll('select[data-r]').forEach(e=>e.onchange=()=>{role=e.value;});mbox.querySelectorAll('select[data-pk]').forEach(e=>e.onchange=()=>{pk=e.value;});
  if(await wait!=='go')return;
  const sd=(Math.random()*1e9)|0,mine=await chooseTeam(lcg(sd));const ai=aiTeam(sd,mine);aiTeams=[mine,ai];
  const myN=mine.flatMap(q=>q.names),aiN=ai.flatMap(q=>q.names),mc=vetCands(myN),ac=vetCands(aiN);
  if(!mc.length||!ac.length){toast(T('Cada escuadra necesita una Unidad Primaria o Secundaria para ser Veterana.'));return;}
  let vet=mc[0];const w2=popup(T('Unidad Veterana'),`<div class="set"><span>${T('Tu Veterano')}</span><select id="vsel">${optsHtml(mc.map(n=>[n,n]),mc[0])}</select></div>`,[{label:T('Cerrar'),v:null},{label:T('Empezar'),pri:1,v:'go'}]);
  mbox.querySelector('#vsel').onchange=e=>{vet=e.target.value;};if(await w2!=='go')return;
  const aggr=+role===0?0:1;const kind=r=>r;const vets=[{unit:vet,role:DATA[vet].role,pack:pk||undefined},{unit:ac[(Math.random()*ac.length)|0],role:null}];vets[1].role=DATA[vets[1].unit].role;
  CAMP={c:newCampaign({ops:pick.slice(0,3),lastChance:pick[3],aggressor:aggr,vets}),teams:[mine,ai]};campSave();return campPlayNext();}
async function campAdvantages(c,p){ // Ventajas: tirar 2 dados de defensa por Tier elegible (p.8) y elegir una
  const rng=new RNG((Math.random()*1e9)|0);const out=[];
  for(const t of unlockTiers(c,p)){const rr=rollUnlock(c,p,t,rng);if(!rr.choices.length)continue;
    const faceTxt=rr.dice?rr.dice.join(' + '):T('cualquiera');let sel=rr.choices[0];
    const w=popup(T('Desbloquear Ventaja')+' · Tier '+t,`<div style="color:var(--mu)">${T('Dados de defensa')}: ${faceTxt}</div><div class="set"><span>${T('Elige una')}</span><select id="asel">${optsHtml(rr.choices.map(n=>[n,n]),sel)}</select></div>`,[{label:T('No desbloquear'),v:null},{label:T('Desbloquear'),pri:1,v:'ok'}]);
    mbox.querySelector('#asel').onchange=e=>{sel=e.target.value;};if(await w==='ok'){unlock(c,p,t,sel,rr);out.push(sel);}}
  const P=c.players[p];if(P.unlocked.length){let act=P.active||P.unlocked[0].name;
    const w=popup(T('Ventaja Activa'),`<div class="set"><span>${T('Para la próxima Operación')}</span><select id="act">${optsHtml(P.unlocked.map(u=>[u.name,u.name]),act)}</select></div><div style="color:var(--mu);font-size:.8em">${T('Los efectos de las Ventajas (DOC18) se aplican a la Unidad Veterana durante la Operación.')}</div>`,[{label:T('OK'),pri:1,v:'ok'}]);
    mbox.querySelector('#act').onchange=e=>{act=e.target.value;};await w;setActive(c,p,act);}
  return out;}
async function campWellFunded(c){ // «Well-Funded» (DOC23): +1 SP y sustituir una Unidad Secundaria o de Apoyo (≠ Veterana) por otra de la misma Época
  const P=c.players[0];if(!P.swapPending)return;P.swapPending=false;const I=squadInfo(),teams=CAMP.teams[0];
  const opts=[];teams.forEach((q,i)=>[1,2].forEach(k=>{if(q.names[k]!==P.unit)opts.push({id:i+':'+k,i,k,label:`${T('Escuadra')} ${i+1} · ${k===1?T('Secundaria'):T('Apoyo')}: ${q.names[k]}`});}));
  if(!opts.length)return;let sel=opts[0].id,rep='';
  const cands=o=>{const q=teams[o.i],role=o.k===1?'Secondary':'Supporting',ch=teams.flatMap(t=>t.names).filter(n=>n!==q.names[o.k]);
    return candidates(role,ch,I,q.era).filter(n=>n!==q.names[o.k]).filter(n=>{const nm=[...q.names];nm[o.k]=n;return !validateSquad(nm,I,q.era,1).length;}).sort();};
  for(;;){const o=opts.find(x=>x.id===sel),L=cands(o);if(!L.includes(rep))rep='';
    const w=popup('Well-Funded',`<div style="color:var(--mu);font-size:.85em">${T('Tu strike team gana 1 SP. Puedes sustituir una Unidad Secundaria o de Apoyo por otra de la misma Época que cumpla los criterios de escuadra.')}</div><div class="set"><span>${T('Unidad a sustituir')}</span><select id="wfs">${optsHtml(opts.map(x=>[x.id,x.label]),sel)}</select></div><div class="set"><span>${T('Sustituir por')}</span><select id="wfr">${optsHtml([['','—'],...L.map(n=>[n,n])],rep)}</select></div>`,[{label:T('No sustituir'),v:'no'},{label:T('Sustituir'),pri:1,v:'ok'}]);
    mbox.querySelector('#wfs').onchange=e=>{sel=e.target.value;rep='';const L2=cands(opts.find(x=>x.id===sel));mbox.querySelector('#wfr').innerHTML=optsHtml([['','—'],...L2.map(n=>[n,n])],'');};mbox.querySelector('#wfr').onchange=e=>{rep=e.target.value;};
    const v=await w;if(v==='no')return;if(v==='ok'&&rep){teams[o.i].names[o.k]=rep;return;}}}
async function campPlayNext(){
  const c=CAMP.c,nx=nextOperation(c);if(!nx)return campEnd();
  const doAdv=c.results.length>0&&CAMP.advFor!==c.results.length; // una sola vez por Operación (al reanudar no se repiten las tiradas)
  if(doAdv){await campAdvantages(c,0);await campWellFunded(c);} // Ventajas del jugador humano antes del Setup (no antes de la 1ª Operación)
  const ai=c.players[1];if(doAdv){CAMP.advFor=c.results.length;try{const rng=new RNG((Math.random()*1e9)|0);for(const t of unlockTiers(c,1)){const rr=rollUnlock(c,1,t,rng);if(rr.choices.length)unlock(c,1,t,rr.choices[(Math.random()*rr.choices.length)|0],rr);}if(ai.unlocked.length&&!ai.active)setActive(c,1,ai.unlocked[0].name);}catch(e){}}
  campSave();
  await popup(T('Campaña'),`<b>${nx.kind==='lco'?T('Operación de Última Oportunidad'):T('Operación ')+(nx.index+1)}</b>: ${OPNAME[nx.name]||nx.name}<br>${T('Tu papel')}: ${c.aggressor===0?'Aggressor':'Sentinel'} · XP: ${c.players[0].xp}`,[{label:T('Jugar'),pri:1,v:1}]);
  window.__camp={op:nx.name,aggressor:c.aggressor,adv:[0,1].map(q=>{const nm=activeAdvantages(c,q);return nm.length?{unit:c.players[q].unit,names:[...nm],pack:c.players[q].pack}:null;})};
  await startAI({teams:CAMP.teams,camp:true});}
async function campAfter(){
  const c=CAMP.c,aggrWon=g.winner===g.aggressor;recordResult(c,aggrWon);campSave();
  const nx=nextOperation(c);
  await popup(T('Campaña'),`${T('Experiencia')}: ${T('tú')} ${c.players[0].xp} · IA ${c.players[1].xp}${nx?`<br>${T('Siguiente')}: ${nx.kind==='lco'?T('Operación de Última Oportunidad'):OPNAME[nx.name]||nx.name}`:''}`,[{label:T('OK'),pri:1,v:1}]);
  if(nx){window.__camp=null;return campPlayNext();}
  return campEnd();}
async function campEnd(){const c=CAMP.c;window.__camp=null;try{localStorage.removeItem(CK)}catch(e){}
  await popup(T('Campaña concluida'),`${T('Vencedor')}: ${c.victor===0?T('Tú'):'IA'}${c.degree?' · '+c.degree:''}<br>XP: ${c.players[0].xp} / ${c.players[1].xp}`,[{label:T('OK'),pri:1,v:1}]);}
window.__startAI=(o)=>startAI(o);window.__sync=()=>sync();
async function resumeGame(sv){unlockAudio();me=0;session=null;replayMode=false;learned=true;aiTeams=null;rec={...sv,acts:[]};tut=null;
  await loadMap(sv.map);curMap=sv.map==null?null:sv.map;g=startGame(newGame(config(sv.seed,sv.teams,sv.map)));RNGS=[];RIV=null;TURN0=0;lastActor=null;lastCam=null;for(const a of sv.acts){const r0=g.rngState,w=g.pending&&g.pending.player===0?'me':'ai';apply(g,a);rec.acts.push(a);RNGS.push({r:r0,w});}startUI();logSeen=g.log.length;window.__g=g;await tick();}
async function playReplay(r){replayMode=true;session=null;tut=null;me=0;await loadMap(r.map);curMap=r.map==null?null:r.map;g=startGame(newGame(config(r.seed,r.teams,r.map)));startUI();
  for(const id of ['bar','ask','info','emotes'])$(id).classList.add('hide');$('rbar').classList.remove('hide');let i=0,play=true,speed=700;
  $('rPlay').onclick=()=>{play=!play;$('rPlay').textContent=play?'⏸':'▶';};$('rSlow').onclick=()=>speed=Math.min(2500,speed*1.6);$('rFast').onclick=()=>speed=Math.max(60,speed/1.6);
  $('rExit').onclick=()=>{replayMode=false;$('rbar').classList.add('hide');showMenu();};$('rPlay').textContent='⏸';
  while(replayMode&&i<r.acts.length){if(!play){await new Promise(r=>setTimeout(r,100));continue;}
    try{apply(g,r.acts[i++]);}catch(e){console.error(e);break;}sync();
    for(const it of flushLog()){if(it.roll)await showDice(it.roll);else{noteFx(it.note);toast(it.note,1800);}}
    $('rInfo').textContent=`${i}/${r.acts.length} · ${T('Turno')} ${g.turn}`;await new Promise(r=>setTimeout(r,speed));}
  if(replayMode)toast('✔');}

// ---------- Historial: deshacer (↩) y ver de nuevo el turno del rival (🎬) ----------
// El estado del motor contiene generadores (no clonables), así que se reconstruye reproduciendo las acciones guardadas desde la semilla.
const rebuild=n=>{const gg=startGame(newGame(config(rec.seed,rec.teams,rec.map)));for(let i=0;i<n;i++)apply(gg,rec.acts[i]);return gg;};
function histOk(){return !!rec&&!session&&!replayMode&&!rec.tutorial&&g&&RNGS.length===rec.acts.length;}
function undoTarget(){if(!histOk()||!g.pending||g.pending.player!==me||aiBusy||busy)return null;let k=-1;for(let i=rec.acts.length-1;i>=TURN0;i--)if(RNGS[i]&&RNGS[i].w==='me'){k=i;break;}
  if(k<0)return null;const a=rec.acts[k];
  if(a.type==='REVEAL')return{why:T('No se puede deshacer: al revelar una carta del mazo has obtenido información oculta; deshacerlo permitiría elegir distinto sabiendo qué venía.')};
  if(RNGS[k].r!==g.rngState)return{why:T('No se puede deshacer más atrás: después de esa acción se resolvió algo aleatorio (dados, mazo…). Si se repitiera, el resultado podría ser distinto y el rival saldría beneficiado o perjudicado por el azar.')};
  return{k,a};}
function histBtns(){const u=$('bUndo'),r=$('bRival');if(!u||!r)return;const ok=histOk()&&g.pending&&g.pending.player===me;
  u.classList.toggle('hide',!(ok&&RNGS.slice(TURN0).some(x=>x&&x.w==='me')));r.classList.toggle('hide',!(histOk()&&RIV&&RIV.end>RIV.start));}
async function doUndo(){const u=undoTarget();if(!u){toast(T('No hay acciones tuyas que deshacer en este turno.'),2600);return;}if(u.why){toast(u.why,6000);return;}
  busy=true;try{g=rebuild(u.k);rec.acts.length=u.k;RNGS.length=u.k;if(RIV){if(RIV.start>u.k)RIV=null;else RIV.end=Math.min(RIV.end,u.k);}lastActor=null;lastCam=null;lastFocus=null;buildPieces();logSeen=g.log.length;window.__g=g;toast(T('Acción deshecha'),1800);}
  catch(e){console.error(e);toast('✕ '+e.message);}busy=false;sync();await tick();}
async function rivalReplay(){if(!histOk()||!RIV||RIV.end<=RIV.start||aiBusy||busy)return;
  const v=await popup(T('Ver de nuevo lo que hizo el rival'),T('La cámara te guiará por sus acciones.'),[{label:'🐢 ×1/2',v:2},{label:'▶ ×1',v:1},{label:T('Cerrar'),v:0}]);if(!v)return;
  const realG=g,realLog=logSeen,real={focus:lastFocus};let spd=v===2?0.5:1,play=true,stop=false;busy=true;replayMode=true;
  try{g=rebuild(RIV.start);logSeen=g.log.length;buildPieces();sync();
    for(const id of ['bar','ask','info','emotes'])$(id).classList.add('hide');$('rbar').classList.remove('hide');
    $('rPlay').textContent='⏸';$('rPlay').onclick=()=>{play=!play;$('rPlay').textContent=play?'⏸':'▶';};$('rSlow').onclick=()=>spd=Math.max(0.25,spd/1.6);$('rFast').onclick=()=>spd=Math.min(3,spd*1.6);$('rExit').onclick=()=>{stop=true;};
    lastCam=null;const n=RIV.end-RIV.start;
    for(let i=RIV.start;i<RIV.end&&!stop;i++){while(!play&&!stop)await sleep(100);if(stop)break;const a=rec.acts[i];$('rInfo').textContent=`🎬 ${i-RIV.start+1}/${n} · ${RNGS[i]&&RNGS[i].w==='me'?T('Tú'):T('Rival')}`;
      await camFollow(a,g,true,spd);trailFx(a,g,spd);apply(g,a);sync();
      for(const it of flushLog()){if(it.roll)await showDice(it.roll,spd);else{noteFx(it.note);toast(it.note,1800/spd);}}
      await sleep(600/spd);}
  }catch(e){console.error(e);}
  g=realG;logSeen=realLog;lastFocus=real.focus;lastCam=null;replayMode=false;busy=false;$('rbar').classList.add('hide');for(const id of ['bar','info'])$(id).classList.remove('hide');$('emotes').classList.toggle('hide',!session);
  buildPieces();window.__g=g;sync();renderBar();histBtns();}
function showMenu(){$('menu').classList.remove('hide');for(const id of ['top','info','log','bar','ask','emotes','coach','rbar'])$(id).classList.add('hide');$('bCont').classList.toggle('hide',!X.listSaves().length);}
// ---------- ajustes ----------
const mapName=e=>e.name.replace(/^.*\/ /,'');let MPV=null;const loadMPV=async()=>{if(!MPV)try{MPV=await (await fetch('assets/mapprev.json')).json();}catch(e){MPV={};}};const mapPrev=id=>(MPV&&MPV[+id])||'';
function mapLabel(){const c=CFG.mapChosen?CFG.map:'rand';if(!c||c==='default')return T('Clásico');if(c==='rand')return T('Aleatorio');const e=MAPIDX.find(x=>String(x.id)===String(c));return e?mapName(e):T('Clásico');}
// Selector de mapa con render de cada mapa (imágenes generadas con el propio renderizador del juego, assets/mapprev)
async function mapPicker(){await loadMPV();return new Promise(res=>{const cur=String(CFG.mapChosen?(CFG.map||'default'):'rand');const list=MAPIDX.filter(e=>e.terrain>0);
  const card=(v,img,name,sub)=>`<div class="mpc${String(v)===cur?' on':''}" data-v="${v}" style="border:2px solid ${String(v)===cur?'#4da3ff':'#2a3550'};border-radius:10px;overflow:hidden;background:#0f1522;cursor:pointer">${img?`<img loading="lazy" src="${img}" style="width:100%;display:block;aspect-ratio:1.4;object-fit:cover">`:`<div style="aspect-ratio:1.4;display:flex;align-items:center;justify-content:center;font-size:2.2em">${sub}</div>`}<div style="padding:4px 6px;font-size:.85em">${name}</div></div>`;
  mbox.innerHTML=`<h3>${T('Elegir mapa')}</h3><div style="color:var(--mu);font-size:.85em;margin-bottom:6px">${T('Toca un mapa para jugarlo. Render real del mapa visto desde arriba.')}</div><div id="mpg" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;max-height:62vh;overflow:auto;-webkit-overflow-scrolling:touch">`
   +card('default',null,T('Clásico'),'🗺')+card('rand',null,T('Aleatorio'),'🎲')+list.map(e=>card(e.id,mapPrev(e.id),mapName(e))).join('')+`</div><div id="mrow"></div>`;
  const close=()=>{modal.classList.remove('on');res();};
  mbox.querySelectorAll('.mpc').forEach(c=>c.onclick=()=>{CFG.map=c.dataset.v;CFG.mapChosen=true;saveCfg();close();});
  const b=document.createElement('button');b.textContent=T('Cerrar');b.className='pri';b.onclick=close;mbox.querySelector('#mrow').appendChild(b);modal.classList.add('on');
  const on=mbox.querySelector('.mpc.on');if(on)on.scrollIntoView({block:'center'});});}
async function mapMenu(){await mapPicker();$('bMap').textContent='🗺 '+T('Mapa')+': '+mapLabel();}
async function settingsPopup(){await loadMPV();return new Promise(res=>{const row=(lbl,ctl)=>`<div class="set"><label>${lbl}</label>${ctl}</div>`;
  const chk=(k)=>`<input type="checkbox" data-k="${k}"${CFG[k]?' checked':''} style="width:26px;height:26px">`;
  const sel=(k,opts)=>`<select data-k="${k}">${opts.map(([v,l])=>`<option value="${v}"${CFG[k]===v?' selected':''}>${l}</option>`).join('')}</select>`;
  mbox.innerHTML=`<h3>${T('Ajustes')}</h3>`+row(T('Sonido'),chk('sound'))+row(T('Vibración'),chk('haptics'))+row(T('Música ambiental'),chk('music'))
   +row(T('Tamaño de texto'),`<input type="range" min="0.85" max="1.5" step="0.05" value="${CFG.scale}" data-k="scale">`)+row(T('Alto contraste'),chk('contrast'))+row(T('Paleta apta para daltonismo'),chk('cb'))
   +row(T('Ahorro de batería (30 fps)'),chk('battery'))
   +row(T('Calidad gráfica (requiere recargar)'),sel('gfx',[['auto',T('Automática (Máxima)')],['ultra',T('Máxima')],['high',T('Alta')],['mid',T('Media')],['low',T('Baja')]]))
   +row(T('Mapa'),`<button id="bMapS" style="display:flex;align-items:center;gap:8px;padding:4px 8px">${CFG.mapChosen&&CFG.map&&CFG.map!=='default'&&CFG.map!=='rand'?`<img src="${mapPrev(CFG.map)}" style="height:38px;border-radius:4px">`:'🗺'} <span>${mapLabel()}</span></button>`)
   +row(T('Tamaño de las miniaturas'),sel('mini',[['auto',T('Automático')],['real',T('Real (40 mm)')],['big',T('Ampliado ×1,6')]]))
   +row(T('Ventanas de aviso'),sel('popups',[['full',T('Todas (como ahora)')],['ploy',T('Sólo Ardides (Clever Ploy) y combates')]]))
   +row(T('Avisos automáticos'),sel('notices',[['each',T('Uno por aviso (con OK)')],['group',T('Agrupados en un solo aviso')],['log',T('Sólo en el registro')]]))
   +row(T('Saltar animaciones (dados y cámara)'),chk('fastFx'))+row(T('Confirmar mis acciones'),chk('confirmActs'))+row(T('Confirmar antes de atacar'),chk('confirmAttack'))+row(T('Explicar jugadas de la IA'),chk('aiExplain'))
   +row(T('Velocidad de la IA (cámara y acciones)'),sel('aiSpeed',[['1','×1 (normal)'],['0.5','×1/2 (lento)']]))+row(T('La cámara sigue las acciones de la IA'),chk('aiCam'))
   +row(T('Dificultad de la IA'),sel('diff',[['easy',T('Fácil')],['normal',T('Normal')],['hard',T('Difícil')]]))
   +row(T('Notificar cuando sea mi turno'),chk('notify'))
   +row(T('Idioma'),`<select data-lang><option value="es"${getLang()==='es'?' selected':''}>Español</option><option value="en"${getLang()==='en'?' selected':''}>English</option></select>`)+`<div id="mrow"></div>`;
  mbox.querySelectorAll('[data-k]').forEach(e=>{e.onchange=e.oninput=async()=>{const k=e.dataset.k;CFG[k]=e.type==='checkbox'?e.checked:e.type==='range'?+e.value:e.value;
    if(k==='notify'&&e.checked&&window.Notification&&Notification.permission==='default')await Notification.requestPermission();saveCfg();};});
  mbox.querySelector('#bMapS').onclick=async()=>{await mapPicker();res();settingsPopup();};const lg=mbox.querySelector('[data-lang]');lg.onchange=()=>{setLang(lg.value);location.reload();};
  const b=document.createElement('button');b.textContent=T('Cerrar');b.className='pri';b.onclick=()=>{modal.classList.remove('on');res();};mbox.querySelector('#mrow').appendChild(b);modal.classList.add('on');});}
async function reportPopup(){const txt=X.reportText(g,rec,{settings:CFG});try{await navigator.clipboard.writeText(txt);toast(T('Guardado'));}catch(e){}
  mbox.innerHTML=`<h3>${T('Reportar problema')}</h3><textarea readonly style="width:100%;height:30vh;font-size:11px;background:#0f1522;color:var(--tx)">${txt.replace(/</g,'&lt;')}</textarea><div id="mrow"></div>`;
  const b=document.createElement('button');b.textContent=T('Cerrar');b.className='pri';b.onclick=()=>modal.classList.remove('on');mbox.querySelector('#mrow').appendChild(b);modal.classList.add('on');}
async function repliesPopup(){const L=X.replays();const btns=L.map((r,i)=>({label:`${new Date(r.t||0).toLocaleDateString()} · ${r.win?'🏆':'💀'} · ${r.teams[0].map(q=>q.names[0]).join('+')} · ${r.acts.length}`,v:{i}}));
  const v=await popup(T('Repeticiones'),L.length?'':T('Aún no hay repeticiones.')+`<div style="margin-top:8px"><textarea id="rcode" placeholder="${T('Pega aquí un código de repetición')}" style="width:100%;height:60px;background:#0f1522;color:var(--tx);font-size:11px"></textarea></div>`,
    [...btns,{label:T('Importar repetición'),v:{imp:1}},{label:T('Cerrar'),v:null}]);
  if(!v)return;if(v.imp){const code=prompt(T('Pega aquí un código de repetición'));if(code){try{playReplay(await X.decodeReplay(code));}catch(e){toast('✕');}}return;}
  const r=L[v.i];const a=await popup(T('Repeticiones'),'',[{label:T('Código de repetición'),v:'code'},{label:T('Repetir partida'),pri:1,v:'play'}],true);
  if(a==='play'){$('menu').classList.add('hide');playReplay(r);}if(a==='code'){const c=await X.encodeReplay(r);try{await navigator.clipboard.writeText(c);toast(T('Guardado'));}catch(e){prompt('',c);}}}
async function presetsPopup(){const I=squadInfo();const list=[11,22,33,44,55,66].map(sd=>({sd,team:randomTeam(I,lcg(sd))})).filter(x=>x.team);
  const v=await popup(T('Escuadras prearmadas'),'',[...list.map(x=>({label:x.team.map(q=>q.names.join(' · ')).join('  |  '),v:x})),{label:T('Cerrar'),v:null}]);
  if(v)startAI({teams:[v.team,aiTeam(v.sd,v.team)],seed:v.sd});}
async function dailyStart(){const I=squadInfo(),sd=X.dayNum();const mine=randomTeam(I,lcg(sd)),ai=randomTeam(I,lcg(sd+7));
  const v=await popup(T('Reto diario'),`<div>${mine.map(q=>q.names.join(' · ')).join('<br>')}</div><div style="margin:6px 0">VS</div><div>${ai.map(q=>q.names.join(' · ')).join('<br>')}</div>`,[{label:T('Cancelar'),v:0},{label:T('Confirmar'),pri:1,v:1}],true);
  if(v)startAI({teams:[mine,ai],seed:sd,daily:true});}
const miniK=()=>CFG.mini==='real'?1:CFG.mini==='big'?1.6:(Q.lvl==='low'?1.5:1);
async function init(){applyCfg();applyI18n();MINI.k=miniK();
  THREE.DefaultLoadingManager.onProgress=(u,l,t)=>{const b=$('load').firstChild;b.style.width=(t?l/t*100:100)+'%';if(l>=t)setTimeout(()=>b.style.width='0',500);};
  onSettings(()=>{MINI.k=miniK();for(const id in pieces)setMiniScale(pieces[id],MINI.k);COL=palette();for(const id in pieces){const p=pieces[id],c=g&&g.chars[id];if(c&&p.userData.base)p.userData.base.material.color.setHex(COL[c.owner]);}setMusic(CFG.music);if(scene)scene.R.setPixelRatio(CFG.battery?1:Q.pr);});
  COL=palette();document.addEventListener('visibilitychange',()=>{if(!document.hidden)document.title='Star Wars: Shatterpoint — Digital';});
  TERR=await (await fetch('data/terrain_default.json')).json();try{MAPIDX=await (await fetch('data/maps/index.json?v=amg1',{cache:'no-store'})).json();}catch(e){MAPIDX=[];}DATA=await (await fetch('data/game_data.json')).json();policy=await loadPolicy();
  $('bCont').classList.toggle('hide',!X.listSaves().length);
  {const os=$('oSel');if(os){try{os.value=localStorage.getItem('sp_owtf')||'off'}catch(e){}os.onchange=()=>{try{localStorage.setItem('sp_owtf',os.value)}catch(e){}};}}
  {const ms=$('mSel');if(ms){try{ms.value=localStorage.getItem('sp_mission')||'ntmto'}catch(e){}ms.onchange=()=>{try{localStorage.setItem('sp_mission',ms.value)}catch(e){}};}}
  $('bQuick').onclick=()=>{const I=squadInfo(),sd=(Math.random()*1e9)|0,mine=randomTeam(I,lcg(sd));startAI({teams:[mine,aiTeam(sd,mine)],seed:sd});};
  $('bAI').onclick=()=>startAI();
  {const b=$('bLE');if(b)b.onclick=async()=>{const v=await popup(T('Legendary Encounters'),T('Dos cadres contra un Galactic Legend (Anakin Skywalker). La IA lleva a la Legend.'),[{label:T('Cerrar'),v:null},{label:'Encounter Dash',v:'entrance'},{label:'Uninvited Guests',v:'guests'}]);if(!v)return;const pk=await popup(T('Cadres'),T('¿Quieres armar tus dos cadres o jugar con cadres aleatorios?'),[{label:T('Aleatorios'),v:0},{label:T('Elegir cadres'),pri:1,v:1}]);startLEGame({mission:v,pick:!!pk});};}
  $('bCamp').onclick=campaignMenu;
  $('bTut').onclick=()=>startAI({teams:[[{names:['Stormtroopers','Snowtroopers']}],[{names:['Stormtroopers','Snowtroopers']}]],seed:7,tutorial:true});
  $('bDaily').onclick=dailyStart;$('bPre').onclick=presetsPopup;
  $('bOff').onclick=offlinePopup;$('bCont').onclick=savesPopup;$('bTrain').onclick=trainPopup;$('bMap').onclick=mapMenu;$('bMap').textContent='🗺 '+T('Mapa')+': '+mapLabel();
  {const b=$('bGal');if(b)b.onclick=()=>openGallery(DATA);}
  $('bRepl').onclick=repliesPopup;
  $('bStats').onclick=()=>popup(T('Estadísticas y logros'),X.statsHtml(getLang()),[{label:T('Cerrar'),pri:1,v:1}]);
  $('bSet2').onclick=$('bSet').onclick=settingsPopup;$('bRep').onclick=reportPopup;
  const spdTxt=()=>{$('bSpd').textContent='⏱'+(+CFG.aiSpeed===0.5?'×½':'×1');};spdTxt();$('bSpd').onclick=()=>{CFG.aiSpeed=+CFG.aiSpeed===0.5?'1':'0.5';saveCfg();spdTxt();toast(T('Velocidad de la IA')+': '+(+CFG.aiSpeed===0.5?'×1/2':'×1'),1400);};
  $('bHide').onclick=()=>{HIDEP=!HIDEP;if(g)sync();$('bHide').style.opacity=HIDEP?.5:1;toast(HIDEP?T('Fichas ocultas: toca otra vez para mostrarlas'):T('Fichas visibles'),1600);};
  $('bUndo').onclick=doUndo;$('bRival').onclick=rivalReplay;$('bDocs').onclick=$('bDocs2').onclick=()=>openDocs();
  if($('bMeas'))$('bMeas').onclick=()=>{MEAS=MEAS?null:{a:null};$('bMeas').classList.toggle('on',!!MEAS);toast(MEAS?T('Medir: toca dos personajes (vuelve a pulsar 📏 para salir)'):T('Medir desactivado'),2200);};
  $('bLog').onclick=()=>{$('log').classList.toggle('hide');layoutHud();};$('info').onclick=()=>$('info').classList.toggle('compact');addEventListener('resize',()=>{if(g)layoutHud();});
  $('bMenu').onclick=async()=>{const v=await popup(T('Menú'),'',[{label:T('Cancelar'),v:0},{label:T('Menú'),pri:1,v:1}],true);if(v){if(!session)showMenu();else location.reload();}};
  document.querySelectorAll('#emotes button').forEach(b=>b.onclick=()=>{if(session){session.emote(b.dataset.e);toast('💬 '+b.dataset.e);SND.emote();}});
  let tr=null,role=null,accepted=false;
  $('bHost').onclick=async()=>{role='host';tr=new RTCTransport();const off=await tr.createOffer();$('sig').classList.remove('hide');$('sigbtns').classList.remove('hide');$('sig').value=off;
    $('msg').textContent='1) '+L2('Envía el enlace (o el código) a tu rival. 2) Pega su respuesta aquí y pulsa Aceptar.','Send the link (or code) to your opponent. 2) Paste their answer here and press Accept.');$('bSig').textContent=T('Aceptar respuesta');};
  $('bJoin').onclick=()=>{role='guest';tr=new RTCTransport();$('sig').classList.remove('hide');$('sigbtns').classList.remove('hide');$('sig').value='';$('sig').placeholder=L2('Pega aquí el código del anfitrión','Paste the host code here');$('msg').textContent=L2('Pega el código del anfitrión y pulsa Aceptar; luego devuelve el código generado.','Paste the host code and press Accept; then send back the generated code.');};
  $('bCopy').onclick=async()=>{const v=$('sig').value;const txt=role==='host'&&!accepted?`${location.origin}${location.pathname}#join=${encodeURIComponent(v)}`:v;
    try{if(navigator.share&&role==='host'&&!accepted)await navigator.share({text:txt});else await navigator.clipboard.writeText(txt);toast(T('Guardado'));}catch(e){prompt('',txt);}};
  $('bSig').onclick=async()=>{try{const v=$('sig').value.trim();
    if(role==='host'){await tr.acceptAnswer(v);accepted=true;}else{const ans=await tr.acceptOffer(v);$('sig').value=ans;accepted=true;$('bCopy').textContent=T('Copiar código');$('msg').textContent=L2('Envía este código de vuelta al anfitrión. La partida empieza al conectar.','Send this code back to the host. The game starts when connected.');}
    if(tr.pc)tr.pc.onconnectionstatechange=()=>{if(session&&['disconnected','failed'].includes(tr.pc.connectionState)){toast('⚠ '+T('Conexión perdida'),6000);popup(T('Conexión perdida'),L2('Se ha perdido la conexión con el rival. Puedes volver al menú; la partida online no se puede reanudar sin una nueva conexión.','The connection to your opponent was lost. You can return to the menu; an online game cannot resume without a new connection.'),[{label:T('OK'),pri:1,v:1}]);}};
    tr.onOpen=async()=>{me=role==='host'?0:1;const seed=12345;let theirs=null,wake=null,hostMap=null;const myMap=me===0?await loadMap(pickMap(seed)):null;tr.onMessage=m=>{if(m&&m.t==='SQUAD'){theirs=m.squad;if(m.map!==undefined)hostMap=m.map;if(wake)wake();}};
      const mine=await chooseTeam(lcg(seed+me));tr.send({t:'SQUAD',squad:mine,map:myMap});if(!theirs)await new Promise(r=>wake=r);const useMap=me===0?myMap:await loadMap(hostMap);
      const I=squadInfo();const sq=me===0?[mine,theirs]:[theirs,mine];for(const q of sq){if(validateTeam(q,I).length){$('msg').textContent='La escuadra del rival no es válida: partida cancelada.';return;}}
      rec=null;tut=null;replayMode=false;session=new Session({me,transport:tr,config:(curMap=useMap,config(seed,sq,useMap)),secret:(Math.random()*1e15)|0});session.onChange=()=>tick();session.onEmote=e=>{toast('💬 '+e,2500);SND.emote();};await session.start();g=session.g;startUI();await tick();};
  }catch(e){$('msg').textContent='Error: '+e.message;}};
  // Enlace de invitación: #join=<código> abre directamente el flujo de «unirse»
  if(location.hash.startsWith('#join=')){try{const code=decodeURIComponent(location.hash.slice(6));history.replaceState(null,'',location.pathname);$('bJoin').click();$('sig').value=code;$('bSig').click();}catch(e){}}
}
init();
window.__dbg={campWellFunded,squadInfo,setCamp:v=>{CAMP=v;},getCamp:()=>CAMP}; // gancho de pruebas
