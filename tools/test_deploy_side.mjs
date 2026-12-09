import fs from 'fs';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina||6,stances:ss,stance:ss[k0],role:'Primary',chars:1};};
for(const side of [0,1]){
 const g=startGame(newGame({mode:'standard',seed:7,players:[{units:[mk(names[0])],force:3},{units:[mk(names[9])],force:3}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']]}));
 const pd=g.pending;T(pd&&pd.type==='DEPLOY'&&pd.phase==='side','317 el Primer Jugador elige lado primero');
 const la=legalActions(g);T(la.length===2&&la.every(a=>a.type==='DEPLOY_SIDE'),'2 opciones de lado');
 const first=pd.player;apply(g,{type:'DEPLOY_SIDE',side});
 T(g.side[first]===side&&g.side[1-first]===1-side,'lado asignado');
 const l2=legalActions(g).filter(a=>a.type==='DEPLOY');const yy=l2.length?l2[0].y:null;
 T(yy!==null&&(side===0?yy>600:yy<300),'el despliegue usa el borde elegido ('+side+') y='+yy);
}
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
