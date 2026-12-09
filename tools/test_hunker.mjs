import fs from 'fs';
import {newGame,startGame} from '/home/claude/work/ui/engine/game.js';
import {gainCover,loseAllCover,unitEngaged,canGainCover} from '/home/claude/work/ui/engine/cover.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:d.abilityImpl};};
const OBJ=[{id:'c',x:450,y:450,z:0,active:true,control:null}];
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
const mkg=(s)=>startGame(newGame({mode:'standard',seed:s,players:[{units:[mk(names[0]),mk(names[5])],force:3},{units:[mk(names[9]),mk(names[14])],force:3}],objectives:JSON.parse(JSON.stringify(OBJ)),objectiveSets:[['c']],terrain:[]}));
const g=mkg(3);const A=Object.values(g.players[0].units)[0],B=Object.values(g.players[1].units)[0];
// aleja a todos
for(const c of Object.values(g.chars)){c.x=100+Math.random()*10;c.y=100+c.unit.length;}
const far=(o)=>{let i=0;for(const c of Object.values(g.chars)){if(c.owner===o){c.x=300+i*900+o*3000;c.y=300+o*2000;i++;}}};far(0);far(1);
// 851 cada ficha da Cobertura [1]; apilable
T(gainCover(g,0,A.id,1)&&A.cover===1,'850 ganar Resguardo');gainCover(g,0,A.id,2);T(A.cover===3,'851 apilable: [n] fichas');
// 852 pierde todas
T(loseAllCover(g,0,A.id)===3&&A.cover===0,'852 pierde todas las fichas');
// 853 Enzarzada no puede ganar ni tener
const ca=Object.values(g.chars).find(c=>c.owner===0&&c.unit===A.id),cb=Object.values(g.chars).find(c=>c.owner===1&&c.unit===B.id);
ca.x=1000;ca.y=1000;ca.z=0;cb.x=1000+ca.base/2+cb.base/2;cb.y=1000;cb.z=0;
T(unitEngaged(g,0,A.id),'enzarzadas por contacto de peanas');T(!canGainCover(g,0,A.id)&&!gainCover(g,0,A.id,1)&&!(A.cover>0),'853 Unidad Enzarzada no puede ganar Resguardo');
// rival Herido no enzarza
B.wounded=true;T(!unitEngaged(g,0,A.id),'enemigo Herido no cuenta como Enzarzamiento');B.wounded=false;
// 853 «o tener»: si queda Enzarzada se pierde (efecto al convertirse en Enzarzada)
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
