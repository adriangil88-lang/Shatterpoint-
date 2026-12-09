import * as Geo from '../geometry.js';
// Vector de características de una acción legal para el jugador p. Sin reglas codificadas a mano sobre qué es "bueno": solo descriptores.
export const TYPES=['REVEAL','TAKE_RESERVE','ACTIVATE','PUT_IN_RESERVE','PICK_UNIT','SPEND_FORCE_REROLL','ACT_MOVE','ACT_FOCUS','ACT_COMBAT','ACT_RECOVER','ACT_COVER','ACT_ABILITY','END_ACTIVATION','SKIP_CHAR','MOVE_CHAR','ATTACK_R','ATTACK_M','HEAL_CHAR','COVER_CHAR','TREE_PICK','MODIFY_PASS','DISPLACE_YES','DISPLACE_NO','PERSONAL_SKIP','PERSONAL_MOVE','PERSONAL_HEAL','REMOVE_STATUS'];
const NC=7; // continuas
const D_OLD=TYPES.length+NC+1,NH=32,NG=19,NH2=32;
export const DIM=D_OLD+NH+NG+NH2;
export const DIM_OLD=D_OLD;
const chars=g=>Object.values(g.chars||{});
const nearest=(c,list)=>list.reduce((m,o)=>Math.min(m,Geo.gap(c,o)),1e9);
const typeOf=a=>(a.type==='OPAGENT_MOVE'||a.type==='OPDASH_MOVE'||a.type==='OPSOP_PICK'||a.type==='OPCORE_ATTACK'||a.type==='OPCHOICE_PICK'||a.type==='DEPLOY_MSET'||a.type==='JCAP_PICK'||a.type==='JB_SLICE'||a.type==='JB_PRESS')?'AFTER_USE':(a.type==='OPCORE_SKIP'||a.type==='OPAGENT_SKIP'||a.type==='OPDASH_SKIP')?'AFTER_SKIP':a.type==='CHALLENGE_USE'?'AFTER_USE':a.type==='CHALLENGE_SKIP'?'AFTER_SKIP':a.type==='MAP_PICK'?'AFTER_USE':a.type==='COVFOC_COVER'?'AFTER_USE':a.type==='COVFOC_FOCUS'?'ACT_FOCUS':a.type==='COVFOC_NONE'?'AFTER_SKIP':a.type==='KEEPCOVER_YES'?'AFTER_USE':a.type==='KEEPCOVER_NO'?'AFTER_SKIP':a.type==='STANCE_FOCUS'?(a.yes?'AFTER_USE':'AFTER_SKIP'):a.type==='TACTIC_MODE'?'PICK_UNIT':(a.type==='LE_PICK_CADRE'||a.type==='LE_PICK_ORDER'||a.type==='LE_WRENCH_PICK'||a.type==='LE_GEN_ATTACK')?'PICK_UNIT':(a.type==='LE_WRENCH_SKIP'||a.type==='LE_GEN_SKIP')?'AFTER_SKIP':a.type==='MOM_ADD'||a.type==='MOM_REMOVE'?'PICK_UNIT':(a.type==='DEPLOY_SQUAD'||a.type==='DEPLOY_SIDE'||a.type==='END_ORDER')?'PICK_UNIT':a.type==='MOM_SKIP'||a.type==='MOMRED_SKIP'||a.type==='TIEFORCE_SKIP'?'AFTER_SKIP':a.type==='MOMRED_USE'||a.type==='TIEFORCE_USE'?'AFTER_USE':a.type==='EFFECT_DASH'?'MOVE_CHAR':a.type==='ALLY_USE'?'AFTER_USE':a.type==='ALLY_SKIP'?'AFTER_SKIP':a.type==='PAYFOCUS_YES'?'AFTER_USE':a.type==='PAYFOCUS_NO'?'AFTER_SKIP':a.type==='RANGE_FROM'||a.type==='COMBAT_BOOST'?'MOVE_CHAR':a.type==='PUT_BOTTOM'||a.type==='SUBMERGE_TOP'||a.type==='SUBMERGE_BOTTOM'?'PUT_IN_RESERVE':a.type==='SABACC'?'PUT_IN_RESERVE':a.type==='PEEK_DECK'?'REVEAL':a.type==='HEDGE_ALLY'||a.type==='HEDGE_ENEMY'||a.type==='HEDGE_SKIP'?'PICK_UNIT':a.type==='DEPLOY'?'MOVE_CHAR':(a.type==='CHOOSE_STANCE'||a.type==='CHANGE_STANCE'||a.type==='FLIP'||a.type==='END_PICK'||a.type==='EFFECT_PICK'||a.type==='TACTIC_STATUS')?'PICK_UNIT':a.type==='END_DASH'?'MOVE_CHAR':(a.type==='TARGET_PICK'||a.type==='RESTORE_ANS'||a.type==='RESTORE_COND')?'PICK_UNIT':a.type==='USE_ABILITY'||a.type==='TACTIC'?'ACT_ABILITY':(a.type==='TACTIC_CHOOSE'||a.type==='TACTIC_DONE')?'PICK_UNIT':(a.type==='REACT_USE'||a.type==='AFTER_USE'||a.type==='EFFECT_USE'||a.type==='END_USE')?'ACT_ABILITY':a.type==='REACT_SKIP'?'PERSONAL_SKIP':a.type==='TACTIC_HEAL'?'HEAL_CHAR':(a.type==='TACTIC_SKIP'||a.type==='AFTER_SKIP'||a.type==='EFFECT_SKIP'||a.type==='END_SKIP')?'SKIP_CHAR':a.type==='ACTION'?'ACT_'+a.action:a.type==='ATTACK'?(a.kind==='ranged'?'ATTACK_R':'ATTACK_M'):a.type;
export function featuresOf(g,a,p,ctx={}){
  const f=new Float64Array(DIM);const ti=TYPES.indexOf(typeOf(a));if(ti>=0)f[ti]=1;
  const o=TYPES.length;const field=Geo.CFG.field;
  const enemies=chars(g).filter(c=>c.owner!==p&&c.placed!==false),obj=(g.objectives||[]).filter(x=>x.active).map(x=>({x:x.x,y:x.y,r:0}));
  const unprot=(g.objectives||[]).filter(x=>x.active&&x.control!==p).map(x=>({x:x.x,y:x.y,r:0}));
  const sub=g.pending&&g.pending.sub;
  const cur=sub&&sub.queue&&g.chars[sub.queue[0]]?g.chars[sub.queue[0]]:(ctx.char?g.chars[ctx.char]:null);
  if((a.type==='MOVE_CHAR'||a.type==='PERSONAL_MOVE'||a.type==='COVER_CHAR')&&cur&&a.dest){
    const nd={...cur,x:a.dest.x,y:a.dest.y};
    f[o]=(nearest(cur,enemies)-nearest(nd,enemies))/field;           // acercarse al enemigo
    if(obj.length)f[o+1]=(nearest(cur,obj)-nearest(nd,obj))/field;     // acercarse a objetivos activos
    if(unprot.length)f[o+2]=(nearest(cur,unprot)-nearest(nd,unprot))/field; // a objetivos no controlados por mí
  }
  if(a.type==='DEPLOY'){const nd={x:a.x,y:a.y,r:20};if(enemies.length)f[o]=(field-nearest(nd,enemies))/field;if(obj.length)f[o+1]=(field-nearest(nd,obj))/field;}
  if(a.type==='ATTACK'&&cur){const t=g.chars[a.target],T=g.players[t.owner].units[t.unit],U=g.players[p].units[g.pending.unit];
    f[o+3]=T.damage/T.stamina;f[o+4]=T.wounded?1:0;
    const st=U.stance&&U.stance[a.kind];f[o+5]=st?st.atk/8:0;}
  if((a.type==='USE_ABILITY'||a.type==='ALLY_USE'||a.type==='AFTER_USE')&&a.cov)f[o+3]=a.cov/3; // retirar Resguardo para pagar menos Fuerza
  if(a.type==='TREE_PICK'&&ctx.request){const opt=ctx.request.options.find(x=>x.id===a.id);if(opt){f[o+3]=opt.effects.reduce((s,e)=>s+(/^D\d$/.test(e)?+e[1]:0),0)/3;f[o+6]=opt.effects.length/3;}}
  const U0=g.pending&&g.pending.unit!==undefined?g.players[p].units[g.pending.unit]:null;
  if(U0)f[o+5]=f[o+5]||0, f[o+6]=f[o+6]||(U0.damage/U0.stamina);
  if(a.type==='PICK_UNIT'){const U=g.players[p].units[a.unit];f[o+6]=U.damage/U.stamina;f[o+4]=U.wounded?1:0;}
  f[D_OLD-1]=1;
  extra(g,a,p,ctx,f,cur,enemies,field);
  return f;
}

