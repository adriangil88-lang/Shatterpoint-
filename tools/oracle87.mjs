// ORÁCULO 87 (independiente): clúster ATAQUE-TIPOS-TRABAR (frases 1109-1122). Modelo propio desde el texto:
//  T1 (1109, 1110, 1116): un guion ( - ) en Ataque cuerpo a cuerpo (o) o a distancia (n) de la postura = ese personaje no puede hacer ese tipo de ataque; existen sólo los dos tipos. Se recorren las 136 unidades y todas sus posturas: con un blanco trabado se ofrece ATAQUE cuerpo a cuerpo ⇔ la postura tiene puntuación o; con un blanco libre en alcance se ofrece ATAQUE a distancia ⇔ la postura tiene puntuación n.
//  T2 (1111, 1112, 1113, 1117, 1119): cuerpo a cuerpo sólo contra personajes trabados (≤ G2, mismo nivel de altura, línea de visión); a distancia sólo contra personajes dentro del alcance de la carta Y dentro de línea de visión (un muro lo impide).
//  T3 (1115, 1122): un personaje trabado con un enemigo de una unidad NO herida no puede hacer ataques a distancia; trabado sólo con enemigos de unidades heridas (o sin trabar por altura) sí puede.
//  T4 (1120, 1121): trabado con un enemigo de una unidad NO herida: no puede avanzar (corre en su lugar) ni trepar; si el enemigo es de una unidad herida (o no está trabado) tiene todos los movimientos. (La frase 1121 dice «herida»; se interpreta igual que 1120/1122 — ver `dudas`.)
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={t1:0,t1m:0,t1mOf:0,t1r:0,t1rOf:0,t1sinM:0,t1sinR:0,t1exc:0,t2:0,t2mOf:0,t2rOf:0,t2muro:0,t3:0,t3of:0,t4:0,t4adv:0,t4cl:0,t4exc:0};
const bad=(p,o)=>{if(V.length<16)V.push({p,...o});};
const L={1:25.4,2:76.2,3:152.4,4:203.2,5:254},G2=76.2;
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
// unidades con capacidades que cambian estas reglas (excepciones propias de la carta): se excluyen y se cuentan como límite
const EXC=/engaged_advance|climb_engaged|aura_climb_engaged|ranged_engaged|no_ranged|range_from_ally|melee_range|ignore_engaged|attack_while_engaged|extra_range|range_bonus|unit_range|fixed_range|redeploy|jail|emplaced|aura_range/;
const exc=n=>EXC.test(JSON.stringify((D[n].abilityImpl||[]).map(a=>a.impl||{})));
const mgap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r);
const radii={};const rad=n=>radii[n]??(radii[n]=Object.values(mkg({a:[[n,[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:700,y:700}]]]}).chars).find(c=>c.owner===0).r);
const WALL=(x,y,h=400)=>({shape:'rect',x:x-5,y:y-h/2,w:10,h,top:2000,obstructed:true});
// escena: atacante (jugador 0, unit A en pA, postura sA) frente a una lista de enemigos [{u,p,z,wounded}]
function scene(A,pA,sA,foes,{terrain=[],seed=9}={}){
 const byU={};for(const f of foes)(byU[f.u]??(byU[f.u]={u:f.u,pos:[],f:[]})).pos.push(f.p);
 const b=Object.values(byU).map(o=>[o.u,o.pos]);
 const g=mkg({seed,a:[[A,[pA]]],b,force:5,terrain});
 const UA=g.players[0].units[A];if(sA&&UA.stances[sA])UA.stance=UA.stances[sA];
 const cs=Object.values(g.chars);const ca=cs.find(c=>c.owner===0);ca.z=pA.z||0;
 const enemies=[];foes.forEach(f=>{const c=cs.filter(c=>c.owner===1&&c.unit===f.u).find(c=>!enemies.some(e=>e.id===c.id));c.z=f.z||0;enemies.push(c);if(f.wounded){g.players[1].units[f.u].wounded=true;}});
 g.players[0].deck=[{kind:'unit',unit:A},{kind:'shatterpoint'}];
 return{g,ca,enemies,UA};}
function toAction(g,action){act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');let w=0;const find=()=>legalActions(g).find(x=>x.type==='ACTION'&&x.action===action);
 while(!find()&&w++<8){const l=legalActions(g);apply(g,l.find(x=>x.type==='TACTIC')||l.find(x=>x.type==='TACTIC_CHOOSE')||l.find(x=>x.type==='SKIP_CHAR')||l[0]);skipFx(g);}
 const a=find();if(!a)return false;apply(g,a);return true;}
