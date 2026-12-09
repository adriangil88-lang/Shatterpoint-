// Ventajas de Campaña (DOC18) expresadas en el DSL: Bulwark, Driven, Vendetta (dados), Imposing (dados CaC + empate de control)
import fs from 'fs';
import {newGame,startGame} from '../ui/engine/game.js';
import {noRanged} from '../ui/engine/actions.js';
import {attackFlow} from '../ui/engine/attack.js';
import {operatorStart,operatorChosen} from '../ui/engine/jailbreak.js';
import {advStageStart} from '../ui/engine/advantage.js';
import {startActEffects} from '../ui/engine/deploy.js';
import {advSetupEnd,lieInWait,advTokenItems,tokenSpots,advTry} from '../ui/engine/advantage.js';
import {applyDamage} from '../ui/engine/effects.js';
import {legalActions,apply} from '../ui/engine/game.js';
import {condDice,condAtkFaces,condDefFaces,condKw} from '../ui/engine/cond.js';
import {contesting} from '../ui/engine/objectives.js';
import {determineControl} from '../ui/engine/objectives.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const mk=(n,pos)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:pos.length,tags:d.tags||[],role:d.role,abilityImpl:d.abilityImpl||[],stances:ss,stance:ss[k0],positions:pos};};
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
const OBJ=[{id:'c',x:450,y:450,z:0,active:true,control:null}];
const mkGame=names=>startGame(newGame({seed:5,players:[{units:[mk('General Obi-Wan Kenobi',[{x:450,y:420},{x:600,y:100}])],force:3},{units:[mk('B1 Battle Droids',[{x:450,y:480}]),mk('B2 Battle Droids',[{x:100,y:100}])],force:3}],objectives:JSON.parse(JSON.stringify(OBJ)),objectiveSets:[['c']],terrain:[],adv:[{unit:'General Obi-Wan Kenobi',names},{unit:'B1 Battle Droids',names:[]}]}));
const cid=(g,p,u,k)=>`${p}:${u}:${k}`;
// Bulwark: +1 dado al atacar/defender mientras disputa un objetivo Activo (char 0 disputa; char 1 no)
let g=mkGame(['Bulwark']);const O=g.players[0].units['General Obi-Wan Kenobi'];
T(O.vet===true&&g.adv[0].names[0]==='Bulwark','Unidad Veterana marcada');
const c0=cid(g,0,O.id,0),c1=cid(g,0,O.id,1),e0=cid(g,1,'B1 Battle Droids',0);
T(condDice(g,0,O,c0,'atk',false,'melee',e0)===1,'Bulwark ataque disputando +1');
T(condDice(g,0,O,c0,'def',false,'melee',e0)===1,'Bulwark defensa disputando +1');
T(condDice(g,0,O,c1,'atk',false,'melee',e0)===0,'Bulwark sin disputar: 0');
// Driven: +1 dado al atacar a un enemigo que disputa; +1 al defenderse si el atacante disputa
g=mkGame(['Driven']);const O2=g.players[0].units['General Obi-Wan Kenobi'];const x0=cid(g,1,'B1 Battle Droids',0),x1=cid(g,1,'B2 Battle Droids',0);
T(condDice(g,0,O2,cid(g,0,O2.id,0),'atk',false,'melee',x0)===1,'Driven: objetivo que disputa → +1');
T(condDice(g,0,O2,cid(g,0,O2.id,0),'atk',false,'melee',x1)===0,'Driven: objetivo que no disputa → 0');
T(condDice(g,0,O2,cid(g,0,O2.id,0),'def',false,'melee',x0)===1,'Driven defensa: atacante disputa → +1');
T(condDice(g,0,O2,cid(g,0,O2.id,0),'def',false,'melee',x1)===0,'Driven defensa: atacante no disputa → 0');
// Vendetta: +3 dados contra personajes de una Unidad Veterana enemiga
g=mkGame(['Vendetta']);g.players[1].units['B1 Battle Droids'].vet=true;const O3=g.players[0].units['General Obi-Wan Kenobi'];
T(condDice(g,0,O3,cid(g,0,O3.id,0),'atk',false,'melee',cid(g,1,'B1 Battle Droids',0))===3,'Vendetta vs Veterana +3');
T(condDice(g,0,O3,cid(g,0,O3.id,0),'atk',false,'melee',cid(g,1,'B2 Battle Droids',0))===0,'Vendetta vs no Veterana 0');
// Imposing: +1 dado sólo en CaC; empate de control para el jugador de esta Unidad
g=mkGame(['Imposing']);const O4=g.players[0].units['General Obi-Wan Kenobi'];
T(condDice(g,0,O4,cid(g,0,O4.id,0),'atk',false,'melee',x0)===1,'Imposing CaC +1');
T(condDice(g,0,O4,cid(g,0,O4.id,0),'atk',false,'ranged',x0)===0,'Imposing a distancia 0');
const o=g.objectives[0];o.control=null;determineControl(g);T(o.control===0,'Imposing: empate (1 vs 1 disputando) → controla el dueño de la Unidad: '+o.control);
g=mkGame([]);determineControl(g);T(g.objectives[0].control===null,'sin Ventaja el empate no cambia el control');
// Inspiring Leader: los personajes de Apoyo aliados a G3 suman 1 dado (ataque y defensa); fuera de G3 o no Apoyo, 0
{const mk2=(pos2)=>startGame(newGame({seed:5,players:[{units:[mk('General Obi-Wan Kenobi',[{x:450,y:420}]),mk('212th Clone Troopers',[pos2])],force:3},{units:[mk('B1 Battle Droids',[{x:450,y:480}])],force:3}],objectives:JSON.parse(JSON.stringify(OBJ)),objectiveSets:[['c']],terrain:[],adv:[{unit:'General Obi-Wan Kenobi',names:['Inspiring Leader']},null]}));
 let gi=mk2({x:470,y:420});const N=gi.players[0].units['212th Clone Troopers'],Ob=gi.players[0].units['General Obi-Wan Kenobi'];const e=cid(gi,1,'B1 Battle Droids',0);
 T(N.role==='Supporting','212th es de Apoyo');
 T(condDice(gi,0,N,cid(gi,0,N.id,0),'atk',false,'melee',e)===1&&condDice(gi,0,N,cid(gi,0,N.id,0),'def',false,'melee',e)===1,'Inspiring Leader: Apoyo cerca +1 atq/def');
 T(condDice(gi,0,Ob,cid(gi,0,Ob.id,0),'atk',false,'melee',e)===0,'Inspiring Leader: Primaria no recibe dado');
 gi=mk2({x:850,y:850});const N2=gi.players[0].units['212th Clone Troopers'];T(condDice(gi,0,N2,cid(gi,0,N2.id,0),'atk',false,'melee',cid(gi,1,'B1 Battle Droids',0))===0,'Inspiring Leader: Apoyo lejos 0');}
