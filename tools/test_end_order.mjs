// regla 858: el jugador elige el orden de sus propios efectos simultáneos (fin de activación)
import fs from 'fs';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:6,stances:ss,stance:ss[k0],role:'Primary',chars:1,tags:[],abilityImpl:[],squad:0};};
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
const g=startGame(newGame({mode:'standard',seed:5,players:[{units:[mk(names[0])],force:6},{units:[mk(names[9])],force:6}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']]}));
const U=Object.values(g.players[0].units)[0];
U.abilityImpl=[{id:11,name:'EfectoA',kind:'T',status:'auto',impl:{}},{id:12,name:'EfectoB',kind:'T',status:'auto',impl:{}}];
g.pending={type:'END_EFFECT',player:0,owner:0,unit:U.id,queue:[{id:11,stage:'use'},{id:12,stage:'use'},{id:99,stage:'enemy_use',ou:'x'}]};
let la=legalActions(g).filter(a=>a.type==='END_ORDER');
T(la.length===1&&la[0].idx===1&&/EfectoB/.test(la[0].label),'se ofrece pasar EfectoB al frente (no el efecto del rival): '+JSON.stringify(la));
apply(g,la[0]);
T(g.pending.queue[0].id===12&&g.pending.queue[1].id===11&&g.pending.queue[2].id===99,'orden cambiado: B, A, rival al final');
T(g.pending.ordN===1,'contador de cambios');
// límite de cambios
for(let i=0;i<6;i++){const o=legalActions(g).find(a=>a.type==='END_ORDER');if(!o)break;apply(g,o);}
T(g.pending.ordN===4&&!legalActions(g).some(a=>a.type==='END_ORDER'),'máx. 4 cambios por cola (sin bucles)');
// con un solo efecto propio no se ofrece
g.pending={type:'END_EFFECT',player:0,owner:0,unit:U.id,queue:[{id:11,stage:'use'},{id:99,stage:'enemy_use',ou:'x'}]};
T(!legalActions(g).some(a=>a.type==='END_ORDER'),'un solo efecto propio: no hay elección de orden');
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
