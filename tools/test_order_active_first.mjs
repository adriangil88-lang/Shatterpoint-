// reglas 854/857: si ambos jugadores pueden reaccionar al mismo evento (fin de un movimiento), el jugador ACTIVO declara y resuelve primero
import fs from 'fs';
import {newGame,startGame} from '/home/claude/work/ui/engine/game.js';
import {moveEndReact} from '/home/claude/work/ui/engine/attack.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n,role)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina||6,stances:ss,stance:ss[k0],role,chars:1,tags:[],abilityImpl:[],squad:0};};
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
for(const mover of [0,1]){
 const g=startGame(newGame({mode:'standard',seed:5,players:[{units:[mk(names[0],'Primary'),mk(names[1],'Secondary')],force:6},{units:[mk(names[9],'Primary'),mk(names[10],'Secondary')],force:6}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']]}));
 g.pending=null;const opp=1-mover;
 const MU=Object.values(g.players[mover].units),OU=Object.values(g.players[opp].units);
 const moverU=MU[0],allyU=MU[1],oppU=OU[0];
 let i=0;for(const c of Object.values(g.chars)){c.placed=true;c.defeated=false;c.x=200+i*60;c.y=450;c.z=0;i++;}
 allyU.abilityImpl=[{id:9001,kind:'R',force:1,name:'AliadaReact',status:'auto',impl:{type:'reactive',event:'ally_move_end_focus'}}];
 oppU.abilityImpl=[{id:9002,kind:'R',force:1,name:'RivalReact',status:'auto',impl:{type:'reactive',event:'enemy_move_dash_toward'}}];
 const gen=moveEndReact(g,mover,moverU.id);const seq=[];let r=gen.next();let guard=0;
 while(!r.done&&guard++<10){if(r.value.type==='REACTION'){seq.push(r.value.player);r=gen.next(null);}else r=gen.next(null);}
 T(seq.length===2&&seq[0]===mover&&seq[1]===opp,`mueve J${mover+1}: ofertas en orden ${JSON.stringify(seq)} (activo primero)`);
}
// 857 (ataque): tras una herida, las reacciones del ATACANTE (woundReact, allyWoundsReact, enemyWoundedReact) se ofrecen antes que las del DEFENSOR
{const src=fs.readFileSync('/home/claude/work/engine/attack.js','utf8');const idx=n=>src.indexOf('yield* '+n+'(g,attacker,defender,wasWounded0');
 const A=['woundReact','allyWoundsReact','enemyWoundedReact'].map(idx),Dd=['woundedByReact','allyWoundedByReact','selfWoundedReact','allyBecameWoundedReact','goodbyeReact'].map(idx);
 T(A.every(i=>i>0)&&Dd.every(i=>i>0)&&Math.max(...A)<Math.min(...Dd),'857 orden de reacciones tras herida: atacante antes que defensor (comprobación de orden en el código fuente)');}
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
