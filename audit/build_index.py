import json,re
from clusters import RANGES,EJEMPLOS,NARRATIVA
S=json.load(open('rules_sentences_full.json'))
cl={}
for a,b,c in RANGES:
    for i in range(a,b+1): cl[i]=c
inr=lambda i,L:any(a<=i<=b for a,b in L)
O=lambda n,*k:[f'O{n}#{x}' for x in k]
Rr=lambda *k:[f'R:{x}' for x in k]
Ss=lambda *k:[f'S:{x}' for x in k]
CA={
'MISION-SET':O(21,'mision-fases','mision-ids','mision-tamano'),
'VICTORIA':O(20,'victoria-cuenta','victoria-partida','victoria-uno'),
'MISION-PRIORITARIO':O(21,'prioridad-tirada','prioridad-fase1','prioridad-dos','prioridad-ficha','prioridad-una-sp'),
'CARTAS-MISION':O(21,'mision-cartas-fase','mision-iconos','reveal-carta','reveal-opciones','mision-simetria'),
'OBJ-FICHAS':O(21,'reveal-ficha','reveal-control','ploy-obj-control')+Rr(346),
'MEDIDOR-DEF':O(20,'medidor-casillas','medidor-ficha-rango','medidor-contiguo'),
'DEF-UNIDADES':O(9,'esc-composicion','esc-3-unidades','esc-unico','esc-era','esc-puntos','esc-6-unidades')+Rr(309),
'PERFIL-DATOS':O(11,'datos-aguante','datos-resistencia','datos-tabla-rangos')+O(13,'datos-aguante-entero'),
'ORDEN-MAZO':O(10,'cartas-conserva','revelar-top','revelar-pdf')+Rr(113,397),
'CAPACIDADES':Rr(118,119,120,124,126,127,135)+O(13,'datos-tipo-capacidad','datos-innata-sin-coste')+O(15,'datos-activas-reactivas','tactica-tipo'),
'FUERZA-COSTE':O(13,'coste-capacidad','coste-variable-extra','fuerza-rango')+O(15,'uso-limite-turno','reactiva-una-por-evento'),
'POSTURA':O(22,'postura-inicial-opciones','postura-flip-una-vez','postura-flip-oferta')+O(25,'flip-una-vez','flip-cara','flip-no-accion-ni-fuerza'),
'POSTURA-DATOS':O(22,'postura-datos-motor','postura-estatico-caras','postura-estatico-alcance','postura-estatico-arbol','postura-estatico-puntuacion'),
'PERICIA-TABLAS':O(16,'tabla-exitos','tabla-criticos','tabla-impactos','tabla-bloqueos','tabla-cambios-anunciados','tabla-efectos-presentes','datos-tabla-orden'),
'EFECTOS-GENERAL':Rr(233,236,237,244,245,246,248,250)+O(24,'efecto-estado-falta','efecto-desplaza-falta','efecto-personal-orden','efecto-estado-duplicado'),
'FUERZA-RESERVA':Rr(260,261,263,265,266)+O(13,'fuerza-reserva-constante','fuerza-libro-cuentas'),
'MEDICION':Ss('MED.vertical-ignorada','MED.desde-peana','MED.alcance1-grosor','MED.alcances-2-5','MED.contacto-cuenta','MED.dentro-de-si-mismo','MED.banda-minima')+Rr(283,285)+O(12,'datos-cinco-alcances'),
'EQUIPO-ESCUADRAS':O(9,'esc-composicion','esc-era','esc-puntos','esc-unico','esc-3-unidades'),
'INICIAL':Rr(312,313,314,315,316)+O(9,'primer-tirada','ini-fuerza','ini-lucha-0','ini-momentum','ini-reclamadas'),
'MISION-PREP':O(21,'mision-fases','mision-cartas-fase','mision-ids','reveal-carta'),
'CAMPO-TERRENO':Ss('CAMPO.90cm')+O(17,'escenario-campo','escenario-solape-peanas','escenario-sobre-infranqueable','campo'),
'OBJ-CONTROL':['OC#control-objetivo']+Rr(767)+O(21,'ploy-obj-control'),
'MEDIDOR':Rr(358,366,376,378,381)+O(20,'medidor-movimiento','medidor-duplicado','victoria-reinicio','medidor-escenario-reset'),
'PREDOMINIO':O(20,'predominio-cuenta','medidor-ficha-sobre-predominio','medidor-escenario-predominio')+Rr(414),
'PREPARACION-PARTIDA':O(9,'despl-elige-set','despl-elige-lado','despl-alterna','despl-primaria-primero','despl-primaria-borde','despl-resto-g1','despl-dentro','postura-tras-despliegue','despl-4-escuadras'),
'TURNO':O(10,'turno-alterna','activar-descarte','revelar-top')+O(9,'turno1-numero','turno1-primer-jugador','turno1-sin-marcador')+Rr(414,420,425,426),
'ORDEN-RESERVA':O(10,'reserva-condiciones','reserva-guarda','reserva-coste','reserva-una-por-turno','reserva-revela-siguiente','reserva-tomar-ok')+Rr(428,429,430,439,443,444,449),
'ORDEN-RENOVAR':O(10,'refresco-fuerza','refresco-mazo')+Rr(437,441,465,476,477),
'ACCIONES':O(13,'acciones-max','accion-repetida','accion-habilidad-ledger','habilidad-accion-una','concentracion-dado','concentracion-fichas','concentracion-no-persiste')+Rr(459,461,469),
'ACTIVACION':O(10,'activ-herida','activ-acciones')+Rr(769,774,901,903,904,928)+O(11,'herida-termina-activacion'),
'MULTI-PERSONAJE':Rr(490,491,493,1004,1002),
'MOV-TIPOS':Rr(500,501,502,503,505,507)+['OL#trabado-avanza-502','OL#no-trepar-trabado-505']+['OM#mov-elevacion','OM#mov-campo']+Ss('MOV.avance-no-termina-mas-alto'),
'MOV-EMPUJAR':Rr(512,513,578,579,583,584)+O(12,'empuja-longitud','empuja-direccion','empuja-atraviesa','empuja-parada-injustificada'),
'MOV-GENERAL':Rr(527,539)+Ss('MOV.dentro-campo')+O(12,'empuja-escenario-vivo'),
'SOLAPAMIENTO':Rr(525,526,530,532)+O(17,'escenario-solape-peanas','escenario-peana-rechazado','escenario-peana-otra-elevacion')+Ss('MOV.no-solapa-peana'),
'MOV-PLANTILLAS':Rr(547,550,555,558,564,571)+['OM#mov-distancia']+Ss('MOV.avance-plantilla','MOV.carrera-plantilla'),
'MOV-COLOCAR':Rr(599,600,601),
'ATAQUE-GENERAL':Rr(603,606,607,618),
'ATAQUE-TIPOS-TRABAR':Rr(609,610,612,613,614,615,616,617,619,622,623,624)+['OL#ranged-LOS-624','OL#ranged-alcance-624','OL#ranged-libre-610','OL#melee-enzarzado-612','OL#trabado-motor-vs-oraculo']+Ss('TRAB.alcance2-nivel-los','TRAB.sin-los-no-trabado'),
'DADOS':O(11,'dados-caras','dados-distribucion')+O(18,'dados-ataque-exacto','dados-ataque-minimo')+O(37,'d-exacto'),
'PUNTUACIONES':O(16,'exitos-suma','bloqueos-cuenta','criticos-cuenta','impactos-restantes')+Rr(709,710,711,712),
'ARBOL':Rr(652,656,657,659,660)+O(19,'arbol-inicio','arbol-izquierda','arbol-camino','arbol-repite','arbol-dano-exacto'),
'ICONOS-EFECTOS':Rr(670,671,672,673,674)+O(24,'efecto-desplaza-falta','efecto-desplaza-sobra','efecto-estado-falta','efecto-personal-falta','estatico-dirigidos-exactos'),
'ATAQUE-SECUENCIA':Rr(684,685,689,690,691,694,695,697,698,701,709,710,711,712,713)+['O#paso7-exitos','O#paso7-bloqueos'],
'DANO-HERIDA':Rr(678,679,680,681,683)+O(11,'dano-aplicado-ok','dano-reserva-cota','herida-umbral','herida-momentum','herida-sin-dano'),
'LESION':Rr(774)+O(11,'herida-aguante')+O(10,'activ-herida'),
'DERROTA':Rr(420,777,778,779,780)+O(11,'derrota-personajes','derrota-carta-mazo','derrota-lesiones','derrota-carta'),
'ESTADOS':Rr(785,787,788,793,794,795,796,797,798,799,801,802)+O(14,'cond-claves','extenuado-escenario-3','extenuado-pago-quita','inmov-intento-consume')+O(11,'desarmado-sin-pericia','expuesto-sin-pericia'),
'TERRENO-NIVELES':Ss('NIV.menor-g2-mismo','NIV.mayor-g2-distinto')+O(40,'s-nivel')+O(42,'m-elevacion'),
'TERRENO-CUALIDADES':Ss('TERR.obstruida-bloquea-LOS','TERR.despejada-no-bloquea','TERR.nivel-propio-ve')+O(17,'sobre-infranqueable','escenario-muro-rechazado')+O(23,'oraculo-muro-bloquea','oraculo-despejado'),
'PUNTOS-ACCESO':Rr(834,835,836,838,839,840,841)+O(14,'ingress-escenario-elevacion','ingress-escenario-destino','ingress-escenario-lejos','ingress-escenario-justo'),
'LOS':Ss('TERR.libre-ve','TERR.obstruida-bloquea-LOS')+O(40,'l-los-motor-vs-oraculo','l-los-centro','l-los-simetrico-nivel')+['OL#los-motor-vs-oraculo'],
'COBERTURA':Rr(904)+O(12,'cobertura-fichas','resguardo-no-negativo','resguardo-sube-anunciado','resguardo-enzarzada','resguardo-activacion')+O(40,'l-cobertura-terreno')+O(41,'c-exacto-dados','c-melee-sin-cover'),
'PALABRAS-CLAVE':Rr(941,942,944,947)+O(18,'datos-seis-claves','datos-clave-texto','inmunidad-condicion','tenaz-sin-clave')+O(43,'t-tenaz-total')+O(44,'i-estado-inmune'),
}
# clústeres no cubiertos por prueba propia: se declaran HUECO (no se disfrazan)
HUECO_CL={'ORDEN-EFECTOS':'efectos que no son de ningún jugador (1396): el motor no tiene efectos de escenario/misión simultáneos que ordenar fuera de lo ya vigilado; sin prueba propia. Vigiladas 1394 (oracle65: reactivas simultáneas, activo primero), 1395, 1397 y 1398'}
# clústeres que repiten reglas ya vigiladas en otras secciones
RESUMEN={'REFERENCIA-P40':'hoja de referencia: repite secciones ya vigiladas (pasos del ataque 684-713 y turno); no añade regla nueva'}
NOTNORM_CL={'ART','MOV-EJEMPLOS','EJEMPLO-ATAQUE'}
# anclas PROPIAS por rango de frases (sección 'S:'): frases que una aserción concreta vigila
OWN=[(1556,1556,['T:oracle153']),(1549,1549,['T:oracle145']),(1114,1114,['T:oracle146','T:oracle144']),(1118,1118,['T:oracle146','T:oracle144']),(1149,1149,['T:oracle146']),(736,736,['T:oracle145']),(1043,1043,['T:oracle79','T:oracle106']),(1232,1233,['T:oracle152']),(1235,1235,['T:oracle152']),(1237,1239,['T:oracle152']),(1241,1242,['T:oracle152']),(1431,1443,['T:oracle152']),(1408,1408,['T:oracle128']),(1409,1410,['T:oracle149']),(1412,1413,['T:oracle129']),(1420,1420,['T:oracle129']),(1427,1428,['T:oracle129']),(1416,1416,['T:oracle130']),(1423,1423,['T:oracle131']),(1418,1419,['T:oracle151']),(1425,1426,['T:oracle151']),(1458,1458,['T:oracle133']),(1459,1462,['T:oracle143']),(1463,1464,['T:oracle148']),(1465,1466,['T:oracle133']),(1495,1496,['T:oracle151']),(1530,1531,['T:oracle151']),(1489,1490,['T:oracle147']),(1517,1518,['T:oracle147']),(1509,1510,['T:oracle127']),(267,269,['T:oracle151']),(272,272,['T:oracle151']),(424,424,['T:oracle151']),(429,429,['T:oracle151']),(870,874,['T:oracle151']),(904,908,['T:oracle151']),(1218,1219,['T:oracle151']),(1225,1226,['T:oracle151']),(677,678,['T:oracle150']),(1209,1210,['T:oracle149']),(1264,1265,['T:oracle148']),(892,892,['T:oracle147']),(533,533,['T:oracle146']),(601,601,['T:oracle146']),(1042,1042,['T:oracle145']),(1102,1104,['T:oracle144']),(1260,1263,['T:oracle143']),(715,715,['T:oracle142']),(303,304,['T:oracle142']),(440,440,['T:oracle141']),(433,433,['T:oracle140']),(952,952,['T:oracle139']),(1390,1390,['T:oracle138']),(787,787,['T:oracle137']),(438,438,['T:oracle136']),(928,929,['T:oracle135']),(1105,1108,['T:oracle134']),(1259,1259,['T:oracle133']),(1266,1267,['T:oracle133']),(1236,1236,['T:oracle132']),(1223,1223,['T:oracle131']),(1243,1244,['T:oracle131']),(1216,1216,['T:oracle130']),(1212,1213,['T:oracle129']),(1220,1220,['T:oracle129']),(1228,1229,['T:oracle129']),(1201,1201,['T:oracle128']),(1203,1203,['T:oracle128']),(1205,1206,['T:oracle128']),(1208,1208,['T:oracle128']),(1401,1401,['T:oracle128']),(1403,1403,['T:oracle128']),(1405,1406,['T:oracle128']),(866,868,['T:oracle127']),(882,882,['T:oracle127']),(884,884,['T:oracle127']),(890,890,['T:oracle127']),(898,898,['T:oracle127']),(1471,1471,['T:oracle127']),(1487,1487,['T:oracle127']),(1507,1507,['T:oracle127']),(1515,1515,['T:oracle127']),(1524,1524,['T:oracle127']),(1139,1140,['T:oracle126']),(1145,1146,['T:oracle126']),(1315,1315,['T:oracle125']),(1317,1318,['T:oracle125']),(419,419,['T:oracle124']),(421,421,['T:oracle124']),(754,754,['T:oracle123']),(756,756,['T:oracle123']),(760,760,['T:oracle123']),(766,766,['T:oracle123']),(768,768,['T:oracle123']),(789,795,['T:oracle122']),(804,804,['T:oracle121']),(1161,1161,['T:oracle120']),(1164,1165,['T:oracle120']),(275,277,['T:oracle119']),(598,600,['T:oracle118']),(602,602,['T:oracle118']),(605,605,['T:oracle118']),(608,608,['T:oracle118']),(614,614,['T:oracle118']),(632,633,['T:oracle118']),(1150,1152,['T:oracle117']),(855,855,['T:oracle88']),(857,858,['T:oracle114']),(1547,1547,['T:oracle116']),(1551,1552,['T:oracle116']),(1554,1554,['T:oracle116']),(1558,1558,['T:oracle116']),(434,434,['T:oracle115']),(716,717,['T:oracle115']),(722,723,['T:oracle115']),(308,308,['T:oracle114']),(830,831,['T:oracle114']),(837,838,['T:oracle114']),(839,841,['T:oracle90']),(984,986,['T:oracle113']),(734,735,['T:oracle112']),(1374,1375,['T:oracle111']),(1377,1378,['T:oracle111']),(976,977,['T:oracle110']),(1087,1091,['T:oracle109']),(1020,1020,['T:oracle106']),(1022,1023,['T:oracle106']),(1346,1347,['T:oracle108']),(1353,1353,['T:oracle108']),(1357,1357,['T:oracle108']),(1361,1372,['T:oracle107']),(1096,1100,['T:oracle106']),(989,993,['T:oracle105']),(782,786,['T:oracle104']),(1316,1316,['T:oracle104']),(273,273,['T:oracle103']),(825,825,['T:oracle103']),(827,827,['T:oracle103']),(846,846,['T:oracle103']),(848,852,['T:oracle103']),(854,854,['T:oracle103']),(1310,1314,['T:oracle102']),(1322,1326,['T:oracle102']),(1154,1158,['T:oracle101']),(1160,1160,['T:oracle101']),(1162,1163,['T:oracle101']),(451,453,['T:oracle100']),(530,530,['T:oracle100']),(532,532,['T:oracle100']),(534,536,['T:oracle100']),(1384,1389,['T:oracle99']),(1391,1392,['T:oracle99']),(1000,1002,['T:oracle98']),(1004,1006,['T:oracle98']),(1008,1009,['T:oracle98']),(1011,1012,['T:oracle98']),(720,721,['T:oracle97']),(724,725,['T:oracle97']),(435,437,['T:oracle96']),(439,439,['T:oracle96']),(931,933,['T:oracle95']),(936,936,['T:oracle95']),(938,938,['T:oracle95']),(940,942,['T:oracle95']),(1135,1138,['T:oracle94']),(1142,1144,['T:oracle94']),(1148,1148,['T:oracle94']),(946,947,['T:oracle93']),(949,950,['T:oracle93']),(953,953,['T:oracle93']),(955,955,['T:oracle93']),(958,959,['T:oracle93']),(961,962,['T:oracle93']),(918,927,['T:oracle92']),(806,807,['T:oracle91']),(811,817,['T:oracle91']),(278,286,['T:oracle90']),(288,289,['T:oracle90']),(856,856,['T:oracle89']),(859,863,['T:oracle89']),(865,865,['T:oracle89']),(401,407,['T:oracle88']),(411,411,['T:oracle88']),(943,945,['T:oracle88']),(1109,1113,['T:oracle87']),(1115,1117,['T:oracle87']),(1119,1122,['T:oracle87']),(1328,1330,['T:oracle86']),(1332,1341,['T:oracle86']),(317,319,['T:oracle85']),(321,322,['T:oracle85']),(324,329,['T:oracle85']),(415,417,['T:oracle84']),(423,423,['T:oracle84']),(426,427,['T:oracle84']),(441,441,['T:oracle84']),(447,448,['T:oracle84']),(963,963,['T:oracle83']),(965,965,['T:oracle83']),(967,968,['T:oracle83']),(970,973,['T:oracle83']),(975,975,['T:oracle83']),(603,604,['T:oracle82']),(606,607,['T:oracle82']),(634,635,['T:oracle82']),(824,828,['T:oracle81']),(830,832,['T:oracle81']),(835,838,['T:oracle81']),(842,842,['T:oracle81']),(727,728,['T:oracle80']),(732,733,['T:oracle80']),(740,740,['T:oracle80']),(742,744,['T:oracle80']),(1014,1019,['T:oracle79']),(1079,1083,['T:oracle79']),(752,753,['T:oracle78']),(755,755,['T:oracle78']),(757,758,['T:oracle78']),(761,765,['T:oracle78']),(770,771,['T:oracle78']),(688,689,['T:oracle77']),(698,706,['T:oracle77']),(636,652,['T:oracle76']),(654,654,['T:oracle76']),(666,668,['T:oracle76']),(330,334,['T:oracle75']),(374,382,['T:oracle75']),(390,398,['T:oracle75']),(1051,1064,['T:oracle74']),(1067,1078,['T:oracle74']),(1166,1171,['T:oracle73']),(1172,1179,['T:oracle73']),(1181,1192,['T:oracle73']),(1194,1198,['T:oracle73']),(1246,1251,['T:oracle72']),(1253,1254,['T:oracle72']),(1257,1257,['T:oracle72']),(1445,1450,['T:oracle72']),(1452,1453,['T:oracle72']),(1456,1456,['T:oracle72']),(876,880,['T:oracle71']),(1501,1505,['T:oracle71']),(1473,1481,['T:oracle71']),(910,911,['T:oracle71']),(1536,1537,['T:oracle71']),(913,913,['T:oracle71']),(1539,1539,['T:oracle71']),(915,917,['T:oracle71']),(1541,1543,['T:oracle71']),(1380,1380,['S:LOS.roza-esquina','T:oracle56']),(1382,1382,['T:oracle56']),(1394,1394,['T:oracle65']),(1397,1397,['S:ORD.atacante-primero','T:oracle55']),(1395,1395,['S:ORD.activo-primero']),(1398,1398,['T:test_end_order','T:test_ops_order','S:ORD.rival-no-elige-mi-orden']),(727,728,['S:MED.vertical-ignorada']),(730,730,['S:MED.contacto-cuenta']),(731,733,['S:MED.alcance1-grosor','S:MED.alcances-2-5']),(739,740,['S:MED.desde-peana']),(742,743,['S:MED.dentro-de-si-mismo','S:MED.contacto-cuenta']),
(799,799,['S:CAMPO.90cm']),(1349,1352,['S:NIV.mayor-g2-distinto']),(1355,1355,['S:NIV.menor-g2-mismo']),(1356,1356,['S:NIV.mayor-g2-distinto']),(1362,1362,['S:TERR.despejada-no-bloquea']),(1364,1364,['S:TERR.obstruida-bloquea-LOS']),(1372,1372,['S:TERR.despejada-no-bloquea']),
(1119,1119,['S:TRAB.alcance2-nivel-los']),(1045,1047,['S:MOV.no-solapa-peana']),(1040,1041,['S:MOV.dentro-campo']),(312,316,['R:312','R:313','R:314','R:315','R:316']),
(1005,1006,['S:MOV.avance-no-termina-mas-alto']),(1056,1057,['S:MOV.avance-plantilla']),(1062,1064,['S:MOV.carrera-plantilla'])]
VERB=re.compile(r'\b(puede|pueden|debe|deben|no|se|es|son|tiene|tienen|cada|cuando|si|tras|al|el|la|los|las|un|una)\b',re.I)
idx=[]
for s in S:
    i=s['i'];c=cl.get(i)
    w=' '.join(s['t'].split()[:6])
    st='hueco';why=''
    if s['pg']<=5: st,why='no_normativa','créditos/componentes (págs. 1-5)'
    elif s['blk']=='pie': st,why='no_normativa','pie de página'
    elif c is None: st,why='no_normativa','fuera de las secciones de reglas'
    elif c in NOTNORM_CL: st,why='no_normativa','ejemplo/ilustración/arte'
    elif inr(i,EJEMPLOS): st,why='no_normativa','frase de ejemplo con personajes concretos'
    elif inr(i,NARRATIVA): st,why='no_normativa','narrativa o remisión de página'
    elif len(s['t'])<18: st,why='no_normativa','fragmento (<18 caracteres)'
    elif c in RESUMEN: st,why='no_normativa',RESUMEN[c]
    elif c in HUECO_CL and not any(a<=i<=b for a,b,L in OWN if L): st,why='hueco',HUECO_CL[c]
    elif c in CA: st='cubierta'
    elif c in HUECO_CL: st='cubierta'
    e={'i':i,'pg':s['pg'],'h':s['h'],'w':w,'cl':c,'st':st}
    if why:e['why']=why
    if st=='cubierta':
        own=[x for a,b,L in OWN if a<=i<=b for x in L]
        e['a']=own+CA.get(c,[])
        e['own']=own
    idx.append(e)
json.dump(idx,open('rules_index.json','w'),ensure_ascii=False,indent=0)
from collections import Counter
print(Counter(e['st'] for e in idx));print(Counter(e['cl'] for e in idx if e['st']=='hueco'))
print('con ancla propia',sum(1 for e in idx if e.get('own')))
