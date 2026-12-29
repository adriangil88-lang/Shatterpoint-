// ORÁCULO 128 (independiente): DECLARAR TIPO DE ATAQUE Y ELEGIR BLANCO VÁLIDO (1201, 1203, 1205, 1206, 1208 y su repetición 1401, 1403, 1405, 1406).
// Modelo desde el texto: 1) el jugador declara tipo de ataque: a distancia o cuerpo a cuerpo; 2) busca blancos válidos: dentro del alcance para a distancia, trabado con ellos para cuerpo a cuerpo, y dentro de la línea de visión;
// 3) elige un blanco válido (A. el personaje que ataca es el atacante; B. el blanco es el defensor). Un personaje trabado no puede hacer ataques a distancia (1122); trabado = a alcance 2 con línea de visión y al mismo nivel (reglas p.29).
// Escenas: atacante real con postura que tiene ataque a distancia y cuerpo a cuerpo, 1-3 enemigos y 0-2 aliados a distancias aleatorias (sobre todo cerca de los límites del alcance, ±3 mm), sin terreno (LOS libre). El oráculo calcula con sus propias distancias borde a borde los blancos válidos de cada tipo y compara
// el CONJUNTO ofrecido por el motor (ATTACK kind/target). Además: un ataque contra un blanco no válido se rechaza; el atacante y el defensor del registro de la tirada son el personaje que ataca y el blanco elegido.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
import {CFG} from '../ui/engine/geometry.js';
const V=[],cnt={esc:0,ofrecidosR:0,ofrecidosM:0,noOfrecidosR:0,noOfrecidosM:0,atacadoOk:0,ilegal:0,trabado:0,ajustados:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20271208;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const RU=n=>CFG.RANGE[n]!==undefined?CFG.RANGE[n]:n*50.8; // regla de alcance del componente (1 a 5)
const EXC=/tree|option|dice|reroll|bonus|aura|no_ranged|melee_only|engaged/;
const pool=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&Object.values(D[n].stanceData).some(x=>x&&x.ranged&&x.melee)&&!(D[n].abilityImpl||[]).some(a=>a.impl&&EXC.test(JSON.stringify(a.impl))));
const foes=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&!(D[n].abilityImpl||[]).some(a=>/submerge|no_ranged|untarget/.test(JSON.stringify(a.impl)))).slice(0,40);
for(let i=0;i<700;i++){
 const an=pick(pool),sd=Object.values(D[an].stanceData).find(x=>x&&x.ranged&&x.melee),R=RU(sd.ranged.range);const rb=20; // radio de peana 40 mm
 const A={x:450,y:450};
 const nE=1+Math.floor(rnd()*3),nA=Math.floor(rnd()*3);const E=[],L=[];
 const place=(arr,cercaMelee)=>{const ang=rnd()*Math.PI*2;let gap;const m=rnd();
   if(m<0.3)gap=rnd()*8; // trabado/contacto
   else if(m<0.45)gap=RU(2)+(rnd()*6-3); // frontera del trabado (alcance 2)
   else if(m<0.75)gap=R+(rnd()*6-3); // frontera del alcance a distancia
   else gap=rnd()*(R+60);
   gap=Math.max(0.5,gap);const d=gap+2*rb;if(Math.abs(450+d*Math.cos(ang)-450)>420||Math.abs(d*Math.sin(ang))>420)return null;
   return{x:Math.round((450+d*Math.cos(ang))*10)/10,y:Math.round((450+d*Math.sin(ang))*10)/10,gap};};
 let ok=true;const used=[];
 for(let k=0;k<nE+nA&&ok;k++){const p=place();if(!p){ok=false;break;}if(used.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<2*rb+1)){ok=false;break;}used.push(p);(k<nE?E:L).push(p);}
 if(!ok||!E.length)continue;
  // cada enemigo debe ser una unidad distinta
 const fu=foes.slice().sort(()=>rnd()-0.5).slice(0,E.length);const fb=E.map((p,k)=>[fu[k],[{x:p.x,y:p.y}]]);
 const al=L.length?[]:[];
 let g;try{g=mkg({seed:7000+i,a:[[an,[{x:A.x,y:A.y}],{stance:sd}]],b:fb,force:5});}catch(e){continue;}
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 apply(g,{type:'ACTION',action:'COMBAT'});cnt.esc++;
 const la=legalActions(g).filter(x=>x.type==='ATTACK');const offR=new Set(la.filter(x=>x.kind==='ranged').map(x=>x.target)),offM=new Set(la.filter(x=>x.kind==='melee').map(x=>x.target));
 const chs=Object.values(g.chars).filter(c=>c.owner===1);const idOf=k=>chs.find(c=>c.unit===fu[k]).id;
 const gaps=E.map(p=>Math.hypot(p.x-A.x,p.y-A.y)-2*rb);
 const trabado=gaps.some(d=>d<=RU(2)-1e-9);if(trabado)cnt.trabado++;
 E.forEach((p,k)=>{const d=gaps[k],id=idOf(k);if(Math.abs(d-RU(2))<3||Math.abs(d-R)<3)cnt.ajustados++;
  if(Math.abs(d-RU(2))<0.02||Math.abs(d-R)<0.02)return; // evitar el empate exacto
  const eM=d<=RU(2),eR=!trabado&&d<=R;
  if(eM!==offM.has(id))bad('1203 cuerpo a cuerpo: sólo los personajes trabados (alcance 2) son blancos válidos',{an,d:+d.toFixed(2),eM,ofrece:offM.has(id),rango2:RU(2)});else eM?cnt.ofrecidosM++:cnt.noOfrecidosM++;
  if(eR!==offR.has(id))bad('1203 a distancia: sólo dentro del alcance y sin estar trabado el atacante (1122)',{an,d:+d.toFixed(2),R,eR,ofrece:offR.has(id),trabado});else eR?cnt.ofrecidosR++:cnt.noOfrecidosR++;});
 // 1205: un blanco NO ofrecido se rechaza (para cada tipo)
 for(const c of chs){for(const kind of ['ranged','melee']){const off=(kind==='ranged'?offR:offM).has(c.id);if(off)continue;const g2=JSON.stringify(g.pending?1:0);let thrown=false;const snap=g.log.length;try{apply(JSON.parse(JSON.stringify(g)),{type:'ATTACK',kind,target:c.id});}catch(e){thrown=true;}
  if(!thrown){bad('1205 un ataque contra un blanco no válido se rechaza',{an,kind,target:c.id});break;}else cnt.ilegal++;}}
 // 1205/1208: elegir un blanco válido → el defensor del registro es el blanco; un blanco no válido se rechaza
 const val=la.find(x=>x.kind==='melee')||la.find(x=>x.kind==='ranged');
 if(val){let res=null;const prev=globalThis.__ORACLE;globalThis.__ORACLE=(g2,r)=>{if(prev)prev(g2,r);if(!res)res=r;};
  const l0=g.log.length;apply(g,val);let k=0;while(k++<30){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const l2=legalActions(g);apply(g,l2.find(x=>x.type==='MODIFY_PASS')||l2.find(x=>x.type==='REACT_SKIP')||l2.find(x=>x.type==='TREE_PICK')||l2[0]);}
  globalThis.__ORACLE=prev;const roll=g.log.slice(l0).find(e=>e&&e.t==='roll');
  if(roll){const defU=Object.values(g.chars).find(c=>c.id===val.target).unit;if(roll.att!==an||roll.tgt!==defU||roll.kind!==val.kind)bad('1206/1208 atacante = el personaje que ataca, defensor = el blanco elegido y tipo declarado',{an,roll:{att:roll.att,tgt:roll.tgt,kind:roll.kind},val:{target:val.target,kind:val.kind,defU}});else cnt.atacadoOk++;}}
 else {const noVal=Object.values(g.chars).find(c=>c.owner===1);try{apply(g,{type:'ATTACK',kind:'ranged',target:noVal.id});bad('1205 un blanco no válido se rechaza',{an});}catch(e){cnt.ilegal++;}}
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sin terreno: la línea de visión (1203) no se prueba aquí (oracle de LOS aparte; muestreo conocido).','Los valores de la regla de alcance (25,4/76,2/152,4/203,2/254 mm) vienen de los componentes (no del texto): se usan los mismos del motor (CFG.RANGE), así que no verifica su exactitud.','Solo enemigos como blancos; los aliados no se colocan (no son blancos válidos: la reglas dicen «enemigo» en otra frase).','Los ataques de capacidades (reactivos, fijos) y de unidades con alcance modificado quedan fuera.']}));
