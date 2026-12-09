import {determineControl,contesting} from '/home/claude/work/ui/engine/objectives.js';
import {newMeter,addDominance,moveConf,endOfTurnMeter} from '/home/claude/work/ui/engine/meter.js';
import * as Geo from '/home/claude/work/ui/engine/geometry.js';
let f=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m)}};
const mkg=(chars,wounded={})=>{const g={turn:3,chars:{},players:[{units:{}},{units:{}}],objectives:[{id:'o',x:450,y:450,z:0,r:0,active:true,control:null}]};
 chars.forEach((c,i)=>{const id='c'+i;g.chars[id]={id,owner:c.o,unit:'u'+c.o,x:c.x,y:450,z:c.z||0,r:20};g.players[c.o].units['u'+c.o]={wounded:!!wounded[c.o],defeated:false,abilityImpl:[],tags:[]};});return g;};
const near=450+30; // dentro de alcance 2
// 1) más personajes en MISMO nivel controla; empate no cambia; inactivo no se controla
let g=mkg([{o:0,x:near},{o:1,x:near,z:200},{o:1,x:near,z:200}]);determineControl(g);T(g.objectives[0].control===0,'mismo nivel gana aunque haya menos (p.19)');
g=mkg([{o:0,x:near},{o:1,x:near}]);determineControl(g);T(g.objectives[0].control==null,'empate no cambia el control (sin control previo)');
g.objectives[0].control=1;determineControl(g);T(g.objectives[0].control===1,'empate: conserva control');
g=mkg([{o:0,x:near,z:200},{o:1,x:near,z:200},{o:1,x:near,z:200}]);determineControl(g);T(g.objectives[0].control===1,'ninguno en mismo nivel: más personajes (niveles distintos)');
g=mkg([{o:0,x:near}]);g.objectives[0].active=false;determineControl(g);T(g.objectives[0].control==null,'inactivo no se controla');
g=mkg([{o:0,x:near}],{0:true});determineControl(g);T(g.objectives[0].control==null,'Unidad Herida no disputa');
g=mkg([{o:0,x:450+400}]);determineControl(g);T(g.objectives[0].control==null,'fuera de alcance 2 no disputa');
// 2) retiene control hasta que el oponente lo quite
g=mkg([{o:0,x:near}]);determineControl(g);g.chars.c0.x=900;determineControl(g);T(g.objectives[0].control===0,'conserva el control al irse');
// 3) medidor
let m=newMeter();T(m.conf===0&&m.dom[0][0]===8&&m.dom[1][0]===-8,'inicio: ficha en 0 y 1 Predominio en la casilla 8 de cada lado');
let l=[];T(endOfTurnMeter(m,0,2,true,l)===null&&m.conf===0,'primer turno de la partida: no se mueve');
m=newMeter();endOfTurnMeter(m,0,2,false,l);T(m.conf===2,'segundo turno: mueve tantas casillas como objetivos controlados');
m=newMeter();m.conf=7;let r=moveConf(m,0,1,[]);T(r&&r.win===0,'ficha entra en casilla con Predominio propio → gana la Confrontación');
m=newMeter();for(let i=0;i<8;i++)addDominance(m,0,[]);T(!m.dom[0].includes(0),'nunca Predominio en la casilla central');
m=newMeter();m.conf=-3;m.dom[0].push(3);
console.log(f?'FALLOS '+f:'objetivos+medidor: todo OK');process.exit(f?1:0);
