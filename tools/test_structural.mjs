// regla 858: el jugador elige el orden de sus propios efectos simultáneos (fin de activación)
import fs from 'fs';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:6,stances:ss,stance:ss[k0],role:'Primary',chars:1,tags:[],abilityImpl:[],squad:0};};
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
const mkG=(seed)=>startGame(newGame({mode:'standard',seed,players:[{units:[mk(names[0])],force:6},{units:[mk(names[9])],force:6}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']]}));
// 2100/2102/2103: efectos de jugador al final de la activación → después no-jugador (control de objetivos) → termina la activación
{const g=mkG(5);const U=Object.values(g.players[0].units)[0];const U2=Object.values(g.players[1].units)[0];
 U2.abilityImpl=[{id:99,name:'EfectoRival',kind:'T',status:'auto',impl:{},force:0,text:'x'}];
 for(const c of Object.values(g.chars))if(c.owner===0&&c.unit===U.id){c.x=450;c.y=450;c.z=0;}
 for(const c of Object.values(g.chars))if(c.owner===1){c.x=50;c.y=50;c.z=0;}
 g.active=0;g.current=U.id;g.phase='activation';
 g.pending={type:'END_EFFECT',player:1,owner:0,unit:U.id,queue:[{id:99,stage:'enemy_use',ou:U2.id}]};
 const ob=g.objectives[0];const turn0=g.turn;
 T(ob.control==null,'2102: antes de resolver los efectos de jugador el control no se ha determinado');
 apply(g,{type:'END_SKIP'});
 T(ob.control===0,'2102: tras los efectos de jugador se determina el control (no jugador): '+ob.control);
 T(g.active===1&&g.current==null&&g.pending&&g.pending.type==='ORDER_CHOICE','2103: la activación termina y pasa el turno: active='+g.active+' pend='+(g.pending&&g.pending.type));
 T(g.turn===turn0+1||g.active===1,'2100: avance de turno tras los efectos');}
// 2101/2100: la cola nunca deja pasar la activación mientras queden efectos de jugador
{const g=mkG(6);const U=Object.values(g.players[0].units)[0];const U2=Object.values(g.players[1].units)[0];
 U2.abilityImpl=[{id:98,name:'R1',kind:'T',status:'auto',impl:{},force:0,text:'x'},{id:99,name:'R2',kind:'T',status:'auto',impl:{},force:0,text:'x'}];
 g.active=0;g.current=U.id;g.phase='activation';
 g.pending={type:'END_EFFECT',player:1,owner:0,unit:U.id,queue:[{id:98,stage:'enemy_use',ou:U2.id},{id:99,stage:'enemy_use',ou:U2.id}]};
 apply(g,{type:'END_SKIP'});
 T(g.pending&&g.pending.type==='END_EFFECT'&&g.active===0&&g.current===U.id,'2100: con efectos pendientes la activación NO termina todavía');
 apply(g,{type:'END_SKIP'});
 T(g.active===1&&g.current==null,'2103: al vaciar la cola termina la activación');}
// 2093/2094: al empezar el turno siguiente no hay efectos automáticos de inicio de turno (solo se elige carta de Orden el jugador activo)
{const g=mkG(7);const U=Object.values(g.players[0].units)[0];const U2=Object.values(g.players[1].units)[0];
 U2.abilityImpl=[{id:99,name:'R',kind:'T',status:'auto',impl:{},force:0,text:'x'}];
 const f0=[g.players[0].force.cur,g.players[1].force.cur];
 g.active=0;g.current=U.id;g.phase='activation';
 g.pending={type:'END_EFFECT',player:1,owner:0,unit:U.id,queue:[{id:99,stage:'enemy_use',ou:U2.id}]};
 apply(g,{type:'END_SKIP'});
 T(g.pending&&g.pending.type==='ORDER_CHOICE'&&g.pending.player===g.active&&g.active===1,'2095: el turno siguiente empieza con la elección de orden del jugador activo');
 T(g.players[0].force.cur===f0[0]&&g.players[1].force.cur===f0[1],'2093/2094: sin efectos de inicio de turno la Fuerza no cambia al empezar');}
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
