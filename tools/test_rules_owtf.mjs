import {mkg,R,fin,act,D,legalActions,apply} from './rt.mjs';
import * as OW from '../ui/engine/owtf.js';
import {condDefFaces} from '../ui/engine/cond.js';
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const P0='General Obi-Wan Kenobi';
console.log('rol',D[P0].role,D['Nossor Ri'].role);
const mkOw=(side,res,extra={})=>mkg({extra:{owtf:[{side,resonance:res,...extra},null]}});
// Resonancias: se aplican sólo a las Unidades Primarias
{const g=mkOw('light','Calm');const a=g.players[0].units[P0],n=g.players[0].units['Nossor Ri'];
 R(4001,a.abilityImpl.some(x=>x.id==='owtf:Calm')&&!n.abilityImpl.some(x=>x.id==='owtf:Calm'),'solo Primarias');}
// Calm: +1 PERICIA a la defensa mientras la Carta de Orden esté en mazo/reserva
{const g=mkOw('light','Calm');const P=g.players[0];const c=Object.values(g.chars).find(x=>x.owner===0&&x.unit===P0);
 P.deck=[{kind:'unit',unit:P0},{kind:'shatterpoint'}];const inDeck=condDefFaces(g,0,P.units[P0],c.id,'melee');
 P.deck=[{kind:'shatterpoint'}];P.reserve={kind:'unit',unit:P0};const inRes=condDefFaces(g,0,P.units[P0],c.id,'melee');
 P.reserve=null;P.discard=[{kind:'unit',unit:P0}];const gone=condDefFaces(g,0,P.units[P0],c.id,'melee');
 R(4002,inDeck.length===1&&inDeck[0]==='XP'&&inRes.length===1&&gone.length===0,JSON.stringify([inDeck,inRes,gone]));}
// Passion: +1 CRÍTICO en ataques de acción de combate
const atkRoll=(seed,res,pr)=>{const g=pr?mkg({seed,a:[[P0,[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:330,y:300}]]],extra:{owtf:[{side:'dark',resonance:res},null]}}):mkg({seed,a:[[P0,[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:330,y:300}]]]});
 g.players[0].deck=[{kind:'unit',unit:P0},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');act(g,'ACTION',{action:'COMBAT'});act(g,'ATTACK',{kind:'melee'});let k=0;
 while(g.pending&&g.pending.sub&&k++<30&&!g.log.some(l=>l.t==='roll')){const la=legalActions(g);apply(g,la.find(x=>x.type==='MODIFY_PASS')||la[0]);}return g.log.find(l=>l.t==='roll');};
{let ok=0,n=0;for(let s=1;s<=40;s++){const a=atkRoll(s,null,false),b=atkRoll(s,'Passion',true);if(!a||!b)continue;n++;if(b.atk.length===a.atk.length+1&&b.atk.filter(f=>f==='CRIT').length>=a.atk.filter(f=>f==='CRIT').length+1)ok++;}
 R(4003,n>20&&ok===n,'Passion añade un CRÍTICO: '+ok+'/'+n);}
// Hate: ataque de 5 dados → atributo completo
{const g=mkOw('dark','Hate');const A=g.players[0].units[P0];const as={atk:7};
 const gen=OW.owtfPre(g,{owner:0,unit:P0,fixedAtk:5,combatAction:false},{owner:1,unit:'B1 Battle Droids',stance:{}},'melee',{A,D:g.players[1].units['B1 Battle Droids'],as,nA:5,nD:3});
 let s=gen.next();const isQ=s.value&&s.value.type==='TARGET_CHOICE';s=gen.next({id:'yes'});
 R(4004,isQ&&s.done&&s.value.nA===7,JSON.stringify(s.value));
 const g2=mkOw('dark','Hate');const gen2=OW.owtfPre(g2,{owner:0,unit:P0,fixedAtk:5},{owner:1,unit:'B1 Battle Droids',stance:{}},'melee',{A:g2.players[0].units[P0],D:g2.players[1].units['B1 Battle Droids'],as,nA:5,nD:3});gen2.next();const e=gen2.next({id:'no'});R(4004,e.done&&e.value.nA===5,'rechazar Hate mantiene 5 dados');}
// Malice: sólo si la Carta de Orden del defensor está en mazo/reserva; hasta 2 FALLO
{const g=mkOw('dark','Malice');const rngOf=gg=>{const r={int:()=>4,s:gg.rngState};return r;};
 g.players[1].deck=[{kind:'unit',unit:'B1 Battle Droids'},{kind:'shatterpoint'}];
 const run=(atk)=>{const gen=OW.owtfMalice(g,{owner:0,unit:P0},{owner:1,unit:'B1 Battle Droids'},atk,rngOf,()=>{});let s=gen.next(),n=0;while(!s.done&&n++<6){const o=s.value.options.find(x=>x.id!=='stop');s=gen.next(o?{id:o.id}:{id:'stop'});}return s.value;};
 const out=run(['MISS','MISS','MISS','HIT']);const rerolled=out.filter(f=>f==='XP').length;
 g.players[1].deck=[{kind:'shatterpoint'}];g.players[1].discard=[{kind:'unit',unit:'B1 Battle Droids'}];const out2=run(['MISS','MISS','HIT']);
 R(4005,rerolled===2&&out2.every((f,i)=>f===['MISS','MISS','HIT'][i]),JSON.stringify([out,out2]));}