// Unexpected Attack: +2 dados si la Carta de Orden de la Unidad defensora sigue en su Mazo o reserva
{const gu=mkGame(['Unexpected Attack']);const Ou=gu.players[0].units['General Obi-Wan Kenobi'];const eu=cid(gu,1,'B1 Battle Droids',0);const P1=gu.players[1];
 const inDeck=!(P1.revealed&&P1.revealed.unit==='B1 Battle Droids')&&!P1.discard.some(c=>c.unit==='B1 Battle Droids')&&!P1.removed.some(c=>c.unit==='B1 Battle Droids');
 T(inDeck&&condDice(gu,0,Ou,cid(gu,0,Ou.id,0),'atk',false,'melee',eu)===2,'Unexpected Attack: carta en el mazo → +2');
 P1.discard.push({kind:'unit',unit:'B1 Battle Droids'});T(condDice(gu,0,Ou,cid(gu,0,Ou.id,0),'atk',false,'melee',eu)===0,'Unexpected Attack: carta ya jugada (descarte) → 0');}
// Convincing Cover: sin ataques a distancia contra la Unidad mientras su Carta de Orden está en el Mazo/reserva
{const gc=mkGame(['Convincing Cover']);const oc=gc.chars[cid(gc,0,'General Obi-Wan Kenobi',0)];
 T(noRanged(gc,oc)===true,'Convincing Cover: carta en el mazo → no objetivo de ataques a distancia');
 const Pc=gc.players[0];Pc.deck=Pc.deck.filter(c=>c.unit!=='General Obi-Wan Kenobi');if(Pc.reserve&&Pc.reserve.unit==='General Obi-Wan Kenobi')Pc.reserve=null;
 T(noRanged(gc,oc)===false,'Convincing Cover: carta fuera del mazo → sí puede ser objetivo');}
