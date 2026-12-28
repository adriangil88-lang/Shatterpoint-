// Aserciones por frase (auditoría frase a frase del reglamento en español, PDF de 40 págs.). Cada A(etiqueta,cond,msg) documenta entre paréntesis los índices de frase
// de audit/rules_sentences_full.json que vigila. Escribe /tmp/sentres/sentences.json {ok:[etiquetas],fail:[...]}; el oráculo del índice (audit_indice_reglas.mjs) cita estas etiquetas.
import fs from 'fs';
import {mkg,act,legalActions,apply} from './rt.mjs';
import {startEndEffects,endOrderOpts} from '../ui/engine/endfx.js';
import {CFG,rangeMM,gap,rangeBand,inRange,sameLevel,hasLOS,inField,engagedWith,coverFromTerrain,canMoveTo} from '../ui/engine/geometry.js';
const ok=new Set(),bad=new Set();
export const A=(t,c,m)=>{if(c)ok.add(t);else{bad.add(t);console.log('FALLO',t,m||'');}};
const ch=(x,y,z=0,r=20)=>({id:x+'_'+y+'_'+z,x,y,z,r});
// MEDICIÓN (726-746)
A('MED.vertical-ignorada',gap(ch(100,100,0),ch(200,100,500))===gap(ch(100,100,0),ch(200,100,0)),'727: la distancia vertical no cuenta al medir (726-728)');
A('MED.desde-peana',Math.abs(gap(ch(100,100),ch(200,100))-(100-40))<1e-9,'740: se mide desde la peana (borde a borde)');
A('MED.alcance1-grosor',Math.abs(rangeMM(1)-25.4)<1e-9,'733: alcance 1 = grosor de plantilla (1")');
A('MED.alcances-2-5',[2,3,4,5].every((n,i)=>Math.abs(rangeMM(n)-[76.2,152.4,203.2,254][i])<1e-9),'732: 4 plantillas de alcance 2..5 (3",6",8",10")');
A('MED.contacto-cuenta',inRange(ch(0,0),ch(40+rangeMM(2),0),2)&&!inRange(ch(0,0),ch(40+rangeMM(2)+1,0),2),'739/742/746: contacto con la plantilla = dentro del alcance');
A('MED.dentro-de-si-mismo',inRange(ch(10,10),ch(10,10),1),'743: un objeto está dentro de alcance de sí mismo');
A('MED.banda-minima',rangeBand(ch(0,0),ch(40+30,0))===2&&rangeBand(ch(0,0),ch(40+rangeMM(5)+5,0))===null,'731: alcance mínimo que cubre la distancia; >5 → ninguno');
// CAMPO (799)
A('CAMPO.90cm',CFG.field===900&&inField(ch(20,20))&&!inField(ch(10,20)),'799: campo de 90x90 cm; la peana debe quedar dentro');
// NIVELES DE ALTURA (1349-1356, 1367-1368)
A('NIV.menor-g2-mismo',sameLevel(ch(0,0,0),ch(0,0,rangeMM(2)-1)),'1355: distancia vertical menor de G2 = mismo nivel');
A('NIV.mayor-g2-distinto',!sameLevel(ch(0,0,0),ch(0,0,rangeMM(2)+1)),'1356/1351: mayor de G2 = nivel distinto');
A('NIV.igual-g2-duda',sameLevel(ch(0,0,0),ch(0,0,rangeMM(2))),'DUDA 1355/1356: exactamente G2 no lo cubre el libro; el motor lo trata como mismo nivel (≤ G2)');
// TERRENO: despejado/obstruido (1361-1364, 1372)
{const muro={shape:'rect',x:150,y:50,w:20,h:100,top:rangeMM(2)*3,obstructed:true,impassable:true},desp={...muro,obstructed:false,impassable:false};
 A('TERR.obstruida-bloquea-LOS',!hasLOS(ch(100,100,0),ch(220,100,0),[muro]),'1364: parte obstruida no permite trazar LOS');
 A('TERR.despejada-no-bloquea',hasLOS(ch(100,100,0),ch(220,100,0),[desp]),'1362/1372: parte despejada no bloquea LOS');
 A('TERR.libre-ve',hasLOS(ch(100,100,0),ch(220,100,0),[]),'LOS sin terreno');
 A('TERR.nivel-propio-ve',hasLOS(ch(100,100,rangeMM(2)*3),ch(220,100,0),[muro]),'LOS desde mayor nivel que el obstáculo');}
