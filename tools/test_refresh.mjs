import fs from 'fs';
import {newGame,startGame,renewDeck} from '/home/claude/work/ui/engine/game.js';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const names=Object.keys(D).filter(n=>D[n].stances.length&&D[n].stanceData[D[n].stances[0]]&&(D[n].stanceData[D[n].stances[0]].melee||D[n].stanceData[D[n].stances[0]].ranged));
const mk=(n)=>{const d=D[n];const ss={};for(const k of d.stances)if(d.stanceData[k]&&(d.stanceData[k].melee||d.stanceData[k].ranged))ss[k]=d.stanceData[k];const k0=Object.keys(ss)[0];return{id:n,name:n,stamina:+d.stamina,durability:+d.durability,chars:d.chars||1,stance:ss[k0],stances:ss,stanceKey:k0,tags:[...(d.tags||[])],role:d.role,abilityImpl:d.abilityImpl};};
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
const g=startGame(newGame({seed:9,players:[{units:[mk(names[0]),mk(names[5])],force:3},{units:[mk(names[9]),mk(names[14])],force:3}],objectives:[{id:'c',x:450,y:450,z:0,active:true,control:null}],objectiveSets:[['c']],terrain:[]}));
const P=g.players[0];const total=P.deck.length+P.discard.length+(P.reserve?1:0);
// simula mazo agotado: todo en descarte salvo una carta en reserva y una removida
const all=[...P.deck,...P.discard];P.deck=[];P.discard=all.slice(1);const res=all[0];P.reserve={kind:res.kind,unit:res.unit,card:res.card,src:res.src};
P.force.cur=0;
renewDeck(g,0);
T(P.reserve===null,'FAQ: la carta en reserva también se baraja');
T(P.deck.length===total&&P.discard.length===0,'434 todas las cartas forman el nuevo mazo ('+P.deck.length+'/'+total+')');
T(P.force.cur===P.force.max,'436/440 refresca toda la Fuerza');
T(g.log.some(x=>/renueva su mazo/.test(x.text||'')),'se anuncia al jugador');
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