// Superior Equipment: +1 resultado XP (pericia) al ataque y a la defensa de los personajes de la Unidad
{const gs=mkGame(['Superior Equipment']);const Os=gs.players[0].units['General Obi-Wan Kenobi'];const cs=cid(gs,0,Os.id,0);
 T(condAtkFaces(gs,0,Os,cs,'melee',cid(gs,1,'B1 Battle Droids',0)).join()==='XP','Superior Equipment: ataque +XP');
 T(condDefFaces(gs,0,Os,cs,'melee').join()==='XP','Superior Equipment: defensa +XP');
 const B=gs.players[1].units['B1 Battle Droids'];T(condAtkFaces(gs,1,B,cid(gs,1,B.id,0),'melee',cs).length===0,'Superior Equipment: otras Unidades no');}
// Scrappy (parte Tenaz): los personajes de la Unidad tienen Steadfast
{const gk=mkGame(['Scrappy']);const Ok=gk.players[0].units['General Obi-Wan Kenobi'];const B=gk.players[1].units['B1 Battle Droids'];
 T(condKw(gk,0,Ok,cid(gk,0,Ok.id,0),'Steadfast')===true,'Scrappy: Steadfast');T(condKw(gk,1,B,cid(gk,1,B.id,0),'Steadfast')===false,'Scrappy: otras Unidades no');}
// Skulk: tras 2 acciones, solo se ofrece una tercera si es Take Cover (COVER)
{const gs=mkGame(['Skulk']);gs.players[0].deck=[{kind:'unit',unit:'General Obi-Wan Kenobi'}];
 const la0=legalActions(gs);const rv=la0.find(a=>a.type==='REVEAL');if(rv)apply(gs,rv);
 const ac=legalActions(gs).find(a=>a.type==='ACTIVATE'||a.type==='PICK_UNIT');if(ac)apply(gs,ac);
 const pd=gs.pending;T(pd&&pd.type==='ACTIVATION'&&pd.unit==='General Obi-Wan Kenobi','Skulk: activación abierta: '+(pd&&pd.type));
 if(pd&&pd.type==='ACTIVATION'){pd.actionsUsed=['MOVE','COMBAT'];const a1=legalActions(gs).filter(a=>a.type==='ACTION').map(a=>a.action);T(a1.length===1&&a1[0]==='COVER','Skulk: 3.ª acción solo COVER: '+a1);
 pd.actionsUsed=['MOVE','COMBAT','COVER'];T(legalActions(gs).filter(a=>a.type==='ACTION').length===0,'Skulk: máximo 3 acciones');}
 const g0=mkGame([]);g0.players[0].deck=[{kind:'unit',unit:'General Obi-Wan Kenobi'}];const r0=legalActions(g0).find(a=>a.type==='REVEAL');if(r0)apply(g0,r0);const c0=legalActions(g0).find(a=>a.type==='ACTIVATE'||a.type==='PICK_UNIT');if(c0)apply(g0,c0);
 if(g0.pending&&g0.pending.type==='ACTIVATION'){g0.pending.actionsUsed=['MOVE','COMBAT'];T(legalActions(g0).filter(a=>a.type==='ACTION').length===0,'sin Skulk: máximo 2 acciones');}}