// Compassion
{const g=mkOw('light','Compassion');const gen=(dmg)=>OW.owtfPost(g,{owner:1,unit:'B1 Battle Droids',char:'x'},{owner:0,unit:'Nossor Ri',char:'0:Nossor Ri:0'},null,{result:{dmg},atk:[],def:['MISS','MISS','BLOCK'],applyDamage(){},GeoB:{inRange:()=>true}});
 g.players[0].units['Nossor Ri'].damage=0;const U=g.players[0].units[P0];U.damage=3;
 let s=gen(2).next();const asked=s.value&&s.value.type==='PERSONAL'&&s.value.token==='HEAL';
 const s0=gen(0).next();
 R(4006,asked&&s0.done,JSON.stringify(s.value).slice(0,120));}
// Control: Punto de fractura → revelar la Carta de Orden de la Unidad Primaria
{const g=mkOw('light','Control');const P=g.players[0];P.deck=[{kind:'shatterpoint'},{kind:'unit',unit:'Nossor Ri'},{kind:'unit',unit:P0}];
 act(g,'REVEAL');skipFx(g);const la=legalActions(g);const c=la.find(x=>x.type==='OWTF_CONTROL');
 const before=P.deck.length;apply(g,c);
 R(4007,!!c&&g.pending.type==='REVEALED_UNIT'&&P.revealed.unit===P0&&P.deck.length===before-1&&!P.deck.some(x=>x.unit===P0),JSON.stringify(g.pending));
 // sin Control, no se ofrece
 const g2=mkg();g2.players[0].deck=[{kind:'shatterpoint'},{kind:'unit',unit:P0}];act(g2,'REVEAL');skipFx(g2);R(4007,!legalActions(g2).some(x=>x.type==='OWTF_CONTROL'),'sin Control');}
// Mazo de Códigos: se revela al empezar, una vez por Turno, ficha en el Code Tracker y descarte; al final del Turno se revela otra
{const g=mkg({a:[[P0,[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:330,y:300}]]],extra:{owtf:[{side:'dark',resonance:'Passion',code:true},null]}});const S=g.owtf[0];
 R(4008,S.revealed!==null&&S.deck.length===1,'revela la superior al empezar: '+JSON.stringify(S));
 const first=S.revealed;
 g.players[0].deck=[{kind:'unit',unit:P0},{kind:'shatterpoint'}];g.players[1].deck=[{kind:'shatterpoint'}];
 act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');act(g,'ACTION',{action:'COMBAT'});act(g,'ATTACK',{kind:'melee'});
 let k=0,asked=null;while(g.pending&&g.pending.sub&&k++<40){const la=legalActions(g);const r=g.pending.sub.request;
   if(r&&r.type==='TARGET_CHOICE'&&r.options.some(o=>/Carta de Código/.test(o.label))){asked=r.options.map(o=>o.label);const pick=r.options.find(o=>o.id==='dark')||r.options.find(o=>o.id==='light');apply(g,la.find(x=>(x.id||x.optId)===pick.id)||la[1]||la[0]);continue;}
   apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>/FINISH|PASS|SKIP/.test(x.type))||la[0]);}
 console.log('CODE asked',asked&&asked.length,JSON.stringify(g.owtf[0].tracker),g.owtf[0].discard);
 R(4009,!!asked&&(g.owtf[0].tracker.light+g.owtf[0].tracker.dark)===1&&g.owtf[0].discard.length===1,'tracker/descarte tras usar: '+JSON.stringify(g.owtf[0]));}
// Resonance Tracker (entre partidas)
{const rt=OW.newResonanceTracker();let seq=[];for(let i=0;i<4;i++)seq.push(OW.endOfGameSticker(rt,{light:2,dark:1}));
 R(4010,seq.every(x=>x==='light')&&rt.stickers.light===4&&OW.unlockedAbilities(rt,'light').join()==='Compassion,Control'&&OW.endOfGameSticker(rt,{light:1,dark:1})===null,JSON.stringify(rt));
 R(4011,OW.prizesEarned(rt)===2,'2 habilidades → 2 premios');
 for(let i=0;i<2;i++)OW.endOfGameSticker(rt,{light:3,dark:0});OW.declareAllegiance(rt,'light');R(4012,rt.allegiance==='light'&&OW.prizesEarned(rt)===5&&OW.endOfGameSticker(rt,{light:0,dark:2})===null,'allegiance: premio 5 y no más pegatinas oscuras');
 let thrown=false;try{OW.declareAllegiance(OW.newResonanceTracker(),'dark');}catch(e){thrown=true;}R(4012,thrown,'no se puede declarar sin completar');}
// Con Allegiance sólo el Lado de la Allegiance
{let t=false;try{mkg({extra:{owtf:[{side:'dark',resonance:'Passion',allegiance:'light'},null]}});}catch(e){t=true;}R(4013,t,'Resonancia primaria incompatible con la Allegiance');
 let t2=false;try{mkg({extra:{owtf:[{side:'dark',resonance:'Calm'},null]}});}catch(e){t2=true;}R(4013,t2,'Resonancia de otro Lado');}
fin('owtf');
