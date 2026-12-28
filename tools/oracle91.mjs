// ORÁCULO 91 (independiente): clúster OBJ-CONTROL (frases 806-817). Modelo propio desde el texto:
//  K1 (807): un personaje DISPUTA un objetivo ACTIVO si está dentro de alcance 2 (G2 = 76,2 mm, peana a la ficha, que es un punto) de la ficha y su unidad NO está herida.
//  K2 (811-812): al final del turno, el jugador con MÁS personajes disputando en el MISMO nivel de altura que la ficha (|dz| ≤ G2) controla; si empatan, no cambia el control.
//  K3 (813-814): si ningún personaje que disputa está en el mismo nivel, gana el que tenga más personajes disputando en niveles distintos; si empatan, no cambia.
//  K4 (815): el control se marca con una ficha que sustituye a la del adversario (un objetivo sólo tiene control de un jugador).
//  K5 (816): los objetivos INACTIVOS ni se disputan ni se controlan (nada cambia aunque haya personajes).
//  K6 (817): el control se conserva hasta que un adversario lo arrebata o acaba la confrontación (sin disputantes no cambia; al reclamar la confrontación se retiran las fichas).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
import {determineControl} from '../ui/engine/objectives.js';
const V=[],cnt={k:0,kLimite:0,kMismo:0,kDistinto:0,kEmpateMismo:0,kEmpateDistinto:0,kHerida:0,kInactivo:0,flujo:0,flujoCambia:0,k6:0,k6reset:0};
const bad=(p,o)=>{if(V.length<16)V.push({regla:p,...o});};
const G2=76.2,EPS=1e-6;
let s=20261233;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
// unidades sin capacidades que cambian la disputa o el control (otras reglas): se cuentan como límite
const EXC=/contest|keep_control|tie_control|control|dispute|objective|aura_|deploy/i;
const pool=Object.keys(D).filter(n=>!EXC.test(JSON.stringify((D[n].abilityImpl||[]).map(a=>a.impl||{}))));
cnt.excluidas=Object.keys(D).length-pool.length;
// ---- modelo propio ----
function model(objs,chars,wounded){ // devuelve el control esperado de cada objetivo activo
 const out={};
 for(const o of objs){let exp=o.control;
  if(o.active){
   const d={0:{same:0,diff:0},1:{same:0,diff:0}};
   for(const c of chars){if(wounded[c.owner+'|'+c.unit])continue;const gap=Math.max(0,Math.hypot(c.x-o.x,c.y-o.y)-c.r);if(gap>G2+EPS)continue;
    if(Math.abs(c.z-o.z)<=G2+EPS)d[c.owner].same++;else d[c.owner].diff++;}
   const sa=d[0].same,sb=d[1].same;
   if(sa+sb>0){if(sa>sb)exp=0;else if(sb>sa)exp=1;}      // 811-812
   else{if(d[0].diff>d[1].diff)exp=0;else if(d[1].diff>d[0].diff)exp=1;}   // 813-814
  }
  out[o.id]=exp;}
 return out;}
function scene(){
 const n0=pick(pool),n1=pick(pool),n2=pick(pool),n3=pick(pool);
 const mkPos=(n)=>Array.from({length:D[n].chars||1},(_,i)=>({x:60+i*40,y:60}));
 const A=[[n0,mkPos(n0)]],B=[[n1,mkPos(n1)]];if(n2!==n0)A.push([n2,mkPos(n2).map(p=>({x:p.x,y:p.y+60}))]);if(n3!==n1&&n3!==n2)B.push([n3,mkPos(n3).map(p=>({x:p.x,y:p.y+560}))]);
 return mkg({seed:1+Math.floor(rnd()*1e6),a:A,b:B,force:5,terrain:[]});}