// LOS «desde cualquier parte de la peana» (1380): escena hallada por el oráculo 56 donde la única línea libre toca un punto de b entre dos muestras de 5°
A('LOS.roza-esquina',hasLOS({"x": 608.8377491571009, "y": 196.05650710873306, "z": 0, "r": 20},{"x": 781.2402425156562, "y": 194.46460484275633, "z": 0, "r": 20},[{"shape": "rect", "x": 641.7598042544782, "y": 136.41602122124957, "w": 54.22643506899476, "h": 45.1613752450794, "top": 228.60000000000002, "obstructed": true, "impassable": true}, {"shape": "rect", "x": 548.4954756387775, "y": 133.7860626645934, "w": 128.3897138480097, "h": 36.77101509645581, "top": 228.60000000000002, "obstructed": true, "impassable": true}, {"shape": "rect", "x": 658.9346702194746, "y": 181.79101061611556, "w": 70.17130393534899, "h": 38.0111435148865, "top": 228.60000000000002, "obstructed": true, "impassable": true}]),'1380: existe una línea recta ininterrumpida entre partes de las peanas; el motor no la veía (muestreo de 72 puntos)');
// TRABADO (1119): alcance 2, mismo nivel, LOS
A('TRAB.alcance2-nivel-los',engagedWith(ch(0,0),ch(40+rangeMM(2),0),[])&&!engagedWith(ch(0,0),ch(40+rangeMM(2)+2,0),[])&&!engagedWith(ch(0,0,0),ch(60,0,rangeMM(2)+5),[]),'1119: trabado = enemigo a alcance 2 y mismo nivel con LOS');
{const muro={shape:'rect',x:150,y:0,w:20,h:300,top:rangeMM(2)*3,obstructed:true,impassable:true};A('TRAB.sin-los-no-trabado',!engagedWith(ch(100,100),ch(200,100),[muro])&&engagedWith(ch(100,100),ch(200,100),[]),'1119: sin línea de visión no hay trabado');}
// MOVIMIENTO sobre peanas (1044-1050, 1036-1037)
A('MOV.no-solapa-peana',!canMoveTo(ch(100,100),{x:150,y:100},'advance',[ch(100,100),ch(150,100)],[]).ok&&canMoveTo(ch(100,100),{x:190,y:100},'advance',[ch(100,100),ch(150,100)],[]).ok,'1045-1047: no terminar solapando otra peana al mismo nivel');
A('MOV.dentro-campo',!canMoveTo(ch(30,100),{x:5,y:100},'advance',[ch(30,100)],[]).ok,'1040-1041: no terminar fuera del campo');
A('MOV.avance-plantilla',canMoveTo(ch(300,300),{x:300+150+40,y:300},'advance',[],[]).ok&&!canMoveTo(ch(300,300),{x:300+150+41,y:300},'advance',[],[]).ok,'1051-1057: avance limitado por la plantilla (+ radios)');
A('MOV.carrera-plantilla',canMoveTo(ch(300,300),{x:300+84.1+40,y:300},'run',[],[]).ok&&!canMoveTo(ch(300,300),{x:300+84.1+41,y:300},'run',[],[]).ok,'1058-1064: carrera limitada por la plantilla');
{const alto={shape:'rect',x:400,y:250,w:100,h:100,top:rangeMM(2)*2,obstructed:false,impassable:false};
 A('MOV.avance-no-termina-mas-alto',!canMoveTo(ch(380,300),{x:420,y:300},'advance',[],[alto]).ok&&canMoveTo(ch(380,300),{x:420,y:300},'climb',[],[alto]).ok,'1000-1006: avanzar/correr no puede acabar a mayor elevación; trepar sí');}
// ORDEN DE EFECTOS (1394-1398): al final de la activación, el jugador activo resuelve sus efectos primero y después los del rival (reactiva de Boba Fett); el orden entre los propios lo elige él
{const g=mkg({a:[['Ewok Hunters',[{x:300,y:300}],{role:'Primary'}]],b:[['Boba Fett, On Contract',[{x:700,y:700}]]],force:6,seed:3});
 const u=Object.values(g.players[0].units)[0];const fok=startEndEffects(g,0,u);const q=fok?g.pending.queue:[];
 A('ORD.activo-primero',fok&&q.length===2&&q[0].stage==='fd'&&q[1].stage==='enemy_use'&&g.pending.player===0,'1395-1396: efectos del jugador activo antes que los del rival: '+JSON.stringify(q));
 const ab=u.abilityImpl.find(a=>a.impl&&a.impl.end_cover);
 g.pending.queue=[{id:ab.id,stage:'fd'},{id:ab.id,stage:'fd'},q[1]];
 A('ORD.rival-no-elige-mi-orden',!endOrderOpts(g,g.pending).some(o=>o.idx===2),'1398: solo se ofrece reordenar los efectos PROPIOS');}
// 1397: si un jugador ataca, el ATACANTE resuelve sus efectos (reactiva after_own_attack de Grievous) antes que el DEFENSOR (after_attack_resolved de Ahsoka Fulcrum)
{let n=0,okO=true;
 for(let seed=1;seed<=40;seed++){const g=mkg({seed,a:[['General Grievous',[{x:300,y:300}]]],b:[['Ahsoka Tano, Fulcrum',[{x:330,y:300}]]],force:8});
  g.players[0].deck=[{kind:'unit',unit:'General Grievous'},{kind:'shatterpoint'}];
  act(g,'REVEAL');act(g,'ACTIVATE');let w=0;while(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT')&&w++<6){const l=legalActions(g);apply(g,l.find(x=>x.type==='TACTIC')||l[0]);}
  act(g,'ACTION',{action:'COMBAT'});act(g,'ATTACK',{kind:'melee'});let k=0;const seq=[];
  while(g.pending&&k++<80&&!(g.pending.type==='ACTIVATION'&&!g.pending.sub)){const la=legalActions(g);if(!la.length)break;
   for(const x of la)if(x.type==='REACT_USE'&&(x.id===399||x.id===220))seq.push(x.id);
   apply(g,la.find(x=>x.type==='TREE_PICK'&&x.id!=='stop')||la.find(x=>x.type==='REACT_SKIP')||la[0]);}
  const u=[...new Set(seq)];if(u.includes(399)&&u.includes(220)){n++;if(u.indexOf(399)>u.indexOf(220))okO=false;}}
 A('ORD.atacante-primero',n>=10&&okO,'1397: atacante antes que defensor ('+n+' casos)');}
fs.mkdirSync('/tmp/sentres',{recursive:true});fs.writeFileSync('/tmp/sentres/sentences.json',JSON.stringify({ok:[...ok].filter(t=>!bad.has(t)),fail:[...bad]}));
console.log('sentences:',ok.size,'ok',bad.size,'fail');process.exit(bad.size?1:0);
