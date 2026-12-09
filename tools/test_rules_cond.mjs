import {mkg,R,fin,act,D,legalActions,apply} from './rt.mjs';
import {giveStatus,purgeImmune,applyDamage} from '../ui/engine/effects.js';
const start=(a,b,pre,action)=>{const g=mkg({a,b});g.players[0].deck=[{kind:'unit',unit:a[0][0]},{kind:'shatterpoint'}];if(pre)pre(g);act(g,'REVEAL');act(g,'ACTIVATE');if(action)act(g,'ACTION',{action});return g;};
const B1=n=>['B1 Battle Droids',n],OBI=n=>['General Obi-Wan Kenobi',n];
const mv=g=>{const la=legalActions(g);const m=la.find(x=>x.kind==='advance')||la.find(x=>x.kind==='run');apply(g,m||la[0]);};
const pos=(g,o)=>Object.values(g.chars).filter(c=>c.owner===o).map(c=>c.x);
// 799/801/802/1002: Inmovilizada — el primer personaje que se mueve no se mueve y se pierde la ficha; la ficha está en la carta de la Unidad (afecta a todos)
{const g=start([B1([{x:300,y:300},{x:340,y:300}])],[OBI([{x:700,y:700}])],g=>{g.players[0].units['B1 Battle Droids'].status.PIN=1;},'MOVE');
 R(801,g.players[0].units['B1 Battle Droids'].status.PIN===1,'ficha en la Unidad');
 mv(g);R(799,pos(g,0)[0]===300&&!g.players[0].units['B1 Battle Droids'].status.PIN,'no se mueve y pierde Pinned');
mv(g);R(1002,pos(g,0)[1]>340,'el segundo personaje sí se mueve: '+pos(g,0));}
// 802: Desarmado/Expuesto/Extenuado son de la Unidad: afectan a todos sus personajes (el ataque de cualquier personaje lo consume)
// 787/788: Extenuado — al mover/avanzar sufre 3 de daño y pierde la condición
{const g=start([B1([{x:300,y:300}])],[OBI([{x:700,y:700}])],g=>{g.players[0].units['B1 Battle Droids'].status.STRAIN=1;},'MOVE');
 mv(g);const U=g.players[0].units['B1 Battle Droids'];R(787,U.damage===3,'3 de daño: '+U.damage);R(788,!U.status.STRAIN,'pierde Strained');}
// 793/794/795: Desarmado — las tiradas de ataque no usan pericia (XP); después de determinar resultados pierde la condición
const shoot=(st,who)=>{const rolls=[];let kept=0;for(let seed=1;seed<=40;seed++){const g=mkg({seed,a:[OBI([{x:300,y:300}])],b:[B1([{x:330,y:300}])]});g.players[0].deck=[{kind:'unit',unit:'General Obi-Wan Kenobi'},{kind:'shatterpoint'}];
  if(who==='A')g.players[0].units['General Obi-Wan Kenobi'].status[st]=1;else g.players[1].units['B1 Battle Droids'].status[st]=1;
  act(g,'REVEAL');act(g,'ACTIVATE');act(g,'ACTION',{action:'COMBAT'});act(g,'ATTACK',{kind:'melee'});for(let k=0;k<40&&g.pending&&g.pending.sub&&g.pending.sub.action==='COMBAT';k++){const la=legalActions(g);apply(g,la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la[0]);}
  const r=[...g.log].reverse().find(l=>l.t==='roll');rolls.push(r);
  const U=who==='A'?g.players[0].units['General Obi-Wan Kenobi']:g.players[1].units['B1 Battle Droids'];if(!U.status[st])kept++;}return {rolls,lost:kept};};
{const r=shoot('DISARM','A');R(794,r.rolls.every(x=>x&&!x.atk.includes('XP')),'sin XP en el ataque');R(795,r.lost===40,'pierde Disarmed tras el ataque: '+r.lost);R(793,r.rolls.every(x=>x&&!x.atk.includes('XP')),'');}
{const r=shoot('EXPOSE','D');R(797,r.rolls.every(x=>x&&!x.def.includes('XP')),'sin XP en defensa');R(798,r.lost===40,'pierde Exposed: '+r.lost);R(796,r.rolls.every(x=>x&&!x.def.includes('XP')),'');}
// 941/942: Inmunidad impide ganar la condición y la retira si ya la tenía
{const g=mkg();const U=g.players[0].units['General Obi-Wan Kenobi'];U.immune={EXPOSE:true};giveStatus(g,0,U.id,'EXPOSE');R(941,!U.status.EXPOSE,'inmune no la gana');
 const V=g.players[0].units['Nossor Ri'];V.status.PIN=1;V.immune={PIN:true};purgeImmune(g);R(942,!V.status.PIN,'la retira al ganar Inmunidad');}
