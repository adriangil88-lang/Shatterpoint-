// ORÁCULO 137 (independiente): EL JUGADOR INICIAL ELIGE EL LADO DEL CAMPO (787) y despliega primero.
// Modelo desde el TEXTO: «El jugador inicial elige a continuación un lado del campo de batalla en el que desplegar sus fuerzas»; el otro jugador despliega en el lado contrario; el campo mide 900 mm: lado inferior = borde y=900, superior = borde y=0 (borde = alcance 2 desde el borde para el primer personaje de la escuadra).
// Para 300 semillas (jugador inicial variable) y con ambos lados: la petición de lado es del jugador inicial (el que ganó la tirada, registrado en el anuncio), ofrece exactamente 2 lados, el elegido queda para el jugador inicial y el opuesto para el rival; la primera colocación legal del jugador inicial está en su borde (alcance 2) y la del rival en el borde contrario; el primero en desplegar es el jugador inicial.
import {newGame,startGame,legalActions,apply} from '../ui/engine/game.js';
import fs from 'fs';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const V=[],cnt={esc:0,p0:0,p1:0,lado0:0,lado1:0,rivalOK:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged)&&D[n].chars===1);
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina||6,stances:ss,stance:ss[k0],role:'Primary',chars:1};};
if(names.length<4)throw new Error('pool vacío');
for(let i=0;i<300;i++){
 const lado=i%2;
 const g=startGame(newGame({mode:'standard',seed:100+i*37,players:[{units:[mk(names[i%names.length])],force:3},{units:[mk(names[(i*7+3)%names.length])],force:3}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']]}));
 let pd=g.pending;
 // si primero hay elección de Set de Misión, se resuelve
 let k=0;while(pd&&pd.phase==='mset'&&k++<3){const o=legalActions(g)[0];apply(g,o);pd=g.pending;}
 if(!pd||pd.type!=='DEPLOY'||pd.phase!=='side'){bad('787 se pide el lado',{phase:pd&&pd.phase});continue;}
 cnt.esc++;
 const anuncio=g.log.map(e=>e.text||'').find(t=>/Jugador inicial/.test(t))||'';
 const ini=g.first;
 if(pd.player!==ini)bad('787 el lado lo elige el jugador inicial',{pidePlayer:pd.player,inicial:ini});
 cnt[ini===0?'p0':'p1']++;
 const la=legalActions(g);
 if(la.length!==2||!la.every(a=>a.type==='DEPLOY_SIDE')||new Set(la.map(a=>a.side)).size!==2)bad('787 se ofrecen exactamente dos lados',{la});
 apply(g,{type:'DEPLOY_SIDE',side:lado});cnt['lado'+lado]++;
 if(g.side[ini]!==lado||g.side[1-ini]!==1-lado)bad('787 el jugador inicial despliega en el lado elegido y el rival en el contrario',{side:g.side,ini,lado});
 // primera colocación del jugador inicial: en su borde (alcance 2 ≈ pocos cm)
 pd=g.pending;
 if(pd.player!==ini)bad('787 el jugador inicial despliega primero',{player:pd.player,ini});
 const l2=legalActions(g).filter(a=>a.type==='DEPLOY');
 if(l2.length){const ys=l2.map(a=>a.y);const okI=lado===0?ys.every(y=>y>=600):ys.every(y=>y<=300);if(!okI)bad('787 el jugador inicial despliega junto al borde elegido',{lado,ymin:Math.min(...ys),ymax:Math.max(...ys)});}
 else bad('hay posiciones de despliegue',{});
 // desplegar todo el equipo del inicial y comprobar que el rival despliega en el borde contrario
 let s2=0;while(g.pending&&g.pending.type==='DEPLOY'&&g.pending.player===ini&&s2++<40){const l=legalActions(g);const d=l.find(a=>a.type==='DEPLOY')||l[0];apply(g,d);}
 if(g.pending&&g.pending.type==='DEPLOY'&&g.pending.player===1-ini){const l3=legalActions(g).filter(a=>a.type==='DEPLOY');
   if(l3.length){const ys=l3.map(a=>a.y);const okR=lado===0?ys.every(y=>y<=300):ys.every(y=>y>=600);if(!okR)bad('787 el rival despliega junto al borde contrario',{lado,ymin:Math.min(...ys),ymax:Math.max(...ys)});else cnt.rivalOK++;}}
}
if(cnt.p0===0||cnt.p1===0)bad('el jugador inicial varía entre semillas',{cnt});
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo una escuadra de un personaje por jugador y un Set de Misión; no se mide la elección del Set (788: decisión de interfaz) ni otros modos (Legendary Encounters, Jailbreak).','Quién es el jugador inicial se toma de g.first (su cálculo lo mide oracle104).']}));