// Down But Not Out: Herida y con otro aliado a G2 sigue disputando; 2 dados por ficha de Herida/Lesión
{const gd=mkGame(['Down But Not Out']);const Od=gd.players[0].units['General Obi-Wan Kenobi'];const cd0=cid(gd,0,Od.id,0);
 Od.wounded=true;Od.injuries=1;
 T(condDice(gd,0,Od,cd0,'atk',false,'melee',cid(gd,1,'B1 Battle Droids',0))===4&&condDice(gd,0,Od,cd0,'def',false,'melee',cid(gd,1,'B1 Battle Droids',0))===4,'Down But Not Out: Herida+1 Lesión → +4 dados');
 const ob=gd.objectives[0];const c1=gd.chars[cd0],c2=gd.chars[cid(gd,0,Od.id,1)];c1.x=ob.x;c1.y=ob.y;c2.x=ob.x+30;c2.y=ob.y;
 T(contesting(gd,ob)[0].some(c=>c.id===cd0),'Down But Not Out: Herida con aliado a G2 disputa');
 c2.x=ob.x+900;T(!contesting(gd,ob)[0].some(c=>c.id===cd0),'Down But Not Out: sin aliado cerca no disputa herida');}
// Remorseless: al Herir a una Unidad enemiga (siendo la Unidad activa), se ofrece tomar el control de un objetivo Activo disputado
{const gr=mkGame(['Remorseless']);const Or=gr.players[0].units['General Obi-Wan Kenobi'];const ob=gr.objectives[0];
 const cr=gr.chars[cid(gr,0,Or.id,0)];cr.x=ob.x;cr.y=ob.y;ob.control=1;gr.players[0].force.cur=0;
 gr.active=0;gr.current=Or.id;const B=gr.players[1].units['B1 Battle Droids'];applyDamage(gr,1,'B1 Battle Droids',B.stamina);
 advTry(gr);T(gr.pending&&gr.pending.type==='ADV_ASK'&&gr.pending.item.kind==='remorseless','Remorseless: se ofrece la decisión');
 if(gr.pending&&gr.pending.type==='ADV_ASK'){const a=legalActions(gr).find(x=>x.type==='ADV_PICK'&&x.id==='obj:'+ob.id);T(!!a,'Remorseless: opción de objetivo');if(a){apply(gr,a);T(ob.control===0&&gr.players[0].force.cur===1,'Remorseless: control propio y +1 Fuerza: '+ob.control+'/'+gr.players[0].force.cur);}}}
// Provide Intel: al final del Turno propio, si disputa un objetivo Activo, +1 ficha de Fuerza en la Carta de Unidad; con 3 se canjean por añadir/retirar Momentum
{const gi=startGame(newGame({seed:5,mode:'keyops',aggressor:0,players:[{units:[mk('Nossor Ri',[{x:450,y:450}])],force:3},{units:[mk('B1 Battle Droids',[{x:800,y:800}])],force:3}],objectives:JSON.parse(JSON.stringify(OBJ)),objectiveSets:[['c']],terrain:[],adv:[{unit:'Nossor Ri',names:['Provide Intel']},null]}));
 const Ni=gi.players[0].units['Nossor Ri'];let n=0;const t0=gi.turn;
 while(gi.turn===t0&&n++<80&&!gi.winner){const la=legalActions(gi);if(!la.length)break;const a=la.find(x=>x.type==='REVEAL')||la.find(x=>x.type==='ACTIVATE')||la.find(x=>x.type==='PICK_UNIT')||la.find(x=>x.type==='END_ACTIVATION')||la.find(x=>/SKIP|NO|PASS|MOM/.test(x.type))||la[0];apply(gi,a);}
 T((Ni.intelTok||0)>=1,'Provide Intel: ficha de Fuerza al final del Turno disputando: '+Ni.intelTok);}
