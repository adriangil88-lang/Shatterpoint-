// ORÁCULO 19 (decimonovena auditoría; independiente de oracle.mjs y oracle9..18.mjs). Domina el ÁRBOL DE COMBATE (reglas 123-124, 144; Playing the Game, p.31-32).
// Fuente: «Si al atacante aún le queda algún éxito tras modificar todas las tiradas, elige UNA opción por cada éxito, empezando por cualquiera de las opciones naranjas del extremo izquierdo. Puede elegir cualquier
//  opción conectada por un camino encima, debajo o a la derecha de la actual, aplicando todos los efectos antes de elegir otra. Nunca la misma opción dos veces, ni una situada a la izquierda de la actual.
//  Puede dejar de avanzar aunque queden éxitos. Una vez elegida una opción, debe aplicar TODOS sus efectos.»
//  A) CAMINO: la primera opción elegida es de inicio; cada siguiente está unida por una arista a la anterior hacia la derecha/arriba/abajo (nunca a la izquierda); sin repetir (`arbol-inicio`, `arbol-camino`, `arbol-repite`, `arbol-izquierda`).
//  B) CUENTA: no se eligen más opciones que éxitos (`arbol-cuenta-exceso`); si se eligen menos, el registro lo explica con «deja de avanzar» (decisión del jugador) o «no tiene salida», y en el segundo caso es cierto que no quedaba opción legal (`arbol-cuenta-defecto`, `arbol-sin-salida-falso`).
//  C) EFECTOS: cada condición dirigida (Extenuado/Inmovilizado/Desarmado/Expuesto) de una opción elegida deja la condición en el defensor (salvo Inmunidad, ya tenerla —sufre 1 de daño—, derrota, o consumirse el Expuesto) (`arbol-condicion-aplicada`).
//  D) DAÑO: la Reserva de Daño de un ataque limpio es la suma de los D de las opciones elegidas, los D de la tabla y 1 por cada CRÍTICO (`arbol-dano-exacto`; Protección/capacidades eximen).
//  E) ESTÁTICO: para todos los árboles de los datos, los vecinos que ofrece el motor (`treeNeighbors`) coinciden con los que da la regla a partir de las aristas (`arbol-vecinos-escenario`); inicio en la columna izquierda; todos alcanzables; ningún camino va a la izquierda.
export const O19={n:0,ataques:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O19.V[k]=(O19.V[k]||0)+1;let x='';try{const g=globalThis.__O19G;if(g&&process.env.O19CTX&&(O19.ex[k]||[]).length<3)x=' || LOG: '+g.log.slice(-12).map(e=>e&&e.text).filter(Boolean).join(' // ');}catch(e){}
  (O19.ex[k]=O19.ex[k]||[]).length<6&&O19.ex[k].push(String(m).slice(0,1500)+x);};
