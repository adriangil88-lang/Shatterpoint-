// Set de Misión clásico «Never Tell Me the Odds» (carta SWP48 + 9 cartas de Confrontación del mod; transcrito de las imágenes).
// Posiciones de objetivos (carta de Misión): fracción [u,v] del campo de 900 mm. Letras = posiciones del mapa (A..I).
export const FIELD=900;
export const NTMTO={
  id:'ntmto',name:'Never Tell Me the Odds',
  pos:{A:[.20,.26],B:[.49,.37],C:[.79,.26],D:[.13,.50],E:[.49,.50],F:[.86,.50],G:[.49,.61],H:[.20,.75],I:[.79,.75]},
  // Cartas de Confrontación por fase. maps: lista de mapas (1 o 2); active = objetivos activos; icons (fases II/III) = resultado del dado de defensa → objetivo
  // (círculo con cruz = Bloqueo, rombo = Pericia, figura rota = Fallo, según las caras del dado, reglamento p.30).
  // challenging = tipo de Unidad que está «Challenging the Odds» (Primary/Secondary/Supporting).
  phases:[
    [{name:'Questionable Heroics',img:'1153',challenging:'Supporting',maps:[{active:['A','C','E','H','I']}]},
     {name:'Daring Gamble',img:'1154',challenging:'Secondary',maps:[{active:['B','C','D','H','I']}]},
     {name:'Desperate Measures',img:'1162',challenging:'Secondary',maps:[{active:['A','C','F','G','H']}]}],
    [{name:'I Have a Bad Feeling About This',img:'1155',challenging:'Supporting',maps:[{active:['C','D','I'],icons:{MISS:'C',BLOCK:'D',XP:'I'}},{active:['A','F','H'],icons:{MISS:'A',BLOCK:'F',XP:'H'}}]},
     {name:'It Could Be Worse',img:'1156',challenging:'Secondary',maps:[{active:['A','C','G'],icons:{MISS:'A',XP:'C',BLOCK:'G'}},{active:['B','H','I'],icons:{BLOCK:'B',MISS:'H',XP:'I'}}]},
     {name:"It's Worse",img:'1157',challenging:'Supporting',maps:[{active:['B','F','G'],icons:{MISS:'B',BLOCK:'F',XP:'G'}},{active:['B','D','G'],icons:{MISS:'B',BLOCK:'D',XP:'G'}}]}],
    [{name:'One in a Million',img:'1158',challenging:'Primary',maps:[{active:['C','E','H'],icons:{XP:'C',BLOCK:'E',MISS:'H'}},{active:['B','F','H'],icons:{BLOCK:'B',XP:'F',MISS:'H'}}]},
     {name:'Noble Sacrifice',img:'1159',challenging:'Primary',maps:[{active:['A','E','I'],icons:{MISS:'A',BLOCK:'E',XP:'I'}},{active:['A','F','G'],icons:{MISS:'A',BLOCK:'F',XP:'G'}}]},
     {name:'No Such Thing as Luck',img:'1160',challenging:'Secondary',maps:[{active:['C','D','F'],icons:{BLOCK:'C',MISS:'D',XP:'F'}},{active:['D','F','H'],icons:{MISS:'D',XP:'F',BLOCK:'H'}}]}]
  ]};

