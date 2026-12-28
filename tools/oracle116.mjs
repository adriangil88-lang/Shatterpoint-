// ORÁCULO 116 (independiente): PALABRAS CLAVE del Apéndice B (1547 Contundencia/Impact X, 1558 Tirador de primera/Sharpshooter X, 1551-1552 Inmunidad, 1554 Protección).
// Modelo desde el texto:
//  1547/1558: al hacer la acción de Concentración se añaden X dados al SIGUIENTE ataque cuerpo a cuerpo (Impact) / a distancia (Sharpshooter), ADEMÁS del dado de la Concentración. Se mide por diferencia con la misma escena sin Concentración:
//   dados con Concentración − dados sin ella = 1 + X del tipo de ataque correspondiente (el otro tipo no suma).
//  1551: una unidad inmune no sufre el estado indicado (y los demás estados sí los sufre); 1552: si ya tiene el estado y adquiere Inmunidad, lo retira.
//  1554: Protección: al defender, antes de aplicar la reserva de daño, se retira 1 de daño: misma escena y semilla con y sin la palabra clave → daño(sin) − 1 (mínimo 0) = daño(con).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
import {giveStatus,purgeImmune} from '../ui/engine/effects.js';
const V=[],cnt={A:0,Aimp:0,Ashp:0,Aotro:0,B:0,Bdif:0,C:0,Cpurga:0};
const bad=(r,o)=>{if(V.length<20)V.push({regla:r,...o});};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const kwOf=(n,key)=>{let x=0;for(const a of D[n].abilityImpl||[]){if(a.status!=='auto'||!a.impl)continue;for(const p of a.impl.type==='multi'?a.impl.parts:[a.impl])if(p.type==='static_keywords')for(const k of p.keywords)if(k.k===key)x+=(+k.arg||0);}return x;};
const hasKw=(n,key)=>(D[n].abilityImpl||[]).some(a=>a.status==='auto'&&a.impl&&(a.impl.type==='multi'?a.impl.parts:[a.impl]).some(p=>p.type==='static_keywords'&&p.keywords.some(k=>k.k===key)));
const withKw=Object.keys(D).filter(n=>(kwOf(n,'Impact')||kwOf(n,'Sharpshooter')));
function atkDice(n,kind,focus,dist){ // nº de dados de ataque del primer ataque de la unidad n (kind) con o sin Concentración
 const gap=kind==='melee'?4:dist; // peanas de 40 mm: 4 mm de hueco = contacto
 const g=mkg({seed:21,a:[[n,[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:300+40+gap,y:300}]]],force:5});
 g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 let tk=0;while(legalActions(g).some(a=>a.type==='TACTIC')&&tk++<4){const t=legalActions(g).find(a=>a.type==='TACTIC');apply(g,t);skipFx(g);}
 if(focus){if(!legalActions(g).some(a=>a.type==='ACTION'&&a.action==='FOCUS'))return null;apply(g,{type:'ACTION',action:'FOCUS'});}
 if(!legalActions(g).some(a=>a.type==='ACTION'&&a.action==='COMBAT'))return null;apply(g,{type:'ACTION',action:'COMBAT'});
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind===kind);if(!at)return null;apply(g,at);
 const r=g.log.filter(x=>x.t==='roll').pop();return r?r.atk.length:null;}
