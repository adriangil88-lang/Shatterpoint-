// ORÁCULO 145 (independiente): TIPO DE MOVIMIENTO → PLANTILLA (1042).
// Modelo desde el TEXTO: «Cuando un personaje avanza (x), trepa (U), corre (H) o salta (T), emplea la plantilla de avance o la de carrera, según el tipo de movimiento»: AVANZAR usa la plantilla de avance (150 mm); CORRER, TREPAR y SALTAR (1011) usan la de carrera (84,1 mm). El personaje queda con su peana en contacto con la plantilla: el centro se desplaza como mucho L + 2r desde el inicio y, en campo abierto, alcanza esa distancia.
// Se ejercitan los movimientos concedidos por capacidades activas «move_all» de TODAS las unidades de un personaje (avanzar, correr, saltar, trepar), además de la acción de Movimiento (112). Se comprueba: (a) el tipo ofrecido es el de la capacidad; (b) ninguna destino supera L+2r; (c) se alcanza L+2r; (d) avance > carrera.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,advance:0,run:0,jump:0,climb:0,otros:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const L={advance:150,run:84.1,jump:84.1,climb:84.1};
const lista=[];for(const n in D)if(D[n].chars===1&&D[n].stanceData)for(const a of D[n].abilityImpl||[])if(a.kind==='A'&&a.status==='auto'&&a.impl&&a.impl.type==='move_all'&&L[a.impl.move]!==undefined&&!/two times|twice/i.test(a.text||''))lista.push([n,a]);
if(lista.length<30)throw new Error('pocas capacidades '+lista.length);
for(const [n,ab] of lista){
 const g=mkg({seed:5,a:[[n,[{x:450,y:450}]]],b:[['B2 Battle Droids',[{x:870,y:870}]]],force:5});
 g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 for(let q=0;q<6;q++){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}
 g.players[0].force.cur=5;
 const u=legalActions(g).find(x=>x.type==='USE_ABILITY'&&x.id===ab.id&&!x.pay&&!x.cov);if(!u)continue;
 apply(g,u);let k=0;while(k++<6){const la=legalActions(g);if(la.some(x=>x.type==='MOVE_CHAR'))break;const s=la.find(x=>/SKIP|PICK|CHOOSE/.test(x.type))||la[0];if(!s)break;apply(g,s);}
 const ch=Object.values(g.chars).find(c=>c.owner===0);const mv=legalActions(g).filter(x=>x.type==='MOVE_CHAR');if(!mv.length)continue;
 cnt.esc++;const esperado=ab.impl.move;cnt[esperado]++;
 const scale=(ab.impl.start_kw||[]).includes('Scale')||/Scale/.test(ab.text||'');const ok=new Set([esperado,...(scale?['climb']:[])]);
 const mx={};
 for(const a of mv){const d=Math.hypot(a.dest.x-ch.x,a.dest.y-ch.y);mx[a.kind]=Math.max(mx[a.kind]||0,d);
  if(!ok.has(a.kind))bad('1042 el tipo de movimiento ofrecido es el de la capacidad (o trepar si el personaje tiene Escalar, 1549)',{n,esperado,kind:a.kind,scale});
  else if(L[a.kind]===undefined)bad('1042 sólo hay plantilla de avance y de carrera',{n,kind:a.kind});
  else if(d>L[a.kind]+2*ch.r+1e-6)bad('1042 el movimiento no supera la plantilla de su tipo',{n,kind:a.kind,d,L:L[a.kind]+2*ch.r});}
 for(const k of Object.keys(mx))if(L[k]!==undefined&&mx[k]<L[k]+2*ch.r-0.5)bad('1042 el movimiento alcanza la longitud completa de la plantilla de su tipo',{n,kind:k,mx:mx[k],esp:L[k]+2*ch.r});
 if(scale){cnt.escalar=(cnt.escalar||0)+1;if(mx.climb===undefined)bad('1549 con Escalar se puede trepar en vez de avanzar/correr',{n});}
 if(!scale&&mx.climb!==undefined&&esperado!=='climb')bad('1549 sin Escalar no se ofrece trepar en una capacidad de avanzar/correr',{n,esperado});
}

// Segunda población: tácticas de inicio de activación que conceden UN tipo de movimiento ([DASH]/[ADVANCE]/[JUMP]/[CLIMB]) al personaje de la unidad
const TK={DASH:'run',ADVANCE:'advance',JUMP:'jump',CLIMB:'climb'};
const lista2=[];for(const n in D)if(D[n].chars===1&&D[n].stanceData)for(const a of D[n].abilityImpl||[])if(a.kind==='T'&&a.status==='auto'){const t=new Set([...(a.text||'').matchAll(/\[(DASH|ADVANCE|JUMP|CLIMB)\]/g)].map(m=>m[1]));if(t.size===1)lista2.push([n,a,[...t][0]]);}
cnt.tacticas=0;cnt.tacMov=0;
for(const [n,ab,tok] of lista2){
 const g=mkg({seed:7,a:[[n,[{x:450,y:450}]]],b:[['B2 Battle Droids',[{x:870,y:870}]]],force:5});
 g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 const t=legalActions(g).find(x=>x.type==='TACTIC'&&x.id===ab.id);if(!t)continue;cnt.tacticas++;
 apply(g,t);let k=0,mv=[];while(k++<8){const la=legalActions(g);mv=la.filter(x=>x.type==='MOVE_CHAR'||x.type==='PERSONAL_MOVE');if(mv.length)break;const s2=la.find(x=>/PICK|CHOOSE/.test(x.type)&&x.type!=="PICK_UNIT")||la.find(x=>/SKIP/.test(x.type))||la[0];if(!s2||s2.type==='END_ACTIVATION'||s2.type==='ACTION')break;apply(g,s2);}
 if(!mv.length)continue;cnt.tacMov++;cnt.pm=(cnt.pm||0)+mv.filter(x=>x.type==="PERSONAL_MOVE").length;const ch=Object.values(g.chars).find(c=>c.owner===0);const esp=TK[tok];
 for(const a of mv){if(a.kind===undefined)continue;const d=Math.hypot(a.dest.x-ch.x,a.dest.y-ch.y);
  if(a.kind!==esp&&!(a.kind==='climb'&&/Scale|Escalar/i.test(JSON.stringify(D[n].abilityImpl))))bad('1042 el movimiento concedido por la táctica usa el tipo del icono',{n,tok,esperado:esp,kind:a.kind});
  else if(d>L[a.kind]+2*ch.r+1e-6)bad('1042 el movimiento no supera la plantilla de su tipo',{n,kind:a.kind,d});}
 cnt['tac_'+esp]=(cnt['tac_'+esp]||0)+1;
}
if(cnt.advance<3||cnt.run<10||cnt.jump<5||cnt.climb<3)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,capacidades:lista.length,violaciones:V.length,V,limites:['Longitudes 150 y 84,1 mm de los componentes (no del texto); en campo abierto sin terreno (no mide saltos por encima de terreno ni trepar a niveles).','Camino PERSONAL_MOVE (efectos con ficha [ADVANCE]/[DASH]/[CLIMB]/[JUMP], actions.js KM): 0 casos ejercitados; las mutaciones del mapa KM sobreviven → sin cobertura.','1043 (empujar/atraer/colocar usan plantillas de alcance) no se ancla: las longitudes de las plantillas de alcance (25,4/76,2/152,4/203,2/254 mm) proceden de los componentes y las mide oracle79/106.']}));