// Set de Misión «Sabotage Showdown» (carta SWP45 + 9 cartas de Confrontación; transcrito de las imágenes de shatterpointdb.com, data/mission_cards/sabotage_showdown).
// Mapa de la carta de Misión (medidas en [RANGE]: barras negras desde el borde, blancas hasta el objetivo; campo = 914,4 mm → fracciones):
//   A (5 del borde superior; 5+2 del izquierdo) B (5 del superior; 5+2 del derecho) C (4 del izquierdo; 4+5 del superior) D = centro (5 de C)
//   E (4 del derecho; 4+5 del superior) F (5 del borde inferior; 5+2 del izquierdo) G (5 del inferior; 5+2 del derecho)
const _SSP=n=>({A:[.3611,.2778],B:[.6389,.2778],C:[.2222,.5],D:[.5,.5],E:[.7778,.5],F:[.3611,.7222],G:[.6389,.7222]});
// Habilidad «⊕» impresa en cada carta de Confrontación: la Unidad activada con una carta de Punto de fractura la gana hasta el final del Turno.
const _TOK=(id,name,text,ops)=>({id,name,kind:'T',force:0,text,status:'auto',ssTemp:true,impl:{type:'triggered',trigger:'start_activation',ops}});
const _ALLSELF={raw:'each character in this Unit',all:true,scope:'self',rel:null,unit:true,char:true,range:null,los:false,role:[],tags:[]};
const SS_REGROUP=_TOK(9801,'Regroup','At the start of this Unit\'s activation, it may remove [DAMAGE]2 or one condition from itself.',[{op:'heal_self',seq:['any'],dmg:2}]);
const SS_PRESS=_TOK(9802,'Press Forward','At the start of this Unit\'s activation, each character in this Unit may [DASH].',[{op:'move',who:_ALLSELF,move:'run'}]);
const SS_PLAN=_TOK(9803,'Stick to the Plan','At the start of this Unit\'s activation, refresh [FORCE]1.',[{op:'refresh_fixed',n:1}]);
export const SABOTAGE={
  id:'ss',name:'Sabotage Showdown',pos:_SSP(),
  phases:[
    [{name:'Secure the Exits',ssAbility:SS_REGROUP,maps:[{active:['A','B','C','E','F','G']}]},
     {name:'Set the Charges',ssAbility:SS_PRESS,maps:[{active:['A','B','C','E','F','G']}]},
     {name:'Shut Down the Alarms',ssAbility:SS_PLAN,maps:[{active:['A','B','C','E','F','G']}]}],
    [{name:"Didn't Expect a Welcome Party",ssAbility:SS_PLAN,maps:[{active:['A','D','G'],icons:{BLOCK:'A',XP:'D',MISS:'G'}},{active:['B','D','F'],icons:{BLOCK:'B',XP:'D',MISS:'F'}}]},
     {name:"They're Jamming Our Comms",ssAbility:SS_REGROUP,maps:[{active:['A','E','G'],icons:{BLOCK:'A',XP:'E',MISS:'G'}},{active:['B','C','F'],icons:{BLOCK:'B',XP:'C',MISS:'F'}}]},
     {name:'We Need More Time',ssAbility:SS_PRESS,maps:[{active:['B','D','G'],icons:{BLOCK:'B',XP:'D',MISS:'G'}},{active:['A','D','F'],icons:{BLOCK:'A',XP:'D',MISS:'F'}}]}],
    [{name:'Find the Escape Tunnel',ssAbility:SS_PLAN,maps:[{active:['B','C','G'],icons:{BLOCK:'B',XP:'C',MISS:'G'}}]},
     {name:'Get to the Hangar Bay',ssAbility:SS_PRESS,maps:[{active:['C','D','E'],icons:{BLOCK:'C',XP:'D',MISS:'E'}}]},
     {name:'Signal the Transport',ssAbility:SS_REGROUP,maps:[{active:['A','E','F'],icons:{BLOCK:'A',XP:'E',MISS:'F'}}]}]
  ]};