for(const n of withKw){
 const X={melee:kwOf(n,'Impact'),ranged:kwOf(n,'Sharpshooter')};
 for(const kind of ['melee','ranged']){
  const a=atkDice(n,kind,true,120),b=atkDice(n,kind,false,120);if(a==null||b==null)continue;cnt.A++;
  if(a-b!==1+X[kind])bad(kind==='melee'?'1547 Contundencia: la Concentración añade X dados al siguiente ataque cuerpo a cuerpo además del suyo':'1558 Tirador de primera: la Concentración añade X dados al siguiente ataque a distancia además del suyo',{n,kind,con:a,sin:b,X:X[kind]});
  if(kind==='melee'&&X.melee)cnt.Aimp++;if(kind==='ranged'&&X.ranged)cnt.Ashp++;if(!X[kind])cnt.Aotro++;}
}
// Protección (1554): la misma escena con y sin la palabra clave en el defensor
const prot=Object.keys(D).filter(n=>D[n].chars===1&&hasKw(n,'Protection')).slice(0,6);
function dmgDefender(n,strip,seed){
 const g=mkg({seed,a:[['General Obi-Wan Kenobi',[{x:300,y:300}]]],b:[[n,[{x:344,y:300}],strip?{abilityImpl:(D[n].abilityImpl||[]).filter(a=>!(a.impl&&(a.impl.type==='multi'?a.impl.parts:[a.impl]).some(p=>p.type==='static_keywords'&&p.keywords.some(k=>k.k==='Protection'))))}:undefined]],force:5});
 g.players[0].deck=[{kind:'unit',unit:'General Obi-Wan Kenobi'},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 apply(g,{type:'ACTION',action:'COMBAT'});const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind==='melee');if(!at)return null;apply(g,at);
 let k=0;for(;;){const la=legalActions(g);if(!la.length||la.some(x=>x.type==='SKIP_CHAR'||x.type==='END_ACTIVATION')||k++>40)break;apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>/SKIP|OK|PASS|DONE/.test(x.type))||la[0]);}
 const U=g.players[1].units[n];return U.damage+(U.injuries||0)*100+(U.wounded?1000:0)+(U.defeated?10000:0);}
for(const n of prot)for(let seed=1;seed<=12;seed++){
 const con=dmgDefender(n,false,seed),sin=dmgDefender(n,true,seed);if(con==null||sin==null)continue;cnt.B++;
 if(con>sin)bad('1554 Protección nunca aumenta el daño',{n,seed,con,sin});
 if(sin<100&&con!==Math.max(0,sin-1))bad('1554 Protección retira 1 ficha de Daño de la reserva antes de aplicarla',{n,seed,con,sin});
 if(sin>0&&sin<100)cnt.Bdif++;}
// Inmunidad (1551, 1552)
for(const st of ['PIN','DISARM','EXPOSE','STRAIN']){
 const imm=Object.keys(D).filter(n=>D[n].chars&&(D[n].abilityImpl||[]).some(a=>a.status==='auto'&&a.impl&&(a.impl.type==='multi'?a.impl.parts:[a.impl]).some(p=>p.type==='static_keywords'&&p.keywords.some(k=>k.k==='Immunity'&&String(k.arg).toUpperCase()===st))));
 for(const n of imm.slice(0,4)){const g=mkg({seed:3,a:[[n,[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:700,y:700}]]],force:5});cnt.C++;
  giveStatus(g,0,n,st);if(g.players[0].units[n].status[st])bad('1551 una unidad inmune no sufre el estado',{n,st});
  for(const o of ['PIN','DISARM','EXPOSE','STRAIN'].filter(x=>x!==st&&!g.players[0].units[n].immune[x])){giveStatus(g,0,n,o);if(!g.players[0].units[n].status[o])bad('1551 la Inmunidad es sólo al estado indicado',{n,st,o});}}}
{const g=mkg({seed:3,a:[['Jedi Master Shaak Ti',[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:700,y:700}]]],force:5});const U=g.players[0].units['Jedi Master Shaak Ti'];
 const st=Object.keys(U.immune||{}).find(k=>U.immune[k])||'DISARM';U.immune={};U.status[st]=true;purgeImmune(g);cnt.Cpurga++;
 if(!U.status[st])bad('1552 sin Inmunidad conserva el estado',{});
 U.immune[st]=true;purgeImmune(g);if(U.status[st])bad('1552 si tiene un estado y adquiere Inmunidad a él, lo retira',{st});}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['1549 Escalar (Scale: trepar en vez de avanzar o correr) y 1556 Tenaz (Steadfast: el primer desplazamiento no mueve al defensor) no se miden aquí: el movimiento de Trepar está siempre en el menú de Movimiento y Tenaz depende de opciones del árbol; sin ancla.','1552 se prueba sobre purgeImmune (API del motor) con una Inmunidad concedida a mano; no se ejercita un efecto real que conceda Inmunidad en partida.','Impact/Sharpshooter por Postura (stance_keywords) y concedidos temporalmente los miden oracle36 y oracle45; aquí sólo los estáticos.','Algunas unidades con Contundencia/Tirador de primera (p. ej. Darth Vader, Cody, Death Trooper Escort) no ofrecen la acción de Concentración tras sus tácticas de inicio en la escena simple y se omiten; se miden 32 pares unidad/tipo de ataque.','1546, 1548, 1550, 1553, 1555 y 1557 son títulos de las palabras clave (no normativos).']}));
