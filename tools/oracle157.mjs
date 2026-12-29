// ORÁCULO 157 (independiente): efectos de FINAL de activación con decisión del jugador, distintos del de Darth Vader (oracle147): Director Krennic «Peace and Security for the Galaxy» (U) y
// Darth Vader, Fallen Master «The Power Within…» (R, coste 1). Modelo desde el TEXTO (paso 6 «efectos de final de la activación», p.?): 
// Krennic: al final de su activación, si su Postura activa es High Aspirations (y no está Herido, regla del motor/carta: no exigida por el texto del final), elige un objetivo Activo que dispute y toma su control.
// Vader FM: al final de su activación puede usarla (coste 1): gana STRAIN y elige un personaje de la Unidad y un objetivo Activo a Alcance 3 de ese personaje: lo disputa hasta el final del Turno.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
import {contesting} from '../ui/engine/objectives.js';
const V=[],cnt={k:0,kOfr:0,kNo:0,kCtrl:0,v:0,vOfr:0,vNoFu:0,vNoObj:0,vUsa:0,vSkip:0,vStrain:0,vContest:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=15701229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const KR='Director Krennic',VF='Darth Vader, Fallen Master';
function prep(n,k0,pos,i,fu,ex){const d=D[n];
 const g=mkg({seed:157000+i,a:[[n,[pos],{stance:d.stanceData[k0],stanceKey:k0,stances:d.stanceData}]],b:[['B2 Battle Droids',[ex||{x:900,y:900}],{}]],force:fu});
 g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 for(let q=0;q<6;q++){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}
 return g;}
const endAct=g=>{const la=legalActions(g);const e=la.find(x=>x.type==='END_ACTIVATION');if(!e)return false;apply(g,e);skipFx(g);return true;};
const dkr=D[KR],kk=Object.keys(dkr.stanceData),dvf=D[VF],vk=Object.keys(dvf.stanceData);
for(let i=0;i<4000;i++){
 // ---- Krennic
 {const k0=pick(kk),cerca=rnd()<0.6,herido=rnd()<0.2,pos=cerca?{x:450+pick([0,10,25]),y:450}:{x:700,y:700};
  const g=prep(KR,k0,pos,i,3,cerca?{x:450,y:500}:null);const u=Object.values(g.players[0].units)[0];if(herido)u.wounded=true;
  const obj=g.objectives.find(o=>o.id==='c'),disputa=contesting(g,obj)[0].some(c=>c.unit===u.id);
  if(!endAct(g))continue;cnt.k++;
  const hi=dkr.stanceData[k0].stance==='High Aspirations';if(herido&&hi&&disputa)cnt.kHer=(cnt.kHer||0)+1;
  const esp=hi&&!herido&&disputa;
  const pd=g.pending,ofr=!!(pd&&pd.type==='END_EFFECT'&&pd.queue.some(q=>q.stage==='obj'));
  if(ofr!==esp){bad('Krennic: el efecto de final de activación se ofrece sii Postura High Aspirations, sin Herida y disputando un objetivo Activo',{k0,herido,disputa,ofr,esp});continue;}
  if(!esp){cnt.kNo++;if(obj.control===0&&disputa)bad('Krennic: sin las condiciones no toma el control',{k0,herido,disputa});continue;}
  cnt.kOfr++;const la=legalActions(g),pk=la.find(x=>x.type==='END_PICK'&&x.obj==='c');if(!pk){bad('Krennic: puede elegir el objetivo Activo que disputa',{la:la.map(x=>x.type)});continue;}
  apply(g,pk);if(obj.control!==0)bad('Krennic: toma el control del objetivo elegido',{control:obj.control});else cnt.kCtrl++;}
 // ---- Vader Fallen Master
 {const k0=pick(vk),fu=pick([0,0,1,2,3]),dist=pick([30,50,30,100,200,260]),pos={x:450,y:450+dist};
  const g=prep(VF,k0,pos,i,fu);g.players[0].force.cur=fu;
  const u=Object.values(g.players[0].units)[0],obj=g.objectives.find(o=>o.id==='c');
  if(!endAct(g))continue;cnt.v++;
  const pd=g.pending,ofr=!!(pd&&pd.type==='END_EFFECT'&&pd.queue.some(q=>q.stage==='use'));
  // el objetivo debe estar a Alcance 3 (76,2·1,5=114,3 mm aprox. por Alcance 3 = 114,3 mm desde la peana): sólo se mide en zonas sin duda
  const cerca=dist<=60,lejos=dist>=200;
  if(!cerca&&!lejos&&!ofr)continue;
  const esp=fu>=1;
  if(ofr!==esp){bad('Vader FM: «usar» se ofrece sii Fuerza ≥ 1 (coste)',{fu,ofr});continue;}
  if(!esp){cnt.vNoFu++;continue;}
  cnt.vOfr++;
  if(rnd()<0.25){apply(g,legalActions(g).find(x=>x.type==='END_SKIP'));cnt.vSkip++;if(g.players[0].force.cur!==fu)bad('Vader FM: si no la usa no paga',{});if(u.status&&u.status.STRAIN)bad('Vader FM: si no la usa no gana STRAIN',{});continue;}
  apply(g,legalActions(g).find(x=>x.type==='END_USE'));cnt.vUsa++;
  if(g.players[0].force.cur!==fu-1)bad('Vader FM: coste 1 de Fuerza',{fu,ahora:g.players[0].force.cur});
  const pd2=g.pending;
  if(u.status&&u.status.STRAIN){cnt.vStrain++;}
  if(cerca){const pk=legalActions(g).find(x=>x.type==='END_PICK'&&x.obj==='c');if(!pk){bad('Vader FM: a Alcance 3 puede elegir el objetivo Activo',{dist});continue;}
   apply(g,pk);const ch=contesting(g,obj)[0].some(c=>c.unit===u.id);if(!ch)bad('Vader FM: el personaje disputa el objetivo elegido',{dist});else cnt.vContest++;}
  else if(lejos){const pk=(legalActions(g)||[]).find(x=>x.type==='END_PICK'&&x.obj==='c');if(pk)bad('Vader FM: no puede elegir un objetivo fuera de Alcance 3',{dist});else cnt.vNoObj++;}
 }
}
if(cnt.kOfr<100||cnt.kNo<100||cnt.vOfr<100||cnt.vNoFu<100||cnt.vUsa<100||cnt.vContest<50)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo Krennic (tomar control) y Vader Fallen Master (STRAIN + disputar); «no puedes perder el control hasta el próximo Turno» de Krennic y el efecto de Boba Fett/Veers/K-2SO/Forest Dwellers no se miden aquí.','Alcance 3 sólo en zonas sin duda (≤60 y ≥200 mm).']}));
