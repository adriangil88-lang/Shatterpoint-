// ORÁCULO 86 (independiente): clúster ESTADOS (frases 1327-1341).
//  P1 (1328-1329, 1340-1341): el estado está en la unidad y afecta a TODOS sus personajes. Inmovilizado: la próxima vez que un personaje vaya a avanzar/correr (o trepar/saltar) no se mueve y la unidad pierde el estado; el siguiente movimiento (de ese u otro personaje) ya se realiza.
//  P2 (1332-1333, 1328-1329): Extenuado: cuando un personaje se mueve, ataca, hace una acción o usa una capacidad activa, tras resolver el efecto la unidad sufre 3 de daño y pierde el estado (sólo una vez).
//  P3 (1330, 1328): recibir un estado que ya se tiene = 1 de daño en su lugar (para los 4 estados), y el estado sigue; si no se tenía, se pone y no hay daño.
//  P4 (1334-1339): Desarmado/Expuesto: la próxima vez que el personaje hace una tirada de ataque (defensa) se retiran sus dados de pericia ANTES de modificar; tras determinar los resultados la unidad pierde el estado; un Desarmado no se pierde por defender ni un Expuesto por atacar.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
import {giveStatus} from '../ui/engine/effects.js';
const V=[],cnt={p1:0,p1Kinds:{},p2:0,p2Tipos:{},p3:0,p4:0,p4ConXP:0,p4Base:0};
const bad=(p,o)=>{if(V.length<14)V.push({p,...o});};
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const OB='General Obi-Wan Kenobi';
function start(a,pos,b,posB,status,seed=3){const g=mkg({seed,a:[[a,pos]],b:[[b,posB]],force:5});g.players[0].deck=[{kind:'unit',unit:a},{kind:'shatterpoint'}];
 const U=g.players[0].units[a];U.status={...status};U.damage=0;act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');return{g,U};}
const menu=g=>{let la=legalActions(g);for(let k=0;k<40&&!la.some(x=>x.type==='END_ACTIVATION'&&g.pending&&g.pending.type==='ACTIVATION'&&!g.pending.sub&&!g.pending.tac);k++){const a=la.find(x=>x.type==='SKIP_CHAR')||la.find(x=>x.type==='TACTIC_SKIP')||la.find(x=>/SKIP|NO|DONE/.test(x.type))||la[0];apply(g,a);skipFx(g);la=legalActions(g);}return la;};
// P1 + P2: movimiento
for(let i=0;i<60;i++){
 const withStrain=i%2===0;const st={PIN:1};if(withStrain)st.STRAIN=1;
 const {g,U}=start(OB,[{x:300,y:300}],'B2 Battle Droids',[{x:800,y:800}],st,1+i);
 const U2=g.players[0].units[OB];
 // dos personajes: Obi-Wan sólo tiene 1; el segundo movimiento lo da una 2ª acción
 let la=legalActions(g);apply(g,la.find(x=>x.type==='ACTION'&&x.action==='MOVE'));la=legalActions(g);
 const mvs=la.filter(x=>x.type==='MOVE_CHAR');const kinds=[...new Set(mvs.map(x=>x.kind))];const kind=kinds[i%kinds.length];const m=mvs.find(x=>x.kind===kind);
 const c=Object.values(g.chars).find(c=>c.owner===0);const p0={x:c.x,y:c.y};apply(g,m);cnt.p1++;cnt.p1Kinds[kind]=(cnt.p1Kinds[kind]||0)+1;
 if(Math.hypot(c.x-p0.x,c.y-p0.y)>1e-6)bad('P1 Inmovilizado: el personaje se movió',{kind,from:p0,to:{x:c.x,y:c.y}});
 if(U2.status.PIN)bad('P1 Inmovilizado no se pierde',{status:JSON.stringify(U2.status)});
 if(withStrain&&U2.damage!==0&&false)bad('x',{});
 la=menu(g);
 if(withStrain){cnt.p2++;cnt.p2Tipos.mover=(cnt.p2Tipos.mover||0)+1;if(U2.damage!==3||U2.status.STRAIN)bad('P2 Extenuado tras mover',{damage:U2.damage,status:JSON.stringify(U2.status)});}
 // segunda acción de movimiento: ya no está Inmovilizado → sí se mueve (y Extenuado ya se perdió)
 if(la.some(x=>x.type==='ACTION'&&x.action==='MOVE')){apply(g,la.find(x=>x.type==='ACTION'&&x.action==='MOVE'));const m2=legalActions(g).find(x=>x.type==='MOVE_CHAR');if(m2){const q0={x:c.x,y:c.y};apply(g,m2);if(Math.hypot(c.x-q0.x,c.y-q0.y)<1)bad('P1 el segundo movimiento no se realiza',{});menu(g);if(U2.damage!==(withStrain?3:0))bad('P2 Extenuado sólo una vez',{damage:U2.damage,withStrain});}}
}
// P2: Extenuado con otros tipos de acción
for(const tipo of ['FOCUS','COMBAT','ABILITY','RECOVER','COVER']){for(let i=0;i<8;i++){
 const {g,U}=start(OB,[{x:300,y:300}],'B2 Battle Droids',[{x:tipo==='COMBAT'?345:700,y:300}],{STRAIN:1},1+i);
 let la=legalActions(g);
 if(tipo==='ABILITY'){la=menu(g);const ab=la.find(x=>x.type==='USE_ABILITY');if(!ab)continue;apply(g,ab);}
 else{const a=la.find(x=>x.type==='ACTION'&&x.action===tipo);if(!a)continue;apply(g,a);}
 let k=0;while(k++<60&&g.pending){la=legalActions(g);if(la.some(x=>x.type==='END_ACTIVATION')&&g.pending.type==='ACTIVATION'&&!g.pending.sub&&!g.pending.tac)break;
  const pick=la.find(x=>x.type==='ATTACK')||la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='SKIP_CHAR')||la.find(x=>/ROLL|TARGET/.test(x.type))||la.find(x=>!/FLIP/.test(x.type))||la[0];apply(g,pick);skipFx(g);}
 cnt.p2++;cnt.p2Tipos[tipo]=(cnt.p2Tipos[tipo]||0)+1;
 const d=U.damage;if(U.status.STRAIN&&d===0&&g.pending&&g.pending.type==='ACTIVATION'&&!g.pending.sub)bad('P2 Extenuado no se pierde',{tipo,damage:d});
 if(!U.status.STRAIN&&d!==3&&!U.wounded)bad('P2 Extenuado: daño distinto de 3',{tipo,damage:d});
}}
// P3
for(const st of ['STRAIN','DISARM','EXPOSE','PIN']){for(const had of [false,true]){const g=mkg({seed:3,a:[['B1 Battle Droids',[{x:300,y:300}]]],b:[['B2 Battle Droids',[{x:700,y:700}]]],force:5});const U=g.players[0].units['B1 Battle Droids'];U.status=had?{[st]:1}:{};U.damage=0;
 try{giveStatus(g,0,'B1 Battle Droids',st);}catch(e){bad('P3 excepción',{st,e:String(e).slice(0,80)});continue;}cnt.p3++;
 if(!U.status[st])bad('P3 estado no puesto',{st,had});
 if(had&&U.damage!==1)bad('P3 estado repetido = 1 de daño',{st,damage:U.damage});
 if(!had&&U.damage!==0)bad('P3 estado nuevo sin daño',{st,damage:U.damage});}}
