import {DIM as D0,featuresOf as f0} from './features.js';
import * as Geo from '../geometry.js';
// Características de Key Operations: añade al vector base (a) la identidad del tipo de opción (hash) y (b) geometría de las acciones de operación
// (Agente → nave de escape, Dash hacia objetivos/Agente). Sólo descriptores; qué es bueno lo aprende la política.
export const NB=24,NK=8,DIM=D0+NB+NK;
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)%NB;};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function featuresOf(g,a,p,ctx={}){
  const b=f0(g,a,p,ctx),f=new Float64Array(DIM);f.set(b,0);const pd=g.pending||{};
  f[D0+hash(a.type+'|'+(pd.then||pd.label||'')+'|'+(a.id!==undefined?a.id:'')+(a.kind||'')+(a.gen||''))]=1;
  const k=D0+NB,F=Geo.CFG.field,objs=g.objectives||[];
  const agent=objs.find(o=>o.id==='agent'),ship=g.op&&g.op.ship?objs.find(o=>o.id===g.op.ship):null;
  if(a.type==='OPAGENT_MOVE'&&agent&&ship&&a.dest)f[k]=(dist(agent,ship)-dist(a.dest,ship))/F;
  if((a.type==='OPDASH_MOVE')&&a.char&&a.dest){const c=g.chars[a.char];if(c){const nd={x:a.dest.x,y:a.dest.y};
    const tg=objs.filter(o=>o.active&&o.id!=='agent'&&o.control!==p);if(tg.length)f[k+1]=(Math.min(...tg.map(o=>dist(c,o)))-Math.min(...tg.map(o=>dist(nd,o))))/F;
    const en=Object.values(g.chars).filter(x=>x.owner!==p&&!x.defeated&&x.placed!==false);if(en.length)f[k+2]=(Math.min(...en.map(o=>dist(c,o)))-Math.min(...en.map(o=>dist(nd,o))))/F;
    if(agent)f[k+3]=(dist(c,agent)-dist(nd,agent))/F;}}
  const sb=pd.sub;if((a.type==='MOVE_CHAR'||a.type==='PERSONAL_MOVE')&&a.dest){const c=sb&&sb.queue&&g.chars[sb.queue[0]]?g.chars[sb.queue[0]]:(ctx.char?g.chars[ctx.char]:null);if(c&&agent)f[k+4]=(dist(c,agent)-dist(a.dest,agent))/F;
    if(c&&ship)f[k+5]=(dist(c,ship)-dist(a.dest,ship))/F;}
  // Jail Break!: acercarse al Access Core / al objetivo propio-aún-no-controlado más cercano (sólo descriptor geométrico)
  if(g.op&&g.op.id==='jailbreak'&&a.dest){const c=a.char?g.chars[a.char]:(sb&&sb.queue&&g.chars[sb.queue[0]]?g.chars[sb.queue[0]]:(ctx.char?g.chars[ctx.char]:null));
    if((a.type==='MOVE_CHAR'||a.type==='PERSONAL_MOVE'||a.type==='OPDASH_MOVE')&&c){const core=objs.find(o=>o.id==='J8');if(core)f[k+6]=(dist(c,core)-dist(a.dest,core))/F;
      const tg=objs.filter(o=>o.active&&o.control!==p&&o.id!=='J8');if(tg.length)f[k+7]=(Math.min(...tg.map(o=>dist(c,o)))-Math.min(...tg.map(o=>dist(a.dest,o))))/F;}}
  return f;}
