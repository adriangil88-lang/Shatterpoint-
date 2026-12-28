// ORÁCULO 99 (independiente): clúster COBERTURA (frases 1384-1392) con ataques a distancia reales y terreno de escena.
// Modelo propio: dados de defensa = base (misma escena sin fichas ni terreno) + fichas de Resguardo + 1 de terreno (máx. 1) si la Unidad tiene ≥1 ficha (Core 2026 «Hunker & Cover», STATE.md)
// y concurren los tres requisitos de 1386-1388: parte de terreno a Alcance 1 del defensor con Elevación ≥ la del atacante (diferencia ≤ Alcance 2 = 76,2 mm), línea recta entre peanas a través de esa parte, ataque a distancia.
// Cuerpo a cuerpo con la Unidad atacante herida (no traba) para que conserve las fichas.
// C1 (1384, 1391) cada ficha suma un dado en ranged; C2 (1386) terreno a Alcance 1 / fuera; C3 (1386) elevación del terreno respecto del atacante; C4 (1387) línea a través del terreno / terreno detrás; C5 (1388) en cuerpo a cuerpo no hay Cobertura; C6 (1389) el terreno aporta exactamente [1] aunque haya varias partes; C7 (1392) las fichas se pierden al empezar la activación.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,tok:0,terr:0,fuera:0,detras:0,alto:0,bajo:0,multi:0,melee:0,act:0,sinFicha:0,descartes:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20269899;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const A='B1 Battle Droids';
const pool=Object.keys(D).filter(n=>D[n].chars===1&&n!==A&&!/Droid/.test(n)===false||false);
const defs=Object.keys(D).filter(n=>D[n].chars===1&&n!==A);
const G1=25.4,G2=76.2;
function roll(spec){ // devuelve nº de dados de defensa de un ataque real, o null
  const {def,tok,terr,kind,gap,attZ}=spec;const db=+D[def].base||40,r=db/2,ar=(+D[A].base||40)/2;
  const dx=kind==='melee'?ar+r+10:200;const defp={x:300+dx,y:300};
  const T=terr?terr(defp,r):[];
  const g=mkg({a:[[A,[{x:300,y:300}]]],b:[[def,[defp]]],force:5,terrain:T.concat(attZ?[{shape:'rect',x:250,y:250,w:100,h:100,top:attZ}]:[])});
  const ac=Object.values(g.chars).find(c=>c.owner===0);if(attZ)ac.z=attZ;
    g.players[0].deck=[{kind:'unit',unit:A},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
  if(kind==='melee')g.players[0].units[A].wounded=true; // atacante herido: no traba al defensor, que conserva las fichas (1392)
  g.players[1].units[def].cover=tok;
  if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))return null;
  apply(g,{type:'ACTION',action:'COMBAT'});
  const t=Object.values(g.chars).find(c=>c.owner===1);
  if(!legalActions(g).some(x=>x.type==='ATTACK'&&x.kind===kind&&x.target===t.id))return null;
  if(process.env.DBG&&kind==='melee')console.log('cover antes',g.players[1].units[def].cover,g.players[0].units[A].wounded);apply(g,{type:'ATTACK',kind,target:t.id});
  let k=0;while(!g.log.some(e=>e.t==='roll')&&k++<14){const la=legalActions(g);if(!la.length)break;apply(g,la[0]);}
  const e=g.log.find(e=>e.t==='roll');return e?e.def.length:null;}
for(let i=0;i<420;i++){
 const def=pick(defs),db=+D[def].base||40,r=db/2;
 const tok=[0,1,1,2,3][i%5];const c=Math.floor(i/5)%7; // 0 junto y entre, 1 lejos, 2 detrás, 3 terreno más bajo (atacante elevado), 4 terreno alto suficiente, 5 varias partes, 6 melee
 let kind='ranged',attZ=0,terr,exp0=0,tag='';
 const wall=(gap,top,y0=250,h=100)=>(p,r2)=>[{shape:'rect',x:p.x-r2-gap-10,y:y0,w:10,h,top}];
 if(c===0){terr=wall(10,30);exp0=1;tag='terr';}
 else if(c===1){terr=wall(60,30);tag='fuera';}
 else if(c===2){terr=(p,r2)=>[{shape:'rect',x:p.x+r2+10,y:250,w:10,h:100,top:30}];tag='detras';}
 else if(c===3){attZ=150;terr=wall(10,50);tag='bajo';}      // 50 < 150-76,2
 else if(c===4){attZ=150;terr=wall(10,100);exp0=1;tag='alto';} // 100 ≥ 150-76,2
 else if(c===5){terr=(p,r2)=>[{shape:'rect',x:p.x-r2-30,y:250,w:10,h:100,top:30},{shape:'rect',x:p.x-r2-10-10,y:250,w:10,h:100,top:30}];exp0=1;tag='multi';}
 else {kind='melee';terr=wall(10,30);tag='melee';}
 const base=roll({def,tok:0,terr:null,kind,attZ});if(base==null)continue;
 const got=roll({def,tok,terr,kind,attZ});if(got==null)continue;cnt.esc++;cnt[tag]++;
 const exp=kind==='melee'?base:base+tok+(tok>0?exp0:0);
 if(tok>0)cnt.tok++;if(tok===0)cnt.sinFicha++;
 if(process.env.DBG&&tag==="melee"&&i<40)console.log(def,tok,base,got);if(got!==exp)bad(`C ${tag}: dados de defensa`,{def,tok,tag,base,got,exp});
}
// C7 (1392): las fichas se pierden al empezar la activación de la Unidad
for(let i=0;i<40;i++){const n=pick(defs);const g=mkg({a:[[n,[{x:300,y:300}]]],b:[[A,[{x:700,y:700}]]],force:5});g.players[0].units[n].cover=1+i%3;
 g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');cnt.act++;
 if(g.players[0].units[n].cover!==0)bad('C7 (1392) las fichas se pierden al empezar la activación',{n,cover:g.players[0].units[n].cover});}
// C8 (1392): Unidad Trabada con enemigo sano pierde las fichas y no puede ganarlas (tocar «Ponerse a cubierto» deja 0); con enemigo herido las conserva
for(let i=0;i<40;i++){const n=pick(defs),eng=i%2===0;const g=mkg({a:[[A,[{x:300,y:300}]]],b:[[n,[{x:300+20+(+D[n].base||40)/2+10,y:300}]]],force:5});
 const U=g.players[1].units[n];
 g.players[0].deck=[{kind:'unit',unit:A},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);cnt.eng=(cnt.eng||0)+1;
 U.cover=1+i%2;if(!eng)g.players[0].units[A].wounded=true;apply(g,{type:'END_ACTIVATION'});
 if(eng&&U.cover!==0)bad('C8 (1392) Unidad Trabada pierde las fichas de Resguardo',{n,cover:U.cover});
 if(!eng&&U.cover===0)bad('C8 (1392) sin Trabarse (enemigo herido) conserva las fichas',{n,cover:U.cover});}
console.log(JSON.stringify({cnt,violaciones:V.length}));console.log(JSON.stringify({violaciones:V.length,detalle:V.slice(0,10)}).slice(0,2500));
