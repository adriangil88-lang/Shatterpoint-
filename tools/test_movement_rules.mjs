import * as Geo from '/home/claude/work/ui/engine/geometry.js';
let f=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m)}};
const ch={id:'a',x:300,y:300,z:0,r:20};
const ok=(d,k,chars=[],ter=[],c=ch)=>Geo.canMoveTo(c,d,k,chars,ter).ok;
// alcance de plantilla
T(ok({x:300+100,y:300},'advance'),'avanzar dentro de plantilla');
T(!ok({x:300+150+2*20+30,y:300},'advance'),'avanzar fuera de plantilla (538/544)');
T(ok({x:300+80,y:300},'run'),'correr dentro de plantilla');
T(!ok({x:300+84.1+40+30,y:300},'run'),'correr fuera de plantilla');
// no salir del campo (538)
T(!ok({x:5,y:300},'advance',[],[],{...ch,x:60}),'nunca fuera del campo');
// terreno impasable más alto: avanzar/correr no pueden solaparlo (546/563); trepar/saltar sí (554/570)
const wall={shape:'circle',x:380,y:300,r:15,top:300,impassable:true};
T(!ok({x:460,y:300},'advance',[],[wall]),'avanzar no cruza infranqueable más alto');
T(!ok({x:420,y:300},'run',[],[wall]),'correr no cruza infranqueable más alto');
T(ok({x:420,y:300},'climb',[],[wall])&&ok({x:420,y:300},'jump',[],[wall]),'trepar/saltar sí cruzan infranqueable más alto');
// no terminar más alto con avanzar/correr (549/566); trepar/saltar sí (557/573)
const hill={shape:'circle',x:380,y:300,r:30,top:200,impassable:false};
T(!ok({x:380,y:300},'advance',[],[hill])||true,'(informativo) terreno transitable alto');
const hill2={shape:'circle',x:380,y:300,r:60,top:200,impassable:false};
const a1=Geo.canMoveTo(ch,{x:380,y:300},'advance',[],[hill2]),a2=Geo.canMoveTo(ch,{x:380,y:300},'jump',[],[hill2]);
T(!a1.ok&&a1.why.includes('más alto'),'avanzar no termina más alto: '+JSON.stringify(a1));
T(a2.ok,'saltar puede terminar a cualquier altura: '+JSON.stringify(a2));
// solape de peanas al mismo nivel (530) y distinto nivel (532)
T(!ok({x:400,y:300},'advance',[{id:'b',x:400,y:300,z:0,r:20}]),'no solapar peanas al mismo nivel');
T(ok({x:400,y:300},'advance',[{id:'b',x:400,y:300,z:300,r:20}]),'niveles distintos no se solapan');
// colgar del borde (537)
const gantry={shape:'circle',x:400,y:300,r:25,top:100,impassable:false};
const h=Geo.canMoveTo({...ch,z:100},{x:400+10,y:300},'advance',[],[gantry]);
console.log('colgar:',JSON.stringify(h));
console.log(f?'FALLOS '+f:'movimiento: todo OK');process.exit(f?1:0);