// 769/901/903/904: Herida durante su activación → termina la activación; Herida al activarse retira Daño y Resguardo
{const g=start([B1([{x:300,y:300}])],[OBI([{x:330,y:300}])],null,'COMBAT');const U=g.players[0].units['B1 Battle Droids'];applyDamage(g,0,'B1 Battle Droids',99);
 R(769,U.wounded&&(g.pending.type!=='ACTIVATION'||g.pending.player!==0||g.current===null||g.activationEnded===true||legalActions(g).every(a=>a.type==='END_ACTIVATION'||a.type==='REVEAL')),'termina activación: '+g.pending.type+' '+JSON.stringify(legalActions(g).slice(0,3)));}
{const g=mkg({a:[B1([{x:300,y:300}])]});const U=g.players[0].units['B1 Battle Droids'];U.wounded=true;U.damage=7;U.cover=3;g.players[0].deck=[{kind:'unit',unit:'B1 Battle Droids'},{kind:'shatterpoint'}];act(g,'REVEAL');act(g,'ACTIVATE');
 R(903,U.damage===0,'retira Daño');R(904,U.cover===0,'retira Resguardo');}
// 777/928/420: Derrotada al llegar Lesiones = Vigor: personajes retirados; 778-780: su carta se retira del juego
{const g=mkg({a:[B1([{x:300,y:300}])]});const U=g.players[0].units['B1 Battle Droids'];U.injuries=U.durability-1;U.wounded=true;U.damage=5;
 g.players[0].deck=[{kind:'unit',unit:'B1 Battle Droids'},{kind:'shatterpoint'}];act(g,'REVEAL');act(g,'ACTIVATE');
 const ch=Object.values(g.chars).filter(c=>c.owner===0&&c.unit==='B1 Battle Droids');
 let n=0;while(g.pending&&!(g.pending.type==='ORDER_CHOICE'&&g.active===1)&&n++<12){const la=legalActions(g);const a=la.find(x=>x.type==='END_ACTIVATION')||la[0];apply(g,a);}
 R(420,U.injuries>=U.durability&&U.defeated,'Derrotada al alcanzar Vigor');R(928,U.injuries>=U.durability&&U.defeated,'');R(966,U.injuries>=U.durability&&U.defeated&&g.active===1,'y el turno pasa al rival');R(777,ch.every(c=>c.defeated||c.placed===false||c.x===null),'personajes retirados');
 const inDeckOrDiscard=[...g.players[0].deck,...g.players[0].discard].some(c=>c.kind==='unit'&&c.unit==='B1 Battle Droids');R(778,!inDeckOrDiscard&&g.players[0].removed.some(c=>c.unit==='B1 Battle Droids'),'carta retirada del juego');}
{const g=mkg({a:[B1([{x:300,y:300}]),['Nossor Ri',[{x:350,y:300}]]]});const P=g.players[0];P.units['B1 Battle Droids'].defeated=true;P.deck=[{kind:'unit',unit:'B1 Battle Droids'},{kind:'unit',unit:'Nossor Ri'},{kind:'shatterpoint'}];
 act(g,'REVEAL');R(779,P.removed.some(c=>c.unit==='B1 Battle Droids'),'al revelar carta de Unidad Derrotada se retira');R(780,g.pending.type==='REVEALED_UNIT'&&g.pending.unit==='Nossor Ri','y se revela la siguiente: '+g.pending.type);}
