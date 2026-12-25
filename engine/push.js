import * as Geo from './geometry.js';
// Empujar/atraer (§16): el objeto se mueve TODA la longitud de la plantilla (n alcances) en línea recta alejándose/acercándose al origen;
// se detiene al tocar terreno de nivel ≥, otro objeto de nivel ≥ o el borde del campo (último punto permitido).
export function pushChar(g,ch,origin,n,mode){const pre={x:ch.x,y:ch.y,z:ch.z};const r=pushChar0(g,ch,origin,n,mode);if(globalThis.__ORPUSH)globalThis.__ORPUSH(g,ch,origin,n,mode,pre,r);return r;}
function pushChar0(g,ch,origin,n,mode){ // mode 'away'|'toward'
  if(ch.frozen)return{x:ch.x,y:ch.y}; // Captured / Off Duty: no pueden ser movidos
  let dx=ch.x-origin.x,dy=ch.y-origin.y;const m=Math.hypot(dx,dy)||1;dx/=m;dy/=m;if(mode==='toward'){dx=-dx;dy=-dy;}
  const last=pushDest(g,ch,dx,dy,n);ch.x=last.x;ch.y=last.y;if((g.terrain||[]).length)ch.z=Geo.groundZ(ch,g.terrain||[],ch);return last;
}
// Destino de un Empujón de Alcance n en la dirección (dx,dy) (vector unitario) SIN mover al personaje: se detiene al tocar terreno de nivel ≥, otro objeto de nivel ≥ o el borde del campo.
export function pushDest(g,ch,dx,dy,n){
  const L=Geo.rangeMM(n);
  const others=Object.values(g.chars).filter(o=>o.id!==ch.id&&!o.defeated);  // una peana de personaje Derrotado ya no está en el campo
  let last={x:ch.x,y:ch.y};const step=1;
  for(let d=step;d<=L+step-1e-9;d+=step){if(d>L)d=L; // última iteración exactamente en la longitud completa de la plantilla
   
    const t={...ch,x:ch.x+dx*d,y:ch.y+dy*d};
    if(!Geo.inField(t))break;
    if(others.some(o=>o.z>=ch.z-Geo.rangeMM(Geo.CFG.levelDiff)&&Math.hypot(o.x-t.x,o.y-t.y)<o.r+t.r))break;
    let blocked=false;
    for(const te of g.terrain||[]){if(te.top<ch.z-Geo.rangeMM(Geo.CFG.levelDiff)-1e-9)continue;if(te.impassable||te.obstructed||te.top>ch.z+Geo.rangeMM(Geo.CFG.levelDiff)){const inT=Geo.overlapsT(t,te,true);
      const wasIn=Geo.overlapsT(ch,te,true);
      if(inT&&!wasIn&&te.top>=ch.z-Geo.rangeMM(Geo.CFG.levelDiff)){blocked=true;break;}}}
    if(blocked)break;
    last={x:t.x,y:t.y};if(d>=L)break;
  }
  // Reglas 514-515, 525-526 y 537 (auditoría 40): si el objeto terminara el Empujón solapando PARCIALMENTE una parte de terreno de su Elevación (colgando del borde de la plataforma, o apoyándose a medias sobre ella), se detiene en la última posición de la plantilla en la que no lo estaba
  const T=g.terrain||[];const hz=(x,y)=>{const d={...ch,x,y};d.z=Geo.groundZ(d,T,ch);return d;};
  if(T.length&&Geo.hangs(hz(last.x,last.y),T)){const sx=ch.x,sy=ch.y,len=Math.hypot(last.x-sx,last.y-sy);
    let ok={x:sx,y:sy};for(let d=Math.floor(len);d>=1;d-=1){const x=sx+(last.x-sx)*d/len,y=sy+(last.y-sy)*d/len;if(!Geo.hangs(hz(x,y),T)){ok={x,y};break;}}
    last=ok;}
  return last;
}
