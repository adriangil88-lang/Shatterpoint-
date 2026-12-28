// ORÁCULO 77 (independiente): clúster EFECTOS-GENERAL (frases 669-671, 677-679, 685-689, 698-706, 713).
//  K1 efectos apilables (700-706): las palabras clave con número [N] de cada unidad (leídas del TEXTO de sus capacidades innatas) coinciden con las del motor; sin número no se apilan (699).
//  K2 recibir de nuevo un efecto: con número se suma; sin número no se recibe otra vez (699, 703).
//  K3 reducir a la mitad se redondea hacia arriba (688-689): «¿Acaso voy demasiado rápido para ti?» de Ahsoka con daños totales variados: defensor ceil(T/2), atacante el resto (692-693, 696-697).
//  K4 el valor de un efecto apilable nunca baja de cero ni queda con efecto a 0 (705-706): fin de Turno con kwArg temporal ya consumido.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
import {applyStaticKeywords} from '/home/claude/work/ui/engine/abilities.js';
const V=[],cnt={unidades:0,kwNum:0,kwSin:0,mitad:0,mitadImpar:0,suelo:0};
// K1: modelo desde el texto
const parse=txt=>{const m=/Characters in this Unit have ([^.]*)\./.exec(txt);if(!m)return null;const out=[];
 for(const part of m[1].replace(/\band\b/g,',').split(',').map(s=>s.trim()).filter(Boolean)){const mm=/^(Immunity|[A-Z][A-Za-z ]*?)\s*(?:\[(\w+)\])?$/.exec(part);if(!mm)return null;out.push([mm[1].trim(),mm[2]||null]);}return out;};
const SK=new Set(['Sharpshooter','Impact','Protection','Steadfast','Immunity','Scale','Resolute','Relentless','Fortify','Pierce','Flurry','Gear','Duel','Hunker']);
for(const [n,d] of Object.entries(D)){if(!d.role)continue;
 const exp={kw:new Set(),arg:{},imm:new Set()};let any=false;
 for(const ab of d.abilityImpl||[]){if(ab.kind!=='I'||ab.status!=='auto'||!ab.impl)continue;
  const t=JSON.stringify(ab.impl);if(!/static_keywords/.test(t))continue;const p=parse(ab.text);if(!p)continue;any=true;
  for(const [k,a] of p){if(k==='Immunity'){exp.imm.add(String(a).toUpperCase());continue;}exp.kw.add(k);if(a!=null&&/^\d+$/.test(a)){exp.arg[k]=(exp.arg[k]||0)+ +a;}}}
 if(!any)continue;cnt.unidades++;
 try{const g=mkg({a:[[n,[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:700,y:700}]]]});const U=g.players[0].units[n];
  for(const k of exp.kw)if(!(U.keywords||[]).includes(k))V.push({p:'K1',n,motivo:'falta palabra clave',k});
  for(const k of (U.keywords||[]))if(!exp.kw.has(k))V.push({p:'K1',n,motivo:'palabra clave de más (sin condición en el texto innato)',k});
  for(const k in exp.arg){cnt.kwNum++;if((U.kwArg||{})[k]!==exp.arg[k])V.push({p:'K1',n,motivo:'valor apilado',k,esperado:exp.arg[k],motor:(U.kwArg||{})[k]});}
  for(const k of exp.kw)if(!(k in exp.arg)){cnt.kwSin++;if((U.kwArg||{})[k])V.push({p:'K1',n,motivo:'palabra sin número con valor',k,motor:U.kwArg[k]});}
  for(const s of exp.imm)if(!(U.immune&&U.immune[s]))V.push({p:'K1',n,motivo:'falta Inmunidad',s});
 }catch(e){cnt.e=(cnt.e||0)+1;cnt.e1=String(e).slice(0,100);}}
// K2: recibir otra vez
{const mk=(k,arg)=>({status:'auto',impl:{type:'static_keywords',keywords:[{k,arg}]}});
 const u={};applyStaticKeywords(u,[mk('Sharpshooter','2'),mk('Sharpshooter','1'),mk('Impact','1'),mk('Protection',null),mk('Protection',null),mk('Impact','3')]);
 if(u.kwArg.Sharpshooter!==3)V.push({p:'K2',motivo:'Sharpshooter 2+1',motor:u.kwArg.Sharpshooter});
 if(u.kwArg.Impact!==4)V.push({p:'K2',motivo:'Impact 1+3',motor:u.kwArg.Impact});
 if(u.keywords.filter(k=>k==='Protection').length!==1||u.kwArg.Protection)V.push({p:'K2',motivo:'Protection se recibe una sola vez',k:u.keywords,a:u.kwArg});
 if(u.keywords.filter(k=>k==='Sharpshooter').length!==1)V.push({p:'K2',motivo:'palabra repetida'});}
