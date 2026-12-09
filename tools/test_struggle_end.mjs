import {newMeter,endOfTurnMeter,resetMeter,addDominance,moveConf} from '/home/claude/work/ui/engine/meter.js';
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
// 379: tras mover la ficha, si queda en la mitad del oponente el jugador activo gana un Predominio
let m=newMeter();m.conf=-3;let n0=m.dom[0].length;endOfTurnMeter(m,0,0,false,[]);T(m.conf===-3&&m.dom[0].length===n0+1,'379 ficha en mitad rival → jugador activo +1 Predominio');
m=newMeter();m.conf=3;n0=m.dom[0].length;endOfTurnMeter(m,0,0,false,[]);T(m.dom[0].length===n0,'379 ficha en la mitad propia → nada');
// 380: en el centro (salvo primer turno) cada jugador gana 1
m=newMeter();let a=m.dom[0].length,b=m.dom[1].length;endOfTurnMeter(m,0,0,false,[]);T(m.dom[0].length===a+1&&m.dom[1].length===b+1,'380 ficha en el centro: ambos +1');
m=newMeter();a=m.dom[0].length;b=m.dom[1].length;endOfTurnMeter(m,0,0,true,[]);T(m.dom[0].length===a&&m.dom[1].length===b,'380 primer turno: no se aplica');
// 369/421: reinicio: ficha a 0 y 1 Predominio por jugador en la casilla 8 de su lado; sin otros
m=newMeter();for(let i=0;i<5;i++){addDominance(m,0,[]);addDominance(m,1,[]);}m.conf=4;resetMeter(m);
T(m.conf===0&&m.dom[0].join()==='8'&&m.dom[1].join()==='-8','369/421 reinicio del Medidor');
// 383: lado lleno y la casilla de la ficha ocupada → nadie gana, el juego continúa
m=newMeter();while(m.dom[0].length<8)addDominance(m,0,[]);m.conf=-2;const r=addDominance(m,0,[]);T(!r&&m.dom[0].length===8,'383 lado lleno: no gana ni añade');
// victoria: ficha entra en casilla con Predominio propio / Predominio en casilla de la ficha
m=newMeter();m.conf=7;T(moveConf(m,0,1,[])?.win===0,'ficha entra en Predominio propio → gana');
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
