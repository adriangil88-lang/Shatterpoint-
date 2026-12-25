// ORÁCULO 34 (trigésima cuarta auditoría; independiente). Dominio: capacidades CONDICIONADAS POR LA POSTURA ACTIVA («Active Stance is X»). Esperado desde game_data.json + reglas (ledger): nunca del motor.
//  P) COHERENCIA: el nombre de la Postura activa del motor (U.stance.stance) = el de la carta para la cara U.stanceKey (`p-postura-nombre`).
//  K) Kanan «A Man With Two Names» (inicio de activación): Form III Soresu → recupera 1 de Fuerza (salvo tope); Pack Leader → NO recupera y ofrece sólo personajes aliados Rebel Alliance, todos (`k-soresu-fuerza`, `k-pack-sin-fuerza`, `k-pack-opciones`, `k-pack-falta`).
//  B) Baze y Chirrut «We've Been in Worse Cages»: I Am One With the Force → cada personaje puede DASH; The Force Is With Me → un personaje REPOSITION (`b-dash-todos`, `b-reposition-uno`).
//  R) Krennic «Peace and Security»: al final de su activación en High Aspirations, sin Herida y disputando un objetivo Activo → ofrece/toma el control; fuera de ese caso no (`r-toma-control`, `r-sin-control`, `r-toma-indebida`). Arrogance: descuento de 1 en la primera Activa/Reactiva del Turno sólo en esa Postura y sin Herida (`r-descuento-indebido`, `r-descuento-falta`).
//  W) Mace Windu «Shatterpoint»: al elegir una Unidad aliada con la carta de Punto de fractura (PICK_UNIT) Jedi Master → +2 Fuerza (tope) y curar; Form VII Vaapad → DASH de un personaje y ataque de 5 dados; nunca en otro caso (`w-jedi-master-fuerza`, `w-vaapad-movimiento`, `w-sin-efecto`, `w-efecto-indebido`).
import fs from 'fs';
export const O34={n:0,V:{},ok:{},ex:{},cov:{}};
export const NO_VERIFICADO34=[
 'Paz Vizsla «I\'ll Cover the Rear»: el efecto (salto + ataque de 5 dados) depende de que el personaje objetivo esté a [RANGE]2 y de la Postura Heavy Firepower; no se verifica (requiere el contexto del ataque objetivo).',
 'Auras «While Stance X» (Guardians of the Whills: Cover 1 y Sharpshooter 1; Paz Fearless: Steadfast; Padmé Aggressive Negotiations: +1 dado; C-3PO&R2-D2 Against My Programming: Scale/climb Trabado): efecto sobre dados/movimiento no verificado aquí (sólo el control de objetivos con empate lo audita oracle.mjs).',
 'Anakin «I\'m Going to End This» y Gran Inquisidor «Temple Records»: «may change its Active Stance» (opciones de cambio) no verificado; el FLIP sí lo cubre oracle22.',
 'Krennic: la elección del objetivo cuando disputa varios, y los casos de borde de «Range 2» (±0.5 mm) se omiten.',
 'Kanan Pack Leader: el DASH del personaje elegido y el DASH adicional si es Spectre no se verifican (sólo la lista de opciones).',
 'Mace Windu: el ataque de 5 dados tras el DASH y la cantidad exacta curada (HEAL3) no se verifican; sólo el tipo de efecto por Postura.',
 'Baze/Chirrut: «hace una acción de concentración tras cambiar de Postura» (Guardians) no verificada.',
];
const bad=(k,m)=>{O34.V[k]=(O34.V[k]||0)+1;(O34.ex[k]=O34.ex[k]||[]).length<6&&O34.ex[k].push(String(m).slice(0,1200));};
const good=k=>{O34.ok[k]=(O34.ok[k]||0)+1;};const cv=k=>{O34.cov[k]=(O34.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json','utf8'));
const stn=U=>{const d=D[U.name||U.id];if(!d||!d.stanceData)return null;const e=Object.entries(d.stanceData).find(([k])=>k.endsWith('|'+U.stanceKey));return e?e[1].stance:null;};
const alive=c=>!c.defeated&&!c.mounted&&c.x!=null&&c.placed!==false;
const gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-(a.r||0)-(b.r||0));
const G2=76.2;
const mirror=(g,name)=>g.players[0].units[name]&&g.players[1].units[name];
const hasAb=(U,name)=>(U.abilityImpl||[]).find(a=>a.name===name&&a.status==='auto');
export function installO34(){
  const prs=globalThis.__O4STEP,pa=globalThis.__O4AFT;
  const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;let CUR=null,LP=0,PRE=null,TN=-1,KR=new Map(),KT=null,MW=null;
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{PRE=null;if(!std(g))return;if(CUR!==g){CUR=g;O34.n++;LP=0;TN=-1;KR=new Map();KT=null;MW=null;}
    const pd=g.pending;
    PRE={a,force:g.players.map(P=>P.force.cur),pdType:pd&&pd.type,pdUnit:pd&&pd.unit,pdPlayer:pd&&(pd.activePlayer??pd.player),
      stn:g.players.map(P=>Object.fromEntries(Object.values(P.units).map(U=>[U.id,stn(U)]))),
      wd:g.players.map(P=>Object.fromEntries(Object.values(P.units).map(U=>[U.id,!!U.wounded])))};
    // contexto de Krennic al terminar su activación
    if(a.type==='END_ACTIVATION'&&pd&&pd.type==='ACTIVATION'){const p=pd.activePlayer??pd.player,U=g.players[p].units[pd.unit];
      if(U&&hasAb(U,'Peace and Security for the Galaxy')&&!mirror(g,U.id)){const objs=(g.objectives||[]).filter(o=>o.active);
        let exp=false,amb=false;if(stn(U)==='High Aspirations'&&!U.wounded&&!U.defeated)for(const o of objs){for(const c of Object.values(g.chars)){if(!alive(c)||c.owner!==p||c.unit!==U.id)continue;const d=gap(c,{x:o.x,y:o.y,r:0});if(Math.abs(d-G2)<0.5)amb=true;else if(d<G2)exp=true;}}
        PRE.kr={exp,amb,unit:U.name,wd:!!U.wounded,st:stn(U),nobj:objs.length,p};}}
    // Mace Windu: carta de Punto de fractura
    if(a.type==='PICK_UNIT'&&pd){const p=pd.player;const M=Object.values(g.players[p].units).find(h=>!h.defeated&&hasAb(h,'Shatterpoint')&&h.abilityImpl.some(x=>x.impl&&x.impl.type==='shatter_stance_effect'));
      if(M&&!mirror(g,M.id)){const mc=Object.values(g.chars).filter(c=>c.owner===p&&c.unit===M.id&&!c.defeated);PRE.mace={p,name:M.name,st:stn(M),n:mc.length,pick:a.unit,mc:mc.length};}}
    // Baze y Chirrut
    if(a.type==='USE_ABILITY'&&pd&&pd.type==='ACTIVATION'){const p=pd.activePlayer??pd.player,U=g.players[p].units[pd.unit],ab=U&&(U.abilityImpl||[]).find(x=>x.id===a.id);
      if(ab&&ab.name==="We've Been in Worse Cages Than This One"){PRE.baze={p,st:stn(U),n:Object.values(g.chars).filter(c=>c.owner===p&&c.unit===U.id&&alive(c)).length};}}
  }catch(e){console.log('O34ERR',e.stack||e);}};
  globalThis.__O4AFT=(g,a)=>{if(pa)pa(g,a);try{if(g!==CUR||!std(g)||!PRE||PRE.a!==a){return;}const pd=g.pending;const lines=g.log.slice(LP).map(e=>e&&e.text).filter(Boolean);LP=g.log.length;const L=lines.join(' // ');
    // P) coherencia
    for(const P of g.players)for(const U of Object.values(P.units)){const d=D[U.name];if(!d||!d.stanceData||!U.stance)continue;const e=stn(U);if(e==null)continue;cv('p-unidad');chk(U.stance.stance===e,'p-postura-nombre',()=>`${U.name}: motor «${U.stance.stance}» vs carta «${e}» (cara ${U.stanceKey})`);}
    // K) Kanan: se abre una ventana al ver «resuelve su capacidad táctica» y se evalúa cuando la táctica termina (pd.tac nulo) o ofrece la elección
    for(const t of lines){const m=/^(.+?) resuelve su capacidad táctica «A Man With Two Names»/.exec(t);if(!m)continue;
      for(let p=0;p<2;p++){const U=g.players[p].units[m[1]];if(!U||!hasAb(U,'A Man With Two Names'))continue;if(mirror(g,U.id)){cv('k-espejo');continue;}KT={p,id:U.id,name:U.name,st:PRE.stn[p][U.id],f0:PRE.force[p],lines:[],steps:0,chosen:false};cv('k-activacion');}}
    if(KT){KT.lines.push(...lines);KT.steps++;const U=g.players[KT.p].units[KT.id],mx=g.players[KT.p].force.max;
      const rec=KT.lines.filter(x=>x.startsWith(`${KT.name}: recupera `)),sub=pd&&pd.sub;
      if(KT.st==='Pack Leader'&&sub&&sub.action==='TACTIC_CHOOSE'&&sub.options&&!KT.chosen){KT.chosen=true;const want=Object.values(g.chars).filter(c=>alive(c)&&c.owner===KT.p&&(g.players[KT.p].units[c.unit].tags||[]).includes('Rebel Alliance')).map(c=>String(c.id)),got=sub.options.map(o=>String(o.id));cv('k-pack-eleccion');
        chk(got.every(x=>want.includes(x)),'k-pack-opciones',()=>`opciones no Rebel: ${got.filter(x=>!want.includes(x))}`);chk(want.every(x=>got.includes(x)),'k-pack-falta',()=>`faltan Rebel aliados: ${want.filter(x=>!got.includes(x))}`);}
      if(!(pd&&pd.tac&&pd.tac.ab&&pd.tac.ab.name==='A Man With Two Names')&&(KT.steps>1||!pd||!pd.tac||true)){
        const full=KT.lines.join(' // ').slice(0,700);
        if(KT.st==='Form III Soresu'){const gained=rec.some(x=>/recupera 1 de Fuerza/.test(x));if(KT.f0<mx)chk(gained,'k-soresu-fuerza',()=>`Kanan Soresu sin recuperar Fuerza (${KT.f0}/${mx}) pasos=${KT.steps} // ${full}`);else good('k-soresu-tope');}
        else if(KT.st==='Pack Leader'){chk(rec.length===0,'k-pack-sin-fuerza',()=>`Kanan Pack Leader recupera Fuerza pasos=${KT.steps} // ${full}`);}
        KT=null;}}
    // B) Baze y Chirrut
    if(PRE.baze){const b=PRE.baze,sub=pd&&pd.sub;cv('b-uso');
      if(b.st==='I Am One With the Force'){chk(!!sub&&sub.action==='MOVE'&&(sub.kinds||[]).includes('run')&&!sub.onePick&&(sub.queue||[]).length===b.n,'b-dash-todos',()=>`Dash: sub=${JSON.stringify(sub&&{a:sub.action,k:sub.kinds,q:(sub.queue||[]).length,o:sub.onePick})} esperado ${b.n} personajes`);}
      else if(b.st==='The Force Is With Me'){chk(!!sub&&sub.action==='MOVE'&&!!sub.onePick,'b-reposition-uno',()=>`Reposition: sub=${JSON.stringify(sub&&{a:sub.action,k:sub.kinds,q:(sub.queue||[]).length,o:sub.onePick})}`);}}
    // R) Krennic
    if(PRE.kr){const k=PRE.kr;const took=lines.some(x=>/Peace and Security for the Galaxy.*toma el control/.test(x));const offered=!!pd&&pd.type==='END_EFFECT';cv('r-fin');
      if(!k.amb){if(k.exp)chk(took||offered,'r-toma-control',()=>`Krennic debía poder tomar el control (${k.st}) // ${L.slice(0,400)}`);
        else chk(!took&&!(offered&&pd.queue&&pd.queue.some(q=>q.stage==='obj'&&q.kind==='control')),'r-toma-indebida',()=>`Krennic toma/ofrece control sin cumplir (stance ${k.st}, herida ${k.wd}) // ${L.slice(0,400)}`);}}
    // R2) descuento Arrogance
    if(g.turn!==TN){TN=g.turn;KR=new Map();}
    for(const t of lines){const m=/^(.+?) \(Postura (.+?)\): el coste de «(.+?)» se reduce en 1/.exec(t);if(!m)continue;if(mirror(g,m[1])){cv('r-espejo');continue;}cv('r-descuento');
      let p=-1;for(let q=0;q<2;q++)if(g.players[q].units[m[1]])p=q;if(p<0)continue;const U=g.players[p].units[m[1]];
      const key=p+':'+m[1];const n=(KR.get(key)||0)+1;KR.set(key,n);
      chk(PRE.stn[p][U.id]==='Arrogance'&&!PRE.wd[p][U.id]&&n===1&&m[2]==='Arrogance','r-descuento-indebido',()=>`descuento de ${m[1]}: Postura ${PRE.stn[p][U.id]} herida ${PRE.wd[p][U.id]} nº ${n}`);}
    // W) Mace Windu: la ventana se abre en PICK_UNIT y se evalúa cuando la activación está abierta (pending ACTIVATION o EFFECT_OPT de Hera)
    if(PRE.mace){MW={...PRE.mace,lines:[],steps:0,f0:PRE.force[PRE.mace.p]};cv('w-pick');}
    if(MW){MW.lines.push(...lines);MW.steps++;const w=MW,P=g.players[w.p],sine=w.lines.find(x=>x.includes('«Shatterpoint»')),open=pd&&(pd.type==='ACTIVATION'||pd.type==='EFFECT_OPT')&&(pd.unit===w.pick||pd.queue&&pd.queue.some(q=>q.unit===w.pick));
      if(open||w.steps>14){const LL=w.lines.join(' // ').slice(0,300);
        if(!open){bad('w-efecto-falta',`Mace (${w.st}) sin activación abierta tras ${w.steps} pasos // ${LL}`);}
        else if(w.n>0&&w.st==='Jedi Master'){const exp=Math.min(P.force.max,w.f0+2);chk(!!sine&&/recupera 2 de Fuerza/.test(sine)&&P.force.cur>=exp,'w-jedi-master-fuerza',()=>`Mace Jedi Master: pick=${w.pick} pd=${pd&&pd.type} línea=${sine} Fuerza ${w.f0}→${P.force.cur} (esperado ≥${exp}) // ${LL}`);}
        else if(w.n>0&&w.st==='Form VII Vaapad'){const sub=pd&&pd.sub||(pd&&pd.resume&&pd.resume.sub);chk(!!sine&&/DASH y luego un ataque de 5 dados/.test(sine)&&!!sub&&sub.action==='MOVE'&&(sub.kinds||[]).includes('run'),'w-vaapad-movimiento',()=>`Mace Vaapad: línea=${sine} sub=${JSON.stringify(sub&&{a:sub.action,k:sub.kinds})} pick=${w.pick} pd=${pd&&pd.type} // ${LL}`);}
        else chk(!sine,'w-efecto-indebido',()=>`Mace (${w.st}, ${w.n} pers.) aplica Shatterpoint: ${sine}`);
        MW=null;}}
    PRE=null;}catch(e){console.log('O34ERR',e.stack||e);}};
}