// K3: mitad redondeada hacia arriba
const AH='Ahsoka Tano, Jedi No More';
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
if(D[AH])for(const att of ['General Grievous','General Obi-Wan Kenobi','B2 Battle Droids','Nossor Ri','B1 Battle Droids'])for(const seed of [1,2,3,4,5,6,7,8,9,10,11,12]){
 try{const g=mkg({seed:seed*3+1,a:[[att,[{x:300,y:300}]]],b:[[AH,[{x:345,y:300}]]],force:5});
  g.players[0].deck=[{kind:'unit',unit:att},{kind:'shatterpoint'}];const T=g.players[1].units[AH],AU=g.players[0].units[att];
  act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');let w=0;while(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT')&&w++<8){const l=legalActions(g);apply(g,l.find(x=>x.type==='TACTIC')||l.find(x=>x.type==='TACTIC_CHOOSE')||l.find(x=>x.type==='SKIP_CHAR')||l[0]);}
  const ca=legalActions(g).find(x=>x.type==='ACTION'&&x.action==='COMBAT');if(!ca)continue;
  const aD0=AU.damage,tD0=T.damage;let used=false;apply(g,ca);
  let k=0;while(g.pending&&k++<80){const la=legalActions(g);if(!la.length)break;if(g.pending.type==='ACTIVATION'&&!g.pending.sub&&la.some(x=>x.type==='END_ACTIVATION'))break;
   const ru=la.find(x=>x.type==='REACT_USE'&&x.id&&/Too Fast|Acaso|Fast/i.test(JSON.stringify(x)+JSON.stringify(g.pending||{})));const ru2=la.find(x=>x.type==='REACT_USE');
   const tp=la.filter(x=>x.type==='TREE_PICK'&&x.id!=='stop');
   const pick=ru||ru2||(tp.length?tp[(seed+k)%tp.length]:null)||la.find(x=>/TARGET_PICK|ATTACK_KIND|ATTACK_TARGET|ROLL/.test(x.type))||la.find(x=>!/SKIP|PASS|NO|stop/.test(x.type))||la[0];
   if(pick.type==='REACT_USE')used=true;apply(g,pick);}
  const lg=g.log.map(x=>x.text||'');const ml=lg.map(t=>/sufre (\d+) de daño y .* sufre los (\d+) restantes/.exec(t)).find(Boolean);if(!used||!ml)continue;
  const X=+ml[1],Y=+ml[2],total=X+Y;if(total<=0)continue;cnt.mitad++;if(total%2)cnt.mitadImpar++;
  // modelo: el defensor sufre ceil(T/2) y el atacante el resto (694-697); y esos daños son los que se aplican (líneas «sufre N de daño (a/b)»)
  const ed=Math.ceil(total/2);if(X!==ed||Y!==total-ed)V.push({p:'K3',att,seed,motivo:'mitad redondeada hacia arriba',total,defensor:X,atacante:Y,esperado:[ed,total-ed]});
  const ap=lg.filter(t=>/ sufre \d+ de daño \(\d+\/\d+\)/.test(t)).map(t=>[/^(.*?) sufre (\d+) de daño/.exec(t)[1],+/sufre (\d+) de daño/.exec(t)[1]]);
  const dd=ap.find(x=>x[0]===AH),da=ap.find(x=>x[0]===att);
  if(!dd||dd[1]<X||(Y>0&&(!da||da[1]!==Y)))V.push({p:'K3',att,seed,motivo:'el daño aplicado no es el anunciado',X,Y,ap});
 }catch(e){cnt.e=(cnt.e||0)+1;cnt.e1=cnt.e1||String(e).slice(0,100);}}
if(cnt.mitadImpar<3)V.push({p:'K3',motivo:'pocos daños impares probados',n:cnt.mitadImpar,pruebas:cnt.mitad});
// K4 (705-706): al terminar el Turno se resta lo temporal; el valor nunca baja de cero
for(const [base,tmp,esp] of [[1,2,0],[2,2,0],[5,2,3],[0,3,0],[3,1,2]])for(const k of ['Impact','Sharpshooter']){
 try{const g=mkg({seed:5});const U=g.players[0].units['General Obi-Wan Kenobi'];U.tempKw=[[k,tmp]];U.kwArg[k]=base;const t0=g.turn;let n=0;
  while(g.turn===t0&&!g.winner&&n++<600){const la=legalActions(g);if(!la.length)break;apply(g,la.find(x=>/END_ACTIVATION|REVEAL|ACTIVATE|ORDER|PASS|SKIP/.test(x.type))||la[0]);}
  cnt.suelo++;if(g.turn===t0)continue;if(U.kwArg[k]!==esp)V.push({p:'K4',k,base,tmp,esperado:esp,motor:U.kwArg[k]});if(U.kwArg[k]<0)V.push({p:'K4',motivo:'valor negativo'});
 }catch(e){cnt.e=(cnt.e||0)+1;}}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,6)},null,1));process.exit(V.length?1:0);