// Set de Misión «First Contact» (carta SWP46 + 9 cartas de Confrontación; transcrito de data/mission_cards/first_contact).
// Objetivos del mapa de la carta de Misión (medidas en [RANGE]: R2=76,2 mm, R3=152,4 mm; campo 914,4 mm). Todas las posiciones son simétricas:
//  fila central: borde -2- W -3- w -3- (hueco) -2- C ; columna central: C -3- s -3- S -3- borde ; diagonales: 3+2 desde cada borde (228,6 mm).
const _FCP={C:[.5,.5],N:[.5,1/6],n:[.5,1/3],s:[.5,2/3],S:[.5,5/6],W:[1/12,.5],w:[.25,.5],e:[.75,.5],E:[11/12,.5],NW:[1/6,.25],NE:[5/6,.25],SW:[1/6,.75],SE:[5/6,.75]};
const _CP3={kind:'c3',text:'Cada jugador elige una: refrescar 2 Fuerza; una Unidad aliada (un personaje puede hacer DASH y la Unidad no se activa este Turno); o buscar en su Mazo de Órdenes una carta de Unidad y ponerla en reserva (la Unidad no se activa este Turno).'};
const _fc=(name,ploy,maps)=>({name,ploy,maps:maps.map(a=>({active:a}))});
export const FIRST_CONTACT={id:'fc',name:'First Contact',pos:_FCP,reveal:true,
  phases:[
    [_fc('Surprise Assault',_CP3,[['NE','n','W','s','SE']]),_fc('We Get One Chance',_CP3,[['NW','n','E','SW','s']]),_fc('What Could Go Wrong?',_CP3,[['NW','NE','C','SW','SE']])],
    [_fc('They Were Expecting Us',{kind:'move',role:'Supporting',text:'Cada jugador elige una Unidad Supporting aliada; cada personaje de las Unidades elegidas puede hacer MOVE; no se activan este Turno.'},[['NE','W','E','SE'],['NW','W','E','SW']]),
     _fc("This Wasn't the Plan",{kind:'heal3',text:'Cada jugador elige una Unidad aliada; retira hasta una ficha de Herida, 3 de daño y una condición de sí misma.'},[['n','W','E','s'],['N','w','e','S']]),
     _fc('We May Have Miscalculated',{kind:'obj',text:'Cada jugador puede elegir un objetivo Activo; luego se retiran todas las fichas de Control de los objetivos elegidos.'},[['NE','W','C','SE'],['NW','C','E','SW']])],
    [_fc('Bring It Home',{kind:'inj',text:'Cada jugador elige una Unidad aliada Herida (Injured) si puede; cada una retira una ficha de Lesión. Después, el jugador que no retiró ninguna refresca 2 Fuerza.'},[['NW','NE','SW','SE'],['n','w','e','s']]),
     _fc("It's Now or Never",{kind:'move',role:'Primary',text:'Cada jugador elige una Unidad Primary aliada; cada personaje de las Unidades elegidas puede hacer MOVE; no se activan este Turno.'},[['N','C','E','S'],['N','W','C','S']]),
     _fc("Let's Finish This",{kind:'move',role:'Secondary',text:'Cada jugador elige una Unidad Secondary aliada; cada personaje de las Unidades elegidas puede hacer MOVE; no se activan este Turno.'},[['NW','NE','n','S'],['N','SW','s','SE']])]
  ]};

// Set de Misión «Shifting Priorities» (Core Box; transcrito de data/mission_cards/core_and_strategic). Cuadrícula 3×3: 4 desde el borde (203,2 mm) y 5 entre objetivos (254 mm).
const _SPP={A:[.2222,.2222],B:[.5,.2222],C:[.7778,.2222],D:[.2222,.5],E:[.5,.5],F:[.7778,.5],G:[.2222,.7778],H:[.5,.7778],I:[.7778,.7778]};
const _ic=(a,b,c,x,y,z)=>({active:[a,b,c].sort(),icons:{XP:a,BLOCK:b,MISS:c}});
const _sp=(name,...maps)=>({name,maps});
export const SHIFTING={id:'sp',name:'Shifting Priorities',pos:_SPP,
  phases:[
    [_sp('Locate the Asset',{active:['C','D','E','F','G']}),_sp('Recon Enemy Positions',{active:['A','D','E','F','I']}),_sp('Steal the Secret Plans',{active:['B','D','E','F','H']})],
    [_sp('So Much for the Element of Surprise',_ic('A','F','G'),_ic('I','D','C')),
     _sp("We're Going to Need a New Exit",_ic('C','H','A'),_ic('G','B','I')),
     _sp("We've Been Double Crossed",_ic('A','D','H'),_ic('I','F','B'))],
    [_sp('Blast Our Way Out',_ic('A','F','H'),_ic('I','D','B')),
     _sp('Commandeer a New Ride',_ic('A','E','H'),_ic('I','E','B')),
     _sp('Hack the Security Network',_ic('D','F','E'),_ic('B','H','E'))]
  ]};

