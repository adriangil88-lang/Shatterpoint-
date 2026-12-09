import fs from 'fs';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:d.tags,role:d.role,abilityImpl:d.abilityImpl};};
let hit=0,dash=0,dmg=0,err=0;
for(let seed=1;seed<=25;seed++){try{
 const g=startGame(newGame({seed,players:[{units:[mk('Jedi Master Kit Fisto')],force:3},{units:[mk('Grand Inquisitor, Fallen Jedi')],force:3}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],terrain:[]}));
 let n=0,moved=false;while(!g.winner&&n++<900){const la=legalActions(g);if(!la.length)break;
  if(g.deployed&&!moved){const cs=Object.values(g.chars);const e=cs.find(c=>c.owner===1);const v=cs.find(c=>c.owner===0);g.objectives[0].x=e.x;g.objectives[0].y=e.y+40;moved=true;}
  apply(g,la[Math.floor(Math.random()*la.length)]);}
 const t=JSON.stringify(g.log);if(t.includes('Create Opening'))hit++;if(t.includes('es empujado por'))dash++;if(t.includes('Request Your Surrender'))dmg++;}catch(e){err++;console.log(e.stack.split('\n').slice(0,3).join('|'))}}
console.log({hit,dash,dmg,err});