// ---- Descriptores genéricos para que TODA decisión opcional sea aprendible (sin codificar qué es bueno): identidad de la opción (hash) + geometría/estado.
const hashS=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)%NH;};
const hashM=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;return h>>>0;};
const allies=(g,p)=>chars(g).filter(c=>c.owner===p&&c.placed!==false&&!c.defeated);
function extra(g,a,p,ctx,f,cur,enemies,field){
  const h=D_OLD,k=D_OLD+NH,pd=g.pending||{};
  {let s=a.type+'|'+(pd.type||'');for(const q of Object.keys(a).sort()){if(['type','label','text','x','y','z','dest','char','target','from','cov'].includes(q))continue;const v=a[q];if(typeof v==='string'||typeof v==='boolean'||(typeof v==='number'&&(Math.abs(v)<100||q==='id'||q==='unit')))s+='|'+q+'='+v;}f[h+hashS(s)]+=0.5;f[h+hashS('#'+s+'#')]+=0.5;
    // identidad de la opción con hash bien mezclado (+ posición cuantizada en despliegue y objetivo elegido) en un bloque propio
    let s2=s;if(a.type==='DEPLOY'&&a.x!==undefined)s2+='|c'+Math.floor(a.x/20)+','+Math.floor(a.y/20);
    if(a.obj!==undefined&&(g.objectives||[]).length){const o=g.objectives.find(x=>x.id===a.obj);if(o)s2+='|o'+Math.floor(o.x/60)+','+Math.floor(o.y/60);}
    if(a.char!==undefined&&g.chars[a.char])s2+='|u'+g.chars[a.char].unit;
    const q=hashM(s2);f[D_OLD+NH+NG+2+(q%(NH2-2))]+=(q&0x40000000)?0.5:-0.5;
    const ps=a.dest||(a.x!==undefined&&a.y!==undefined?{x:a.x,y:a.y}:(a.char!==undefined&&g.chars[a.char]&&g.chars[a.char].x!==undefined?g.chars[a.char]:null));if(ps){f[D_OLD+NH+NG]=(ps.x-Geo.CFG.field/2)/(Geo.CFG.field/2);f[D_OLD+NH+NG+1]=ps.y/Geo.CFG.field;}}  // coordenadas con signo (lateral / profundidad)
  const en=enemies.filter(e=>!e.defeated);
  const pos=a.dest||(a.x!==undefined&&a.y!==undefined?{x:a.x,y:a.y}:null);
  if(pos){const nd={x:pos.x,y:pos.y,r:cur?cur.r:20},me=cur||nd;
    const ne=en.length?nearest(nd,en):field,ce=en.length&&cur?nearest(cur,en):ne;
    f[k]=(ne<=Geo.CFG.RANGE[3]?1:0)-(ce<=Geo.CFG.RANGE[3]?1:0);            // entrar/salir de alcance 3 de un enemigo
    f[k+1]=(ne<=Geo.CFG.RANGE[1]?1:0)-(ce<=Geo.CFG.RANGE[1]?1:0);          // entrar/salir de combate cuerpo a cuerpo
    const al=allies(g,p).filter(c=>!cur||c.id!==cur.id);if(al.length){f[k+2]=((cur?nearest(cur,al):nearest(nd,al))-nearest(nd,al))/field;} // cohesión con aliados
    const ex=Math.min(nd.x,field-nd.x,nd.y,field-nd.y),ex0=cur?Math.min(cur.x,field-cur.x,cur.y,field-cur.y):ex;f[k+3]=(ex-ex0)/field; // alejarse del borde
    let los=0;try{for(const e of en)if(Geo.gap(nd,e)<=Geo.CFG.RANGE[5]&&Geo.hasLOS(nd,e,g.terrain||[]))los++;}catch(_){}f[k+4]=Math.min(4,los)/4; // enemigos con LOS desde el destino
    f[k+5]=(ce-ne)/field;
    f[k+17]=Math.abs(nd.x-field/2)/(field/2);f[k+18]=(p===0?nd.y:field-nd.y)/field;}  // posición en el tablero (lateral / profundidad desde el borde propio)                                                 // acercarse(+)/retirarse(−) genérico
  const tid=a.target!==undefined?a.target:(a.char!==undefined&&a.type!=='MOVE_CHAR'?a.char:null),tc=tid!==null&&g.chars[tid]?g.chars[tid]:null;
  if(tc){const T=g.players[tc.owner].units[tc.unit];if(T){f[k+6]=(T.stamina-T.damage)/T.stamina;f[k+7]=tc.owner===p?1:-1;}
    if(cur&&cur.id!==tc.id)f[k+10]=1-Math.min(1,Geo.gap(cur,tc)/Geo.CFG.RANGE[5]);                // cercanía del objetivo
    f[k+11]=tc.wounded?1:0;f[k+12]=tc.y!==undefined&&cur?(Geo.hasLOS(cur,tc,g.terrain||[])?1:0):0;}
  const U=a.unit!==undefined&&g.players[p].units[a.unit]?g.players[p].units[a.unit]:null;
  const U2=U||(a.char!==undefined&&g.chars[a.char]?g.players[g.chars[a.char].owner].units[g.chars[a.char].unit]:null)||(tc?g.players[tc.owner].units[tc.unit]:null);
  if(U){f[k+8]=(U.stamina-U.damage)/U.stamina;f[k+9]=(U.chars||1)/3;}
  if(U2){f[k+13]=(U2.durability||0)/6;f[k+14]=(U2.stamina||0)/20;f[k+15]=U2.wounded?1:0;
    const mine=chars(g).filter(c=>c.unit===U2.id&&c.placed!==false&&!c.defeated);if(mine.length&&en.length)f[k+16]=1-Math.min(1,Math.min(...mine.map(c=>nearest(c,en)))/Geo.CFG.RANGE[5]);} // cercanía de la Unidad al enemigo
}