// Nothing to Lose: CaC, tras elegir objetivo puede sufrir 2 de daño y añadir 3 dados; Ruthless: +3 dados y un aliado Trabado sufre 2
{const run=(names,setup,want)=>{const g=mkGame(names);const O=g.players[0].units['General Obi-Wan Kenobi'];const a=g.chars[cid(g,0,O.id,0)],d=g.chars[cid(g,1,'B1 Battle Droids',0)];a.x=450;a.y=420;d.x=450;d.y=a.y+a.r+d.r+1;
  if(setup)setup(g,a,d);const gen=attackFlow(g,{attacker:{owner:0,unit:O.id,char:a.id,stance:O.stance,combatAction:true},defender:{owner:1,unit:'B1 Battle Droids',char:d.id,stance:g.players[1].units['B1 Battle Droids'].stance},kind:'melee'});
  let s=gen.next(),asked=[],n=0;while(!s.done&&n++<200){const rq=s.value;let ans;if(rq.type==='TARGET_CHOICE'){asked.push(rq.options.map(o=>o.id).join());ans={id:ans0(rq,want)};}s=gen.next(ans);}
  return {g,O,asked};};
 const ans0=(rq,ans)=>rq.options.some(o=>o.id===ans)?ans:rq.options[0].id;
 let r=run(['Nothing to Lose'],null,'yes');T(r.asked.some(x=>x.includes('yes')),'Nothing to Lose: se ofrece la decisión: '+r.asked);
 T(r.O.damage>=2||r.O.wounded,'Nothing to Lose: aceptar → la Unidad sufre 2 de daño: '+r.O.damage);

 const gg=mkGame(['Nothing to Lose']);T(gg.players[0].units['General Obi-Wan Kenobi'].exemptWoundCost===true,'Nothing to Lose: sin sobrecoste por Heridas/Lesiones');
 const rr=run(['Ruthless'],(g,a,d)=>{},'yes');T(!rr.asked.some(x=>x.includes('yes')),'Ruthless: sin aliado Trabado no se ofrece');
 {const r2=run(['Ruthless'],(g,a,d)=>{const o=g.chars[cid(g,0,'General Obi-Wan Kenobi',1)];o.x=d.x;o.y=d.y+d.r+o.r+1;},'yes');
  T(r2.asked.some(x=>x.includes('yes')),'Ruthless: con aliado Trabado se ofrece');T(r2.O.damage>=2||r2.O.wounded,'Ruthless: el aliado Trabado sufre 2 de daño: '+r2.O.damage);}
}
// Lie in Wait: la Carta de Orden de la Unidad Veterana empieza en reserva; el primer Primario de su escuadra puede desplegar a G3 del borde
{const gl=mkGame(['Lie in Wait']);const Pl=gl.players[0];T(Pl.reserve&&Pl.reserve.unit==='General Obi-Wan Kenobi'&&!Pl.deck.some(c=>c.unit==='General Obi-Wan Kenobi'),'Lie in Wait: carta en reserva y fuera del mazo');
 T(lieInWait(gl,0,'General Obi-Wan Kenobi','0:General Obi-Wan Kenobi:0')===true&&lieInWait(gl,0,'General Obi-Wan Kenobi','0:General Obi-Wan Kenobi:1')===false,'Lie in Wait: solo el primer personaje Primario');}