const attacks=g=>legalActions(g).filter(x=>x.type==='ATTACK'&&!x.fort);
const pos=(pa,ra,rb,gap,ang=0)=>({x:pa.x+Math.cos(ang)*(gap+ra+rb),y:pa.y+Math.sin(ang)*(gap+ra+rb)});
const PA={x:450,y:450};
// ---------- T1: guion en la puntuación ----------
for(const A of Object.keys(D)){
 const ra=rad(A),rb=rad('B1 Battle Droids');
 for(const k of D[A].stances){const sd=D[A].stanceData[k];if(!sd||(!sd.melee&&!sd.ranged))continue;
  if(exc(A)){cnt.t1exc++;continue;}
  cnt.t1++;
  // cuerpo a cuerpo: B1 trabado (hueco 20, mismo nivel)
  {const T={u:'B1 Battle Droids',p:pos(PA,ra,rb,20),z:0};const {g,enemies}=scene(A,PA,k,[T]);
   let ok;try{ok=toAction(g,'COMBAT');}catch(e){bad('T1 excepción',{A,k,e:String(e).slice(0,70)});continue;}
   if(ok){const m=attacks(g).some(x=>x.kind==='melee'&&x.target===enemies[0].id),r=attacks(g).some(x=>x.kind==='ranged');cnt.t1m++;if(m)cnt.t1mOf++;if(!sd.melee)cnt.t1sinM++;
    if(m!==!!sd.melee)bad('T1 cuerpo a cuerpo (guion/puntuación)',{A,k,tieneMelee:!!sd.melee,ofrecido:m});
    if(r)bad('T1/T3 ataque a distancia estando trabado con unidad no herida',{A,k});}}
  // a distancia: B1 libre dentro del alcance (hueco = min(alcance, 120) fuera de G2)
  if(sd.ranged||true){const rg=sd.ranged?+sd.ranged.range:5;const gap=Math.min(L[rg]||254,120);if(gap<=G2+1)continue;
   const T={u:'B1 Battle Droids',p:pos(PA,ra,rb,gap),z:0};const {g,enemies}=scene(A,PA,k,[T]);
   let ok;try{ok=toAction(g,'COMBAT');}catch(e){bad('T1 excepción',{A,k,e:String(e).slice(0,70)});continue;}
   if(ok){const m=attacks(g).some(x=>x.kind==='melee'),r=attacks(g).some(x=>x.kind==='ranged'&&x.target===enemies[0].id);cnt.t1r++;if(r)cnt.t1rOf++;if(!sd.ranged)cnt.t1sinR++;
    if(r!==!!sd.ranged)bad('T1 a distancia (guion/puntuación)',{A,k,tieneRanged:!!sd.ranged,ofrecido:r,gap});
    if(m)bad('T1 cuerpo a cuerpo contra un blanco no trabado',{A,k});}}
 }
}
// T1b (1109): guion sintético (la postura pierde la puntuación de un tipo; hoy los datos no tienen posturas sólo a distancia): ese tipo de ataque no se ofrece
for(const A of Object.keys(D)){if(exc(A))continue;const k=D[A].stances.find(k=>D[A].stanceData[k]&&D[A].stanceData[k].melee&&D[A].stanceData[k].ranged);if(!k)continue;
 const ra=rad(A),rb=rad('B1 Battle Droids');
 for(const drop of ['melee','ranged']){
  const gap=drop==='melee'?20:120;const T={u:'B1 Battle Droids',p:pos(PA,ra,rb,gap),z:0};const {g,UA,enemies}=scene(A,PA,k,[T]);
  UA.stance={...UA.stance,[drop]:null};let ok;try{ok=toAction(g,'COMBAT');}catch(e){bad('T1b excepción',{A,e:String(e).slice(0,70)});continue;}if(!ok)continue;
  cnt.t1b=(cnt.t1b||0)+1;const of=attacks(g).some(x=>x.kind===drop);if(of)bad('T1b guion: se ofrece un ataque sin puntuación',{A,k,drop});}}
