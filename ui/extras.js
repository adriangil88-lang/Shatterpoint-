// Estadísticas, logros, guardado/reanudación, repeticiones, reto diario, informe de problemas. Todo local (localStorage); nada se envía a ningún servidor.
import {T} from './i18n.js';
const get=(k,d)=>{try{const s=localStorage.getItem(k);return s?JSON.parse(s):d;}catch(e){return d;}};
const set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}};
export const ACH=[
 {id:'first',es:'Primera victoria',en:'First victory',ok:s=>s.wins>=1},
 {id:'five',es:'Cinco victorias',en:'Five victories',ok:s=>s.wins>=5},
 {id:'ten',es:'Diez partidas jugadas',en:'Ten games played',ok:s=>s.games>=10},
 {id:'flawless',es:'Victoria impecable (ninguna baja)',en:'Flawless win (no losses)',ok:(s,r)=>r&&r.win&&r.myLost===0},
 {id:'hard',es:'Vence a la IA en Difícil',en:'Beat the hard AI',ok:(s,r)=>r&&r.win&&r.diff==='hard'&&!r.online},
 {id:'online',es:'Gana una partida online',en:'Win an online game',ok:(s,r)=>r&&r.win&&r.online},
 {id:'daily',es:'Completa un reto diario',en:'Complete a daily challenge',ok:(s,r)=>r&&r.win&&r.daily},
 {id:'tutorial',es:'Termina el tutorial',en:'Finish the tutorial',ok:(s,r)=>r&&r.tutorial},
 {id:'streak3',es:'Racha diaria de 3 días',en:'3-day daily streak',ok:s=>(s.streak||0)>=3},
];
export const stats=()=>get('sp_stats',{games:0,wins:0,losses:0,units:{},ach:{},streak:0,lastDaily:null,tutorialSteps:{}});
export const dayNum=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*60000)/86400000);
export function recordGame(r){const s=stats();s.games++;if(r.win)s.wins++;else s.losses++;
  for(const n of r.units||[]){const u=s.units[n]||(s.units[n]={g:0,w:0});u.g++;if(r.win)u.w++;}
  if(r.daily&&r.win){const today=dayNum();if(s.lastDaily!==today){s.streak=s.lastDaily===today-1?(s.streak||0)+1:1;s.lastDaily=today;}}
  const fresh=[];for(const a of ACH){if(!s.ach[a.id]&&a.ok(s,r)){s.ach[a.id]=Date.now();fresh.push(a);}}
  set('sp_stats',s);return fresh;}
export function recordTutorial(){const s=stats();s.tutorialDone=true;const fresh=[];const a=ACH.find(x=>x.id==='tutorial');if(!s.ach.tutorial){s.ach.tutorial=Date.now();fresh.push(a);}set('sp_stats',s);return fresh;}
export function tutorialStep(i){const s=stats();s.tutorialSteps=s.tutorialSteps||{};s.tutorialSteps[i]=(s.tutorialSteps[i]||0)+1;set('sp_stats',s);}
export function statsHtml(lang){const s=stats();const top=Object.entries(s.units).sort((a,b)=>b[1].g-a[1].g).slice(0,6);
  return `<div>${T('Partidas')}: <b>${s.games}</b> · ${T('Victorias')}: <b>${s.wins}</b> · ${T('Derrotas')}: <b>${s.losses}</b> · ${T('Racha diaria')}: <b>${s.streak||0}</b></div>`+
   (top.length?`<div style="margin:8px 0;font-size:.9em">${top.map(([n,u])=>`${n}: ${u.w}/${u.g}`).join(' · ')}</div>`:'')+
   `<h4 style="margin:10px 0 4px">${T('Logros')}</h4>`+ACH.map(a=>`<div class="ach ${s.ach[a.id]?'on':''}">${s.ach[a.id]?'🏆':'🔒'} ${lang==='en'?a.en:a.es}</div>`).join('');}
export function saveGame(rec){set('sp_save',rec);let L=get('sp_saves',[]).filter(x=>x.rec.seed!==rec.seed);L.unshift({rec,t:Date.now(),n:(rec.acts||[]).length});while(L.length>6)L.pop();
  while(!set('sp_saves',L)&&L.length>1)L.pop();return true;}
export const loadSave=()=>get('sp_save',null);
// Lista de partidas guardadas (hasta 6, la más reciente primero); incluye la antigua de una sola ranura si no está en la lista
export function listSaves(){const L=get('sp_saves',[]);const o=get('sp_save',null);if(o&&!L.some(x=>x.rec.seed===o.seed))L.unshift({rec:o,t:0,n:(o.acts||[]).length});return L;}
export function deleteSave(seed){const L=get('sp_saves',[]).filter(x=>x.rec.seed!==seed);set('sp_saves',L);const o=get('sp_save',null);if(o&&o.seed===seed){try{localStorage.removeItem('sp_save');}catch(e){}}}
export const clearSave=(seed)=>{if(seed!==undefined)return deleteSave(seed);try{localStorage.removeItem('sp_save');}catch(e){}};
export function pushReplay(rec){const L=get('sp_replays',[]);L.unshift(rec);while(L.length>5)L.pop();if(!set('sp_replays',L)){L.length=2;set('sp_replays',L);}}
export const replays=()=>get('sp_replays',[]);
async function gz(str){if(typeof CompressionStream==='undefined')return btoa(unescape(encodeURIComponent(str)));const cs=new CompressionStream('gzip');const w=cs.writable.getWriter();w.write(new TextEncoder().encode(str));w.close();
  const buf=new Uint8Array(await new Response(cs.readable).arrayBuffer());let b='';buf.forEach(x=>b+=String.fromCharCode(x));return 'z'+btoa(b);}
async function ungz(code){if(code[0]!=='z')return decodeURIComponent(escape(atob(code)));const b=atob(code.slice(1));const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
  const ds=new DecompressionStream('gzip');const w=ds.writable.getWriter();w.write(u);w.close();return new TextDecoder().decode(await new Response(ds.readable).arrayBuffer());}
export const encodeReplay=rec=>gz(JSON.stringify(rec));
export async function decodeReplay(code){return JSON.parse(await ungz(code.trim()));}
export function reportText(g,rec,extra){return JSON.stringify({errors:get('sp_errors',[]),app:'shatterpoint-digital',t:new Date().toISOString(),ua:navigator.userAgent,screen:[innerWidth,innerHeight,devicePixelRatio],
  lang:document.documentElement.lang,seed:rec&&rec.seed,teams:rec&&rec.teams,acts:rec&&rec.acts&&rec.acts.length,turn:g&&g.turn,pending:g&&g.pending&&g.pending.type,
  lastLog:(g&&g.log||[]).slice(-25).map(e=>e.text||e.t),acts_tail:(rec&&rec.acts||[]).slice(-15),extra},null,1);}
