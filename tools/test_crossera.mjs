import fs from 'fs';
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json'));
const ORD=['Fall of the Jedi','Reign of the Empire','Age of Rebellion','New Republic'];let f=0,n=0;
const all=[];(function w(o,k){if(Array.isArray(o)){o.forEach(x=>w(x,k));return;}if(o&&typeof o==='object'){if(Array.isArray(o.eras))all.push([k,o.eras]);for(const q in o)w(o[q],k);}})(D,'');
for(const [k,e] of all){if(e.length<2)continue;n++;const idx=e.map(x=>ORD.indexOf(x)).sort((a,b)=>a-b);
 for(let i=idx[0];i<=idx[idx.length-1];i++)if(!e.includes(ORD[i])){f++;console.log('FALLO',k,e);}}
console.log(f?'FALLOS '+f:`cross-era (p.40): ${n} unidades con épocas intermedias completas`);process.exit(f?1:0);
