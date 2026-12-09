import fs from 'fs';
import {Policy} from '/home/claude/work/ui/engine/ai/policy.js';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
const src=fs.readFileSync('/home/claude/work/tools/test_adv_tokens.mjs','utf8');
const mk=eval('('+/const mk=(.*);\nlet f=0/s.exec(src)[1]+')');
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
let found=0,used=0;
for(let seed=1;seed<=6;seed++){
const g=startGame(newGame({mode:'standard',seed,players:[{units:[mk('General Obi-Wan Kenobi','Primary',0),mk('Nossor Ri','Secondary',0)],force:3},{units:[mk('B1 Battle Droids','Primary',0)],force:3}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']],adv:[{unit:'Nossor Ri',names:['Fortified Position']},null]}));
let n=0;
while(g.pending&&n++<3000){const la=legalActions(g);if(!la.length)break;
 if(g.pending.type==='EFFECT_OPT'&&g.pending.queue[0].kind==='adv_token'){apply(g,la[0]);continue;}
 if(g.advTokens&&g.advTokens[0]&&g.turn<30){const t=g.advTokens[0];for(const c of Object.values(g.chars))if(c.owner===0&&!c.defeated){t.x=c.x+c.r+5;t.y=c.y;t.z=c.z;}const mine=Object.values(g.chars).find(c=>c.owner===0&&!c.defeated);if(mine)for(const c of Object.values(g.chars))if(c.owner===1&&!c.defeated){c.x=mine.x+120;c.y=mine.y+20;c.z=mine.z;}}
 const fa=la.find(a=>a.fort);if(fa){found++;const before=(g.log||[]).length;apply(g,fa);if((g.log||[]).slice(before).some(l=>/arma emplazada/.test(l.text||'')))used++;break;}
 apply(g,la[Math.floor(Math.random()*la.length)]);}
}
console.log("fort legal",found,"usada",used);process.exit(found>0&&used===found?0:1);
{const g=startGame(newGame({mode:'standard',seed:2,players:[{units:[mk('General Obi-Wan Kenobi','Primary',0),mk('Nossor Ri','Secondary',0)],force:3},{units:[mk('B1 Battle Droids','Primary',0)],force:3}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']],adv:[{unit:'Nossor Ri',names:['Fortified Position']},null]}));
let n=0,types={};while(g.pending&&n++<400){const la=legalActions(g);if(!la.length)break;types[g.pending.type+'/'+(g.pending.step||'')]=(types[g.pending.type+'/'+(g.pending.step||'')]||0)+1;if(g.pending.type==='ACT'||g.pending.type==='ACTION'){}apply(g,la[Math.floor(Math.random()*la.length)]);}
console.log(JSON.stringify(types),'turn',g.turn,'tok',JSON.stringify(g.advTokens));}