// Hidden Cache: +1 dado (atq/def) a G2 de una Cache aliada; la ficha se coloca a más de G2 de todo objetivo
{const gh=mkGame(['Hidden Cache']);const Oh=gh.players[0].units['General Obi-Wan Kenobi'];const ch0=cid(gh,0,Oh.id,0);const e=cid(gh,1,'B1 Battle Droids',0);
 T(condDice(gh,0,Oh,ch0,'atk',false,'melee',e)===0,'Hidden Cache: sin Cache 0');
 const c=gh.chars[ch0];gh.advTokens=[{id:'t0',kind:'cache',owner:0,x:c.x+30,y:c.y,z:0}];
 T(condDice(gh,0,Oh,ch0,'atk',false,'melee',e)===1&&condDice(gh,0,Oh,ch0,'def',false,'melee',e)===1,'Hidden Cache: junto a la Cache +1 atq/def');
 gh.advTokens[0].x=c.x+700;T(condDice(gh,0,Oh,ch0,'atk',false,'melee',e)===0,'Hidden Cache: lejos 0');
 const items=advTokenItems(gh);T(items.some(i=>i.tok==='cache'),'Hidden Cache: ficha pendiente de colocar');
 const sp=tokenSpots(gh,items.find(i=>i.tok==='cache'));T(sp.length>0&&sp.every(d=>Math.hypot(d.x-450,d.y-450)>76.2),'Hidden Cache: posiciones legales a más de G2 del objetivo');}
// Friends in High Places: Target Zone a más de G5 de todo personaje; al final de la activación: 4 dados, 1 daño por CRIT/HIT a la Unidad enemiga elegida
{const gf=mkGame(['Friends in High Places']);const items=advTokenItems(gf);const it=items.find(i=>i.tok==='tz');T(!!it,'Friends: ficha Target Zone pendiente');
 const sp=tokenSpots(gf,it);T(sp.length>0&&sp.every(d=>Object.values(gf.chars).every(c=>Math.hypot(d.x-c.x,d.y-c.y)-c.r>190.5)),'Friends: posiciones a más de G5 de todo personaje');
 const c0=gf.chars[cid(gf,0,'General Obi-Wan Kenobi',0)];gf.advTokens=[{id:'tz0',kind:'tz',owner:0,x:c0.x+40,y:c0.y+40,z:0}];
 const Bf=gf.players[1].units['B1 Battle Droids'];const d0=Bf.damage;(gf.advQ=gf.advQ||[]).push({kind:'friends',player:0,holder:'General Obi-Wan Kenobi',unit:'General Obi-Wan Kenobi'});advTry(gf);
 T(gf.pending&&gf.pending.type==='ADV_ASK'&&gf.pending.item.kind==='friends','Friends: decisión ofrecida');
 if(gf.pending&&gf.pending.type==='ADV_ASK'){const a=legalActions(gf).find(x=>x.type==='ADV_PICK'&&/^tz:tz0:B1/.test(x.id));T(!!a,'Friends: opción Target Zone+Unidad enemiga');if(a){apply(gf,a);T(gf.log.some(l=>l.text&&/Friends in High Places.*tira 4 dados/.test(l.text)),'Friends: tirada de 4 dados anunciada');}}}
// Friends in High Places end-to-end: al terminar la activación real aparece la decisión
{const ge=startGame(newGame({seed:5,mode:'keyops',aggressor:0,players:[{units:[mk('Nossor Ri',[{x:450,y:450}])],force:3},{units:[mk('B1 Battle Droids',[{x:520,y:450}])],force:3}],objectives:JSON.parse(JSON.stringify(OBJ)),objectiveSets:[['c']],terrain:[],adv:[{unit:'Nossor Ri',names:['Friends in High Places']},null]}));
 ge.advTokens=[{id:'tz0',kind:'tz',owner:0,x:480,y:450,z:0}];let n=0,seen=false;
 while(n++<80&&!ge.winner&&!seen){const la=legalActions(ge);if(!la.length)break;if(ge.pending&&ge.pending.type==='ADV_ASK'){seen=ge.pending.item.kind==='friends';break;}
  const a=la.find(x=>x.type==='REVEAL')||la.find(x=>x.type==='ACTIVATE')||la.find(x=>x.type==='PICK_UNIT')||la.find(x=>x.type==='END_ACTIVATION')||la.find(x=>/SKIP|NO|PASS|MOM/.test(x.type))||la[0];apply(ge,a);}
 T(seen,'Friends end-to-end: tras END_ACTIVATION aparece ADV_ASK friends');}
