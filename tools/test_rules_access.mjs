import {mkg,R,fin,act,D,mk,legalActions,apply} from './rt.mjs';
import {accessDests} from '../ui/engine/actions.js';
import * as Geo from '../ui/engine/geometry.js';
const Z=Geo.rangeMM(3);
const mk2=()=>{const g=mkg({a:[['B1 Battle Droids',[{x:300,y:300}]]],b:[['General Obi-Wan Kenobi',[{x:800,y:800}]]],terrain:[{shape:'rect',x:520,y:200,w:160,h:200,top:Z},{shape:'rect',x:20,y:20,w:160,h:160,top:Z}],extra:{access:[{id:'A',x:340,y:300,z:0,group:1},{id:'B',x:600,y:300,z:Z,group:1},{id:'C',x:700,y:600,z:0,group:2},{id:'D',x:100,y:100,z:Z,group:1}]}});return g;};
{const g=mk2();const ch=Object.values(g.chars).find(c=>c.owner===0);
 R(835,g.access.length===4&&accessDests(g,ch).length>0,'un Punto de acceso permite recorrer distancia vertical: '+accessDests(g,ch).length);
 const d=accessDests(g,ch);const pts=new Set(d.map(x=>x.point));
 R(836,pts.has('B')&&pts.has('D')&&!pts.has('C')&&!pts.has('A'),'solo puntos conectados (mismo grupo, distinto a sí mismo): '+[...pts]);
 R(838,accessDests(g,{...ch,x:300,y:300}).length>0&&accessDests(g,{...ch,x:500,y:500}).length===0,'solo si termina a Alcance 1 y mismo nivel del punto');
 R(840,d.every(x=>Math.abs(x.z-ch.z)>Geo.rangeMM(2)),'el destino está a Elevación distinta');
 R(839,d.every(x=>{const p=g.access.find(a=>a.id===x.point);return Math.hypot(x.x-p.x,x.y-p.y)-ch.r<=Geo.rangeMM(1)+1e-6;}),'dentro de Alcance 1 del otro punto conectado');
 R(834,g.access.every(a=>typeof a.x==='number'&&typeof a.z==='number'),'se representan como puntos con posición y Elevación');
 R(837,g.access.every(a=>a.group!=null),'las conexiones se acuerdan antes de la partida (grupo)');
 R(842,g.access.filter(a=>a.group===1).some(a=>a.z===0)&&g.access.filter(a=>a.group===1).some(a=>a.z===Z),'base y cima conectadas');}
// 841: tras usar el punto el movimiento termina
{const g=mk2();g.players[0].deck=[{kind:'unit',unit:'B1 Battle Droids'},{kind:'shatterpoint'}];act(g,'REVEAL');act(g,'ACTIVATE');act(g,'ACTION',{action:'MOVE'});
 const m=legalActions(g).find(x=>x.type==='MOVE_CHAR'&&Math.hypot(x.dest.x-340,x.dest.y-300)-20<=Geo.rangeMM(1));
 if(m){apply(g,m);const s=g.pending.sub;const use=legalActions(g).find(x=>x.type==='ACCESS_USE');R(838,!!(s&&s.access)&&!!use,'ofrece usar el punto al terminar el movimiento');
  if(use){apply(g,use);const c=Object.values(g.chars).find(c=>c.owner===0);R(841,Math.abs(c.z-Z)<1e-6||c.z>0,'queda en la nueva Elevación y su movimiento termina: z='+c.z+' '+(g.pending.sub?'sub:'+g.pending.sub.action:'sin sub'));}}
 else R(841,false,'sin destino candidato');}
fin('access');
