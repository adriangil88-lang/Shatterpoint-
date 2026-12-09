import fs from 'fs';
import {Policy} from '/home/claude/work/ui/engine/ai/policy.js';
import {newGame,startGame,legalActions,apply} from '/home/claude/work/ui/engine/game.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const pol=Policy.fromJSON(JSON.parse(fs.readFileSync('/home/claude/work/ui/data/policy.json')));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:d.abilityImpl};};
const OBJ=[{id:'c',x:450,y:450,z:0,active:true,control:null},{id:'l',x:250,y:450,z:0,active:false,control:null},{id:'r',x:650,y:450,z:0,active:false,control:null}];

import {applyDamage} from '/home/claude/work/ui/engine/effects.js';
import {xc} from '/home/claude/work/ui/engine/xc.js';
import {condGain} from '/home/claude/work/ui/engine/attack.js';
let fails=0;const T=(c,m)=>{if(!c){fails++;console.log('FALLO',m);}};
const mkg=()=>{const a=names[0],b=names[5],c=names[9],d=names[14];
 const g=startGame(newGame({seed:5,players:[{units:[mk(a),mk(b)],force:3},{units:[mk(c),mk(d)],force:3}],objectives:JSON.parse(JSON.stringify(OBJ)),objectiveSets:[['c']],terrain:[]}));return g;};
const g=mkg();const id0=Object.keys(g.players[0].units)[0];const U=g.players[0].units[id0];
const dom1=()=>g.meter.dom[1].length;
// 764 daño = fichas
U.damage=0;U.wounded=false;applyDamage(g,0,id0,2);T(U.damage===2,'764 daño suma');
// 765/766 herida al llegar a Aguante + momentum rival
const d1=dom1();applyDamage(g,0,id0,U.stamina);T(U.wounded&&U.damage>=U.stamina,'765 herida');
T(g.meter.ko||dom1()===d1+1,'766 momentum rival (modo base)');
// 768 herida no sufre más daño
const dd=U.damage;applyDamage(g,0,id0,3);T(U.damage===dd,'768 herida no sufre daño');
// 773 coste adicional
U.injuries=0;T(xc(U)===1,'773 herida +1');U.injuries=2;T(xc(U)===3,'775/776 herida+2 lesiones=+3');
// 784 condición repetida => 1 daño
const g2=mkg();const i2=Object.keys(g2.players[0].units)[0];const V=g2.players[0].units[i2];V.damage=0;V.status={};
for(const x of condGain(g2,0,i2,'EXPOSE')){}
T(V.status.EXPOSE,'782 condición se pone');
const d0=V.damage;for(const x of condGain(g2,0,i2,'EXPOSE')){}
T(V.damage===d0+1,'784 repetida => 1 daño (daño '+d0+'→'+V.damage+')');
console.log(fails?('FALLOS '+fails):'test herida/condiciones: todo OK');process.exit(fails?1:0);