const good=k=>{O19.ok[k]=(O19.ok[k]||0)+1;};const cv=k=>{O19.cov[k]=(O19.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
export const NO_VERIFICADO19=[
  'Efectos PERSONALES de las opciones (Curar, Saltar, Reposicionar, Avanzar, Correr, Trepar): que se ofrezcan y se resuelvan queda en los oráculos 12, 14 y 18 y en las pruebas de flujo; aquí no se exige que cada token personal genere su petición.',
  'Desplazamiento (Empujón/Atracción) de las opciones: lo audita el oráculo 18 (Tenaz) y el 12 (distancias).',
  'Exactitud del daño cuando intervienen capacidades, Ventajas, Protección, cartas de Código o Momentum: sólo se audita el daño en ataques «limpios» (sin líneas de capacidad en el registro del ataque).',
  'Condiciones del defensor cuando la Unidad queda Herida/derrotada con el mismo ataque, tiene Ventaja Stalwart o Inmunidad de aura: se omite la comprobación.',
  'Qué opción prefiere la IA o el jugador: es decisión libre (autoaprendizaje); sólo se audita su legalidad.',
  'Paploo (`What Does This Do?`) cambia la TABLA de pericia, no el árbol (corregido en la auditoría 22); el árbol usado (`ctx.tree`) es siempre el de la Postura activa del atacante.',
  'Repetir una opción: en los datos todas las aristas van a la derecha, arriba o abajo y el grafo no tiene ciclos, así que la mutación «se puede repetir» es equivalente (no observable) y no se detecta; `arbol-repite` queda como guarda.',
  'KO/LE: el arnés sólo conecta el modo estándar.',
];
const DIR=new Set(['STRAIN','DISARM','EXPOSE','PIN']);
const adj=(T,a)=>{const [c,r]=T.nodes[a];const out=new Set();for(const [x,y] of T.edges||[]){if(x===a)out.add(y);else if(y===x)continue;else if(y===a&&T.nodes[x][0]===c)out.add(x);}return out;};
export function installO19(){
  const prs=globalThis.__O4STEP,p0=globalThis.__ORACLE0,p1=globalThis.__ORACLE;
  const stdOnly=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  let CUR=null;const LK=new Map(),live=[];
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);if(CUR!==g){CUR=g;live.length=0;LK.clear();}O19.n++;globalThis.__O19G=g;};
  globalThis.__ORACLE0=(g,ctx)=>{if(p0)p0(g,ctx);try{if(!stdOnly(g)||g!==CUR)return;
    const D=g.players[ctx.defender.owner].units[ctx.defender.unit];if(!D)return;
    const rec={log:g.log.length,A:g.players[ctx.attacker.owner].units[ctx.attacker.unit],dn:D.name,D,st:{...(D.status||{})},w:!!D.wounded,df:!!D.defeated,dm:D.damage||0,nested:live.length>0,armored:!!ctx.defender.armored,idx:g.log.length};
    for(const q of live)q.nested=true;live.push(rec);LK.set(ctx.attacker,rec);}catch(e){bad('oraculo19-excepcion',String(e&&e.stack||e).slice(0,260));}};
  globalThis.__ORACLE=(g,res,ctx)=>{if(p1)p1(g,res,ctx);try{const P=LK.get(ctx.attacker);if(!P)return;LK.delete(ctx.attacker);const i=live.indexOf(P);if(i>=0)live.splice(i,1);
    if(!stdOnly(g)||g!==CUR||P.armored)return;const T=ctx.tree;if(!T||!T.nodes)return;
    O19.ataques++;const ch=res.chosen||[];const lines=g.log.slice(P.log).map(e=>e&&e.text).filter(Boolean);const succ=res.successes;
    if(ch.length)cv('arbol-opciones');
    // A) camino
    if(ch.length){chk(T.start.includes(ch[0]),'arbol-inicio',`primera opción ${ch[0]} no es de inicio (${T.start})`);
      for(let k=1;k<ch.length;k++){const a=ch[k-1],b=ch[k];const ca=T.nodes[a][0],cb=T.nodes[b][0];
        chk(cb>=ca,'arbol-izquierda',`${b} (col ${cb}) a la izquierda de ${a} (col ${ca})`);
        chk(adj(T,a).has(b),'arbol-camino',`${b} no está unida por un camino a ${a}`);}
      chk(new Set(ch).size===ch.length,'arbol-repite',`opciones repetidas: ${ch}`);}
    // B) cuenta
    if(typeof succ==='number'){chk(ch.length<=Math.max(0,succ),'arbol-cuenta-exceso',`${ch.length} opciones con ${succ} éxitos`);
      if(succ>0&&ch.length<succ&&!P.nested){const stop=lines.some(t=>/deja de avanzar por el árbol/.test(t)),noexit=lines.some(t=>/El árbol no tiene salida/.test(t));
        chk(stop||noexit,'arbol-cuenta-defecto',`${ch.length} opciones con ${succ} éxitos sin «deja de avanzar» ni «no tiene salida»`);
        if(noexit){const cur=ch.length?ch[ch.length-1]:null;const rest=cur===null?T.start.filter(x=>!ch.includes(x)):[...adj(T,cur)].filter(x=>!ch.includes(x)&&T.nodes[x][0]>=T.nodes[cur][0]);cv('arbol-sin-salida');
          chk(rest.length===0,'arbol-sin-salida-falso',`dice «no tiene salida» pero quedan ${rest}`);}}}
    // C) condiciones y D) daño (ataques limpios, no anidados)
    const mismo=g.players[ctx.attacker.owner].units[ctx.attacker.unit].name===P.dn;const limpio=!mismo&&!P.nested&&!lines.some(t=>/usa la capacidad|usa la reactiva|usa «|\(«|se activa|añade|Ventaja|Protección|Momentum|resuelve su capacidad/.test(t));
    const toks=ch.flatMap(id=>String(T.nodes[id][2]).split('+').map(s=>s.trim()).filter(Boolean));
    if(limpio&&!P.armored&&!res.__x){const D=P.D;
      const habD=lines.some(t=>t.startsWith(P.dn+' («')||t.startsWith(P.dn+': «')||t.includes('en lugar de ganar'));const sinD=habD||D.defeated||D.wounded&&!P.w||(D.advs||[]).length>0;
      for(const t of new Set(toks.filter(t=>DIR.has(t)))){if(sinD)continue;const imm=!!(D.immune&&D.immune[t])||lines.some(x=>x===`${P.dn} es inmune a ${({PIN:'Inmovilizado',DISARM:'Desarmado',EXPOSE:'Expuesto',STRAIN:'Extenuado'})[t]}.`);
        if(imm){cv('arbol-condicion-inmune');continue;}
        const curada=lines.some(x=>x.startsWith(P.dn+' adquiere Inmunidad'))||lines.some(x=>x===`${P.dn} está Inmovilizado: no se mueve y pierde el estado.`)&&t==='PIN'||lines.some(x=>x.includes(P.dn)&&x.includes('retira la condición '+t))||lines.some(x=>x.includes('Se retira el estado '+t));if(curada)continue;const tenia=!!P.st[t];if(t==='EXPOSE'&&tenia)continue; // el Expuesto previo se consume al terminar el ataque
        cv('arbol-condicion');chk(!!(D.status&&D.status[t])||tenia,'arbol-condicion-aplicada',`${P.dn}: la opción da ${t} y el defensor no la tiene tras el ataque (antes ${JSON.stringify(P.st)}) L:${lines.slice(0,14).join(' // ')}`);}
      const sumD=toks.filter(t=>/^D\d+$/.test(t)).reduce((a,t)=>a+ +t.slice(1),0);
      const sufre=lines.filter(t=>t.startsWith(P.dn+' sufre ')&&/de daño \(\d+\/\d+\)/.test(t)).reduce((a,t)=>a+ +/sufre (\d+) de daño/.exec(t)[1],0);const yaT=lines.filter(t=>t.startsWith(P.dn+' ya tiene ')).length;
      if(P.w&&!D.defeated){cv('arbol-dano-herida');chk(sufre===0,'arbol-herida-no-recibe',`${P.dn} ya estaba Herida y sufre ${sufre} de daño`);}
      if(!P.w&&!D.defeated&&!(P.D.keywords||[]).includes('Protection')&&sinD===false&&!/Damage Pool/i.test(JSON.stringify((P.A&&P.A.abilityImpl)||[]))){cv('arbol-dano');const st=ctx.attacker.stance&&ctx.attacker.stance[ctx.kind];const nxp=(res.atk||[]).filter(f=>f==='XP').length;let tD=0;
        if(st&&st.table&&nxp>0)for(const [k,v] of st.table){let lo,hi;if(k.endsWith('+')){lo=+k.slice(0,-1);hi=1e9;}else if(k.includes('-')){[lo,hi]=k.split('-').map(Number);}else lo=hi=+k;if(nxp>=lo&&nxp<=hi)for(const q of v.split(',').map(z=>z.trim()))if(/^D\d+$/.test(q))tD+=+q.slice(1);}
        const cr=tD;chk(sufre===yaT+sumD+tD,'arbol-dano-exacto',`${P.dn} sufre ${sufre}; opciones ${sumD} + tabla ${cr} + 'ya tiene' ${yaT} TOKS:${toks} POST:${JSON.stringify(res.post)} SUCC:${succ} DMG:${res.dmg} L:${lines.slice(0,16).join(' // ')}`);}
    }
  }catch(e){bad('oraculo19-excepcion',String(e&&e.stack||e).slice(0,260));}};
}
export async function staticAudit19(){
  try{const fs=await import('fs');const D=JSON.parse(fs.readFileSync(new URL('../ui/data/game_data.json',import.meta.url),'utf8'));
    const {treeNeighbors}=await import('../ui/engine/attack.js');let nt=0;
    for(const [n,u] of Object.entries(D))for(const [sk,sd] of Object.entries(u.stanceData||{})){const T=sd&&sd.tree;if(!T||!T.nodes)continue;nt++;cv('escenario-arbol');
      chk(T.start.length>0&&T.start.every(s=>T.nodes[s]&&T.nodes[s][0]===0),'arbol-inicio-columna0',`${n}/${sk}: inicio fuera de la columna izquierda`);
      for(const id of Object.keys(T.nodes)){const eng=new Set(treeNeighbors(T,id));const reg=adj(T,id);
        for(const b of [...reg].filter(b=>T.nodes[b][0]<T.nodes[id][0]))bad('arbol-dato-izquierda',`${n}/${sk}: arista ${id}→${b} va a la izquierda`);
        chk(eng.size===reg.size&&[...eng].every(x=>reg.has(x)),'arbol-vecinos-escenario',`${n}/${sk}: vecinos de ${id}: motor [${[...eng]}] regla [${[...reg]}]`);}
      // alcanzables
      const seen=new Set(T.start);let fr=[...T.start];while(fr.length){const a=fr.pop();for(const b of adj(T,a))if(!seen.has(b)){seen.add(b);fr.push(b);}}
      chk(seen.size===Object.keys(T.nodes).length,'arbol-alcanzables',`${n}/${sk}: nodos inalcanzables ${Object.keys(T.nodes).filter(x=>!seen.has(x))}`);}
    chk(nt>=100,'arbol-escenario-cuenta',`sólo ${nt} árboles en los datos`);
  }catch(e){bad('oraculo19-excepcion-escenario',String(e&&e.stack||e).slice(0,300));}
}
