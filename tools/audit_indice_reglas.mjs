// ORÁCULO DEL ÍNDICE FRASE A FRASE (auditoría 53). Comprueba sin intervención humana, contra el reglamento español (PDF), que:
//  1) toda frase del índice tiene estado (cubierta | no_normativa | hueco) y que cubierta ⇒ tiene anclas;
//  2) cada ancla citada existe y pasa: R:<id> (tests/test_rules_*.mjs → /tmp/ruleres), S:<etiqueta> (tools/test_sentences.mjs), O<nn>#<clave> (aserción nominal de un oráculo
//     de partidas en data/audit_selfplay_std.json: ok[clave]>0 y V vacío; sin número: ''=oraculo, L=oraculoLos, C=oraculoCtl, M=oraculoMov);
//  3) el reglamento no ha cambiado: se re-extrae el PDF y se compara huella por frase (frase nueva/distinta ⇒ error);
//  4) el propio índice detecta sus corrupciones (autoprueba con 8 corrupciones).
// Uso: node tools/audit_indice_reglas.mjs   (escribe audit/audit_indice_reglas.json; exit 1 si hay errores)
import fs from 'fs';
import {spawnSync} from 'child_process';
const W='/home/claude/work',IDX=W+'/audit/rules_index.json',PDF='/mnt/user-data/uploads/0a1f1221-Reglas_Shatterpoint-1.pdf';
const idx0=JSON.parse(fs.readFileSync(IDX));
const sh=(c,a,o)=>spawnSync(c,a,{cwd:W+'/tools',encoding:'utf8',maxBuffer:1<<26,...o});
// --- ejecutar las pruebas citadas (R: y S:)
fs.rmSync('/tmp/ruleres',{recursive:true,force:true});fs.rmSync('/tmp/sentres',{recursive:true,force:true});
const runs=[];
const tests=fs.readdirSync(W+'/tools').filter(f=>/^test_rules_.*\.mjs$|^test_sentences\.mjs$|^oracle55\.mjs$|^oracle65\.mjs$|^oracle71\.mjs$|^oracle72\.mjs$|^oracle73\.mjs$|^oracle74\.mjs$|^oracle75\.mjs$|^oracle76\.mjs$|^oracle77\.mjs$|^oracle78\.mjs$|^oracle79\.mjs$|^oracle80\.mjs$|^oracle81\.mjs$|^oracle82\.mjs$|^oracle83\.mjs$|^oracle84\.mjs$|^oracle85\.mjs$|^oracle86\.mjs$|^oracle87\.mjs$|^oracle88\.mjs$|^oracle89\.mjs$|^oracle90\.mjs$|^oracle91\.mjs$|^oracle92\.mjs$|^oracle93\.mjs$|^oracle94\.mjs$|^oracle95\.mjs$|^oracle96\.mjs$|^oracle97\.mjs$|^oracle98\.mjs$|^oracle99\.mjs$|^oracle100\.mjs$|^oracle101\.mjs$|^oracle102\.mjs$|^oracle103\.mjs$|^oracle104\.mjs$|^oracle105\.mjs$|^oracle106\.mjs$|^oracle107\.mjs$|^oracle108\.mjs$|^oracle109\.mjs$|^oracle110\.mjs$|^oracle111\.mjs$|^oracle112\.mjs$|^oracle113\.mjs$|^oracle114\.mjs$|^oracle115\.mjs$|^oracle116\.mjs$|^oracle117\.mjs$|^oracle118\.mjs$|^oracle119\.mjs$|^oracle120\.mjs$|^oracle121\.mjs$|^oracle122\.mjs$|^oracle123\.mjs$|^oracle124\.mjs$|^oracle125\.mjs$|^oracle126\.mjs$|^oracle127\.mjs$|^oracle128\.mjs$|^oracle129\.mjs$|^oracle130\.mjs$|^oracle131\.mjs$|^oracle132\.mjs$|^oracle133\.mjs$|^oracle134\.mjs$|^oracle135\.mjs$|^oracle136\.mjs$|^oracle137\.mjs$|^oracle138\.mjs$|^oracle139\.mjs$|^oracle140\.mjs$|^oracle141\.mjs$|^oracle142\.mjs$|^oracle143\.mjs$|^oracle144\.mjs$|^oracle145\.mjs$|^oracle146\.mjs$|^oracle147\.mjs$|^oracle148\.mjs$|^oracle149\.mjs$|^oracle150\.mjs$|^oracle151\.mjs$|^oracle152\.mjs$|^oracle153\.mjs$|^oracle154\.mjs$|^oracle155\.mjs$|^oracle156\.mjs$|^oracle157\.mjs$|^oracle158\.mjs$|^oracle159\.mjs$|^oracle160\.mjs$|^oracle161\.mjs$|^oracle162\.mjs$|^oracle163\.mjs$|^oracle164\.mjs$|^oracle165.mjs$|^oracle166.mjs$|^oracle167.mjs$|^oracle168.mjs$|^oracle169.mjs$|^oracle170.mjs$|^oracle171.mjs$|^oracle172.mjs$|^oracle173.mjs$|^oracle174.mjs$|^oracle175.mjs$|^oracle176.mjs$|^oracle177.mjs$|^oracle178.mjs$|^oracle179.mjs$|^oracle180.mjs$|^oracle56\.mjs$|^test_end_order\.mjs$|^test_ops_order\.mjs$|^test_squad_rules\.mjs$|^test_movement_rules\.mjs$/.test(f));
for(const t of tests){const r=sh('node',[t]);runs.push({t,status:r.status});}
const passR=new Set(),failR=new Set();
for(const f of fs.existsSync('/tmp/ruleres')?fs.readdirSync('/tmp/ruleres'):[]){const o=JSON.parse(fs.readFileSync('/tmp/ruleres/'+f));o.ok.forEach(i=>passR.add(String(i)));o.fail.forEach(i=>failR.add(String(i)));}
const sres=fs.existsSync('/tmp/sentres/sentences.json')?JSON.parse(fs.readFileSync('/tmp/sentres/sentences.json')):{ok:[],fail:[]};
const passS=new Set(sres.ok);
const passT=new Set();for(const t of runs)if(t.status===0)passT.add(t.t.replace(/\.mjs$/,''));
const OR=JSON.parse(fs.readFileSync(W+'/data/audit_selfplay_std.json'));
const MAP={'':'oraculo',L:'oraculoLos',C:'oraculoCtl',M:'oraculoMov'};
function anchorOk(a){let m;
 if((m=a.match(/^R:(\d+)$/)))return passR.has(m[1])&&!failR.has(m[1])?null:`R:${m[1]} no pasa o no existe`;
 if((m=a.match(/^T:(.+)$/)))return passT.has(m[1])?null:`T:${m[1]} no existe o sale con error`;
 if((m=a.match(/^S:(.+)$/)))return passS.has(m[1])?null:`S:${m[1]} no existe o no pasa`;
 if((m=a.match(/^O([LCM]?)(\d*)#(.+)$/))){const nom=m[2]?'oraculo'+m[2]:MAP[m[1]],o=OR[nom];if(!o)return `oráculo ${nom} no existe`;
  if(o.V&&o.V.length)return `${nom} tiene violaciones`;if(!(o.ok&&o.ok[m[3]]>0))return `${nom}#${m[3]} no existe o 0 aserciones`;return null;}
 return `ancla mal formada ${a}`;}
// --- núcleo de comprobación (se reutiliza en la autoprueba)
function check(idx,cur){const err=[];const seen=new Set();
 for(const e of idx){
  if(!['cubierta','no_normativa','hueco'].includes(e.st))err.push(`frase ${e.i}: estado inválido «${e.st}»`);
  if(seen.has(e.i))err.push(`frase ${e.i}: duplicada`);seen.add(e.i);
  if(e.st==='cubierta'){if(!e.a||!e.a.length)err.push(`frase ${e.i}: cubierta sin anclas`);else for(const a of e.a){const r=anchorOk(a);if(r)err.push(`frase ${e.i}: ${r}`);}}
  if(e.st==='no_normativa'&&!e.why)err.push(`frase ${e.i}: no_normativa sin motivo`);}
 const byI=new Map(idx.map(e=>[e.i,e]));
 for(const c of cur){const e=byI.get(c.i);if(!e)err.push(`frase ${c.i} del reglamento no está en el índice (sin clasificar)`);else if(e.h!==c.h)err.push(`frase ${c.i}: huella distinta (reglamento cambiado)`);}
 if(idx.length!==cur.length)err.push(`nº de frases: índice ${idx.length} vs reglamento ${cur.length}`);
 return err;}
// --- re-extracción del reglamento
let cur=[],extractErr=null;
if(fs.existsSync(PDF)){const r=sh('python3',['-W','ignore',W+'/audit/extract_rules.py','/tmp/re_sent.json'],{cwd:W+'/audit'});
 if(r.status===0)cur=JSON.parse(fs.readFileSync('/tmp/re_sent.json')).map(s=>({i:s.i,h:s.h}));else extractErr='fallo al re-extraer el PDF';}
else extractErr='PDF del reglamento no encontrado';
const errors=check(idx0,cur);if(extractErr)errors.push(extractErr);
for(const t of runs)if(t.status!==0)errors.push(`prueba ${t.t} sale con código ${t.status}`);
// --- autoprueba: 8 corrupciones, cada una debe producir ≥1 error
const clone=()=>JSON.parse(JSON.stringify(idx0));const firstCub=i=>i.findIndex(e=>e.st==='cubierta');
const CORR=[
 ['estado vacío',i=>{i[5].st='';}],
 ['frase borrada',i=>{i.splice(300,1);}],
 ['huella alterada',i=>{i[400].h='000000000000';}],
 ['ancla R inexistente',i=>{i[firstCub(i)].a.push('R:99999');}],
 ['ancla de oráculo inexistente',i=>{i[firstCub(i)].a.push('O11#no-existe-esta-clave');}],
 ['ancla S inexistente',i=>{i[firstCub(i)].a.push('S:NO.existe');}],
 ['cubierta sin anclas',i=>{i[firstCub(i)].a=[];}],
 ['estado desconocido',i=>{i[700].st='tal-vez';}]];
const base=cur.length?cur:idx0.map(x=>({i:x.i,h:x.h}));
const self=CORR.map(([n,f])=>{const c=clone();f(c);const e=check(c,base);return{corrupcion:n,detectada:e.length>0};});
for(const s of self)if(!s.detectada)errors.push('autoprueba: no detecta «'+s.corrupcion+'»');
// --- medidas
const cub=idx0.filter(e=>e.st==='cubierta'),cnt={};for(const e of cub)for(const a of new Set(e.a))cnt[a]=(cnt[a]||0)+1;
const broad=a=>cnt[a]>6;
const soloAmplias=cub.filter(e=>e.a.every(broad)).length,conEstrecha=cub.length-soloAmplias,conPropia=cub.filter(e=>e.own&&e.own.length).length;
const porEstado={};for(const e of idx0)porEstado[e.st]=(porEstado[e.st]||0)+1;
const noNorm={};for(const e of idx0)if(e.st==='no_normativa')noNorm[e.why]=(noNorm[e.why]||0)+1;
const huecos=idx0.filter(e=>e.st==='hueco').map(e=>({i:e.i,pg:e.pg,w:e.w,cl:e.cl,why:e.why}));
// --- Frases normativas SIN ancla propia: cada una DEBE estar declarada aquí con su categoría y motivo (si aparece una nueva o una declarada ya tiene ancla, error). Auditoría 151.
const SIN=[
 {r:[[274,274],[287,287],[302,302],[307,307],[309,311],[320,320],[430,431],[442,442],[531,531],[669,671],[685,686],[713,713],[726,726],[729,729],[737,738],[741,741],[750,751],[759,759],[781,781],[853,853],[930,930],[934,934],[982,982],[998,998],[1044,1044],[1199,1199],[1309,1309],[1327,1327],[1331,1331],[1373,1373],[1399,1399],[1557,1557]],cat:'descriptiva',motivo:'encabezado, definición o enumeración sin comportamiento medible de forma independiente (los comportamientos que anuncian están anclados en sus frases normativas)'},
 {r:[[408,409],[617,617],[626,626],[759,759]],cat:'no-reglas',motivo:'créditos, título de tabla o nombre de bando que la extracción del PDF cuenta como frase'},
 {r:[[796,796],[803,803],[805,805],[843,843],[1376,1376],[1381,1381],[1383,1383]],cat:'física/mesa',motivo:'colocación de terreno, orientación de cartas o pacto entre jugadores: no hay comportamiento del motor que medir (la línea de visión 1381-1383 se mide por muestreo en los oráculos de LOS, con límite declarado)'},
 {r:[[305,305],[808,810],[833,834],[864,864]],cat:'misión',motivo:'dependen de las reglas especiales de cada Set de Misión (cada set define su ficha de Objetivo prioritario y sus reglas): no hay comportamiento fijo común; los 5 sets se comprueban en estructura (oracle151)'},
 {r:[[687,687],[885,885],[887,888],[893,893],[895,896],[899,899],[901,902],[979,980],[987,988],[1268,1269],[1468,1469],[1482,1485],[1492,1493],[1498,1499],[1512,1513],[1521,1522],[1525,1528],[1533,1534]],cat:'sin datos',motivo:'efectos «que no son de ningún jugador» o dos efectos simultáneos de jugadores distintos o pares «puede/no puede» en conflicto: no existe ningún caso en los datos; la ausencia de efectos de turno y de quitar dados se vigila en oracle151 (guardas)'},
 {r:[[420,420],[679,679],[1021,1021]],cat:'duda/cubierta-amplia',motivo:'420: 18 reactivas con coste indicado «false» (resuelto en la auditoría 178: sin icono de Fuerza impreso = coste 0, «aunque sea cero»; fijado en oracle151); 679/1021: alcance medido desde el objeto que usa/es colocado: lo ejercitan todas las capacidades con alcance y oracle106 (excepción), sin prueba dedicada del caso por defecto'},
 {r:[[788,788],[847,847],[960,960],[1159,1159]],cat:'decisión del jugador/interfaz',motivo:'788 elección del Set de Misión (decisión de interfaz declarada), 847 enumeración de formas de recibir Predominio, 960 reglas que otorgan acciones (parcial en oracle139), 1159 orden libre de los efectos dentro de una opción del árbol (lo elige el jugador)'}];
const enSIN=i=>SIN.find(x=>x.r.some(([a,b])=>i>=a&&i<=b));
const sinAncla=cub.filter(e=>!(e.own&&e.own.length));
for(const e of sinAncla)if(!enSIN(e.i))errors.push('frase cubierta SIN ancla propia y SIN motivo declarado: '+e.i);
for(const x of SIN)for(const [a,b] of x.r)for(let i=a;i<=b;i++){const e=idx0.find(y=>y.i===i);if(e&&e.st==='cubierta'&&e.own&&e.own.length)errors.push('motivo obsoleto: la frase '+i+' ya tiene ancla propia ('+x.cat+')');}
const sinAnclaRep=SIN.map(x=>({categoria:x.cat,motivo:x.motivo,frases:sinAncla.filter(e=>enSIN(e.i)===x).map(e=>e.i)}));
const rep={fecha:new Date().toISOString(),frases:idx0.length,porEstado,noNormativaPorMotivo:noNorm,huecos,
 cubiertas:cub.length,conAnclaEstrecha:conEstrecha,soloAnclasAmplias:soloAmplias,conAserciónPuestaAEsaFrase:conPropia,
 anclasDistintas:Object.keys(cnt).length,anclasAmplias:Object.keys(cnt).filter(broad).length,
 pruebasEjecutadas:runs.length,autoprueba:self,errores:errors,
 dudas:[
  {frases:'DOC50 v1.3 p.39 (501st Clone Troopers)',tema:'501st Clone Troopers tiene en los datos dos Posturas llamadas «Advanced Combat Training»: la A coincide con la carta actualizada de DOC50 y la B es una versión anterior con otras tablas',decision:'se conservan las dos (la A es la actualizada y la que la IA prefiere según su aprendizaje); no hay imagen local de la carta de Postura para decidir si la B existe en la carta real',prueba:'T:oracle171',pregunta:'¿La carta real del 501st tiene una segunda Postura (con qué nombre y tablas) o la B es un duplicado antiguo que debe eliminarse?'},
  {frases:'KO Apéndice B p.9 (Última Oportunidad)',tema:'Primera derrota del Agresor en la 3ª Operación de Campaña: el libro manda jugar la Última Oportunidad «en lugar de pasar a la siguiente Operación» y ahí no hay siguiente',decision:'el motor concluye la Campaña (Desperate Victory) sin jugar la Última Oportunidad; razón: la Campaña concluye al completar las Operaciones elegidas y la Última Oportunidad no es una de ellas.',prueba:'T:oracle164',pregunta:'¿Se juega la Última Oportunidad tras perder la Operación 3 sin derrotas previas?'},
  {frases:'carta de Krennic (Peace and Security for the Galaxy)',tema:'«No puedes perder el control de ese objetivo hasta el próximo Turno»: duración del bloqueo',decision:'el motor lo mantiene durante el resto del Turno en que se toma (lockTurn===g.turn) y lo libera al empezar el siguiente Turno (el del rival); razón: cada jugador tiene un Turno por activación y «hasta el próximo Turno» es hasta que empiece el siguiente Turno de la partida.',prueba:'T:oracle157',pregunta:'¿«Hasta el próximo Turno» significa hasta el siguiente Turno de la partida (el del rival) o hasta el siguiente Turno del propio Krennic?'},
  {frases:'1336, 1339, 1246',tema:'Momento exacto en que se pierden Desarmado y Expuesto: «Tras determinar los resultados»',decision:'se retiran al terminar el paso 7 «Determinar los resultados» (antes de elegir opciones del árbol y de los efectos del paso 10): el texto repite el nombre del paso 7. Consecuencia: una opción que da Expuesto al defensor ya Expuesto lo vuelve a poner sin sufrir el 1 de daño por estado repetido (1330)',prueba:'T:oracle73',pregunta:'¿Se pierde Desarmado/Expuesto justo tras el paso 7 (como implementa el motor desde la auditoría 73) o al terminar todo el ataque?'},
  {frases:'1016, 1082 (y regla 512 del registro)',tema:'Empujar/atraer: ¿detiene el contacto con la peana de un personaje de nivel MÁS BAJO?',decision:'un personaje más bajo se sobrevuela en el camino (el texto de la p.24 dice «igual o superior»), pero el objeto no puede TERMINAR solapando su peana (p.28: «o si va a entrar en contacto o solaparse con la peana de otro personaje» y 1045): retrocede a la última posición sin solape. Razón: concilia las dos frases sin contradecir el test de la regla 512',prueba:'T:oracle79',pregunta:'Un personaje sobre una plataforma es empujado por encima del borde y pasaría por encima de otro personaje que está abajo: ¿se detiene en el borde o puede sobrevolarlo y caer más allá?'},
  {frases:'1121',tema:'Trepar estando trabado: el libro dice «unidad que está herida»',decision:'se aplica igual que en 1120 y 1122: trabado con un enemigo de una unidad NO herida no puede trepar (una unidad herida no traba, 1115/1120/1122); leer 1121 al pie de la letra contradiría esas dos frases y la definición de trabado (1119). Se supone una errata de la traducción.',prueba:'T:oracle87',pregunta:'¿En el libro original (inglés) la restricción de trepar es con un enemigo de una unidad NO herida? Hace falta confirmarlo con la edición en inglés o con Atomic Mass.'},
  {frases:'411',tema:'Icono de Táctica en «We Are The Storm» (General Veers) y «We Have Hope» (Hera)',decision:'los datos las marcan como capacidades Innatas (U) pero su texto empieza por «al principio de la activación de esta Unidad»; el motor las trata como tácticas (se resuelven al empezar la activación). Razón: el texto es el de una capacidad táctica (411); las otras 69 tácticas de los datos (tipo T) coinciden todas con ese patrón.',prueba:'T:oracle88',pregunta:'¿Las cartas físicas de Veers («We Are The Storm») y Hera («We Have Hope») llevan el icono de Táctica? Hace falta mirar las cartas de Perfil de unidad.'},
  {frases:'861',tema:'Despliegue sin hueco a Alcance 1 del personaje principal',decision:'si la zona está tan apretada que no cabe ningún personaje a Alcance 1 del principal, el motor coloca el personaje lo más cerca posible y lo anuncia (en las pruebas ocurrió en 50 de ~81000 posiciones ofrecidas). Razón: el libro no dice qué hacer cuando no hay hueco y no se puede dejar sin desplegar.',prueba:'T:oracle89',pregunta:'¿Qué hacer si no cabe ningún personaje dentro de Alcance 1 del principal (p. ej. peanas grandes en el borde)? ¿Alcance 1 estricto con otra colocación del principal, o lo más cerca posible?'},
  {frases:'286',tema:'Mapa de la primera confrontación cuando la carta tiene dos mapas',decision:'no hay «confrontación anterior perdida»; el motor hace que elija el Primer Jugador (anuncio «Seize the Initiative»), igual que en la regla de Prioridad de las misiones. Razón: es la única forma de cumplir 286 sin perdedor previo.',prueba:'T:oracle90',pregunta:'¿Quién elige el mapa de la primera Confrontación si su carta tiene dos mapas? ¿El Primer Jugador, como hace el motor?'},
  {frases:'417, 420',tema:'Capacidades activas/reactivas con coste en Fuerza 0 o sin coste en los datos',decision:'se conservan los datos de las cartas tal cual: 5 activas con coste 0, 53 reactivas con coste 0 y 18 reactivas sin coste indicado (p. ej. «Coordinated Fire», «Riposte»); el motor las trata como gratuitas. Razón: el texto del libro dice que SIEMPRE tienen un coste en Fuerza, que puede ser 0 en algunas cartas, pero los datos no permiten distinguir entre un coste 0 real y un coste no leído.',prueba:'T:oracle84',pregunta:'¿Estas capacidades tienen de verdad coste 0 en la carta física o falta el coste? Hace falta mirar las cartas de Perfil de unidad.'},
  {frases:'1017-1018',tema:'Empujar/atraer desde una parte de terreno: sólo se detiene si va a TERMINAR solapando parcialmente; si termina totalmente fuera de la parte (en el suelo) se acepta',decision:'lectura literal: «va a terminar ese movimiento solapándose parcialmente»; el objeto que sale entero de la plataforma queda en el nivel inferior sin más regla',prueba:'T:oracle79',pregunta:'¿Puede un personaje empujado que sale entero de una plataforma bajar al suelo, o debe detenerse siempre en el borde?'},
  {frases:'1016, 1082',tema:'Empujar/atraer contra partes de terreno TRANSITABLES del mismo nivel (que no son sobre las que está)',decision:'sólo detienen las infranqueables/obstruidas o más altas que Alcance 2; una parte transitable del mismo nivel no detiene (el motor no distingue elementos de terreno, sólo partes)',prueba:'T:oracle79',pregunta:'¿Detiene el empujón una parte transitable de otro elemento de terreno situada al mismo nivel que el objeto?'},
  {frases:'1349-1356',tema:'Mismo nivel de altura cuando la distancia vertical es EXACTAMENTE Alcance 2',decision:'el motor lo trata como mismo nivel (≤ G2). Razón (filosofía de diseño): tres frases dicen «distinto si es MAYOR/SUPERIOR a G2» (1349, 1351, 1356) y solo una «mismo si es MENOR» (1355); la plantilla G2 apoyada en la superficie «alcanza» una parte de altura exactamente G2, que por tanto no es mayor. Ni el reglamento ni las FAQ consultadas cubren el caso exacto',prueba:'S:NIV.igual-g2-duda',pregunta:'En una mesa real, ¿se considera mismo nivel cuando la altura coincide justo con la plantilla de Alcance 2?'},
  {frases:'734-737, 1051-1064',tema:'Longitud de las plantillas de movimiento (avance/carrera): el libro no da medidas',decision:'avance 150 mm y carrera 84,1 mm (medidas de las herramientas físicas oficiales/mod; no son texto del reglamento, por lo que ninguna frase puede verificarlas)',prueba:'S:MOV.avance-plantilla',pregunta:'¿Coinciden estas longitudes con tus plantillas físicas (avance y carrera)?'},
  {frases:'1380-1383, 1362-1372',tema:'«Cualquier parte de la peana» para la línea de visión: se muestrea el perímetro (72 puntos) en vez de resolverlo de forma exacta',decision:'muestreo de 11 puntos, luego 72 y por último 360 puntos por peana (oráculo 56: 0 violaciones en ~7000 escenas frente a una malla de 360 puntos con holgura 0,05 mm); sigue siendo muestreo, no resolución geométrica exacta',prueba:'O40#l-los-motor-vs-oraculo',pregunta:'¿Hay algún caso real de LOS rozando una esquina que el motor resuelva distinto de la mesa?'}],
 sinAnclaPropia:sinAnclaRep,
 limites:[
  'FRASES SIN ANCLA PROPIA ('+sinAncla.length+' de '+cub.length+' cubiertas): TODAS están declaradas en sinAnclaPropia con categoría y motivo; el oráculo falla si aparece una sin declarar o si una declarada ya tiene ancla.',
  'La cobertura de la mayoría de frases se ancla por CLÚSTER/tema (sección del reglamento), no una aserción por frase: '+soloAmplias+' de '+cub.length+' frases cubiertas dependen solo de anclas citadas por más de 6 frases; '+conEstrecha+' tienen algún ancla estrecha y solo '+conPropia+' tienen una aserción puesta a mano a esa frase (tools/test_sentences.mjs). Esto NO demuestra una aserción por frase.',
  'La asignación frase→clúster procede de rangos de índice puestos a mano (audit/clusters.py) tras leer todo el reglamento; un error de rango asignaría anclas del tema equivocado y este oráculo no lo detecta.',
  'Las anclas O<nn># leen el último audit_selfplay_std.json; el oráculo del índice no relanza las partidas IA vs IA (se ejecutan en cada auditoría).',
  'Las '+(porEstado.no_normativa||0)+' frases no_normativa se clasifican por heurística (págs. 1-5, pies, arte, ejemplos con personajes concretos, narrativa, fragmentos <18 caracteres y la hoja de referencia p.40 que repite otras secciones); una frase normativa mal marcada como ejemplo quedaría sin vigilar.',
  'ORDEN-EFECTOS: huecos declarados 1394 (reactivas simultáneas: el activo primero) y 1396 (efectos de ningún jugador, orden elegido por el activo): sin prueba. Vigiladas: 1395 (S:ORD.activo-primero, solo en la cola de fin de activación), 1397 (S:ORD.atacante-primero y T:oracle55: 20 de 30 parejas atacante×defensor con reactivas de los datos; las 10 restantes, todas con Grievous, no llegan a ofrecer ambas reactivas por sus condiciones) y 1398 (orden propio).',
  'La extracción del PDF puede partir o unir frases de otro modo si cambia la versión de PyMuPDF; el oráculo lo marcaría como reglamento cambiado (error), no como fallo del motor.',
  'No se han suministrado registros de partidas reales (mesa o Tabletop Simulator): no se ha comparado el motor con partidas reales.']};
fs.writeFileSync(W+'/audit/audit_indice_reglas.json',JSON.stringify(rep,null,1));
console.log(JSON.stringify({frases:rep.frases,porEstado,cubiertas:rep.cubiertas,conAnclaEstrecha:conEstrecha,soloAmplias,aserciónPorFrase:conPropia,huecos:huecos.length,autoprueba:self.filter(s=>s.detectada).length+'/8',errores:errors.length},null,1));
errors.slice(0,40).forEach(e=>console.log('ERR',e));process.exit(errors.length?1:0);