// 767: Unidad Herida no disputa objetivos
{const g=mkg({a:[B1([{x:450,y:450}])],b:[OBI([{x:700,y:700}])]});const {determineControl}=await import('../ui/engine/objectives.js');determineControl(g,[]);const c1=g.objectives[0].control;
 g.players[0].units['B1 Battle Droids'].wounded=true;g.objectives[0].control=null;determineControl(g,[]);R(767,c1===0&&g.objectives[0].control!==0,'Herida no disputa: '+c1+'/'+g.objectives[0].control);}
// 785: si la condición ya la tiene y se gana por una Opción del árbol, sufre 1 de daño que se suma a la Reserva de Daño
{let n=0,ok=0;for(let seed=1;seed<=400&&n<20;seed++){const run=(pre)=>{const g=mkg({seed,a:[OBI([{x:300,y:300}])],b:[B1([{x:330,y:300}])]});g.players[0].deck=[{kind:'unit',unit:'General Obi-Wan Kenobi'},{kind:'shatterpoint'}];if(pre)g.players[1].units['B1 Battle Droids'].status.DISARM=1;
   act(g,'REVEAL');act(g,'ACTIVATE');act(g,'ACTION',{action:'COMBAT'});act(g,'ATTACK',{kind:'melee'});let k=0,got=[];while(g.pending&&g.pending.sub&&g.pending.sub.action==='COMBAT'&&k++<40){const la=legalActions(g);const want=['s','bt'].find(i=>!got.includes(i)&&la.some(x=>x.type==='TREE_PICK'&&x.id===i));
    if(want){got.push(want);apply(g,la.find(x=>x.type==='TREE_PICK'&&x.id===want));}else apply(g,la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='DISPLACE_NO')||la[0]);}
   return {got,dmg:g.players[1].units['B1 Battle Droids'].damage};};
  const a=run(false),b=run(true);if(a.got.join()==='s,bt'){n++;if(b.dmg===a.dmg+1)ok++;}}
 R(785,n>=10&&ok===n,'condición repetida por una Opción: +1 al daño ('+ok+'/'+n+')');}
// 802: los marcadores de la Unidad afectan a todos sus personajes (Expuesto del defensor quita la pericia sea cual sea el personaje atacado)
{let ok=true,n=0;for(const tgt of [0,1])for(let seed=1;seed<=15;seed++){const g=mkg({seed,a:[OBI([{x:300,y:300}])],b:[B1([{x:330,y:300},{x:330,y:340}])]});g.players[0].deck=[{kind:'unit',unit:'General Obi-Wan Kenobi'},{kind:'shatterpoint'}];g.players[1].units['B1 Battle Droids'].status.EXPOSE=1;
  act(g,'REVEAL');act(g,'ACTIVATE');act(g,'ACTION',{action:'COMBAT'});const a=legalActions(g).filter(x=>x.type==='ATTACK');const x=a.find(y=>y.target.endsWith(':'+tgt));if(!x)continue;apply(g,x);const r=[...g.log].reverse().find(l=>l.t==='roll');n++;if(r.def.includes('XP'))ok=false;}
 R(802,n>=20&&ok,'Expuesto afecta a cualquier personaje de la Unidad ('+n+' tiradas)');}
// 786/928/966: las cuatro condiciones existen y actúan; Derrotada al final de la activación con Lesiones = Durabilidad
{const {STATUS}=await import('../ui/engine/effects.js');R(786,Object.keys(STATUS).sort().join()==='DISARM,EXPOSE,PIN,STRAIN','condiciones: '+Object.keys(STATUS));}
fin('cond');
