import {gap,inRange,rangeMM,sameLevel,CFG} from '/home/claude/work/ui/engine/geometry.js';
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
const c=(x,y,z=0,r=20)=>({x,y,z,r});
// 268: solo distancia horizontal; el eje vertical no cuenta
T(Math.abs(gap(c(0,0,0),c(100,0,0))-gap(c(0,0,0),c(100,0,500)))<1e-9,'268 la altura no cambia la distancia');
// 269: la distancia vertical solo sirve para el nivel
T(!sameLevel(c(0,0,0),c(0,0,rangeMM(2)+1))&&sameLevel(c(0,0,0),c(0,0,rangeMM(2))),'269 vertical solo para determinar nivel (≤ Alcance 2)');
// medición borde a borde de las peanas
T(Math.abs(gap(c(0,0),c(60,0))-20)<1e-9,'distancia entre bordes de peana');
T(inRange(c(0,0),c(40+25.4,0),1)&&!inRange(c(0,0),c(40+25.5,0),1),'Alcance 1 = 25.4 mm entre bordes');
T(inRange(c(0,0),c(40+76.2,0),2)&&!inRange(c(0,0),c(40+76.3,0),2),'Alcance 2 = 76.2 mm');
// 284: un objeto siempre está a alcance de sí mismo
T(inRange(c(5,5),c(5,5),1),'284 a Alcance de sí mismo');
// escala: 1 Alcance 2 = 3 Alcance 1 (hoja de referencia)
T(Math.abs(rangeMM(3)-152.4)<1e-9&&Math.abs(rangeMM(5)-254)<1e-9,'tabla de Alcances 3 y 5');
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