// P4: Desarmado / Expuesto con tirada real
let cur=null;globalThis.__ORACLE=(g,res)=>{cur&&cur.push(JSON.parse(JSON.stringify(res)));};
for(const caso of ['base','disarmAtk','exposeDef','exposeAtkNoLoses','disarmDefNoLoses']){for(let seed=1;seed<=40;seed++){
 const stA=caso==='disarmAtk'?{DISARM:1}:caso==='exposeAtkNoLoses'?{EXPOSE:1}:{};const stD=caso==='exposeDef'?{EXPOSE:1}:caso==='disarmDefNoLoses'?{DISARM:1}:{};
 const {g,U}=start('B1 Battle Droids',[{x:300,y:300}],'B2 Battle Droids',[{x:440,y:300}],stA,seed);const T=g.players[1].units['B2 Battle Droids'];T.status={...stD};
 cur=[];let la=legalActions(g);apply(g,la.find(x=>x.type==='ACTION'&&x.action==='COMBAT'));
 let k=0;while(k++<60&&g.pending){la=legalActions(g);if(la.some(x=>x.type==='END_ACTIVATION')&&g.pending.type==='ACTIVATION'&&!g.pending.sub&&!g.pending.tac)break;
  const pick=la.find(x=>x.type==='ATTACK'&&x.kind==='ranged')||la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='SKIP_CHAR')||la.find(x=>/ROLL|TARGET/.test(x.type))||la.find(x=>!/FLIP/.test(x.type))||la[0];apply(g,pick);skipFx(g);}
 if(cur.length!==1)continue;const r=cur[0];cnt.p4++;
 const xa=r.atk.filter(f=>f==='XP').length,xd=r.def.filter(f=>f==='XP').length;if(caso==='base'&&(xa||xd))cnt.p4Base++;
 if(caso==='disarmAtk'){if(xa)bad('P4 Desarmado: quedan dados de pericia en el ataque',{xa});if(U.status.DISARM)bad('P4 Desarmado no se pierde tras el ataque',{});}
 if(caso==='exposeDef'){if(xd)bad('P4 Expuesto: quedan dados de pericia en la defensa',{xd});if(T.status.EXPOSE)bad('P4 Expuesto no se pierde tras defender',{});}
 if(caso==='exposeAtkNoLoses'&&!U.status.EXPOSE)bad('P4 Expuesto se pierde al ATACAR (sólo al defender)',{});
 if(caso==='disarmDefNoLoses'&&!T.status.DISARM)bad('P4 Desarmado se pierde al DEFENDER (sólo al atacar)',{});
}}
delete globalThis.__ORACLE;
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,8)},null,1));process.exit(V.length?1:0);