// ---------- K1-K5 modelo directo (determineControl) ----------
for(let i=0;i<4000;i++){
 const g=scene();
 const nO=2+Math.floor(rnd()*3);g.objectives=Array.from({length:nO},(_,k)=>({id:'o'+k,x:150+k*200,y:450,z:pick([0,0,100]),active:rnd()<0.8,control:pick([null,null,0,1])}));
 const wounded={};for(const p of [0,1])for(const u of Object.values(g.players[p].units)){u.wounded=rnd()<0.25;wounded[p+'|'+u.id]=u.wounded;}
 for(const c of Object.values(g.chars)){const o=pick(g.objectives);const gap=pick([0,10,40,75,76.1,76.3,77,100,200]);const ang=rnd()*Math.PI*2;const d=gap+c.r;c.x=o.x+Math.cos(ang)*d;c.y=o.y+Math.sin(ang)*d;
  c.z=o.z+pick([0,0,30,76,76.4,77,100,200,-100]);}
 const near=(Math.abs(0)); // casos en la frontera exacta se omiten
 let skip=false;for(const o of g.objectives)for(const c of Object.values(g.chars)){const gap=Math.hypot(c.x-o.x,c.y-o.y)-c.r;if(Math.abs(gap-G2)<1e-4||Math.abs(Math.abs(c.z-o.z)-G2)<1e-4)skip=true;}
 if(skip){cnt.kLimite++;continue;}
 const chars=Object.values(g.chars).map(c=>({...c}));const before=g.objectives.map(o=>({...o}));
 const exp=model(before,chars,wounded);
 determineControl(g,[]);cnt.k++;
 for(const o of g.objectives){
  if(o.control!==exp[o.id])bad('K control del objetivo',{obj:o.id,activo:o.active,prev:before.find(b=>b.id===o.id).control,exp:exp[o.id],got:o.control});
  if(!o.active&&o.control!==before.find(b=>b.id===o.id).control)bad('K5 un objetivo inactivo no cambia de control',{obj:o.id});
  if(![null,0,1].includes(o.control))bad('K4 un objetivo sólo tiene el control de un jugador',{got:o.control});}
 // estadística de casos
 for(const o of before){if(!o.active){cnt.kInactivo++;continue;}const d=[0,0,0,0];for(const c of chars){if(wounded[c.owner+'|'+c.unit]){if(Math.max(0,Math.hypot(c.x-o.x,c.y-o.y)-c.r)<=G2)cnt.kHerida++;continue;}if(Math.max(0,Math.hypot(c.x-o.x,c.y-o.y)-c.r)>G2+EPS)continue;if(Math.abs(c.z-o.z)<=G2+EPS)d[c.owner]++;else d[2+c.owner]++;}
  if(d[0]+d[1]>0){cnt.kMismo++;if(d[0]===d[1])cnt.kEmpateMismo++;}else if(d[2]+d[3]>0){cnt.kDistinto++;if(d[2]===d[3])cnt.kEmpateDistinto++;}}
}
// ---------- flujo real: el control se determina al FINAL DEL TURNO (END_ACTIVATION) ----------
function endTurn(g){skipFx(g);const P=g.players[g.active],u=Object.values(P.units).find(x=>!x.defeated);P.deck=[{kind:'unit',unit:u.id},{kind:'shatterpoint'}];
 act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);let k=0;const t0=g.turn;
 while(g.turn===t0&&!g.winner&&k++<60){const la=legalActions(g);if(!la.length)break;const e=la.find(x=>x.type==='END_ACTIVATION');if(e)apply(g,e);else apply(g,la.find(x=>x.type==='SKIP_CHAR'||x.type==='TACTIC_SKIP'||x.type==='EFFECT_SKIP')||la[0]);skipFx(g);}
 return g.turn!==t0;}
for(let i=0;i<120;i++){
 const g=scene();
 const nO=2;g.objectives=Array.from({length:nO},(_,k)=>({id:'o'+k,x:250+k*400,y:450,z:0,active:true,control:pick([null,0,1])}));
 const wounded={};for(const p of [0,1])for(const u of Object.values(g.players[p].units)){u.wounded=false;wounded[p+'|'+u.id]=false;}
 const units1=Object.values(g.players[1].units);if(units1.length>1&&rnd()<0.5){units1[1].wounded=true;wounded['1|'+units1[1].id]=true;}
 for(const c of Object.values(g.chars)){const o=pick(g.objectives);const gap=pick([0,30,60,90]);const ang=rnd()*Math.PI*2;c.x=o.x+Math.cos(ang)*(gap+c.r);c.y=o.y+Math.sin(ang)*(gap+c.r);c.z=pick([0,0,150]);}
 const chars=Object.values(g.chars).map(c=>({...c})),before=g.objectives.map(o=>({...o})),exp=model(before,chars,wounded);
 let ok;try{ok=endTurn(g);}catch(e){bad('flujo excepción',{e:String(e).slice(0,80)});continue;}if(!ok)continue;cnt.flujo++;
 // sólo se comparan los objetivos si los personajes no se movieron (nadie se mueve en esta activación)
 for(const o of g.objectives){if(o.control!==exp[o.id])bad('K al final del turno se determina el control',{obj:o.id,exp:exp[o.id],got:o.control});if(o.control!==before.find(b=>b.id===o.id).control)cnt.flujoCambia++;}
 // K6: el turno siguiente (nadie cambia) conserva el control; y al reclamar la confrontación se retiran las fichas
 if(!g.winner){const prev=g.objectives.map(o=>o.control);cnt.k6++;
  for(const c of Object.values(g.chars)){c.x=60;c.y=860;c.z=0;}   // nadie disputa nada
  const exp2=prev;let ok2;try{ok2=endTurn(g);}catch(e){bad('K6 excepción',{e:String(e).slice(0,80)});continue;}
  if(ok2)g.objectives.forEach((o,k)=>{if(o.control!==exp2[k])bad('K6 sin disputantes el control se conserva',{obj:o.id,exp:exp2[k],got:o.control});});}
}
for(let i=0;i<30;i++){ // fin de confrontación: se retiran las fichas de Control
 const g=mkg({seed:900+i,extra:{missionSets:['ntmto','ntmto']}});g.objectives.forEach(o=>{if(rnd()<0.5)o.control=pick([0,1]);});g.pendingWin=i%2;
 try{endTurn(g);}catch(e){bad('K6 excepción reset',{e:String(e).slice(0,80)});continue;}cnt.k6reset++;
 if(g.objectives.some(o=>o.control!==null&&o.control!==undefined&&!(o.active&&false))){const left=g.objectives.filter(o=>o.control!==null&&o.control!==undefined).map(o=>o.id);bad('K6 al acabar la confrontación se retiran las fichas de Control',{left});}
}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,10)},null,1));process.exit(V.length?1:0);
