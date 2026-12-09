import {gap,rangeMM,rangeBand} from '/home/claude/work/ui/engine/geometry.js';
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
const A={x:0,y:0,r:20};
for(let n=1;n<=5;n++){const B={x:20+20+rangeMM(n),y:0,r:20};T(rangeBand(A,B)===n,'borde justo Alcance '+n);const C={x:20+20+rangeMM(n)+1,y:0,r:20};T(rangeBand(A,C)===(n<5?n+1:null),'+1 mm Alcance '+n);}
T(rangeBand(A,{x:30,y:0,r:20})===1,'peanas en contacto = Alcance 1');
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