// Set de Misión «Strategic Positions» (SWP72, 2026). Textos de las cartas: shatterpoint-miniatures.eu/api/missions/strategicpositions; mapas: imágenes de las cartas (data/mission_cards/strategic_positions).
// Mapa de la carta de Misión (segmentos negros desde el borde, blancos a continuación; suma de las cifras = distancia al centro del objetivo; campo 914,4 mm):
//  A (3 del izq.; 3+2 del sup.) B (4 del sup. +2; en la columna central, 5 sobre el centro) C (arriba-derecha, simétrico a A) D (5+4 del sup.; 4+2 del izq.) E = centro
//  F (5 a la derecha de E = 4 del borde derecho) G (abajo-izquierda, simétrico a A) H (4+2 del borde inf.; 5 bajo E... ) I (abajo-derecha)
const _STP={A:[152.4/914.4,228.6/914.4],B:[.5,203.2/914.4],C:[1-152.4/914.4,228.6/914.4],D:[279.4/914.4,.5],E:[.5,.5],F:[711.2/914.4,.5],G:[152.4/914.4,1-228.6/914.4],H:[.5,1-279.4/914.4],I:[1-152.4/914.4,1-228.6/914.4]};
const _TA={
  cover:{name:'Defensive Positions',text:'While a character is within [RANGE]2 of one or more Inactive objectives, it has COVER [1].'},
  strike:{name:'Calculated Strike',text:'At the start of a Unit\'s activation, if it is within [RANGE]2 of one or more Inactive objectives, each character in that Unit may [DASH]. Then, if no characters moved, characters in that Unit gain IMPACT [1] and SHARPSHOOTER [1] until the end of the Turn.'},
  refresh:{name:'Neutral Zone',text:'At the end of an allied Unit\'s activation, if it is within [RANGE]2 of one or more Inactive objectives, refresh [FORCE]1.'}};
const _mp=(act,I)=>I?{active:act,icons:I}:{active:act};
const _ST=(name,ta,...maps)=>({name,ta,tacticalAdvantage:_TA[ta],maps});
const _ic2=(B,X,M,plain)=>({active:[B,X,M,plain],icons:{BLOCK:B,XP:X,MISS:M}});
export const STRATEGIC={id:'stp',name:'Strategic Positions',pos:_STP,prio:'two',
  phases:[
    [_ST('Establish a Perimeter','cover',_mp(['B','C','D','G','H'])),
     _ST('Establish a Perimeter','cover',_mp(['A','B','D','H','I'])),
     {..._ST('Rapid Assault','cover',_mp(['A','B','F','H','I']),_mp(['B','C','F','G','H'])),seize:true}],
    [_ST('Retreat and Regroup!','strike',{..._ic2('D','F','C','A')},{..._ic2('G','D','F','I')}),
     _ST('Take the Flank!','strike',_ic2('A','F','G','D'),_ic2('C','D','I','F')),
     _ST('Dig In!','strike',_ic2('A','C','G','E'),_ic2('G','C','I','E'))],
    [_ST('Overwhelm Them','refresh',_ic2('A','H','C','B'),_ic2('G','B','C','H')),
     _ST('Control the High Ground','refresh',_ic2('G','D','C','H'),_ic2('G','B','C','F')),
     _ST('Desperate Gamble','refresh',_ic2('A','H','I','B'),_ic2('G','H','C','B'))]
  ]};
export const MISSIONS={ntmto:NTMTO,ss:SABOTAGE,fc:FIRST_CONTACT,sp:SHIFTING,stp:STRATEGIC};
import {RNG} from './rng.js';
// Regla 326: el Primer Jugador elige el Set de Misión entre los de los strike teams. Construye el mazo de Confrontación del set elegido.
export function applyMission(g,id,seed){const M=MISSIONS[id];if(!M)return;const r=new RNG((seed>>>0)^0x5bd1e995);
  g.objectives=missionObjectives(M);g.objectiveSets=null;
  g.mission={id:M.id,name:M.name,deck:M.phases.map(ph=>ph[r.int(ph.length)]),conf:0,map:0,needMap:null,roll:null};
  const mp=g.mission.deck[0].maps[0];for(const o of g.objectives)o.active=mp.active.includes(o.id);}
export function missionObjectives(m){return Object.entries(m.pos).map(([id,[u,v]])=>({id,x:Math.round(u*FIELD),y:Math.round(v*FIELD),z:0,active:false,control:null}));}