// Silver Tongued: habilidad Activa; elige enemigo Apoyo/Secundario a G3, tira 1 dado → DASH o condición Strain/Disarm
{const gs=mkGame(['Silver Tongued']);gs.players[0].deck=[{kind:'unit',unit:'General Obi-Wan Kenobi'}];
 const r0=legalActions(gs).find(a=>a.type==='REVEAL');if(r0)apply(gs,r0);const c0=legalActions(gs).find(a=>a.type==='ACTIVATE'||a.type==='PICK_UNIT');if(c0)apply(gs,c0);
 const ua=legalActions(gs).find(a=>a.type==='USE_ABILITY'&&a.id==='adv:Silver Tongued');T(!!ua,'Silver Tongued: habilidad Activa ofrecida');
 if(ua){apply(gs,ua);let n=0;const seen=new Set();while(n++<12&&gs.pending&&gs.pending.sub||n<3){const la=legalActions(gs);if(!la.length)break;la.forEach(a=>seen.add(a.type));const a=la.find(x=>/TACTIC|TARGET_PICK|PICK/.test(x.type))||la.find(x=>x.type==='MOVE_CHAR'||x.type==='MOVE')||la[0];apply(gs,a);if(gs.log.some(l=>l.text&&/Silver Tongued.*tirada de 1 dado/.test(l.text)))break;}
  T(gs.log.some(l=>l.text&&/Silver Tongued.*tirada de 1 dado/.test(l.text)),'Silver Tongued: se tira 1 dado de ataque: '+[...seen]);}}
// Sleeper Agent: reserva de la Carta de Orden y Reposición de un personaje al final de la Preparación
{const gs=mkGame(['Sleeper Agent']);const Ps=gs.players[0];T(Ps.reserve&&Ps.reserve.unit==='General Obi-Wan Kenobi','Sleeper Agent: carta en reserva');
 gs.op={q:[],id:'x'};gs.pending=null;const r=advSetupEnd(gs);T(r===true&&gs.pending&&gs.pending.type==='OPDASH'&&gs.pending.unit==='General Obi-Wan Kenobi'&&gs.pending.left===1&&gs.op.resume==='setup','Sleeper Agent: OPDASH libre de 1 personaje al final de la Preparación');
 T(advSetupEnd(gs)===false,'Sleeper Agent: solo una vez');}
// Hidden Cache: curación doble al inicio de la activación con Cache a G2
{const gh=mkGame(['Hidden Cache']);const Ph=gh.players[0],Uh=Ph.units['General Obi-Wan Kenobi'];const ch0=gh.chars['0:General Obi-Wan Kenobi:0'];
 gh.advTokens=[{id:'t1',kind:'cache',owner:0,x:ch0.x+30,y:ch0.y,z:0}];Uh.damage=3;Ph.revealed={kind:'unit',unit:Uh.id};
 const q=startActEffects(gh,0);const it=q.find(x=>x.kind==='cache_heal');T(!!it,'Hidden Cache: efecto de curación ofrecido con Cache a G2');
 gh.advTokens[0].x=ch0.x+400;T(!startActEffects(gh,0).some(x=>x.kind==='cache_heal'),'Hidden Cache: sin Cache cerca no se ofrece');
 gh.advTokens[0].x=ch0.x+30;gh.pending={type:'EFFECT_OPT',player:0,queue:[it]};
 const la=legalActions(gh);T(la.some(a=>a.heal==='damage'),'Hidden Cache: opción de retirar daño');
 apply(gh,{type:'EFFECT_PICK',unit:Uh.id,heal:'damage'});T(Uh.damage===2&&gh.pending&&gh.pending.queue[0].stage==='h2','Hidden Cache: primera cura y segunda disponible');
 apply(gh,{type:'EFFECT_PICK',unit:Uh.id,heal:'damage'});T(Uh.damage===1,'Hidden Cache: segunda cura');}
