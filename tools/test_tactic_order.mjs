import '/home/claude/work/ui/engine/game.js';
import {tacOrder} from '/home/claude/work/ui/engine/actions.js';
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
const U={abilityImpl:[{id:1},{id:2},{id:9811,ssTemp:true}]};
T(JSON.stringify(tacOrder(U,[1,2,9811]))==='[1,2]','mientras queden Tácticas propias no se ofrece la regla del Mission Set');
T(JSON.stringify(tacOrder(U,[9811]))==='[9811]','sólo la regla del Mission Set: se ofrece');
T(JSON.stringify(tacOrder(U,[2,9811]))==='[2]','orden libre entre Tácticas propias, Mission Set al final');
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