// ---------- T2: trabado = ≤G2 + misma altura + línea de visión; a distancia = alcance + línea de visión ----------
{const Ao='General Obi-Wan Kenobi',Ab='B1 Battle Droids',ra=rad(Ao),rb=rad('B1 Battle Droids'),rb1=rad(Ab);
 const gaps=[0,20,60,76,76.1,77,90],dzs=[0,0,50,76,77,150];
 for(let i=0;i<120;i++){
  const gap=gaps[i%gaps.length],dz=dzs[(i*7+3)%dzs.length],wall=i%3===2;
  const p=pos(PA,ra,rb,gap),T={u:'B1 Battle Droids',p,z:dz};
  const terrain=wall&&gap>=22?[WALL((PA.x+p.x)/2,PA.y)]:[];const wl=terrain.length>0;
  const {g,enemies}=scene(Ao,PA,null,[T],{terrain});
  let ok;try{ok=toAction(g,'COMBAT');}catch(e){bad('T2 excepción',{e:String(e).slice(0,70)});continue;}if(!ok)continue;
  cnt.t2++;if(wl)cnt.t2muro++;
  const m=attacks(g).some(x=>x.kind==='melee'&&x.target===enemies[0].id);if(m)cnt.t2mOf++;
  const exp=gap<=G2+1e-6&&dz<=G2+1e-6&&!wl;
  if(Math.abs(gap-G2)>1e-6&&Math.abs(dz-G2)>1e-6&&m!==exp)bad('T2 cuerpo a cuerpo (trabado = ≤G2, misma altura, LOS)',{gap,dz,wall:wl,exp,m});
  // a distancia: B1 (G5) contra B1 a hueco gapR (no trabado: > G2) con o sin muro
  const gapR=[100,150,200,253,255,300][i%6],pr=pos(PA,rb1,rb1,gapR),TR={u:'B1 Battle Droids',p:pr,z:[0,0,40,300][i%4]};
  const tr=wall?[WALL((PA.x+pr.x)/2,PA.y)]:[];
  const s2=scene(Ab,PA,null,[TR],{terrain:tr});let ok2;try{ok2=toAction(s2.g,'COMBAT');}catch(e){bad('T2 excepción a distancia',{e:String(e).slice(0,70)});continue;}if(!ok2)continue;
  const r=attacks(s2.g).some(x=>x.kind==='ranged'&&x.target===s2.enemies[0].id),mm=attacks(s2.g).some(x=>x.kind==='melee');if(r)cnt.t2rOf++;
  const expR=gapR<=254+1e-6&&!wall;if(Math.abs(gapR-254)>1e-6&&r!==expR)bad('T2 a distancia (alcance + LOS)',{gapR,wall,exp:expR,r});
  if(mm)bad('T2 cuerpo a cuerpo contra un blanco no trabado (ataque a distancia)',{gapR});
 }
}
// ---------- T3: trabado con unidad no herida → sin ataque a distancia; con unidad herida / otro nivel → sí ----------
{const Ab='B1 Battle Droids',rb=rad(Ab),r2=rad('B2 Battle Droids');
 for(let i=0;i<120;i++){
  const wounded=i%2===0,dz=[0,0,100][(i>>1)%3],gap=[20,60,76,80][(i>>2)%4];
  const E={u:'B2 Battle Droids',p:pos(PA,rb,r2,gap,Math.PI),z:dz,wounded};
  const T={u:'B1 Battle Droids',p:pos(PA,rb,rb,130,0.3),z:0};
  const {g,enemies}=scene(Ab,PA,null,[E,T]);
  let ok;try{ok=toAction(g,'COMBAT');}catch(e){bad('T3 excepción',{e:String(e).slice(0,70)});continue;}if(!ok)continue;
  cnt.t3++;
  const eT=enemies[1],eE=enemies[0];const rT=attacks(g).some(x=>x.kind==='ranged'&&x.target===eT.id);if(rT)cnt.t3of++;
  const trabE=gap<=G2+1e-6&&dz<=G2+1e-6;const trabNW=trabE&&!wounded;
  if(Math.abs(gap-G2)<=1e-6)continue;
  if(rT===trabNW)bad('T3 a distancia estando trabado (1115/1122)',{wounded,dz,gap,trabadoNoHerida:trabNW,ofrecido:rT});
  const mE=attacks(g).some(x=>x.kind==='melee'&&x.target===eE.id);if(mE!==trabE)bad('T3 cuerpo a cuerpo contra trabado (herida no impide trabar)',{wounded,dz,gap,exp:trabE,mE});
 }
}
// ---------- T4: movimientos con un enemigo trabado ----------
{const names=Object.keys(D).filter(n=>!exc(n)&&D[n].stances.some(k=>D[n].stanceData[k]&&(D[n].stanceData[k].melee||D[n].stanceData[k].ranged)));
 let s=20261229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};
 for(let i=0;i<90;i++){
  const A=i<3?'B1 Battle Droids':names[Math.floor(rnd()*names.length)],wounded=i%3===1,dz=i%5===4?100:0,gap=[20,60,76][i%3];
  const ra=rad(A),r2=rad('B2 Battle Droids');
  const E={u:'B2 Battle Droids',p:pos(PA,ra,r2,gap,Math.PI),z:dz,wounded};
  const {g}=scene(A,PA,null,[E]);
  let ok;try{ok=toAction(g,'MOVE');}catch(e){bad('T4 excepción',{A,e:String(e).slice(0,70)});continue;}if(!ok)continue;
  const kinds=new Set(legalActions(g).filter(x=>x.type==='MOVE_CHAR').map(x=>x.kind));if(!kinds.size)continue;cnt.t4++;
  const eng=gap<=G2+1e-6&&dz<=G2+1e-6&&!wounded;
  const exp={advance:!eng,climb:!eng};
  if(kinds.has('advance')!==exp.advance)bad('T4 avanzar (trabado con no herida debe correr)',{A,wounded,dz,gap,kinds:[...kinds]});
  if(eng&&!kinds.has('run'))bad('T4 correr en lugar de avanzar',{A,kinds:[...kinds]});
  if(kinds.has('climb')!==exp.climb)bad('T4 trepar',{A,wounded,dz,gap,kinds:[...kinds]});
  if(eng)cnt.t4adv++;else cnt.t4cl++;
 }
}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,10)},null,1));process.exit(V.length?1:0);