// Scrappy: al quedar Herida, reacción (DASH + ataque de 5 dados)
{const gsc=mkGame(['Scrappy']);const O=gsc.players[0].units['General Obi-Wan Kenobi'],B=gsc.players[1].units['B1 Battle Droids'];const a=gsc.chars[cid(gsc,1,B.id,0)],d=gsc.chars[cid(gsc,0,O.id,0)];d.x=450;d.y=420;a.x=450;a.y=d.y+d.r+a.r+1;O.damage=O.stamina-1;
 const gen=attackFlow(gsc,{attacker:{owner:1,unit:B.id,char:a.id,stance:B.stance,extraDice:12,combatAction:true},defender:{owner:0,unit:O.id,char:d.id,stance:O.stance},kind:'melee'});
 let s=gen.next(),seen=[],n=0;while(!s.done&&n++<300){const rq=s.value;let ans;seen.push(rq.type+(rq.kind?':'+rq.kind:''));if(rq.type==='REACTION'&&rq.options.includes('adv:Scrappy'))ans={id:'adv:Scrappy'};else if(rq.type==='TARGET_CHOICE')ans={id:rq.options[0].id};s=gen.next(ans);}
 T(O.wounded,'Scrappy: la Unidad quedó Herida en el test: '+O.damage);T(seen.includes('REACTION:self_wounded'),'Scrappy: se ofrece la reacción al quedar Herida: '+seen.join());T(seen.includes('PERSONAL'),'Scrappy: DASH ofrecido tras aceptar');}
// Operator: Noise a revelar + 1 ficha extra del Pool; el Sentinel devuelve una; se revelan las demás
{const go={rngState:12345,log:[],aggressor:0,adv:[null,{unit:'U',names:['Operator']}],players:[{units:{}},{units:{U:{id:'U',name:'U',defeated:false}}}],op:{id:'jailbreak',stage:1,noise:['HIT','MISS'],pool:['CRIT','XP','BLOCK'],susp:0,alarm:false}};
 T(operatorStart(go)===true&&go.pending.then==='operator'&&go.pending.options.length===3&&go.op.pool.length===2&&go.op.noise.length===0,'Operator: 2 fichas de Noise + 1 extra del Pool ofrecidas');
 operatorChosen(go,'0');T(go.op.pool.length===5&&go.op.noise.length===0&&go.op.susp>0,'Operator: una vuelve al Pool, las demás se revelan (Suspicion) y el Pool queda completo');
 T(operatorStart(go)===false,'Operator: reentrante (sin Noise no hace nada)');}
// Driven (ISB Agent, DOC23): al inicio de la Etapa, OTRO personaje aliado (no de la Unidad) puede hacer ADVANCE
{const mkD=pack=>{const g=startGame(newGame({seed:5,mode:'keyops',aggressor:0,players:[{units:[mk('General Obi-Wan Kenobi',[{x:450,y:420}]),mk('Nossor Ri',[{x:300,y:300}])],force:3},{units:[mk('B1 Battle Droids',[{x:450,y:480}])],force:3}],objectives:JSON.parse(JSON.stringify(OBJ)),objectiveSets:[['c']],terrain:[],adv:[{unit:'General Obi-Wan Kenobi',names:['Driven'],pack},null]}));return g;};
 for(const [pack,want] of [['isb_agent',true],['imperial_garrison_officer',false]]){const gd=mkD(pack);gd.pending=null;gd.op=gd.op||{};gd.op.q=[];const r=advStageStart(gd);
  const pd=gd.pending;T(r&&pd&&pd.type==='OPDASH','Driven '+pack+': se ofrece ADVANCE al inicio de la Etapa');
  if(pd&&pd.type==='OPDASH'){const mv=legalActions(gd).filter(a=>a.type==='OPDASH_MOVE').map(a=>gd.chars[a.char].unit);
   T(want?(mv.length>0&&mv.every(u=>u!=='General Obi-Wan Kenobi')):mv.some(u=>u==='General Obi-Wan Kenobi'),'Driven '+pack+(want?': solo personajes de OTRA Unidad':': personajes de la propia Unidad'));}}}
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
