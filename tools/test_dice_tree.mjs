import fs from 'fs';
import {ATK_FACES,DEF_FACES,resolveDice} from '/home/claude/work/ui/engine/dice.js';
import {treeNeighbors} from '/home/claude/work/ui/engine/attack.js';
let f=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m)}};
const cnt=(a,k)=>a.filter(x=>x===k).length;
T(ATK_FACES.length===8&&cnt(ATK_FACES,'CRIT')===1&&cnt(ATK_FACES,'HIT')===3&&cnt(ATK_FACES,'XP')===2&&cnt(ATK_FACES,'MISS')===2,'dado de ataque 1B/3A/2C/2D');
T(DEF_FACES.length===6&&cnt(DEF_FACES,'BLOCK')===2&&cnt(DEF_FACES,'XP')===2&&cnt(DEF_FACES,'MISS')===2,'dado de defensa 2E/2F/2D');
let r=resolveDice(['CRIT','HIT','HIT','XP','MISS'],['BLOCK','BLOCK','BLOCK']);T(r.crits===1&&r.hits===0&&r.successes===1,'bloqueos no cancelan críticos; cancelan impactos');
r=resolveDice(['HIT','HIT','HIT'],['BLOCK']);T(r.successes===2,'1 bloqueo cancela 1 impacto');
r=resolveDice(['XP','XP','MISS'],['XP','MISS']);T(r.successes===0&&r.atkXP===2&&r.defXP===1,'pericias contadas, no son éxitos');
// árboles de combate: ningún camino hacia la izquierda ni a sí mismo (651-653,658)
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));let trees=0,edges=0,bad=0,cyc=0;
for(const n in D)for(const k in (D[n].stanceData||{})){const t=D[n].stanceData[k].tree;if(!t||!t.nodes)continue;trees++;
 for(const id in t.nodes){for(const nb of treeNeighbors(t,id)){edges++;const a=t.nodes[id],b=t.nodes[nb];if(!b){bad++;console.log('destino inexistente',n,k,id,nb);continue}if(b[0]<a[0]){bad++;console.log('camino a la izquierda',n,k,id,'->',nb)}if(nb===id){cyc++;}}}
 // el inicio no está vacío
 if(!t.start||!t.start.length){bad++;console.log('árbol sin inicio',n,k)}}
console.log('árboles',trees,'caminos',edges,'incorrectos',bad,'autoreferencias',cyc);
T(bad===0&&cyc===0,'árboles válidos');
console.log(f?'FALLOS '+f:'dados+árbol: todo OK');process.exit(f?1:0);
